import { requireAdmin } from "@/lib/adminAuth";
import AdminShell from "@/components/admin/AdminShell";
import AdminCategoriesClient from "@/components/admin/AdminCategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const { supabase, profile } = await requireAdmin();

  const { data: categories } = await supabase
    .from("categories")
    .select(
      "id, name, slug, description, icon, image_url, display_order, parent_id, is_active, created_at"
    )
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  return (
    <AdminShell adminProfile={profile}>
      <AdminCategoriesClient initialCategories={categories || []} />
    </AdminShell>
  );
}
