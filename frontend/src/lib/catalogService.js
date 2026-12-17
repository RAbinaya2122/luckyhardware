import { cache } from "react";
import { unstable_cache } from "next/cache";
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

function normalizeProduct(row, { summary = false } = {}) {
  const categoryObj = Array.isArray(row.categories)
    ? row.categories[0]
    : row.categories;

  const rawImages = Array.isArray(row.images)
    ? row.images.filter((u) => typeof u === "string" && u.trim().length > 0)
    : [];

  const images =
    rawImages.length > 0
      ? summary
        ? [rawImages[0]]
        : rawImages
      : [FALLBACK_IMAGE_DATA_URI];

  const base = {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || "",
    category_id: row.category_id || categoryObj?.id || null,
    category_slug:
      categoryObj?.slug || row.category_slug || "other-hardware-products",
    category_name: categoryObj?.name || row.category_name || "Hardware",
    subcategory: row.subcategory || "",
    brand: row.brand || "",
    model_number: row.model_number || "",
    variants: row.variants || "",
    price: Number(row.price) || 0,
    is_sample_price: Boolean(row.is_sample_price),
    is_active: row.is_active !== false,
    stock_status: row.stock_status || "in_stock",
    is_featured: Boolean(row.is_featured),
    images,
  };

  if (summary) {
    return base;
  }

  return {
    ...base,
    subcategory_id: row.subcategory_id || null,
    specifications:
      row.specifications &&
      typeof row.specifications === "object" &&
      !Array.isArray(row.specifications)
        ? row.specifications
        : {},
    needs_image: Boolean(row.needs_image) || rawImages.length === 0,
    stock_quantity: Number(row.stock_quantity ?? 0),
    created_at: row.created_at || null,
  };
}

const PRODUCT_SELECT_SUMMARY =
  "id, name, slug, description, category_id, subcategory, brand, model_number, variants, price, is_sample_price, is_active, stock_status, is_featured, images, categories!products_category_id_fkey ( id, name, slug, parent_id )";

const PRODUCT_SELECT_SUMMARY_LEGACY =
  "id, name, slug, description, category_id, price, stock_status, is_featured, images, categories ( id, name, slug )";

const PRODUCT_SELECT_EXTENDED =
  "id, name, slug, description, category_id, subcategory, subcategory_id, brand, model_number, variants, specifications, price, is_sample_price, needs_image, is_active, stock_status, stock_quantity, is_featured, images, created_at, categories!products_category_id_fkey ( id, name, slug, parent_id )";

const PRODUCT_SELECT_LEGACY =
  "id, name, slug, description, category_id, price, stock_status, stock_quantity, is_featured, images, created_at, categories ( id, name, slug )";

const fetchAllCategoriesCached = unstable_cache(
  async () => {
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

    return {
      categories: data.map(normalizeCategory),
      source: "supabase",
    };
  },
  ["categories-all-v1"],
  {
    tags: ["categories"],
    revalidate: 300,
  }
);

const getAllCategoriesMemoized = cache(async () => {
  return fetchAllCategoriesCached();
});

export async function getCategories({
  includeInactive = false,
  mainOnly = false,
} = {}) {
  const res = await getAllCategoriesMemoized();
  let categories = res.categories;
  if (!includeInactive) {
    categories = categories.filter((c) => c.is_active);
  }
  if (mainOnly) {
    categories = categories.filter((c) => !c.parent_id);
  }
  return {
    ...res,
    categories,
  };
}

