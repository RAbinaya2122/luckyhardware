import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalogService";
import ProductDetailClient from "@/components/products/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { product } = await getProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found | Lucky Hardwares" };
  }
  return {
    title: `${product.name} | Lucky Hardwares`,
    description: product.description,
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const { product, related } = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <div className="bg-offwhite py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ProductDetailClient product={product} relatedProducts={related} />
      </div>
    </div>
  );
}
