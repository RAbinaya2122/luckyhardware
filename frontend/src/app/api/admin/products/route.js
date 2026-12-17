import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
import { invalidateProductCache } from "@/lib/cacheInvalidation";
import { slugify } from "@/lib/formatters";

const VALID_STOCK = new Set(["in_stock", "low_stock", "out_of_stock"]);

const ADMIN_PRODUCT_SELECT =
  "id, name, slug, description, category_id, subcategory, subcategory_id, brand, model_number, variants, specifications, price, is_sample_price, needs_image, is_active, stock_status, stock_quantity, is_featured, images, created_at, updated_at, categories!products_category_id_fkey ( id, name, slug )";

export async function GET(request) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await admin.supabase
    .from("products")
    .select(ADMIN_PRODUCT_SELECT)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ products: data || [] });
}

export async function POST(request) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const description = String(body?.description || "").trim();
    const categoryId = body?.category_id || null;
    const subcategory = String(body?.subcategory || "").trim();
    const subcategoryId = body?.subcategory_id || null;
    const brand = String(body?.brand || "").trim();
    const modelNumber = String(body?.model_number || "").trim();
    const variants = String(body?.variants || "").trim();
    const specifications =
      body?.specifications &&
      typeof body.specifications === "object" &&
      !Array.isArray(body.specifications)
        ? body.specifications
        : {};
    const price = Number(body?.price);
    const isSamplePrice = Boolean(body?.is_sample_price);
    const isActive = body?.is_active !== false;
    const stockStatus = VALID_STOCK.has(body?.stock_status)
      ? body.stock_status
      : "in_stock";
    const stockQuantity = Math.max(
      0,
      Math.floor(Number(body?.stock_quantity) || 0)
    );
    const isFeatured = Boolean(body?.is_featured);
    const images = Array.isArray(body?.images)
      ? body.images.map((u) => String(u).trim()).filter(Boolean)
      : [];
    const needsImage =
      images.length === 0 ? true : Boolean(body?.needs_image && images.length === 0);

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

    const baseSlug = slugify(name) || `product-${Date.now()}`;
    const { data: existingSlug } = await admin.supabase
      .from("products")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const finalSlug = existingSlug
      ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
      : baseSlug;

    const { data: inserted, error } = await admin.supabase
      .from("products")
      .insert({
        name,
        slug: finalSlug,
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
      .select(ADMIN_PRODUCT_SELECT)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateProductCache(inserted?.slug);

    return NextResponse.json({ product: inserted }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 }
    );
  }
}
