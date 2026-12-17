import Link from "next/link";
import {
  Wrench,
  Zap,
  Droplets,
  Paintbrush,
  ShieldCheck,
  Package,
  Hammer,
  Cylinder,
  Layers,
  ArrowRight,
} from "lucide-react";
import { SAMPLE_CATEGORIES } from "@/data/catalog";
import Reveal from "@/components/ui/Reveal";
import SafeImage from "@/components/ui/SafeImage";

const CATEGORY_ICONS = {
  Drill: Hammer,
  Wrench: Wrench,
  Zap: Zap,
  Droplets: Droplets,
  Paintbrush: Paintbrush,
  Cylinder: Cylinder,
  Bricks: Layers,
  ShieldCheck: ShieldCheck,
  Package: Package,
};

export default function CategoriesSection({
  categories = SAMPLE_CATEGORIES,
  shopName = "Lucky Hardwares",
}) {
  const mainCategories = categories.filter((c) => !c.parent_id);

  return (
    <section id="categories" className="py-12 sm:py-18 bg-offwhite">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-orange mb-2">
                Explore Our Range
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-navy tracking-tight">
                Shop by Hardware Category
              </h2>
              <p className="mt-2 text-sm sm:text-base text-navy/70 max-w-2xl">
                Find the right tools and materials quickly across all{" "}
                {mainCategories.length} hardware departments stocked at{" "}
                {shopName}.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-white border border-navy/15 px-4 py-2.5 text-sm font-bold text-navy hover:bg-orange hover:text-white hover:border-orange transition-colors shrink-0 self-start sm:self-auto shadow-xs"
            >
              <span>View Full Catalogue</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {mainCategories.map((cat, idx) => {
            const Icon = CATEGORY_ICONS[cat.icon] || Package;
            return (
              <Reveal
                key={cat.id}
                delay={Math.min(idx * 40, 240)}
                className="h-full min-w-0"
              >
                <Link
                  href={`/products?category=${cat.slug}`}
                  className="group flex h-full flex-col rounded-2xl bg-white border border-navy/10 shadow-sm hover:shadow-xl hover:border-orange/60 hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                >
                  <div className="relative h-24 sm:h-auto sm:aspect-[16/10] w-full overflow-hidden bg-offwhite">
                    <SafeImage
                      src={cat.image}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-dark/35 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
                    <span className="absolute bottom-2 left-2 sm:bottom-2.5 sm:left-2.5 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-white/95 text-orange shadow-sm group-hover:bg-orange group-hover:text-white transition-colors">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-2.5 sm:p-4">
                    <h3 className="text-xs sm:text-base font-bold text-navy group-hover:text-orange transition-colors line-clamp-2 leading-snug">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="hidden sm:line-clamp-2 mt-1 text-xs text-navy/65">
                        {cat.description}
                      </p>
                    )}
                    <div className="mt-auto pt-2 flex items-center justify-between text-[11px] sm:text-xs font-bold text-orange">
                      <span>Browse</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