const fetchAllProductsCached = unstable_cache(
  async (summary) => {
    const supabase = createSupabasePublicClient();
    if (!supabase) {
      return {
        products: SAMPLE_PRODUCTS.map((p) => normalizeProduct(p, { summary })),
        source: "sample",
      };
    }

    const primarySelect = summary
      ? PRODUCT_SELECT_SUMMARY
      : PRODUCT_SELECT_EXTENDED;
    const legacySelect = summary
      ? PRODUCT_SELECT_SUMMARY_LEGACY
      : PRODUCT_SELECT_LEGACY;

    let { data, error } = await supabase
      .from("products")
      .select(primarySelect)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });

    // Graceful fallback if Migration 07 columns don't exist yet
    if (
      error &&
      (error.message?.includes("column") ||
        error.message?.includes("relationship"))
    ) {
      const legacy = await supabase
        .from("products")
        .select(legacySelect)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });
      data = legacy.data;
      error = legacy.error;
    }

    if (error || !data) {
      return {
        products: SAMPLE_PRODUCTS.map((p) => normalizeProduct(p, { summary })),
        source: "fallback",
        error: error?.message,
      };
    }

    return {
      products: data.map((row) => normalizeProduct(row, { summary })),
      source: "supabase",
    };
  },
  ["products-all-v1"],
  {
    tags: ["products"],
    revalidate: 300,
  }
);

const getAllProductsMemoized = cache(async (summary = false) => {
  return fetchAllProductsCached(Boolean(summary));
});

function filterProductsList(
  items,
  { categorySlug = "", subcategorySlug = "", searchQuery = "", featuredOnly = false }
) {
  let result = items;

  if (featuredOnly) {
    result = result.filter((p) => p.is_featured);
  }

  if (categorySlug && categorySlug !== "all") {
    result = result.filter((p) => p.category_slug === categorySlug);
  }

  if (subcategorySlug && subcategorySlug !== "all") {
    const subLower = subcategorySlug.toLowerCase();
    result = result.filter(
      (p) => (p.subcategory || "").toLowerCase() === subLower
    );
  }

  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        (p.model_number || "").toLowerCase().includes(q) ||
        (p.subcategory || "").toLowerCase().includes(q) ||
        (p.variants || "").toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q)
    );
  }

  return result;
}

export async function getProducts({
  categorySlug = "",
  subcategorySlug = "",
  searchQuery = "",
  featuredOnly = false,
  includeInactive = false,
  summary = false,
} = {}) {
  const { products, source, error } = await getAllProductsMemoized(summary);

  let filtered = includeInactive
    ? products
    : products.filter((p) => p.is_active);

  filtered = filterProductsList(filtered, {
    categorySlug,
    subcategorySlug,
    searchQuery,
    featuredOnly,
  });

  return {
    products: filtered,
    source,
    ...(error ? { error } : {}),
  };
}

const fetchHomeCatalogDataCached = unstable_cache(
  async () => {
    const supabase = createSupabasePublicClient();
    const { categories, source } = await getAllCategoriesMemoized();
    const activeCategories = categories.filter((c) => c.is_active);

    if (!supabase) {
      const featuredProducts = SAMPLE_PRODUCTS.map((p) =>
        normalizeProduct(p, { summary: true })
      )
        .filter((p) => p.is_featured)
        .slice(0, 8);
      return {
        categories: activeCategories,
        featuredProducts,
        source,
      };
    }

    let { data: featData, error: featErr } = await supabase
      .from("products")
      .select(PRODUCT_SELECT_SUMMARY)
      .eq("is_featured", true)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(8);

    if (
      featErr &&
      (featErr.message?.includes("column") ||
        featErr.message?.includes("relationship"))
    ) {
      const legacyFeat = await supabase
        .from("products")
        .select(PRODUCT_SELECT_SUMMARY_LEGACY)
        .eq("is_featured", true)
        .order("created_at", { ascending: false })
        .limit(8);
      featData = legacyFeat.data;
      featErr = legacyFeat.error;
    }

    const featuredProducts = !featErr && featData
      ? featData
          .map((row) => normalizeProduct(row, { summary: true }))
          .filter((p) => p.is_active)
          .slice(0, 8)
      : SAMPLE_PRODUCTS.map((p) => normalizeProduct(p, { summary: true }))
          .filter((p) => p.is_featured)
          .slice(0, 8);

    const missingImageCats = activeCategories.filter(
      (cat) => !cat.image || cat.image === FALLBACK_IMAGE_DATA_URI
    );

    if (missingImageCats.length === 0) {
      return {
        categories: activeCategories,
        featuredProducts,
        source: "supabase",
      };
    }

    const firstProductImgByCatId = new Map();
    for (const prod of featuredProducts) {
      const img = prod.images?.[0];
      if (
        prod.category_id &&
        img &&
        img !== FALLBACK_IMAGE_DATA_URI &&
        !firstProductImgByCatId.has(prod.category_id)
      ) {
        firstProductImgByCatId.set(prod.category_id, img);
      }
    }

    const remainingMissingIds = missingImageCats
      .map((c) => c.id)
      .filter((id) => id && !firstProductImgByCatId.has(id));

    if (remainingMissingIds.length > 0) {
      const { data: imgRows } = await supabase
        .from("products")
        .select("category_id, images")
        .in("category_id", remainingMissingIds)
        .eq("is_active", true)
        .limit(remainingMissingIds.length * 4);

      for (const row of imgRows || []) {
        if (!row.category_id || firstProductImgByCatId.has(row.category_id)) {
          continue;
        }
        const firstValid = Array.isArray(row.images)
          ? row.images.find(
              (u) =>
                typeof u === "string" &&
                u.trim().length > 0 &&
                u !== FALLBACK_IMAGE_DATA_URI
            )
          : null;
        if (firstValid) {
          firstProductImgByCatId.set(row.category_id, firstValid);
        }
      }
    }

    const enrichedCategories = activeCategories.map((cat) =>
      cat.image && cat.image !== FALLBACK_IMAGE_DATA_URI
        ? cat
        : {
            ...cat,
            image: firstProductImgByCatId.get(cat.id) || cat.image,
          }
    );

    return {
      categories: enrichedCategories,
      featuredProducts,
      source: "supabase",
    };
  },
  ["home-catalog-v1"],
  {
    tags: ["products", "categories"],
    revalidate: 300,
  }
);

