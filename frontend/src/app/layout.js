import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { SiteSettingsProvider } from "@/context/SiteSettingsContext";
import StorefrontChrome from "@/components/layout/StorefrontChrome";
import { getCategories } from "@/lib/catalogService";
import { getSiteSettings } from "@/lib/siteSettingsService";

export const dynamic = "force-dynamic";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata() {
  const { settings } = await getSiteSettings();
  return {
    title: `${settings.shop_name} | Quality Tools, Building Materials & Hardware Store`,
    description: `${settings.shop_name} at ${settings.shop_address}. Browse power tools, hand tools, electricals, plumbing materials, paints, pipes, and building supplies.`,
  };
}

export default async function RootLayout({ children }) {
  const [{ settings }, { categories }] = await Promise.all([
    getSiteSettings(),
    getCategories(),
  ]);

  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-offwhite text-navy">
        <SiteSettingsProvider initialSettings={settings}>
          <CartProvider>
            <StorefrontChrome categories={categories}>{children}</StorefrontChrome>
          </CartProvider>
        </SiteSettingsProvider>
      </body>
    </html>
  );
}
