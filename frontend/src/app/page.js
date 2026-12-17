import HeroBanner from "@/components/home/HeroBanner";
import CategoriesSection from "@/components/home/CategoriesSection";
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection";
import PromoBanner from "@/components/home/PromoBanner";
import AboutSection from "@/components/home/AboutSection";
import ContactSection from "@/components/home/ContactSection";
import { getCategories, getProducts } from "@/lib/catalogService";
import { getSiteSettings } from "@/lib/siteSettingsService";
import { FALLBACK_IMAGE_DATA_URI } from "@/lib/storageHelpers";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ categories }, { products }, { settings }] = await Promise.all([
    getCategories(),
    getProducts(),
    getSiteSettings(),
  ]);

  // Fill any category missing an explicit image_url using a live product photo in that category
  const firstProductImgByCat = new Map();
  for (const prod of products) {
    const img = prod.images?.[0];
    if (
      prod.category_slug &&
      img &&
      img !== FALLBACK_IMAGE_DATA_URI &&
      !firstProductImgByCat.has(prod.category_slug)
    ) {
      firstProductImgByCat.set(prod.category_slug, img);
    }
  }

  const enrichedCategories = categories.map((cat) =>
    cat.image && cat.image !== FALLBACK_IMAGE_DATA_URI
      ? cat
      : {
          ...cat,
          image: firstProductImgByCat.get(cat.slug) || cat.image,
        }
  );

  const featuredProducts = products.filter((p) => p.is_featured).slice(0, 8);

  return (
    <>
      <HeroBanner settings={settings} />
      <CategoriesSection
        categories={enrichedCategories}
        shopName={settings.shop_name}
      />
      <FeaturedProductsSection products={featuredProducts} />
      <PromoBanner settings={settings} />
      <AboutSection settings={settings} />
      <ContactSection settings={settings} />
    </>
  );
}
