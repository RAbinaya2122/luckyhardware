"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  Menu,
  X,
  ArrowRight,
  Home,
  Package,
  LayoutGrid,
  Info,
  Mail,
} from "lucide-react";
import { formatPrice } from "@/lib/formatters";
import { useCart } from "@/context/CartContext";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import SafeImage from "@/components/ui/SafeImage";

const MENU_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "All Products", href: "/products", icon: Package },
  { label: "Categories", href: "/#categories", icon: LayoutGrid },
  { label: "About Us", href: "/#about", icon: Info },
  { label: "Contact Us", href: "/#contact", icon: Mail },
  { label: "My Cart", href: "/cart", icon: ShoppingCart },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { totalItems } = useCart();
  const { settings } = useSiteSettings();

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [scrolled, setScrolled] = useState(false);
  const searchInputRef = useRef(null);
  const desktopMenuRef = useRef(null);
  const hamburgerBtnRef = useRef(null);
  const searchCacheRef = useRef(new Map());

  const isMenuItemActive = (href) => {
    if (href === "/") {
      return pathname === "/" && !activeHash;
    }
    if (href.startsWith("/#")) {
      return pathname === "/" && activeHash === href.slice(1);
    }
    if (href === "/products") {
      return pathname === "/products" || pathname.startsWith("/products/");
    }
    return pathname === href;
  };

  useEffect(() => {
    const syncHash = () => setActiveHash(window.location.hash || "");
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (event) => {
      if (hamburgerBtnRef.current?.contains(event.target)) return;
      if (desktopMenuRef.current?.contains(event.target)) return;
      if (window.innerWidth >= 1024) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      const id = setTimeout(() => setSuggestions([]), 0);
      return () => clearTimeout(id);
    }

    const cacheKey = q.toLowerCase();
    const cached = searchCacheRef.current.get(cacheKey);
    if (cached) {
      const id = setTimeout(() => setSuggestions(cached), 0);
      return () => clearTimeout(id);
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/products?q=${encodeURIComponent(q)}&limit=5`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          const items = (data.products || []).slice(0, 5);
          if (searchCacheRef.current.size > 40) {
            const firstKey = searchCacheRef.current.keys().next().value;
            if (firstKey !== undefined) searchCacheRef.current.delete(firstKey);
          }
          searchCacheRef.current.set(cacheKey, items);
          setSuggestions(items);
        }
      } catch {
        // Ignore aborted requests
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    if (q) {
      router.push(`/products?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/products");
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-navy text-white transition-shadow duration-300 ${
        scrolled ? "shadow-lg shadow-navy-dark/25" : "border-b border-white/10"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 sm:h-18 items-center justify-between gap-4">
          {/* Logo & Brand Name */}
          <Link
            href="/"
            className="flex items-center gap-3 group focus:outline-none"
            onClick={() => setMenuOpen(false)}
          >
            {settings.shop_logo_url ? (
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-white p-0.5 shadow-md transition-transform duration-300 group-hover:scale-105">
                <SafeImage
                  src={settings.shop_logo_url}
                  alt={`${settings.shop_name} logo`}
                  fill
                  sizes="40px"
                  className="object-contain"
                />
              </div>
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange text-white shadow-md transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                </svg>
              </div>
            )}
            <div className="leading-tight">
              <span className="block text-base sm:text-lg font-extrabold tracking-tight text-white">
                {settings.shop_name}
              </span>
              <span className="hidden sm:block text-[11px] font-medium tracking-wider uppercase text-orange">
                Tools &amp; Hardware Store
              </span>
            </div>
          </Link>

          {/* Action Icons: Search, Cart, Hamburger */}
          <div className="relative flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                setMenuOpen(false);
              }}
              aria-label={searchOpen ? "Close search" : "Open search"}
              aria-expanded={searchOpen}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-orange hover:text-white transition-all duration-200 cursor-pointer"
            >
              {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>

            <Link
              href="/cart"
              aria-label={`Shopping cart with ${totalItems} items`}
              onClick={() => {
                setMenuOpen(false);
                setActiveHash("");
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-orange hover:text-white transition-all duration-200"
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange px-1 text-[11px] font-bold text-white ring-2 ring-navy transition-transform duration-200">
                {totalItems}
              </span>
            </Link>

            <button
              ref={hamburgerBtnRef}
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setSearchOpen(false);
              }}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 cursor-pointer ${
                menuOpen
                  ? "bg-orange text-white"
                  : "bg-white/10 text-white hover:bg-orange hover:text-white"
              }`}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            {/* Desktop Dropdown Navigation Menu */}
            <div
              ref={desktopMenuRef}
              aria-hidden={!menuOpen}
              className={`hidden lg:block absolute right-0 top-full mt-3 w-72 origin-top-right rounded-2xl bg-white text-navy shadow-2xl border border-navy/10 overflow-hidden transition-all duration-200 ease-out z-50 ${
                menuOpen
                  ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
                  : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
              }`}
            >
              <div className="flex items-center justify-between bg-navy px-4 py-3 text-white">
                <span className="text-xs font-bold uppercase tracking-wider text-orange">
                  Navigation Menu
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav aria-label="Quick Navigation" className="p-2 space-y-1 bg-white">
                {MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isMenuItemActive(item.href);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => {
                        setActiveHash(
                          item.href.startsWith("/#") ? item.href.slice(1) : ""
                        );
                        setMenuOpen(false);
                      }}
                      className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 ${
                        active
                          ? "bg-offwhite text-orange border-l-4 border-orange"
                          : "text-navy hover:bg-offwhite hover:text-orange"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`h-4 w-4 ${
                            active ? "text-orange" : "text-navy/60"
                          }`}
                        />
                        <span>{item.label}</span>
                      </span>
                      {item.href === "/cart" && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-orange px-1.5 text-[11px] font-bold text-white">
                          {totalItems}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Search Bar */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out border-t border-white/10 bg-navy-dark ${
          searchOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0 border-t-0"
        }`}
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-4">
          <form onSubmit={handleSearchSubmit} className="relative flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/50" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search drills, spanners, copper wires, paints, pipes..."
                className="w-full rounded-xl bg-white pl-10 pr-4 py-2.5 text-sm text-navy placeholder:text-navy/50 focus:outline-none focus:ring-2 focus:ring-orange"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-orange px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-hover transition-colors cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>

          {suggestions.length > 0 && (
            <div className="mt-3 rounded-xl bg-white text-navy shadow-xl overflow-hidden divide-y divide-navy/10">
              {suggestions.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  onClick={() => setSearchOpen(false)}
                  className="flex items-center justify-between px-4 py-2.5 hover:bg-offwhite transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-navy">
                      {item.name}
                    </div>
                    <div className="text-xs text-navy/60">
                      {item.brand ? `${item.brand} · ` : ""}
                      {item.category_name}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-bold text-orange">
                    {formatPrice(item.price)}
                    <ArrowRight className="h-4 w-4 text-navy/40" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Right Slide-In Backdrop */}
      <div
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
        className={`lg:hidden fixed inset-0 z-40 bg-navy-dark/60 backdrop-blur-[1px] transition-opacity duration-300 ${
          menuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Mobile Right Slide-In Side Drawer */}
      <aside
        aria-label="Mobile Navigation"
        aria-hidden={!menuOpen}
        className={`lg:hidden fixed inset-y-0 right-0 z-50 w-72 sm:w-80 max-w-[85vw] bg-navy text-white shadow-2xl border-l border-white/10 flex flex-col transition-transform duration-300 ease-out ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10 bg-navy-dark">
          <div className="leading-tight">
            <span className="block text-sm font-extrabold text-white">
              {settings.shop_name}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-orange">
              Menu
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-orange transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-1.5">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isMenuItemActive(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => {
                  setActiveHash(
                    item.href.startsWith("/#") ? item.href.slice(1) : ""
                  );
                  setMenuOpen(false);
                }}
                className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-orange text-white shadow-sm"
                    : "text-white/90 hover:bg-white/10 hover:text-orange"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.href === "/cart" ? (
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                      active ? "bg-white text-orange" : "bg-orange text-white"
                    }`}
                  >
                    {totalItems}
                  </span>
                ) : (
                  <ArrowRight className="h-4 w-4 opacity-60" />
                )}
              </Link>
            );
          })}
        </nav>
      </aside>
    </header>
  );
}
