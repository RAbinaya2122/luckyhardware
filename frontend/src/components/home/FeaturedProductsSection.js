import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SAMPLE_PRODUCTS } from "@/data/catalog";
import ProductCard from "@/components/products/ProductCard";
import Reveal from "@/components/ui/Reveal";

export default function FeaturedProductsSection({
  products = SAMPLE_PRODUCTS.filter((p) => p.is_featured).slice(0, 8),
}) {
  return (
    <section className="py-12 sm:py-20 bg-white border-y border-navy/10">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-orange mb-2">
                Customer Favorites
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-navy tracking-tight">
                Popular Hardware Products
              </h2>
              <p className="mt-2 text-sm sm:text-base text-navy/70 max-w-2xl">
                Best-selling tools, electrical essentials, plumbing fittings,
                and paints ready for order.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange transition-colors shrink-0 self-start sm:self-auto"
            >
              <span>Browse All Products</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5 lg:gap-6">
          {products.map((product, idx) => (
            <Reveal
              key={product.id}
              delay={Math.min(idx * 50, 250)}
              className="h-full min-w-0"
            >
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
