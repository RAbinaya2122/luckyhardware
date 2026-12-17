"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  User,
  Phone,
  MapPin,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { useCart } from "@/context/CartContext";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { formatPrice } from "@/lib/formatters";

export default function CartCheckoutClient() {
  const router = useRouter();
  const { settings } = useSiteSettings();
  const {
    items,
    hydrated,
    totalItems,
    totalAmount,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    router.prefetch("/order-success");
  }, [router]);

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg("");

    const cleanName = customerName.trim();
    const cleanMobile = customerMobile.trim().replace(/[\s\-+]/g, "");
    const cleanAddress = deliveryAddress.trim();

    if (cleanName.length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!/^[0-9]{10,15}$/.test(cleanMobile)) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (cleanAddress.length < 8) {
      setErrorMsg("Please enter your complete delivery address.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: cleanName,
          customerMobile: cleanMobile,
          deliveryAddress: cleanAddress,
          items: items.map((item) => ({
            id: item.id,
            slug: item.slug,
            name: item.name,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || "Could not submit your order. Please try again.");
        setSubmitting(false);
        return;
      }

      const summary = {
        ...data.order,
        itemCount: totalItems,
      };

      try {
        window.sessionStorage.setItem(
          "lucky_last_order",
          JSON.stringify(summary)
        );
      } catch {
        // Ignore sessionStorage errors
      }

      clearCart();
      router.push(
        `/order-success?order=${encodeURIComponent(data.order.orderNumber)}`
      );
    } catch {
      setErrorMsg("Network error while submitting your order. Please retry.");
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="space-y-2">
          <div className="h-3 w-36 rounded bg-orange/35" />
          <div className="h-8 w-56 rounded-lg bg-navy/10" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="h-28 rounded-2xl bg-white border border-navy/10" />
            <div className="h-28 rounded-2xl bg-white border border-navy/10" />
          </div>
          <div className="lg:col-span-5 h-96 rounded-3xl bg-white border border-navy/10" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-white p-12 text-center border border-navy/10 shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-offwhite text-orange mb-4">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-navy">Your cart is empty</h2>
        <p className="mt-2 text-sm text-navy/70 max-w-md mx-auto">
          Browse our hardware catalogue to add tools, electrical items, plumbing
          materials, or paints to your order list.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange px-6 py-3 text-sm font-bold text-white hover:bg-orange-hover transition-colors"
        >
          <span>Browse Catalogue</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange">
            Guest Order Request
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">
            Your Selected Items ({totalItems})
          </h1>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Cart Items */}
        <div className="lg:col-span-7 space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white p-4 sm:p-5 border border-navy/10 shadow-sm transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-offwhite border border-navy/10">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-orange">
                    {item.category_name}
                  </div>
                  <Link
                    href={`/products/${item.slug}`}
                    className="text-base font-bold text-navy hover:text-orange transition-colors"
                  >
                    {item.name}
                  </Link>
                  <div className="mt-1 text-sm font-semibold text-navy/75">
                    {formatPrice(item.price)} each
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="inline-flex items-center rounded-xl border border-navy/15 bg-offwhite">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    aria-label={`Decrease quantity for ${item.name}`}
                    className="flex h-9 w-9 items-center justify-center text-navy hover:text-orange cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-navy">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    aria-label={`Increase quantity for ${item.name}`}
                    className="flex h-9 w-9 items-center justify-center text-navy hover:text-orange cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[80px]">
                  <div className="text-base font-extrabold text-navy">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-navy/45 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Guest Checkout Form */}
        <div className="lg:col-span-5 rounded-3xl bg-white p-6 sm:p-7 border border-navy/10 shadow-sm space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-navy">
              Submit Your Order
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-navy/65">
              No login required. Enter your details below to send your order
              request to {settings.shop_name}.
            </p>
          </div>

          <div className="rounded-2xl bg-offwhite p-4 border border-navy/10 space-y-2 text-sm">
            <div className="flex justify-between text-navy/75">
              <span>Selected Products ({totalItems})</span>
              <span className="font-semibold text-navy">
                {formatPrice(totalAmount)}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-navy/10">
              <span className="font-bold text-navy">Estimated Total</span>
              <span className="text-2xl font-extrabold text-orange">
                {formatPrice(totalAmount)}
              </span>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmitOrder} className="space-y-4">
            <div>
              <label
                htmlFor="customerName"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
              >
                Customer Name *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
                <input
                  id="customerName"
                  name="customerName"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy placeholder:text-navy/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="customerMobile"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
              >
                Mobile Number *
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
                <input
                  id="customerMobile"
                  name="customerMobile"
                  type="tel"
                  required
                  inputMode="numeric"
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy placeholder:text-navy/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="deliveryAddress"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
              >
                Delivery Address *
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-navy/40" />
                <textarea
                  id="deliveryAddress"
                  name="deliveryAddress"
                  required
                  rows={3}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Door no, street name, town / landmark, pincode"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy placeholder:text-navy/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-orange/25 hover:bg-orange-hover transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Submitting Order...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Submit Order Request</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