export const getHomeCatalogData = cache(async () => {
  return fetchHomeCatalogDataCached();
});

export async function searchProducts({
  q = "",
  categorySlug = "all",
  limit = 5,
} = {}) {
  const { products, source } = await getProducts({
    categorySlug,
    searchQuery: q,
    summary: true,
  });

  const maxItems = Math.max(1, Math.min(50, Number(limit) || 5));
  return {
    products: products.slice(0, maxItems).map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      price: p.price,
      category_name: p.category_name,
      category_slug: p.category_slug,
    })),
    source,
  };
}

const fetchProductBySlugCached = async (slug) => {
  const fn = unstable_cache(
    async () => {
      const supabase = createSupabasePublicClient();
      if (!supabase) {
        const found =
          SAMPLE_PRODUCTS.map((p) => normalizeProduct(p)).find(
            (p) => p.slug === slug
          ) || null;
        if (!found) return { product: null, related: [], source: "sample" };
        const related = SAMPLE_PRODUCTS.map((p) =>
          normalizeProduct(p, { summary: true })
        )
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

      if (
        error &&
        (error.message?.includes("column") ||
          error.message?.includes("relationship"))
      ) {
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
          SAMPLE_PRODUCTS.map((p) => normalizeProduct(p)).find(
            (p) => p.slug === slug
          ) || null;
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
          .select(PRODUCT_SELECT_SUMMARY)
          .eq("category_id", product.category_id)
          .eq("is_active", true)
          .neq("id", product.id)
          .limit(4);

        if (
          relErr &&
          (relErr.message?.includes("column") ||
            relErr.message?.includes("relationship"))
        ) {
          const legacyRel = await supabase
            .from("products")
            .select(PRODUCT_SELECT_SUMMARY_LEGACY)
            .eq("category_id", product.category_id)
            .neq("id", product.id)
            .limit(4);
          relData = legacyRel.data;
        }

        if (relData) {
          related = relData
            .map((row) => normalizeProduct(row, { summary: true }))
            .filter((p) => p.is_active);
        }
      }

      return {
        product,
        related,
        source: "supabase",
      };
    },
    ["product-by-slug-v1", slug],
    {
      tags: ["products", `product-${slug}`],
      revalidate: 300,
    }
  );
  return fn();
};

export const getProductBySlug = cache(async (slug) => {
  return fetchProductBySlugCached(slug);
});
