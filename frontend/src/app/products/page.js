import { Suspense } from "react";
import { getCategories, getProducts } from "@/lib/catalogService";
import ProductCatalogueClient from "@/components/products/ProductCatalogueClient";

export const revalidate = 300;

export const metadata = {
  title: "Product Catalogue | Lucky Hardwares",
  description:
    "Browse power tools, hand tools, electricals, plumbing materials, paints, pipes, building materials, and safety equipment at Lucky Hardwares.",
};

export default async function ProductsPage() {
  const [{ categories }, { products }] = await Promise.all([
    getCategories(),
    getProducts({ summary: true }),
  ]);

  return (
    <div className="bg-offwhite py-6 sm:py-14">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 space-y-5 sm:space-y-8">
        <div className="rounded-2xl sm:rounded-3xl bg-navy text-white px-5 py-6 sm:px-10 sm:py-10 shadow-md">
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-orange mb-2">
            Store Inventory
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Hardware Product Catalogue
          </h1>
          <p className="mt-2 text-sm sm:text-base text-white/80 max-w-2xl">
            Browse by category or search for tools, electrical supplies, pipes,
            paints, and safety gear.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-navy/60 border border-navy/10">
              Loading product catalogue...
            </div>
          }
        >
          <ProductCatalogueClient
            initialProducts={products}
            categories={categories}
          />
        </Suspense>
      </div>
    </div>
  );
}
