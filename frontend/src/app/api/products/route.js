import { NextResponse } from "next/server";
import { getProducts, searchProducts } from "@/lib/catalogService";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "all";
  const limitParam = searchParams.get("limit");

  if (limitParam !== null) {
    const limit = Math.max(1, Math.min(50, Number(limitParam) || 5));
    const { products, source } = await searchProducts({
      q,
      categorySlug: category,
      limit,
    });

    return NextResponse.json(
      { products, source },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  }

  const { products, source } = await getProducts({
    categorySlug: category,
    searchQuery: q,
    summary: true,
  });

  return NextResponse.json(
    {
      products,
      source,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
