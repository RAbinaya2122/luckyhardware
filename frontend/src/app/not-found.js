import Link from "next/link";
import { Wrench, ArrowLeft, ShoppingBag } from "lucide-react";

export default function NotFound() {
  return (
    <div className="bg-offwhite py-20 px-4 flex items-center justify-center min-h-[60vh]">
      <div className="max-w-md w-full rounded-3xl bg-white border border-navy/10 shadow-lg p-8 sm:p-10 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-orange">
          <Wrench className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-orange">
            404 — Page Not Found
          </span>
          <h1 className="text-2xl font-extrabold text-navy">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm text-navy/70">
            The product or page you requested may have been moved or removed.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back Home</span>
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-hover transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Browse Products</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
