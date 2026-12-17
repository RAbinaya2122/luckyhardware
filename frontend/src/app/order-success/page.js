"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Phone } from "lucide-react";
import { formatPrice } from "@/lib/formatters";
import { formatTelHref } from "@/lib/siteSettingsHelpers";
import { useSiteSettings } from "@/context/SiteSettingsContext";

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const { settings } = useSiteSettings();
  const phoneHref = formatTelHref(settings.primary_mobile);
  const queryOrder = searchParams.get("order") || "";
  const [orderSummary, setOrderSummary] = useState(null);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem("lucky_last_order");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!queryOrder || parsed.orderNumber === queryOrder) {
          const id = setTimeout(() => setOrderSummary(parsed), 0);
          return () => clearTimeout(id);
        }
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }, [queryOrder]);

  const displayOrderNumber =
    orderSummary?.orderNumber || queryOrder || "LH-CONFIRMED";

  return (
    <div className="mx-auto max-w-2xl rounded-3xl bg-white border border-navy/10 shadow-lg p-6 sm:p-10 text-center space-y-6">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
        <CheckCircle2 className="h-9 w-9" />
      </div>

      <div className="space-y-2">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-orange">
          Order Request Received
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-navy">
          Thank You for Your Order!
        </h1>
        <p className="text-sm sm:text-base text-navy/75 max-w-lg mx-auto">
          We have received your order request at{" "}
          <strong className="text-navy">{settings.shop_name}</strong>. Our team
          will review your items and contact you shortly to confirm delivery or
          pickup.
        </p>
      </div>

      <div className="rounded-2xl bg-offwhite border border-navy/10 p-5 text-left space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-navy/10">
          <span className="text-xs font-bold uppercase tracking-wider text-navy/60">
            Unique Order ID
          </span>
          <span className="font-mono text-base sm:text-lg font-extrabold text-navy bg-white px-3 py-1 rounded-lg border border-navy/15">
            {displayOrderNumber}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-xs text-navy/60 block">Order Status</span>
            <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-xs font-bold mt-0.5">
              {orderSummary?.status || "Pending"}
            </span>
          </div>

          {orderSummary?.totalAmount != null && (
            <div>
              <span className="text-xs text-navy/60 block">Total Amount</span>
              <span className="font-extrabold text-navy">
                {formatPrice(orderSummary.totalAmount)}
              </span>
            </div>
          )}

          {orderSummary?.customerName && (
            <div>
              <span className="text-xs text-navy/60 block">Customer</span>
              <span className="font-semibold text-navy">
                {orderSummary.customerName}
              </span>
            </div>
          )}

          {orderSummary?.createdAt && (
            <div>
              <span className="text-xs text-navy/60 block">Order Date</span>
              <span className="font-medium text-navy">
                {new Date(orderSummary.createdAt).toLocaleString("en-IN")}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link
          href="/products"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange px-6 py-3 text-sm font-bold text-white hover:bg-orange-hover transition-colors w-full sm:w-auto"
        >
          <span>Continue Browsing</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
        <a
          href={phoneHref}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy/15 bg-offwhite px-6 py-3 text-sm font-semibold text-navy hover:bg-navy hover:text-white transition-colors w-full sm:w-auto"
        >
          <Phone className="h-4 w-4 text-orange" />
          <span>Call {settings.primary_mobile}</span>
        </a>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <div className="bg-offwhite py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="rounded-3xl bg-white p-12 text-center text-sm text-navy/60">
              Loading order confirmation...
            </div>
          }
        >
          <OrderSuccessContent />
        </Suspense>
      </div>
    </div>
  );
}
