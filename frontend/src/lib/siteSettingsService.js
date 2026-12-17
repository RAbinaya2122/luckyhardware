import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "./supabase/server";
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from "./siteSettingsHelpers";

export * from "./siteSettingsHelpers";

const fetchSiteSettingsFromDb = unstable_cache(
  async () => {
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
  },
  ["site-settings-v1"],
  {
    tags: ["site-settings"],
    revalidate: 300,
  }
);

export const getSiteSettings = cache(async () => {
  return fetchSiteSettingsFromDb();
});
