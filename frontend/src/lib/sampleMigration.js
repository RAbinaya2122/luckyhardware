import fs from "node:fs/promises";
import path from "node:path";
import { PRODUCT_IMAGES_BUCKET } from "./storageHelpers";

const MIME_BY_EXT = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

const MAX_BUCKET_BYTES = 524288; // 512 KB limit configured on product-images bucket

/**
 * Resolves the absolute path to `frontend/public` regardless of whether
 * `process.cwd()` is the repo root or `frontend/`.
 */
async function resolvePublicDir() {
  const candidates = [
    path.join(/*turbopackIgnore: true*/ process.cwd(), "public"),
    path.join(/*turbopackIgnore: true*/ process.cwd(), "frontend", "public"),
  ];
  for (const dir of candidates) {
    try {
      const stat = await fs.stat(/*turbopackIgnore: true*/ dir);
      if (stat.isDirectory()) return dir;
    } catch {
      // Try next candidate
    }
  }
  throw new Error("Could not locate public/ directory for sample product images.");
}

/**
 * Migrates local `/images/products/*` paths referenced in `products` and
 * `categories` to the Supabase Storage `product-images` bucket without
 * creating duplicate rows or deleting existing data.
 */
export async function migrateSampleProductImages(supabase) {
  const publicDir = await resolvePublicDir();

  const [
    { data: products, error: prodErr },
    { data: categories, error: catErr },
  ] = await Promise.all([
    supabase.from("products").select("id, name, slug, images"),
    supabase.from("categories").select("id, name, slug, image_url"),
  ]);

  if (prodErr) throw new Error(`Failed to fetch products: ${prodErr.message}`);
  if (catErr) throw new Error(`Failed to fetch categories: ${catErr.message}`);

  const localPaths = new Set();
  for (const p of products || []) {
    for (const img of p.images || []) {
      if (typeof img === "string" && img.startsWith("/images/products/")) {
        localPaths.add(img);
      }
    }
  }
  for (const c of categories || []) {
    if (
      typeof c.image_url === "string" &&
      c.image_url.startsWith("/images/products/")
    ) {
      localPaths.add(c.image_url);
    }
  }

  const uploadedUrlMap = new Map();
  const missingFiles = [];
  const errors = [];

  for (const localPath of localPaths) {
    const cleanRel = localPath.replace(/^\/+/, "");
    const diskPath = path.join(/*turbopackIgnore: true*/ publicDir, cleanRel);

    let buffer;
    try {
      buffer = await fs.readFile(/*turbopackIgnore: true*/ diskPath);
    } catch {
      missingFiles.push(localPath);
      continue;
    }

    const ext = path.extname(diskPath).toLowerCase();
    const contentType = MIME_BY_EXT[ext];
    if (!contentType) {
      errors.push(`Unsupported image type for ${localPath}`);
      continue;
    }

    if (buffer.byteLength > MAX_BUCKET_BYTES) {
      errors.push(
        `${localPath} exceeds the 512 KB bucket limit (${Math.round(
          buffer.byteLength / 1024
        )} KB).`
      );
      continue;
    }

    const fileName = path.basename(diskPath);
    const storagePath = `products/${fileName}`;

    const { error: uploadErr } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(storagePath, buffer, {
        contentType,
        cacheControl: "31536000",
        upsert: true,
      });

    if (uploadErr) {
      errors.push(`Failed to upload ${localPath}: ${uploadErr.message}`);
      continue;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(storagePath);

    uploadedUrlMap.set(localPath, publicUrl);
  }

  let updatedProductsCount = 0;
  for (const p of products || []) {
    const currentImages = Array.isArray(p.images) ? p.images : [];
    let changed = false;
    const nextImages = currentImages.map((img) => {
      const mapped = uploadedUrlMap.get(img);
      if (mapped && mapped !== img) {
        changed = true;
        return mapped;
      }
      return img;
    });

    if (changed) {
      const { error: updateErr } = await supabase
        .from("products")
        .update({ images: nextImages })
        .eq("id", p.id);

      if (updateErr) {
        errors.push(`Failed to update product "${p.name}": ${updateErr.message}`);
      } else {
        updatedProductsCount += 1;
      }
    }
  }

  let updatedCategoriesCount = 0;
  for (const c of categories || []) {
    const mapped = uploadedUrlMap.get(c.image_url);
    if (mapped && mapped !== c.image_url) {
      const { error: updateErr } = await supabase
        .from("categories")
        .update({ image_url: mapped })
        .eq("id", c.id);

      if (updateErr) {
        errors.push(`Failed to update category "${c.name}": ${updateErr.message}`);
      } else {
        updatedCategoriesCount += 1;
      }
    }
  }

  return {
    totalLocalPathsFound: localPaths.size,
    uploadedCount: uploadedUrlMap.size,
    updatedProductsCount,
    updatedCategoriesCount,
    missingFiles,
    errors,
  };
}
