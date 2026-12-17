import {
  MapPin,
  Phone,
  Clock,
  Store,
  MessageCircle,
  Mail,
  ExternalLink,
} from "lucide-react";
import {
  DEFAULT_SITE_SETTINGS,
  formatTelHref,
  formatWhatsAppHref,
  isSafeHttpUrl,
  parseOpeningHours,
} from "@/lib/siteSettingsHelpers";
import Reveal from "@/components/ui/Reveal";
import { FacebookIcon, InstagramIcon } from "@/components/ui/SocialIcons";

export default function ContactSection({ settings = DEFAULT_SITE_SETTINGS }) {
  const phoneHref = formatTelHref(settings.primary_mobile);
  const whatsappHref = formatWhatsAppHref(settings.whatsapp_number);
  const hasMaps = isSafeHttpUrl(settings.google_maps_url);
  const hasInstagram = isSafeHttpUrl(settings.instagram_url);
  const hasFacebook = isSafeHttpUrl(settings.facebook_url);
  const hoursList = parseOpeningHours(settings.opening_hours);

  return (
    <section id="contact" className="py-16 sm:py-20 bg-offwhite">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-orange mb-2">
              Get In Touch
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-navy tracking-tight">
              Visit or Call {settings.shop_name}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-navy/70">
              Have a question about product sizing, stock availability, or bulk
              orders? Reach out directly or visit our store counter.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Address & Google Maps */}
          <Reveal delay={0}>
            <div className="h-full rounded-2xl bg-white p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-orange mb-4">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-navy">Shop Address</h3>
              <p className="mt-2 text-sm text-navy/75 leading-relaxed whitespace-pre-line flex-1">
                <strong className="text-navy block">
                  {settings.shop_name}
                </strong>
                {settings.shop_address}
              </p>

              {hasMaps && (
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-orange hover:underline"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </Reveal>

          {/* Card 2: Phone, WhatsApp, Email */}
          <Reveal delay={80}>
            <div className="h-full rounded-2xl bg-white p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange text-white mb-4">
                <Phone className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-navy">Contact &amp; Support</h3>
              <p className="mt-2 text-sm text-navy/75 leading-relaxed">
                Call or message us directly for hardware inquiries or order
                follow-ups:
              </p>

              <div className="mt-3 space-y-2.5">
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2 text-xl font-extrabold text-navy hover:text-orange transition-colors"
                >
                  <span>{settings.primary_mobile}</span>
                </a>

                {whatsappHref && (
                  <div>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-600 hover:text-white transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>WhatsApp: {settings.whatsapp_number}</span>
                    </a>
                  </div>
                )}

                {settings.email_address && (
                  <div className="pt-1">
                    <a
                      href={`mailto:${settings.email_address}`}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-navy/80 hover:text-orange transition-colors break-all"
                    >
                      <Mail className="h-4 w-4 text-orange shrink-0" />
                      <span>{settings.email_address}</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </Reveal>

          {/* Card 3: Opening Hours & Socials */}
          <Reveal delay={160}>
            <div className="h-full rounded-2xl bg-white p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-orange mb-4">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-navy">Store Hours</h3>
              <div className="mt-2 text-sm text-navy/75 space-y-1.5 flex-1">
                {hoursList.length > 0 ? (
                  hoursList.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2"
                    >
                      <span>{item.label}</span>
                      {item.time && (
                        <span className="font-semibold text-navy text-right">
                          {item.time}
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-navy/65">Open daily during store hours.</p>
                )}

                <div className="pt-2 flex items-center gap-1.5 text-xs text-orange font-semibold">
                  <Store className="h-3.5 w-3.5" />
                  <span>Walk-in &amp; Online Order Pickup Available</span>
                </div>
              </div>

              {(hasInstagram || hasFacebook) && (
                <div className="mt-4 pt-3 border-t border-navy/10 flex flex-wrap items-center gap-2">
                  {hasInstagram && (
                    <a
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-offwhite px-3 py-1.5 text-xs font-bold text-navy hover:bg-orange hover:text-white hover:border-orange transition-colors"
                    >
                      <InstagramIcon className="h-3.5 w-3.5" />
                      <span>Instagram</span>
                    </a>
                  )}
                  {hasFacebook && (
                    <a
                      href={settings.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-offwhite px-3 py-1.5 text-xs font-bold text-navy hover:bg-navy hover:text-white transition-colors"
                    >
                      <FacebookIcon className="h-3.5 w-3.5" />
                      <span>Facebook</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
