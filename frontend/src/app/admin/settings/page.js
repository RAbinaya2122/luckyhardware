import { requireAdmin } from "@/lib/adminAuth";
import AdminShell from "@/components/admin/AdminShell";
import AdminSettingsClient from "@/components/admin/AdminSettingsClient";
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from "@/lib/siteSettingsService";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { supabase, profile } = await requireAdmin();

  const { data } = await supabase
    .from("site_settings")
    .select(
      "shop_name, shop_logo_url, primary_mobile, whatsapp_number, shop_address, email_address, opening_hours, google_maps_url, instagram_url, facebook_url, updated_at"
    )
    .eq("id", true)
    .maybeSingle();

  const initialSettings = data
    ? normalizeSiteSettings(data)
    : DEFAULT_SITE_SETTINGS;

  return (
    <AdminShell adminProfile={profile}>
      <AdminSettingsClient initialSettings={initialSettings} />
    </AdminShell>
  );
}
