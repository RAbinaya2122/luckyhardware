import { SHOP_INFO } from "./constants";

export const DEFAULT_SITE_SETTINGS = {
  shop_name: SHOP_INFO.name,
  shop_logo_url: "",
  primary_mobile: SHOP_INFO.phone,
  whatsapp_number: SHOP_INFO.phone,
  shop_address: SHOP_INFO.fullAddress,
  email_address: "",
  opening_hours:
    "Monday – Saturday: 8:30 AM – 8:30 PM\nSunday: 9:00 AM – 2:00 PM",
  google_maps_url: "",
  instagram_url: "",
  facebook_url: "",
  updated_at: null,
};

export function normalizeSiteSettings(row) {
  if (!row || typeof row !== "object") {
    return { ...DEFAULT_SITE_SETTINGS };
  }

  return {
    shop_name:
      typeof row.shop_name === "string" && row.shop_name.trim()
        ? row.shop_name.trim()
        : DEFAULT_SITE_SETTINGS.shop_name,
    shop_logo_url:
      typeof row.shop_logo_url === "string" ? row.shop_logo_url.trim() : "",
    primary_mobile:
      typeof row.primary_mobile === "string" && row.primary_mobile.trim()
        ? row.primary_mobile.trim()
        : DEFAULT_SITE_SETTINGS.primary_mobile,
    whatsapp_number:
      typeof row.whatsapp_number === "string"
        ? row.whatsapp_number.trim()
        : "",
    shop_address:
      typeof row.shop_address === "string" && row.shop_address.trim()
        ? row.shop_address.trim()
        : DEFAULT_SITE_SETTINGS.shop_address,
    email_address:
      typeof row.email_address === "string" ? row.email_address.trim() : "",
    opening_hours:
      typeof row.opening_hours === "string"
        ? row.opening_hours.trim()
        : DEFAULT_SITE_SETTINGS.opening_hours,
    google_maps_url:
      typeof row.google_maps_url === "string" ? row.google_maps_url.trim() : "",
    instagram_url:
      typeof row.instagram_url === "string" ? row.instagram_url.trim() : "",
    facebook_url:
      typeof row.facebook_url === "string" ? row.facebook_url.trim() : "",
    updated_at: row.updated_at || null,
  };
}

export function formatTelHref(mobile) {
  const cleaned = String(mobile || "").replace(/[^\d+]/g, "");
  if (!cleaned) return SHOP_INFO.phoneHref;
  if (cleaned.startsWith("+")) return `tel:${cleaned}`;
  if (cleaned.length === 10) return `tel:+91${cleaned}`;
  return `tel:+${cleaned}`;
}

export function formatWhatsAppHref(number, text = "") {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits) return "";
  const full = digits.length === 10 ? `91${digits}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${full}${query}`;
}

export function isSafeHttpUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function parseOpeningHours(hoursText) {
  const lines = String(hoursText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line) => {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0 && colonIdx < line.length - 1) {
      return {
        label: line.slice(0, colonIdx).trim(),
        time: line.slice(colonIdx + 1).trim(),
      };
    }
    return { label: line, time: "" };
  });
}
