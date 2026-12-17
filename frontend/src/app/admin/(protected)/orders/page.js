import { requireAdmin } from "@/lib/adminAuth";
import AdminOrdersClient from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const { supabase } = await requireAdmin();

  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id, order_number, customer_name, customer_mobile, delivery_address, total_amount, status, created_at, updated_at, order_items ( id, product_id, product_name, unit_price, quantity, line_total )"
    )
    .order("created_at", { ascending: false });

  return <AdminOrdersClient initialOrders={orders || []} />;
}
