"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Phone,
  MapPin,
  ChevronDown,
  ChevronUp,
  Loader2,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";
import { adminFetch } from "@/lib/adminFetch";
import { formatPrice } from "@/lib/formatters";

const ORDER_STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];

const STATUS_BADGE = {
  Pending: "bg-amber-100 text-amber-800 border-amber-200",
  Confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  Completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Cancelled: "bg-red-100 text-red-700 border-red-200",
};

const emptySubscribe = () => () => {};

export default function AdminOrdersClient({ initialOrders = [] }) {
  const router = useRouter();
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [orders, setOrders] = useState(initialOrders);
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(initialOrders[0]?.id || null);
  const [updatingId, setUpdatingId] = useState(null);
  const [notice, setNotice] = useState("");

  const counts = useMemo(() => {
    const map = { All: orders.length, Pending: 0, Confirmed: 0, Completed: 0, Cancelled: 0 };
    for (const o of orders) {
      if (map[o.status] !== undefined) map[o.status] += 1;
    }
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === "All" || o.status === statusFilter;
      const matchSearch =
        !q ||
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_mobile.toLowerCase().includes(q) ||
        o.delivery_address.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, search]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    setNotice("");
    try {
      const res = await adminFetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(`Error: ${data.error || "Failed to update status."}`);
        return;
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      setNotice(`Order status updated to "${nextStatus}".`);
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  };

  if (!hydrated) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-navy/60 border border-navy/10">
        Loading orders manager...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-orange">
          Customer Requests
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">
          Order Management ({orders.length})
        </h1>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl bg-white border border-emerald-200 px-4 py-3 text-sm text-emerald-800 shadow-sm">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Status Pills + Search */}
      <div className="rounded-2xl bg-white p-4 sm:p-5 border border-navy/10 shadow-sm space-y-4">
        <div className="flex flex-wrap gap-2">
          {["All", ...ORDER_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                statusFilter === status
                  ? "bg-navy text-white"
                  : "bg-offwhite text-navy/80 hover:bg-orange/15"
              }`}
            >
              {status} ({counts[status] ?? 0})
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name, mobile, or address..."
            className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
          />
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl bg-white border border-navy/10 p-12 text-center space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-offwhite text-orange">
            <ClipboardList className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-navy">No orders found</h2>
          <p className="text-sm text-navy/65">
            Orders placed by customers will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id;
            const badgeCls =
              STATUS_BADGE[order.status] || "bg-gray-100 text-gray-800";

            return (
              <div
                key={order.id}
                className="rounded-2xl bg-white border border-navy/10 shadow-sm overflow-hidden"
              >
                {/* Summary Row */}
                <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm sm:text-base font-extrabold text-navy">
                        {order.order_number}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeCls}`}
                      >
                        {order.status}
                      </span>
                      <span className="text-xs text-navy/55">
                        {new Date(order.created_at).toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="text-sm font-bold text-navy">
                      {order.customer_name}{" "}
                      <span className="font-normal text-navy/60">•</span>{" "}
                      <a
                        href={`tel:${order.customer_mobile}`}
                        className="font-semibold text-orange hover:underline"
                      >
                        {order.customer_mobile}
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-left md:text-right mr-2">
                      <div className="text-[11px] uppercase text-navy/55 font-bold">
                        Total Amount
                      </div>
                      <div className="text-lg font-extrabold text-navy">
                        {formatPrice(order.total_amount)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {updatingId === order.id && (
                        <Loader2 className="h-4 w-4 animate-spin text-orange" />
                      )}
                      <select
                        aria-label={`Status for order ${order.order_number}`}
                        value={order.status}
                        disabled={updatingId === order.id}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value)
                        }
                        className="rounded-xl border border-navy/15 bg-offwhite px-3 py-2 text-xs sm:text-sm font-semibold text-navy focus:outline-none focus:ring-2 focus:ring-orange cursor-pointer"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : order.id)
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-navy/15 px-3 py-2 text-xs font-semibold text-navy hover:bg-offwhite cursor-pointer"
                    >
                      <span>{isExpanded ? "Hide" : "Details"}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Order Details */}
                {isExpanded && (
                  <div className="border-t border-navy/10 bg-offwhite/60 p-4 sm:p-6 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="rounded-xl bg-white p-4 border border-navy/10 space-y-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-navy/55 flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-orange" />
                          Customer Contact
                        </div>
                        <div className="font-bold text-navy">
                          {order.customer_name}
                        </div>
                        <a
                          href={`tel:${order.customer_mobile}`}
                          className="text-orange font-semibold hover:underline"
                        >
                          {order.customer_mobile}
                        </a>
                      </div>

                      <div className="rounded-xl bg-white p-4 border border-navy/10 space-y-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-navy/55 flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-orange" />
                          Delivery Address
                        </div>
                        <p className="text-navy/85 whitespace-pre-line">
                          {order.delivery_address}
                        </p>
                      </div>
                    </div>

                    {/* Ordered Items */}
                    <div className="rounded-xl bg-white border border-navy/10 overflow-hidden">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-offwhite text-xs uppercase text-navy/65 border-b border-navy/10">
                          <tr>
                            <th className="px-4 py-2.5 font-bold">Product</th>
                            <th className="px-4 py-2.5 font-bold">Unit Price</th>
                            <th className="px-4 py-2.5 font-bold">Qty</th>
                            <th className="px-4 py-2.5 font-bold text-right">
                              Line Total
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy/10">
                          {(order.order_items || []).map((item) => (
                            <tr key={item.id}>
                              <td className="px-4 py-2.5 font-semibold text-navy">
                                {item.product_name}
                              </td>
                              <td className="px-4 py-2.5 text-navy/75">
                                {formatPrice(item.unit_price)}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-navy">
                                × {item.quantity}
                              </td>
                              <td className="px-4 py-2.5 text-right font-bold text-navy">
                                {formatPrice(item.line_total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
