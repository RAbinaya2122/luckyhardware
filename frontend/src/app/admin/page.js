import Link from "next/link";
import {
  Package,
  ClipboardList,
  Clock,
  CheckCircle2,
  BadgeCheck,
  ArrowRight,
} from "lucide-react";
import { requireAdmin } from "@/lib/adminAuth";
import AdminShell from "@/components/admin/AdminShell";
import { formatPrice } from "@/lib/formatters";

export const dynamic = "force-dynamic";

const STATUS_BADGE = {
  Pending: "bg-amber-100 text-amber-800",
  Confirmed: "bg-blue-100 text-blue-800",
  Completed: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-red-100 text-red-700",
};

export default async function AdminDashboardPage() {
  const { supabase, profile } = await requireAdmin();

  const [
    { count: totalProducts },
    { data: ordersData },
  ] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase
      .from("orders")
      .select("id, order_number, customer_name, customer_mobile, total_amount, status, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const orders = ordersData || [];
  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) => o.status === "Pending").length;
  const confirmedOrders = orders.filter((o) => o.status === "Confirmed").length;
  const completedOrders = orders.filter((o) => o.status === "Completed").length;
  const recentOrders = orders.slice(0, 6);

  const stats = [
    {
      label: "Total Products",
      value: totalProducts ?? 0,
      icon: Package,
      accent: "bg-navy text-orange",
    },
    {
      label: "Total Orders",
      value: totalOrders,
      icon: ClipboardList,
      accent: "bg-navy text-white",
    },
    {
      label: "Pending Orders",
      value: pendingOrders,
      icon: Clock,
      accent: "bg-amber-100 text-amber-700",
    },
    {
      label: "Confirmed Orders",
      value: confirmedOrders,
      icon: CheckCircle2,
      accent: "bg-blue-100 text-blue-700",
    },
    {
      label: "Completed Orders",
      value: completedOrders,
      icon: BadgeCheck,
      accent: "bg-emerald-100 text-emerald-700",
    },
  ];

  return (
    <AdminShell adminProfile={profile}>
      <div className="space-y-8 max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-orange">
              Dashboard Overview
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">
              Welcome back, {profile.full_name || "Admin"}
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange transition-colors"
            >
              <span>Manage Products</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-2 rounded-xl bg-orange px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-hover transition-colors"
            >
              <span>View Orders</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-2 rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-navy hover:text-white transition-colors"
            >
              <span>Shop Settings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Overview KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl bg-white p-5 border border-navy/10 shadow-sm space-y-3"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-navy/60">
                    {stat.label}
                  </div>
                  <div className="text-2xl font-extrabold text-navy mt-0.5">
                    {stat.value}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Customer Orders */}
        <div className="rounded-2xl bg-white border border-navy/10 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-navy/10 flex items-center justify-between gap-4">
            <h2 className="text-lg font-extrabold text-navy">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-orange hover:underline"
            >
              Manage All Orders →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="p-10 text-center text-sm text-navy/65">
              No customer orders submitted yet. Orders placed on the storefront
              will appear here automatically.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-offwhite text-xs uppercase text-navy/65 border-b border-navy/10">
                  <tr>
                    <th className="px-6 py-3 font-bold">Order ID</th>
                    <th className="px-6 py-3 font-bold">Customer</th>
                    <th className="px-6 py-3 font-bold">Mobile</th>
                    <th className="px-6 py-3 font-bold">Total</th>
                    <th className="px-6 py-3 font-bold">Status</th>
                    <th className="px-6 py-3 font-bold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-offwhite/50">
                      <td className="px-6 py-3.5 font-mono font-bold text-navy">
                        {order.order_number}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-navy">
                        {order.customer_name}
                      </td>
                      <td className="px-6 py-3.5 text-navy/75">
                        {order.customer_mobile}
                      </td>
                      <td className="px-6 py-3.5 font-bold text-navy">
                        {formatPrice(order.total_amount)}
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            STATUS_BADGE[order.status] || "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-navy/65">
                        {new Date(order.created_at).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
