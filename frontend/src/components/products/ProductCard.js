"use client";

import { memo, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ShoppingCart, Check, Eye } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { FALLBACK_IMAGE_DATA_URI } from "@/lib/storageHelpers";
import { formatPrice } from "@/lib/formatters";
import { useCartActions } from "@/context/CartContext";

const STOCK_BADGE = {
  in_stock: {
    label: "In Stock",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  low_stock: {
    label: "Limited Stock",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  out_of_stock: {
    label: "Out of Stock",
    classes: "bg-red-50 text-red-700 border-red-200",
  },
};

function ProductCard({ product }) {
  const { addToCart } = useCartActions();
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const badge = STOCK_BADGE[product.stock_status] || STOCK_BADGE.in_stock;
  const isOutOfStock = product.stock_status === "out_of_stock";
  const mainImage = product.images?.[0] || FALLBACK_IMAGE_DATA_URI;

  const handleAdd = () => {
    if (isOutOfStock) return;
    addToCart(product, 1);
    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
      timerRef.current = null;
    }, 1200);
  };

  return (
    <article className="group flex h-full min-w-0 flex-col rounded-xl sm:rounded-2xl bg-white border border-navy/10 shadow-sm hover:shadow-xl sm:hover:-translate-y-1 transition-all duration-300 overflow-hidden">
      {/* Image */}
      <Link
        href={`/products/${product.slug}`}
        className="relative h-24 sm:h-auto sm:aspect-[4/3] w-full overflow-hidden bg-offwhite shrink-0"
      >
        <SafeImage
          src={mainImage}
          alt={product.name}
          fill
          sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
          className="object-contain p-1 pt-5 sm:p-0 sm:object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span
          className={`absolute top-1 left-1 sm:top-3 sm:left-3 inline-flex items-center rounded-full border px-1.5 py-0.5 sm:px-2.5 text-[8px] sm:text-[11px] font-semibold leading-none sm:leading-normal backdrop-blur-sm ${badge.classes}`}
        >
          {badge.label}
        </span>
        {product.brand && (
          <span className="hidden sm:inline-flex absolute top-3 right-3 items-center rounded-full bg-navy/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            {product.brand}
          </span>
        )}
      </Link>

      {/* Content */}
      <div className="flex flex-1 min-w-0 flex-col p-2 sm:p-4 xl:p-5">
        <div className="flex items-center gap-1 min-w-0 mb-0.5 sm:mb-1">
          {product.brand && (
            <span className="sm:hidden shrink-0 max-w-[46%] truncate rounded bg-navy/10 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-navy leading-none">
              {product.brand}
            </span>
          )}
          <div className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-orange truncate min-w-0">
            {product.category_name}
            {product.subcategory ? (
              <span className="hidden sm:inline">{` · ${product.subcategory}`}</span>
            ) : null}
          </div>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="text-xs leading-tight sm:text-base sm:leading-snug font-bold text-navy group-hover:text-orange transition-colors line-clamp-2 break-words"
        >
          {product.name}
        </Link>

        {product.variants && (
          <div className="hidden sm:block mt-1 text-[11px] font-medium text-navy/55 line-clamp-1">
            {product.variants}
          </div>
        )}

        <p className="hidden sm:line-clamp-2 mt-1.5 text-xs sm:text-sm text-navy/70">
          {product.description}
        </p>

        <div className="mt-auto pt-1.5 sm:pt-3 sm:mt-4 border-t border-navy/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
          <div className="min-w-0 flex items-baseline justify-between sm:flex-col sm:items-start gap-1">
            <span className="text-[9px] sm:text-[11px] text-navy/50 leading-tight order-2 sm:order-1">
              {product.is_sample_price ? "Est. Price" : "Price"}
            </span>
            <span className="text-sm sm:text-base xl:text-lg font-extrabold text-navy leading-tight order-1 sm:order-2">
              {formatPrice(product.price)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href={`/products/${product.slug}`}
              aria-label={`View details for ${product.name}`}
              title="Details"
              className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-navy/15 text-navy hover:border-navy hover:bg-offwhite transition-colors"
            >
              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAdd}
              className={`flex-1 sm:flex-initial inline-flex h-8 sm:h-auto items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl px-2 sm:px-3.5 sm:py-2 text-[11px] sm:text-sm font-semibold transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                justAdded
                  ? "bg-emerald-600 text-white scale-95"
                  : "bg-navy text-white hover:bg-orange"
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span className="truncate">Add</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default memo(ProductCard);
