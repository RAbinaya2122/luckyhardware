import { NextResponse, after } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
import { invalidateProductCache } from "@/lib/cacheInvalidation";
import { cleanupUnusedStorageImages } from "@/lib/storageServerCleanup";

const VALID_STOCK = new Set(["in_stock", "low_stock", "out_of_stock"]);

const ADMIN_PRODUCT_SELECT =
  "id, name, slug, description, category_id, subcategory, subcategory_id, brand, model_number, variants, specifications, price, is_sample_price, needs_image, is_active, stock_status, stock_quantity, is_featured, images, created_at, updated_at, categories!products_category_id_fkey ( id, name, slug )";

export async function PATCH(request, { params }) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const updates = {};

    if (body?.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) {
        return NextResponse.json(
          { error: "Product name must be at least 2 characters." },
          { status: 400 }
        );
      }
      updates.name = name;
    }

    if (body?.description !== undefined) {
      updates.description = String(body.description).trim();
    }
    if (body?.category_id !== undefined) {
      updates.category_id = body.category_id || null;
    }
    if (body?.subcategory !== undefined) {
      updates.subcategory = String(body.subcategory).trim();
    }
    if (body?.subcategory_id !== undefined) {
      updates.subcategory_id = body.subcategory_id || null;
    }
    if (body?.brand !== undefined) {
      updates.brand = String(body.brand).trim();
    }
    if (body?.model_number !== undefined) {
      updates.model_number = String(body.model_number).trim();
    }
    if (body?.variants !== undefined) {
      updates.variants = String(body.variants).trim();
    }
    if (
      body?.specifications !== undefined &&
      body.specifications &&
      typeof body.specifications === "object" &&
      !Array.isArray(body.specifications)
    ) {
      updates.specifications = body.specifications;
    }
    if (body?.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json(
          { error: "Please enter a valid non-negative price." },
          { status: 400 }
        );
      }
      updates.price = price;
    }
    if (body?.is_sample_price !== undefined) {
      updates.is_sample_price = Boolean(body.is_sample_price);
    }
    if (body?.is_active !== undefined) {
      updates.is_active = Boolean(body.is_active);
    }
    if (body?.stock_status !== undefined) {
      updates.stock_status = VALID_STOCK.has(body.stock_status)
        ? body.stock_status
        : "in_stock";
    }
    if (body?.stock_quantity !== undefined) {
      updates.stock_quantity = Math.max(
        0,
        Math.floor(Number(body.stock_quantity) || 0)
      );
    }
    if (body?.is_featured !== undefined) {
      updates.is_featured = Boolean(body.is_featured);
    }

    const hasImagesUpdate = Array.isArray(body?.images);
    let oldImages = null;
    if (hasImagesUpdate) {
      const { data: existing, error: fetchError } = await admin.supabase
        .from("products")
        .select("id, images")
        .eq("id", id)
        .maybeSingle();

      if (fetchError || !existing) {
        return NextResponse.json(
          { error: "Product not found." },
          { status: 404 }
        );
      }

      oldImages = Array.isArray(existing.images) ? existing.images : [];
      const images = body.images
        .map((u) => String(u).trim())
        .filter(Boolean);
      updates.images = images;
      updates.needs_image = images.length === 0;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await admin.supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .select(ADMIN_PRODUCT_SELECT)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (!updated) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    if (hasImagesUpdate && oldImages) {
      const nextImages = updates.images || [];
      const removedUrls = oldImages.filter((url) => !nextImages.includes(url));
      if (removedUrls.length > 0) {
        after(async () => {
          await cleanupUnusedStorageImages(admin.supabase, removedUrls);
        });
      }
    }

    invalidateProductCache(updated.slug);

    return NextResponse.json({ product: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const { data: existing, error: fetchError } = await admin.supabase
      .from("products")
      .select("id, slug, images")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const { error: deleteError } = await admin.supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 400 });
    }

    if (Array.isArray(existing.images) && existing.images.length > 0) {
      after(async () => {
        await cleanupUnusedStorageImages(admin.supabase, existing.images);
      });
    }

    invalidateProductCache(existing.slug);

    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete product." },
      { status: 500 }
    );
  }
}
