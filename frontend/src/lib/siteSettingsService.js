import { createSupabasePublicClient } from "./supabase/server";
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from "./siteSettingsHelpers";

export * from "./siteSettingsHelpers";

export async function getSiteSettings() {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return { settings: { ...DEFAULT_SITE_SETTINGS }, source: "default" };
  }

  const { data, error } = await supabase
    .from("site_settings")
    .select(
      "shop_name, shop_logo_url, primary_mobile, whatsapp_number, shop_address, email_address, opening_hours, google_maps_url, instagram_url, facebook_url, updated_at"
    )
    .eq("id", true)
    .maybeSingle();

  if (error || !data) {
    return {
      settings: { ...DEFAULT_SITE_SETTINGS },
      source: "fallback",
      error: error?.message,
    };
  }

  return {
    settings: normalizeSiteSettings(data),
    source: "supabase",
  };
}
