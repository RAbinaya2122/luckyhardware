"use client";

import { useState } from "react";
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
      <header className="lg:hidden sticky top-0 z-30 bg-navy text-white px-4 h-16 flex items-center justify-between border-b border-white/10">
        <Link href="/admin" className="flex items-center gap-2.5">
          {settings.shop_logo_url ? (
            <span className="relative h-9 w-9 overflow-hidden rounded-xl bg-white p-0.5">
              <SafeImage
                src={settings.shop_logo_url}
                alt={settings.shop_name}
                fill
                sizes="36px"
                className="object-contain"
              />
            </span>
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange text-white">
              <Wrench className="h-5 w-5" />
            </span>
          )}
          <span className="font-extrabold text-base">{settings.shop_name} Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen((s) => !s)}
          aria-label="Toggle admin menu"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white cursor-pointer"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "block" : "hidden"
        } lg:block lg:w-64 lg:shrink-0 bg-navy text-white flex flex-col justify-between border-r border-white/10`}
      >
        <div className="p-5 space-y-8">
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
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-white/10 space-y-3">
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
      <div className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10">{children}</div>
    </div>
  );
}
