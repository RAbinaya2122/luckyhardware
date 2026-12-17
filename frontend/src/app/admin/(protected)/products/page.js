import { requireAdmin } from "@/lib/adminAuth";
import AdminProductsClient from "@/components/admin/AdminProductsClient";
import { REFERENCE_EXTRACTED_PRODUCTS } from "@/data/referenceCatalogue";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const { supabase } = await requireAdmin();

  const [catRes, prodRes] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, image_url, display_order, parent_id, is_active")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("products")
      .select(
        "id, name, slug, description, category_id, subcategory, subcategory_id, brand, model_number, variants, specifications, price, is_sample_price, needs_image, is_active, stock_status, stock_quantity, is_featured, images, created_at, updated_at, categories!products_category_id_fkey ( id, name, slug )"
      )
      .order("created_at", { ascending: false }),
  ]);

  let categories = catRes.data;
  if (catRes.error && catRes.error.message?.includes("column")) {
    const legacyCat = await supabase
      .from("categories")
      .select("id, name, slug, image_url, display_order")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });
    categories = legacyCat.data;
  }

  let products = prodRes.data;
  if (
    prodRes.error &&
    (prodRes.error.message?.includes("column") ||
      prodRes.error.message?.includes("relationship"))
  ) {
    const legacyProd = await supabase
      .from("products")
      .select(
        "id, name, slug, description, category_id, price, stock_status, stock_quantity, is_featured, images, created_at, updated_at, categories ( id, name, slug )"
      )
      .order("created_at", { ascending: false });
    products = legacyProd.data;
  }

  const productList = products || [];
  const existingSlugs = new Set(productList.map((p) => p.slug));
  const missingReferenceCount = REFERENCE_EXTRACTED_PRODUCTS.filter(
    (r) => !existingSlugs.has(r.slug)
  ).length;

  return (
    <AdminProductsClient
      initialProducts={productList}
      categories={categories || []}
      initialMissingReferenceCount={missingReferenceCount}
    />
  );
}
