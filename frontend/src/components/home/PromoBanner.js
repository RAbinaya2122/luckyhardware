import Link from "next/link";
import Image from "next/image";
import { Phone, ArrowRight, CheckCircle2 } from "lucide-react";
import {
  DEFAULT_SITE_SETTINGS,
  formatTelHref,
} from "@/lib/siteSettingsService";
import Reveal from "@/components/ui/Reveal";

export default function PromoBanner({ settings = DEFAULT_SITE_SETTINGS }) {
  const phoneHref = formatTelHref(settings.primary_mobile);
  return (
    <section className="py-12 sm:py-16 bg-offwhite">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-navy text-white shadow-xl border border-navy/10">
            {/* Desktop Background Visual */}
            <div className="hidden lg:block absolute inset-0">
              <Image
                src="/images/promo-hardware.webp"
                alt={`Hardware tools, copper wire, valves, and paints at ${settings.shop_name}`}
                fill
                sizes="100vw"
                className="object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/95 lg:via-navy/75 to-transparent" />
            </div>

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center px-5 py-8 sm:px-10 sm:py-12 lg:py-14">
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-orange/20 border border-orange/40 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-orange">
                  Homeowners, Electricians &amp; Contractors
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Everything You Need to{" "}
                  <span className="text-orange">Build Better</span>
                </h2>
                <p className="text-sm sm:text-base text-white/85 max-w-xl leading-relaxed">
                  From power tools and plumbing valves to electrical wiring and
                  weatherproof paints — add everything to your cart and order
                  directly with zero hassle.
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs sm:text-sm text-white/85">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-orange shrink-0" />
                    Transparent Shop Pricing
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-orange shrink-0" />
                    No Account Needed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-orange shrink-0" />
                    Direct Local Support
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/products"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-orange px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange/25 hover:bg-orange-hover hover:-translate-y-0.5 transition-all"
                  >
                    <span>Shop Now</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href={phoneHref}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-white/10 border border-white/20 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                  >
                    <Phone className="h-4 w-4 text-orange" />
                    <span>Call {settings.primary_mobile}</span>
                  </a>
                </div>
              </div>

              {/* Mobile & Tablet Promo Hardware Visual */}
              <div className="lg:hidden">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/15 bg-navy-dark shadow-lg">
                  <Image
                    src="/images/promo-hardware.webp"
                    alt={`Hardware essentials at ${settings.shop_name}`}
                    fill
                    sizes="100vw"
                    className="object-cover object-right"
                  />
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
