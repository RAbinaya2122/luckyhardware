import HeroBanner from "@/components/home/HeroBanner";
import CategoriesSection from "@/components/home/CategoriesSection";
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection";
import PromoBanner from "@/components/home/PromoBanner";
import AboutSection from "@/components/home/AboutSection";
import ContactSection from "@/components/home/ContactSection";
import { getHomeCatalogData } from "@/lib/catalogService";
import { getSiteSettings } from "@/lib/siteSettingsService";

export const revalidate = 300;

export default async function Home() {
  const [{ categories, featuredProducts }, { settings }] = await Promise.all([
    getHomeCatalogData(),
    getSiteSettings(),
  ]);

  return (
    <>
      <HeroBanner settings={settings} />
      <CategoriesSection
        categories={categories}
        shopName={settings.shop_name}
      />
      <FeaturedProductsSection products={featuredProducts} />
      <PromoBanner settings={settings} />
      <AboutSection settings={settings} />
      <ContactSection settings={settings} />
    </>
  );
}
