import { NextResponse } from "next/server";
import { getProducts } from "@/lib/catalogService";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "all";

  const { products, source } = await getProducts({
    categorySlug: category,
    searchQuery: q,
  });

  return NextResponse.json({
    products,
    source,
  });
}
