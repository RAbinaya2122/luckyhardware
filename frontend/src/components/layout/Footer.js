"use client";

import Link from "next/link";
import {
  MapPin,
  Phone,
  Wrench,
  Mail,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import { NAV_LINKS } from "@/lib/constants";
import { SAMPLE_CATEGORIES } from "@/data/catalog";
import {
  formatTelHref,
  formatWhatsAppHref,
  isSafeHttpUrl,
  parseOpeningHours,
} from "@/lib/siteSettingsHelpers";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import SafeImage from "@/components/ui/SafeImage";
import { FacebookIcon, InstagramIcon } from "@/components/ui/SocialIcons";

export default function Footer({ categories = SAMPLE_CATEGORIES }) {
  const { settings } = useSiteSettings();
  const displayCategories =
    categories && categories.length > 0
      ? categories.filter((c) => !c.parent_id)
      : SAMPLE_CATEGORIES;

  const phoneHref = formatTelHref(settings.primary_mobile);
  const whatsappHref = formatWhatsAppHref(settings.whatsapp_number);
  const hasMaps = isSafeHttpUrl(settings.google_maps_url);
  const hasInstagram = isSafeHttpUrl(settings.instagram_url);
  const hasFacebook = isSafeHttpUrl(settings.facebook_url);
  const hoursList = parseOpeningHours(settings.opening_hours);

  return (
    <footer className="bg-navy text-white border-t border-white/10 mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Summary */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              {settings.shop_logo_url ? (
                <span className="relative h-9 w-9 overflow-hidden rounded-xl bg-white p-0.5 shrink-0">
                  <SafeImage
                    src={settings.shop_logo_url}
                    alt={`${settings.shop_name} logo`}
                    fill
                    sizes="36px"
                    className="object-contain"
                  />
                </span>
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange text-white shrink-0">
                  <Wrench className="h-5 w-5" />
                </span>
              )}
              <span className="text-lg font-extrabold tracking-tight">
                {settings.shop_name}
              </span>
            </Link>
            <p className="text-sm text-white/75 leading-relaxed">
              Your trusted hardware destination for genuine power tools,
              plumbing fittings, electrical cables, paints, and building
              supplies.
            </p>

            {(hasInstagram || hasFacebook) && (
              <div className="flex items-center gap-2.5 pt-1">
                {hasInstagram && (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-orange transition-colors"
                  >
                    <InstagramIcon className="h-4 w-4" />
                  </a>
                )}
                {hasFacebook && (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-orange transition-colors"
                  >
                    <FacebookIcon className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-orange mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="hover:text-orange transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/cart"
                  className="hover:text-orange transition-colors"
                >
                  My Order Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Top Categories */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-orange mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              {displayCategories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/products?category=${cat.slug}`}
                    className="hover:text-orange transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Shop Address & Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-orange mb-4">
              Visit Our Shop
            </h3>
            <div className="space-y-3 text-sm text-white/80">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-orange shrink-0 mt-1" />
                <div>
                  <div className="font-semibold text-white">
                    {settings.shop_name}
                  </div>
                  <div className="whitespace-pre-line">
                    {settings.shop_address}
                  </div>
                  {hasMaps && (
                    <a
                      href={settings.google_maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-orange hover:underline"
                    >
                      <span>View on Google Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-orange shrink-0" />
                <a
                  href={phoneHref}
                  className="font-semibold text-white hover:text-orange transition-colors"
                >
                  {settings.primary_mobile}
                </a>
              </div>

              {whatsappHref && (
                <div className="flex items-center gap-3">
                  <MessageCircle className="h-4 w-4 text-orange shrink-0" />
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-white hover:text-orange transition-colors"
                  >
                    WhatsApp: {settings.whatsapp_number}
                  </a>
                </div>
              )}

              {settings.email_address && (
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-orange shrink-0" />
                  <a
                    href={`mailto:${settings.email_address}`}
                    className="text-white/85 hover:text-orange transition-colors break-all"
                  >
                    {settings.email_address}
                  </a>
                </div>
              )}

              {hoursList.length > 0 && (
                <div className="pt-2 border-t border-white/10 text-xs text-white/70 space-y-1">
                  {hoursList.map((item, idx) => (
                    <div key={idx}>
                      {item.time ? `${item.label}: ${item.time}` : item.label}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>
            © {new Date().getFullYear()} {settings.shop_name}. All rights
            reserved.
          </p>
          <p>{settings.shop_address}</p>
        </div>
      </div>
    </footer>
  );
}
