import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from "@/data/catalog";
import { FALLBACK_IMAGE_DATA_URI } from "@/lib/storageHelpers";
import { createSupabasePublicClient } from "./supabase/server";

function normalizeCategory(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || "",
    icon: row.icon || "Package",
    image: row.image_url || row.image || FALLBACK_IMAGE_DATA_URI,
    display_order: row.display_order ?? 0,
    parent_id: row.parent_id || null,
    is_active: row.is_active !== false,
  };
}

function normalizeProduct(row) {
  const categoryObj = Array.isArray(row.categories)
    ? row.categories[0]
    : row.categories;

  const rawImages = Array.isArray(row.images)
    ? row.images.filter((u) => typeof u === "string" && u.trim().length > 0)
    : [];

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || "",
    category_id: row.category_id || categoryObj?.id || null,
    category_slug:
      categoryObj?.slug || row.category_slug || "other-hardware-products",
    category_name: categoryObj?.name || row.category_name || "Hardware",
    subcategory: row.subcategory || "",
    subcategory_id: row.subcategory_id || null,
    brand: row.brand || "",
    model_number: row.model_number || "",
    variants: row.variants || "",
    specifications:
      row.specifications &&
      typeof row.specifications === "object" &&
      !Array.isArray(row.specifications)
        ? row.specifications
        : {},
    price: Number(row.price) || 0,
    is_sample_price: Boolean(row.is_sample_price),
    needs_image: Boolean(row.needs_image) || rawImages.length === 0,
    is_active: row.is_active !== false,
    stock_status: row.stock_status || "in_stock",
    stock_quantity: Number(row.stock_quantity ?? 0),
    is_featured: Boolean(row.is_featured),
    images: rawImages.length > 0 ? rawImages : [FALLBACK_IMAGE_DATA_URI],
    created_at: row.created_at || null,
  };
}

const PRODUCT_SELECT_EXTENDED =
  "id, name, slug, description, category_id, subcategory, subcategory_id, brand, model_number, variants, specifications, price, is_sample_price, needs_image, is_active, stock_status, stock_quantity, is_featured, images, created_at, categories!products_category_id_fkey ( id, name, slug, parent_id )";

const PRODUCT_SELECT_LEGACY =
  "id, name, slug, description, category_id, price, stock_status, stock_quantity, is_featured, images, created_at, categories ( id, name, slug )";

export async function getCategories({
  includeInactive = false,
  mainOnly = false,
} = {}) {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return {
      categories: SAMPLE_CATEGORIES.map(normalizeCategory),
      source: "sample",
    };
  }

  let { data, error } = await supabase
    .from("categories")
    .select(
      "id, name, slug, description, icon, image_url, display_order, parent_id, is_active"
    )
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  // Graceful fallback if Migration 07 hasn't been executed yet
  if (error && error.message?.includes("column")) {
    const legacy = await supabase
      .from("categories")
      .select("id, name, slug, description, icon, image_url, display_order")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });
    data = legacy.data;
    error = legacy.error;
  }

  if (error || !data || data.length === 0) {
    return {
      categories: SAMPLE_CATEGORIES.map(normalizeCategory),
      source: "fallback",
      error: error?.message,
    };
  }

  let normalized = data.map(normalizeCategory);
  if (!includeInactive) {
    normalized = normalized.filter((c) => c.is_active);
  }
  if (mainOnly) {
    normalized = normalized.filter((c) => !c.parent_id);
  }

  return {
    categories: normalized,
    source: "supabase",
  };
}

export async function getProducts({
  categorySlug = "",
  subcategorySlug = "",
  searchQuery = "",
  featuredOnly = false,
  includeInactive = false,
} = {}) {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    let items = SAMPLE_PRODUCTS.map(normalizeProduct);
    if (featuredOnly) items = items.filter((p) => p.is_featured);
    if (categorySlug && categorySlug !== "all") {
      items = items.filter((p) => p.category_slug === categorySlug);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category_name.toLowerCase().includes(q)
      );
    }
    return { products: items, source: "sample" };
  }

  let query = supabase
    .from("products")
    .select(PRODUCT_SELECT_EXTENDED)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (featuredOnly) {
    query = query.eq("is_featured", true);
  }

  let { data, error } = await query;

  // Graceful fallback if Migration 07 columns don't exist yet
  if (error && (error.message?.includes("column") || error.message?.includes("relationship"))) {
    let legacyQuery = supabase
      .from("products")
      .select(PRODUCT_SELECT_LEGACY)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });
    if (featuredOnly) {
      legacyQuery = legacyQuery.eq("is_featured", true);
    }
    const legacy = await legacyQuery;
    data = legacy.data;
    error = legacy.error;
  }

  if (error || !data) {
    return {
      products: SAMPLE_PRODUCTS.map(normalizeProduct),
      source: "fallback",
      error: error?.message,
    };
  }

  let normalized = data.map(normalizeProduct);
  if (!includeInactive) {
    normalized = normalized.filter((p) => p.is_active);
  }

  if (categorySlug && categorySlug !== "all") {
    normalized = normalized.filter((p) => p.category_slug === categorySlug);
  }

  if (subcategorySlug && subcategorySlug !== "all") {
    const subLower = subcategorySlug.toLowerCase();
    normalized = normalized.filter(
      (p) => p.subcategory.toLowerCase() === subLower
    );
  }

  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    normalized = normalized.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.model_number.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.variants.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q)
    );
  }

  return {
    products: normalized,
    source: "supabase",
  };
}

export async function getProductBySlug(slug) {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    const found =
      SAMPLE_PRODUCTS.map(normalizeProduct).find((p) => p.slug === slug) ||
      null;
    if (!found) return { product: null, related: [], source: "sample" };
    const related = SAMPLE_PRODUCTS.map(normalizeProduct)
      .filter(
        (p) => p.category_slug === found.category_slug && p.id !== found.id
      )
      .slice(0, 4);
    return { product: found, related, source: "sample" };
  }

  let { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT_EXTENDED)
    .eq("slug", slug)
    .maybeSingle();

  if (error && (error.message?.includes("column") || error.message?.includes("relationship"))) {
    const legacy = await supabase
      .from("products")
      .select(PRODUCT_SELECT_LEGACY)
      .eq("slug", slug)
      .maybeSingle();
    data = legacy.data;
    error = legacy.error;
  }

  if (error || !data) {
    const fallback =
      SAMPLE_PRODUCTS.map(normalizeProduct).find((p) => p.slug === slug) ||
      null;
    return { product: fallback, related: [], source: "fallback" };
  }

  const product = normalizeProduct(data);
  if (!product.is_active) {
    return { product: null, related: [], source: "supabase" };
  }

  let related = [];
  if (product.category_id) {
    let { data: relData, error: relErr } = await supabase
      .from("products")
      .select(PRODUCT_SELECT_EXTENDED)
      .eq("category_id", product.category_id)
      .eq("is_active", true)
      .neq("id", product.id)
      .limit(4);

    if (relErr && (relErr.message?.includes("column") || relErr.message?.includes("relationship"))) {
      const legacyRel = await supabase
        .from("products")
        .select(PRODUCT_SELECT_LEGACY)
        .eq("category_id", product.category_id)
        .neq("id", product.id)
        .limit(4);
      relData = legacyRel.data;
    }

    if (relData) {
      related = relData.map(normalizeProduct).filter((p) => p.is_active);
    }
  }

  return {
    product,
    related,
    source: "supabase",
  };
}
