"use client";

import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X, PackageOpen } from "lucide-react";
import ProductCard from "./ProductCard";

const PAGE_SIZE = 48;

function buildProductsUrl(nextQuery, nextCategory, nextSub) {
  const params = new URLSearchParams();
  if (nextQuery && nextQuery.trim()) {
    params.set("q", nextQuery.trim());
  }
  if (nextCategory && nextCategory !== "all") {
    params.set("category", nextCategory);
  }
  if (nextSub && nextSub !== "all") {
    params.set("sub", nextSub);
  }
  const qs = params.toString();
  return qs ? `/products?${qs}` : "/products";
}

export default function ProductCatalogueClient({
  initialProducts = [],
  categories = [],
}) {
  const searchParams = useSearchParams();

  const urlQuery = searchParams.get("q") || "";
  const urlCategory = searchParams.get("category") || "all";
  const urlSubcategory = searchParams.get("sub") || "all";

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState(urlSubcategory);
  const [sortBy, setSortBy] = useState("featured");
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  const lastPushedUrlRef = useRef(
    buildProductsUrl(urlQuery, urlCategory, urlSubcategory)
  );
  const searchDebounceRef = useRef(null);

  // Sync state when navigated externally (e.g. Navbar search or Footer category link)
  useEffect(() => {
    const currentUrl = buildProductsUrl(urlQuery, urlCategory, urlSubcategory);
    if (currentUrl !== lastPushedUrlRef.current) {
      lastPushedUrlRef.current = currentUrl;
      setSearchInput(urlQuery);
      setDebouncedQuery(urlQuery);
      setSelectedCategory(urlCategory);
      setSelectedSubcategory(urlSubcategory);
      setPage(1);
    }
  }, [urlQuery, urlCategory, urlSubcategory]);

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  const syncBrowserUrl = (nextQuery, nextCategory, nextSub) => {
    const nextUrl = buildProductsUrl(nextQuery, nextCategory, nextSub);
    lastPushedUrlRef.current = nextUrl;
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", nextUrl);
    }
  };

  const mainCategories = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories]
  );

  const handleCategoryChange = (slug) => {
    setSelectedCategory(slug);
    setSelectedSubcategory("all");
    setPage(1);
    syncBrowserUrl(searchInput, slug, "all");
  };

  const handleSubcategoryChange = (sub) => {
    setSelectedSubcategory(sub);
    setPage(1);
    syncBrowserUrl(searchInput, selectedCategory, sub);
  };

  const handleQueryChange = (val) => {
    setSearchInput(val);
    setPage(1);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (!val.trim()) {
      setDebouncedQuery("");
      syncBrowserUrl("", selectedCategory, selectedSubcategory);
      return;
    }
    searchDebounceRef.current = setTimeout(() => {
      setDebouncedQuery(val);
      syncBrowserUrl(val, selectedCategory, selectedSubcategory);
    }, 150);
  };

  const resetFilters = () => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    setSearchInput("");
    setDebouncedQuery("");
    setSelectedCategory("all");
    setSelectedSubcategory("all");
    setSortBy("featured");
    setPage(1);
    syncBrowserUrl("", "all", "all");
  };

  const deferredQuery = useDeferredValue(debouncedQuery);
  const query = searchInput;

  // Collect available subcategories for the active category (or all if "all")
  const availableSubcategories = useMemo(() => {
    const subs = new Set();
    const activeCatObj = mainCategories.find((c) => c.slug === selectedCategory);
    if (activeCatObj) {
      for (const c of categories) {
        if (c.parent_id === activeCatObj.id) {
          subs.add(c.name);
        }
      }
    }
    for (const p of initialProducts) {
      if (
        (selectedCategory === "all" || p.category_slug === selectedCategory) &&
        p.subcategory &&
        p.subcategory.trim()
      ) {
        subs.add(p.subcategory.trim());
      }
    }
    return Array.from(subs).sort((a, b) => a.localeCompare(b));
  }, [categories, mainCategories, initialProducts, selectedCategory]);

  const filteredProducts = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();

    let list = initialProducts.filter((p) => {
      const matchesCategory =
        selectedCategory === "all" || p.category_slug === selectedCategory;
      const matchesSub =
        selectedSubcategory === "all" ||
        (p.subcategory || "").toLowerCase() ===
          selectedSubcategory.toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        (p.model_number || "").toLowerCase().includes(q) ||
        (p.subcategory || "").toLowerCase().includes(q) ||
        (p.variants || "").toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q);
      return matchesCategory && matchesSub && matchesQuery;
    });

    if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sortBy === "name-asc") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list = [...list].sort(
        (a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured))
      );
    }

    return list;
  }, [initialProducts, deferredQuery, selectedCategory, selectedSubcategory, sortBy]);

  const activeCategoryName = useMemo(() => {
    if (selectedCategory === "all") return "All Products";
    return (
      mainCategories.find((c) => c.slug === selectedCategory)?.name ||
      "Products"
    );
  }, [mainCategories, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = showAll ? 1 : Math.min(Math.max(1, page), totalPages);
  const visibleProducts = useMemo(() => {
    if (showAll) return filteredProducts;
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage, showAll]);

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-white p-3.5 sm:p-6 border border-navy/10 shadow-sm space-y-4 sm:space-y-5">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/45" />
            <input
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search products, brands (Bosch, Finolex, Vectus, Asian Paints), or models..."
              className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-10 py-2.5 text-sm text-navy placeholder:text-navy/45 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleQueryChange("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/50 hover:text-navy cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="h-4 w-4 text-navy/60 hidden sm:block" />
            <label htmlFor="sort-products" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-products"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-auto rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm font-medium text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChange("all")}
            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              selectedCategory === "all"
                ? "bg-navy text-white shadow-sm"
                : "bg-offwhite text-navy/80 hover:bg-orange/15 hover:text-navy"
            }`}
          >
            All Categories
          </button>

          {mainCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                selectedCategory === cat.slug
                  ? "bg-orange text-white shadow-sm"
                  : "bg-offwhite text-navy/80 hover:bg-orange/15 hover:text-navy"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Subcategory Pills (shown when selected category or catalogue has subcategories) */}
        {selectedCategory !== "all" && availableSubcategories.length > 0 && (
          <div className="pt-3 border-t border-navy/10 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy/55 mr-1">
              Subcategories:
            </span>
            <button
              type="button"
              onClick={() => handleSubcategoryChange("all")}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                selectedSubcategory === "all"
                  ? "bg-navy text-white"
                  : "bg-offwhite text-navy/75 hover:bg-orange/15"
              }`}
            >
              All
            </button>
            {availableSubcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => handleSubcategoryChange(sub)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedSubcategory.toLowerCase() === sub.toLowerCase()
                    ? "bg-orange text-white"
                    : "bg-offwhite text-navy/75 hover:bg-orange/15"
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-navy">
            {activeCategoryName}
            {selectedSubcategory !== "all" ? ` · ${selectedSubcategory}` : ""}
          </h2>
          <p className="text-xs sm:text-sm text-navy/65">
            {showAll || filteredProducts.length <= PAGE_SIZE ? (
              <>
                Showing {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "product" : "products"}
              </>
            ) : (
              <>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredProducts.length)} of{" "}
                {filteredProducts.length} products
              </>
            )}
            {query ? ` for "${query}"` : ""}
          </p>
        </div>

        {(query ||
          selectedCategory !== "all" ||
          selectedSubcategory !== "all") && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-3.5 py-2 text-xs font-semibold text-navy hover:bg-navy hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        )}
      </div>

      {/* Product Grid or Empty State */}
      {filteredProducts.length > 0 ? (
        <div className="space-y-6 sm:space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5 lg:gap-6">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {filteredProducts.length > PAGE_SIZE && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white border border-navy/10 px-4 py-3 shadow-xs">
              <div className="text-xs sm:text-sm font-medium text-navy/70">
                {showAll
                  ? `Showing all ${filteredProducts.length} products`
                  : `Page ${safePage} of ${totalPages} (${filteredProducts.length} products)`}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!showAll && (
                  <>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => {
                        setPage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-xl border border-navy/15 bg-offwhite px-3.5 py-2 text-xs font-bold text-navy hover:bg-navy hover:text-white transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => {
                        setPage((p) => Math.min(totalPages, p + 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-xl border border-navy/15 bg-offwhite px-3.5 py-2 text-xs font-bold text-navy hover:bg-navy hover:text-white transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowAll((prev) => !prev);
                    setPage(1);
                  }}
                  className="rounded-xl bg-navy px-3.5 py-2 text-xs font-bold text-white hover:bg-orange transition-colors cursor-pointer"
                >
                  {showAll ? `Paginate (${PAGE_SIZE}/page)` : "Show All"}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-navy/10 p-12 text-center max-w-lg mx-auto shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-offwhite text-orange mb-4">
            <PackageOpen className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-navy">No matching products</h3>
          <p className="mt-2 text-sm text-navy/70">
            Try clearing your search keyword or switching to another hardware
            category.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center rounded-xl bg-orange px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-hover transition-colors cursor-pointer"
          >
            Show All Products
          </button>
        </div>
      )}
    </div>
  );
}
