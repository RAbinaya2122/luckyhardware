import Image from "next/image";
import { ShieldCheck, Tag, Layers, Headset } from "lucide-react";
import { DEFAULT_SITE_SETTINGS } from "@/lib/siteSettingsService";
import Reveal from "@/components/ui/Reveal";

const BENEFITS = [
  {
    title: "Quality Products",
    description: "Genuine power tools, ISI-grade fittings, and durable building materials.",
    icon: ShieldCheck,
  },
  {
    title: "Affordable Prices",
    description: "Transparent retail and contractor rates with great everyday value.",
    icon: Tag,
  },
  {
    title: "Wide Product Collection",
    description: "Everything from drills and cables to paints, pipes, and safety gear.",
    icon: Layers,
  },
  {
    title: "Trusted Customer Support",
    description: "Friendly guidance for homeowners, tradespeople, and bulk site orders.",
    icon: Headset,
  },
];

export default function AboutSection({ settings = DEFAULT_SITE_SETTINGS }) {
  return (
    <section id="about" className="py-14 sm:py-20 bg-white border-y border-navy/10">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Image */}
          <Reveal className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden border border-navy/10 shadow-lg bg-offwhite">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src="/images/about-shop.webp"
                  alt={`Inside ${settings.shop_name} store and workshop`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 rounded-2xl bg-navy/95 backdrop-blur-sm text-white p-3.5 sm:p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-orange">
                  {settings.shop_name} Counter
                </div>
                <div className="text-xs sm:text-sm font-semibold text-white/95 mt-0.5 truncate">
                  {settings.shop_address}
                </div>
              </div>
            </div>
          </Reveal>

          {/* Why Choose Lucky Hardwares — Four Benefits */}
          <Reveal className="lg:col-span-7" delay={80}>
            <div className="space-y-5">
              <div>
                <span className="inline-block text-xs font-bold uppercase tracking-widest text-orange mb-2">
                  The Lucky Hardwares Advantage
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-navy tracking-tight">
                  Why Choose {settings.shop_name}?
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-navy/75 leading-relaxed">
                  Serving homeowners, carpenters, plumbers, electricians, and
                  contractors from <strong>{settings.shop_address}</strong> with
                  reliable stock and straightforward service.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-1">
                {BENEFITS.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <div
                      key={benefit.title}
                      className="group rounded-2xl bg-offwhite p-4 sm:p-5 border border-navy/10 hover:border-orange/50 hover:bg-white hover:shadow-md transition-all duration-200"
                    >
                      <div className="flex items-start gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-orange group-hover:bg-orange group-hover:text-white transition-colors">
                          <Icon className="h-5 w-5" />
                        </span>
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-navy">
                            {benefit.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-navy/70 mt-1 leading-relaxed">
                            {benefit.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
