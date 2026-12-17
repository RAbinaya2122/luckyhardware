import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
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

    const { data: existing, error: fetchError } = await admin.supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const name =
      body?.name !== undefined ? String(body.name).trim() : existing.name;
    const description =
      body?.description !== undefined
        ? String(body.description).trim()
        : existing.description || "";
    const categoryId =
      body?.category_id !== undefined
        ? body.category_id || null
        : existing.category_id;
    const subcategory =
      body?.subcategory !== undefined
        ? String(body.subcategory).trim()
        : existing.subcategory || "";
    const subcategoryId =
      body?.subcategory_id !== undefined
        ? body.subcategory_id || null
        : existing.subcategory_id ?? null;
    const brand =
      body?.brand !== undefined
        ? String(body.brand).trim()
        : existing.brand || "";
    const modelNumber =
      body?.model_number !== undefined
        ? String(body.model_number).trim()
        : existing.model_number || "";
    const variants =
      body?.variants !== undefined
        ? String(body.variants).trim()
        : existing.variants || "";
    const specifications =
      body?.specifications &&
      typeof body.specifications === "object" &&
      !Array.isArray(body.specifications)
        ? body.specifications
        : existing.specifications || {};
    const price =
      body?.price !== undefined ? Number(body.price) : Number(existing.price);
    const isSamplePrice =
      body?.is_sample_price !== undefined
        ? Boolean(body.is_sample_price)
        : Boolean(existing.is_sample_price);
    const isActive =
      body?.is_active !== undefined
        ? Boolean(body.is_active)
        : existing.is_active !== false;
    const stockStatus =
      body?.stock_status !== undefined
        ? VALID_STOCK.has(body.stock_status)
          ? body.stock_status
          : "in_stock"
        : existing.stock_status || "in_stock";
    const stockQuantity =
      body?.stock_quantity !== undefined
        ? Math.max(0, Math.floor(Number(body.stock_quantity) || 0))
        : Number(existing.stock_quantity ?? 0);
    const isFeatured =
      body?.is_featured !== undefined
        ? Boolean(body.is_featured)
        : Boolean(existing.is_featured);
    const images = Array.isArray(body?.images)
      ? body.images.map((u) => String(u).trim()).filter(Boolean)
      : existing.images || [];
    const needsImage = images.length === 0;

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Product name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json(
        { error: "Please enter a valid non-negative price." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await admin.supabase
      .from("products")
      .update({
        name,
        description,
        category_id: categoryId,
        subcategory,
        subcategory_id: subcategoryId,
        brand,
        model_number: modelNumber,
        variants,
        specifications,
        price,
        is_sample_price: isSamplePrice,
        needs_image: needsImage,
        is_active: isActive,
        stock_status: stockStatus,
        stock_quantity: stockQuantity,
        is_featured: isFeatured,
        images,
      })
      .eq("id", id)
      .select(ADMIN_PRODUCT_SELECT)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const oldImages = Array.isArray(existing.images) ? existing.images : [];
    const removedUrls = oldImages.filter((url) => !images.includes(url));
    await cleanupUnusedStorageImages(admin.supabase, removedUrls);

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
      .select("id, images")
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

    await cleanupUnusedStorageImages(admin.supabase, existing.images);

    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete product." },
      { status: 500 }
    );
  }
}
