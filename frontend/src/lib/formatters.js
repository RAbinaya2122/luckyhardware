import { SHOP_INFO } from "./constants";

export function formatPrice(amount) {
  const numeric = Number(amount) || 0;
  return `${SHOP_INFO.currencySymbol}${numeric.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function formatDateTime(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
  } catch {
    return "";
  }
}
