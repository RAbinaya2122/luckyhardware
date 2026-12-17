import fs from "node:fs/promises";
import path from "node:path";
import {
  REFERENCE_EXTRACTED_PRODUCTS,
  REFERENCE_NEW_CATEGORIES,
} from "@/data/referenceCatalogue";
import { PRODUCT_IMAGES_BUCKET } from "./storageHelpers";

async function resolveSeedImagesDir() {
  const candidates = [
    path.join(/*turbopackIgnore: true*/ process.cwd(), "..", "backend", "seed-images"),
    path.join(/*turbopackIgnore: true*/ process.cwd(), "backend", "seed-images"),
  ];
  for (const dir of candidates) {
    try {
      const stat = await fs.stat(/*turbopackIgnore: true*/ dir);
      if (stat.isDirectory()) return dir;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

/**
 * Safely imports the 8 new categories and 27 extracted products from the
 * reference catalogue into Supabase without touching or duplicating any
 * existing categories or products.
 *
 * Only uploads original/permitted WebP images found in `backend/seed-images/`.
 * Any product whose image file is absent is explicitly flagged `needs_image = true`
 * with `images = []` rather than using an unrelated or external URL.
 */
export async function importReferenceCatalogue(supabase) {
  // 0. Pre-flight check: ensure Migration 07 columns exist before importing
  const [{ error: catColErr }, { error: prodColErr }] = await Promise.all([
    supabase.from("categories").select("id, parent_id, is_active").limit(1),
    supabase
      .from("products")
      .select(
        "id, subcategory, brand, model_number, variants, specifications, is_sample_price, needs_image, is_active"
      )
      .limit(1),
  ]);

  if (
    (catColErr && catColErr.message?.includes("does not exist")) ||
    (prodColErr && prodColErr.message?.includes("does not exist"))
  ) {
    throw new Error(
      "Database migration 07 has not been executed yet. Please open Supabase Dashboard -> SQL Editor, run backend/supabase/07_catalogue_expansion.sql, and then click Import Reference Catalogue again."
    );
  }

  const seedDir = await resolveSeedImagesDir();

  // 1. Upload any available product-specific WebP images in backend/seed-images/
  const uploadedUrlBySlug = new Map();
  const missingImageSlugs = [];
  const errors = [];

  for (const prod of REFERENCE_EXTRACTED_PRODUCTS) {
    if (!seedDir) {
      missingImageSlugs.push(prod.slug);
      continue;
    }

    const diskPath = path.join(
      /*turbopackIgnore: true*/ seedDir,
      `${prod.slug}.webp`
    );
    let buffer;
    try {
      buffer = await fs.readFile(/*turbopackIgnore: true*/ diskPath);
    } catch {
      missingImageSlugs.push(prod.slug);
      continue;
    }

    if (buffer.byteLength > 524288) {
      errors.push(`${prod.slug}.webp exceeds 512 KB bucket limit.`);
      missingImageSlugs.push(prod.slug);
      continue;
    }

    const storagePath = `products/${prod.slug}.webp`;
    const { error: uploadErr } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(storagePath, buffer, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: true,
      });

    if (uploadErr) {
      errors.push(`Upload failed for ${prod.slug}: ${uploadErr.message}`);
      missingImageSlugs.push(prod.slug);
      continue;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(storagePath);

    uploadedUrlBySlug.set(prod.slug, publicUrl);
  }

  // 2. Ensure the 8 new categories exist (never overwriting existing categories)
  const { data: existingCats, error: catFetchErr } = await supabase
    .from("categories")
    .select("id, slug, image_url");

  if (catFetchErr) {
    throw new Error(`Failed to fetch categories: ${catFetchErr.message}`);
  }

  const categoryIdBySlug = new Map();
  for (const c of existingCats || []) {
    categoryIdBySlug.set(c.slug, c.id);
  }

  let categoriesAdded = 0;
  for (const newCat of REFERENCE_NEW_CATEGORIES) {
    const thumbUrl = uploadedUrlBySlug.get(newCat.flagshipProductSlug) || "";
    if (!categoryIdBySlug.has(newCat.slug)) {
      const { data: insertedCat, error: insCatErr } = await supabase
        .from("categories")
        .insert({
          name: newCat.name,
          slug: newCat.slug,
          description: newCat.description,
          icon: newCat.icon,
          image_url: thumbUrl,
          display_order: newCat.display_order,
          is_active: true,
        })
        .select("id, slug")
        .single();

      if (insCatErr) {
        errors.push(`Category "${newCat.name}": ${insCatErr.message}`);
      } else if (insertedCat) {
        categoryIdBySlug.set(insertedCat.slug, insertedCat.id);
        categoriesAdded += 1;
      }
    } else if (thumbUrl) {
      // Backfill category image_url only if currently empty
      const existing = (existingCats || []).find((c) => c.slug === newCat.slug);
      if (existing && !existing.image_url) {
        await supabase
          .from("categories")
          .update({ image_url: thumbUrl })
          .eq("id", existing.id);
      }
    }
  }

  // 3. Insert extracted products safely (skipping duplicates, backfilling missing images)
  const { data: existingProds, error: prodFetchErr } = await supabase
    .from("products")
    .select("id, slug, images, needs_image");

  if (prodFetchErr) {
    throw new Error(`Failed to fetch products: ${prodFetchErr.message}`);
  }

  const existingProdBySlug = new Map();
  for (const p of existingProds || []) {
    existingProdBySlug.set(p.slug, p);
  }

  let productsAdded = 0;
  let productsUpdatedImages = 0;

  for (const item of REFERENCE_EXTRACTED_PRODUCTS) {
    const categoryId = categoryIdBySlug.get(item.category_slug) || null;
    const uploadedUrl = uploadedUrlBySlug.get(item.slug) || null;
    const existing = existingProdBySlug.get(item.slug);

    if (existing) {
      // Only fill image if product previously had no images / needs_image = true
      const hasImages =
        Array.isArray(existing.images) && existing.images.length > 0;
      if (uploadedUrl && (!hasImages || existing.needs_image)) {
        const { error: updErr } = await supabase
          .from("products")
          .update({
            images: [uploadedUrl],
            needs_image: false,
          })
          .eq("id", existing.id);

        if (updErr) {
          errors.push(`Image update failed for "${item.name}": ${updErr.message}`);
        } else {
          productsUpdatedImages += 1;
        }
      }
      continue;
    }

    const { error: insErr } = await supabase.from("products").insert({
      name: item.name,
      slug: item.slug,
      description: item.description,
      category_id: categoryId,
      subcategory: item.subcategory || "",
      brand: item.brand || "",
      model_number: item.model_number || "",
      variants: item.variants || "",
      specifications: item.specifications || {},
      price: item.price,
      is_sample_price: Boolean(item.is_sample_price),
      needs_image: !uploadedUrl,
      is_active: true,
      stock_status: item.stock_status || "in_stock",
      stock_quantity: item.stock_quantity ?? 10,
      is_featured: Boolean(item.is_featured),
      images: uploadedUrl ? [uploadedUrl] : [],
    });

    if (insErr) {
      errors.push(`Product "${item.name}": ${insErr.message}`);
    } else {
      productsAdded += 1;
    }
  }

  return {
    totalReferenceCategories: REFERENCE_NEW_CATEGORIES.length,
    totalReferenceProducts: REFERENCE_EXTRACTED_PRODUCTS.length,
    categoriesAdded,
    productsAdded,
    imagesUploaded: uploadedUrlBySlug.size,
    productsUpdatedImages,
    productsNeedingImage: missingImageSlugs.length,
    missingImageSlugs,
    errors,
  };
}
