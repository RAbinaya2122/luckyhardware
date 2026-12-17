import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ShieldCheck,
  Tag,
  Truck,
  Headset,
} from "lucide-react";
import { DEFAULT_SITE_SETTINGS } from "@/lib/siteSettingsService";
import SafeImage from "@/components/ui/SafeImage";

const TRUST_BADGES = [
  { label: "Trusted Quality", icon: ShieldCheck },
  { label: "Best Prices", icon: Tag },
  { label: "Fast Delivery", icon: Truck },
  { label: "Customer Support", icon: Headset },
];

export default function HeroBanner({ settings = DEFAULT_SITE_SETTINGS }) {
  const nameParts = (settings.shop_name || "Lucky Hardwares").trim().split(/\s+/);
  const firstWord = nameParts[0] || "Lucky";
  const restWords = nameParts.slice(1).join(" ");

  return (
    <section className="relative overflow-hidden bg-navy text-white">
      {/* Desktop Full-Bleed Showroom Backdrop */}
      <div className="hidden lg:block absolute inset-0">
        <Image
          src="/images/hero-showroom.webp"
          alt={`${settings.shop_name} hardware showroom with power tools, paints, PVC pipes, plumbing, electricals, and safety gear`}
          fill
          priority
          sizes="100vw"
          className="object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/92 lg:via-navy/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy-dark/55 to-transparent" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Side: Brand, Headline, CTA & Trust Indicators */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6 animate-[fadeIn_0.5s_ease-out]">
            {/* Logo & Tagline Lockup */}
            <div className="inline-flex items-center gap-3.5">
              {settings.shop_logo_url ? (
                <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl bg-white p-1 shadow-lg ring-2 ring-orange/40">
                  <SafeImage
                    src={settings.shop_logo_url}
                    alt={`${settings.shop_name} logo`}
                    fill
                    sizes="56px"
                    className="object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-orange/15 border border-orange/40 text-orange shadow-lg">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-7 w-7"
                    aria-hidden="true"
                  >
                    <path d="M3 10.5L12 3l9 7.5" />
                    <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
                    <rect x="9.5" y="12.5" width="5" height="5" rx="0.5" />
                  </svg>
                </div>
              )}

              <div>
                <div className="text-xl sm:text-2xl font-extrabold tracking-tight leading-none">
                  <span className="text-white">{firstWord}</span>
                  {restWords ? (
                    <span className="text-orange"> {restWords}</span>
                  ) : null}
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="h-px w-6 bg-orange" />
                  <span className="text-xs sm:text-sm font-medium text-white/90 tracking-wide">
                    Build Better. Live Better.
                  </span>
                </div>
              </div>
            </div>

            {/* Main Heading */}
            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.1]">
              Your One-Stop{" "}
              <span className="text-orange">Hardware</span> Partner
            </h1>

            {/* Supporting Copy */}
            <p className="max-w-lg text-base sm:text-xl text-white/85 font-medium leading-relaxed">
              Premium Quality Products for Your Home &amp; Business
            </p>

            {/* Primary CTA */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/products"
                className="inline-flex items-center gap-2.5 rounded-full bg-orange px-7 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-orange/30 hover:bg-orange-hover hover:-translate-y-0.5 transition-all duration-200"
              >
                <span>Shop Now</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/#categories"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-6 py-3.5 text-sm sm:text-base font-semibold text-white hover:bg-white/20 transition-all duration-200"
              >
                <span>Explore Categories</span>
              </Link>
            </div>

            {/* Four Trust Indicators */}
            <div className="pt-5 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-0 sm:divide-x sm:divide-white/15">
              {TRUST_BADGES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 ${
                      idx > 0 ? "sm:pl-3" : ""
                    } ${idx < TRUST_BADGES.length - 1 ? "sm:pr-2.5" : ""}`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-orange">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-[11px] xl:text-xs font-semibold text-white/90 leading-tight">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile / Tablet Showroom Composition Card (desktop shows full-bleed right scene) */}
          <div className="lg:hidden">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 shadow-2xl bg-navy-dark">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/images/hero-showroom.webp"
                  alt={`${settings.shop_name} hardware showroom display`}
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover object-right"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-dark/60 via-transparent to-transparent" />
              </div>
              <div className="px-4 py-2.5 bg-navy-dark/95 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white/85 truncate">
                  Tools · Paints · PVC Pipes · Plumbing · Electricals · Safety
                </span>
                <span className="shrink-0 font-bold text-orange">In Stock</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
