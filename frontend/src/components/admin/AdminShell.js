"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ClipboardList,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Wrench,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useSiteSettings } from "@/context/SiteSettingsContext";

const ADMIN_NAV = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Orders", href: "/admin/orders", icon: ClipboardList },
  { label: "Shop Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminShell({ adminProfile, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings } = useSiteSettings();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  const handleSignOut = async () => {
    setSigningOut(true);
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-offwhite flex flex-col lg:flex-row">
      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-navy text-white px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-3 border-b border-white/10 shadow-md">
        <Link
          href="/admin"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-2.5 min-w-0"
        >
          {settings.shop_logo_url ? (
            <span className="relative h-8 w-8 sm:h-9 sm:w-9 shrink-0 overflow-hidden rounded-xl bg-white p-0.5">
              <SafeImage
                src={settings.shop_logo_url}
                alt={settings.shop_name}
                fill
                sizes="36px"
                className="object-contain"
              />
            </span>
          ) : (
            <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-orange text-white">
              <Wrench className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
          )}
          <span className="min-w-0 leading-tight">
            <span className="block font-extrabold text-sm sm:text-base truncate">
              {settings.shop_name}
            </span>
            <span className="block text-[10px] uppercase tracking-wider text-orange font-bold leading-none mt-0.5">
              Admin Panel
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href="/"
            aria-label="View storefront"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/90 hover:bg-white/20 transition-colors"
          >
            <ExternalLink className="h-4 w-4 text-orange" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            aria-label={sidebarOpen ? "Close admin menu" : "Open admin menu"}
            aria-expanded={sidebarOpen}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
              sidebarOpen
                ? "bg-orange text-white"
                : "bg-white/10 text-white hover:bg-orange"
            }`}
          >
            {sidebarOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      <div
        onClick={() => setSidebarOpen(false)}
        aria-hidden={!sidebarOpen}
        className={`lg:hidden fixed inset-0 z-40 bg-navy-dark/60 backdrop-blur-[1px] transition-opacity duration-300 ${
          sidebarOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Sidebar (Slide-in drawer on mobile, static sidebar on desktop) */}
      <aside
        aria-label="Admin Sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-navy text-white flex flex-col justify-between border-r border-white/10 shadow-2xl lg:shadow-none transition-transform duration-300 ease-out lg:static lg:translate-x-0 lg:w-64 lg:shrink-0 overflow-y-auto ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-4 sm:p-5 space-y-6 lg:space-y-8">
          {/* Mobile Drawer Brand Header */}
          <div className="flex lg:hidden items-center justify-between pb-3 border-b border-white/10">
            <div className="leading-tight min-w-0">
              <span className="block text-sm font-extrabold truncate">
                {settings.shop_name}
              </span>
              <span className="block text-[10px] uppercase tracking-wider text-orange font-semibold">
                Admin Navigation
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-orange transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <Link href="/admin" className="hidden lg:flex items-center gap-3">
            {settings.shop_logo_url ? (
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-white p-0.5 shadow-md">
                <SafeImage
                  src={settings.shop_logo_url}
                  alt={settings.shop_name}
                  fill
                  sizes="40px"
                  className="object-contain"
                />
              </span>
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange text-white shadow-md">
                <Wrench className="h-5 w-5" />
              </span>
            )}
            <div className="leading-tight">
              <span className="block text-base font-extrabold">
                {settings.shop_name}
              </span>
              <span className="block text-[11px] uppercase tracking-wider text-orange font-semibold">
                Admin Panel
              </span>
            </div>
          </Link>

          <nav aria-label="Admin Navigation" className="space-y-1.5">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-orange text-white shadow-sm"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 sm:p-5 border-t border-white/10 space-y-3">
          {adminProfile && (
            <div className="rounded-xl bg-white/5 px-3.5 py-2.5 text-xs">
              <div className="font-bold text-white truncate">
                {adminProfile.full_name || "Store Admin"}
              </div>
              <div className="text-white/60 truncate">{adminProfile.email}</div>
            </div>
          )}

          <Link
            href="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <span>View Storefront</span>
            <ExternalLink className="h-3.5 w-3.5 text-orange" />
          </Link>

          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/90 hover:bg-red-500/20 hover:border-red-400/40 transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-3 sm:p-6 lg:p-10">{children}</div>
    </div>
  );
}
