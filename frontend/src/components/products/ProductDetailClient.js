"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Check,
  Minus,
  Plus,
  ArrowLeft,
  Phone,
  ShieldCheck,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { FALLBACK_IMAGE_DATA_URI } from "@/lib/storageHelpers";
import { formatPrice } from "@/lib/formatters";
import { formatTelHref } from "@/lib/siteSettingsHelpers";
import { useCartActions } from "@/context/CartContext";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import ProductCard from "./ProductCard";

const STOCK_LABELS = {
  in_stock: {
    text: "In Stock — Ready for Order",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  low_stock: {
    text: "Limited Stock Available",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  out_of_stock: {
    text: "Currently Out of Stock",
    classes: "bg-red-50 text-red-700 border-red-200",
  },
};

export default function ProductDetailClient({ product, relatedProducts = [] }) {
  const { addToCart } = useCartActions();
  const { settings } = useSiteSettings();
  const phoneHref = formatTelHref(settings.primary_mobile);
  const images =
    product.images && product.images.length > 0
      ? product.images
      : [FALLBACK_IMAGE_DATA_URI];

  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const stockInfo = STOCK_LABELS[product.stock_status] || STOCK_LABELS.in_stock;
  const isOutOfStock = product.stock_status === "out_of_stock";

  const handleAdd = () => {
    if (isOutOfStock) return;
    addToCart(product, qty);
    setAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setAdded(false);
      timerRef.current = null;
    }, 1500);
  };

  return (
    <div className="space-y-14">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-navy/65">
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 font-semibold text-navy hover:text-orange transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalogue
        </Link>
        <span>/</span>
        <Link
          href={`/products?category=${product.category_slug}`}
          className="hover:text-orange transition-colors"
        >
          {product.category_name}
        </Link>
        <span>/</span>
        <span className="text-navy font-medium truncate">{product.name}</span>
      </div>

      {/* Main Detail Card */}
      <div className="rounded-3xl bg-white border border-navy/10 shadow-sm p-5 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-offwhite border border-navy/10">
              <SafeImage
                src={images[activeImg]}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>

            {images.length > 1 && (
              <div className="flex flex-wrap gap-3">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`relative h-20 w-24 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                      activeImg === idx
                        ? "border-orange ring-2 ring-orange/30"
                        : "border-navy/10 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <SafeImage
                      src={img}
                      alt={`${product.name} view ${idx + 1}`}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Info & Order Action */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/products?category=${product.category_slug}`}
                  className="inline-block text-xs font-bold uppercase tracking-widest text-orange hover:underline"
                >
                  {product.category_name}
                </Link>
                {product.subcategory && (
                  <span className="text-xs font-semibold text-navy/60">
                    / {product.subcategory}
                  </span>
                )}
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">
                {product.name}
              </h1>
              {(product.brand || product.model_number) && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {product.brand && (
                    <span className="rounded-lg bg-navy px-2.5 py-1 font-bold text-white">
                      Brand: {product.brand}
                    </span>
                  )}
                  {product.model_number && (
                    <span className="rounded-lg bg-offwhite border border-navy/15 px-2.5 py-1 font-semibold text-navy">
                      Model: {product.model_number}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div>
                <div className="text-3xl font-extrabold text-navy">
                  {formatPrice(product.price)}
                </div>
                {product.is_sample_price && (
                  <span className="text-[11px] font-semibold text-orange">
                    Editable sample estimate — confirm final store rate
                  </span>
                )}
              </div>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${stockInfo.classes}`}
              >
                {stockInfo.text}
              </span>
            </div>

            {product.variants && (
              <div className="rounded-xl bg-offwhite px-4 py-2.5 border border-navy/10 text-xs sm:text-sm text-navy">
                <span className="font-bold text-navy/70 mr-2">Variant / Size:</span>
                <span className="font-semibold">{product.variants}</span>
              </div>
            )}

            <p className="text-sm sm:text-base text-navy/80 leading-relaxed">
              {product.description}
            </p>

            {product.specifications &&
              Object.keys(product.specifications).length > 0 && (
                <div className="rounded-2xl bg-offwhite/70 border border-navy/10 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-navy/70">
                    Specifications
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    {Object.entries(product.specifications).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-2 border-b border-navy/5 pb-1">
                        <span className="text-navy/60 font-medium">{k}</span>
                        <span className="text-navy font-bold text-right">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Quantity & Add to Cart */}
            <div className="pt-2 space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center rounded-xl border border-navy/15 bg-offwhite">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-11 w-11 items-center justify-center text-navy hover:text-orange transition-colors cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-navy">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="flex h-11 w-11 items-center justify-center text-navy hover:text-orange transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAdd}
                  className={`flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    added
                      ? "bg-emerald-600"
                      : "bg-orange hover:bg-orange-hover"
                  }`}
                >
                  {added ? (
                    <>
                      <Check className="h-5 w-5" />
                      <span>Added to Cart</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-5 w-5" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-offwhite p-4 border border-navy/10 text-xs sm:text-sm text-navy/75">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-orange shrink-0" />
                  <span>No login required to place an order request.</span>
                </div>
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-1.5 font-bold text-navy hover:text-orange transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-orange" />
                  Call {settings.primary_mobile}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-extrabold text-navy">
              More in {product.category_name}
            </h2>
            <Link
              href={`/products?category=${product.category_slug}`}
              className="text-sm font-bold text-orange hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5 lg:gap-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
