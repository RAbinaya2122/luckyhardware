import { NextResponse, after } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
import { invalidateSettingsCache } from "@/lib/cacheInvalidation";
import {
  DEFAULT_SITE_SETTINGS,
  isSafeHttpUrl,
  normalizeSiteSettings,
} from "@/lib/siteSettingsService";
import { cleanupUnusedStorageImages } from "@/lib/storageServerCleanup";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(request) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await admin.supabase
    .from("site_settings")
    .select(
      "shop_name, shop_logo_url, primary_mobile, whatsapp_number, shop_address, email_address, opening_hours, google_maps_url, instagram_url, facebook_url, updated_at"
    )
    .eq("id", true)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    settings: data ? normalizeSiteSettings(data) : DEFAULT_SITE_SETTINGS,
  });
}

export async function PATCH(request) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    const shopName = String(body?.shop_name ?? "").trim();
    const shopLogoUrl = String(body?.shop_logo_url ?? "").trim();
    const primaryMobile = String(body?.primary_mobile ?? "").trim();
    const whatsappNumber = String(body?.whatsapp_number ?? "").trim();
    const shopAddress = String(body?.shop_address ?? "").trim();
    const emailAddress = String(body?.email_address ?? "").trim();
    const openingHours = String(body?.opening_hours ?? "").trim();
    const googleMapsUrl = String(body?.google_maps_url ?? "").trim();
    const instagramUrl = String(body?.instagram_url ?? "").trim();
    const facebookUrl = String(body?.facebook_url ?? "").trim();

    if (shopName.length < 2) {
      return NextResponse.json(
        { error: "Shop name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const mobileDigits = primaryMobile.replace(/\D/g, "");
    if (mobileDigits.length < 10 || mobileDigits.length > 15) {
      return NextResponse.json(
        { error: "Primary mobile number must contain 10 to 15 digits." },
        { status: 400 }
      );
    }

    if (whatsappNumber) {
      const waDigits = whatsappNumber.replace(/\D/g, "");
      if (waDigits.length < 10 || waDigits.length > 15) {
        return NextResponse.json(
          { error: "WhatsApp number must contain 10 to 15 digits." },
          { status: 400 }
        );
      }
    }

    if (shopAddress.length < 5) {
      return NextResponse.json(
        { error: "Shop address is required." },
        { status: 400 }
      );
    }

    if (emailAddress && !EMAIL_REGEX.test(emailAddress)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const urlChecks = [
      ["Google Maps URL", googleMapsUrl],
      ["Instagram URL", instagramUrl],
      ["Facebook URL", facebookUrl],
      ["Shop Logo URL", shopLogoUrl],
    ];
    for (const [label, val] of urlChecks) {
      if (val && !isSafeHttpUrl(val)) {
        return NextResponse.json(
          { error: `${label} must be a valid http:// or https:// URL.` },
          { status: 400 }
        );
      }
    }

    const { data: existing } = await admin.supabase
      .from("site_settings")
      .select("shop_logo_url")
      .eq("id", true)
      .maybeSingle();

    const payload = {
      id: true,
      shop_name: shopName,
      shop_logo_url: shopLogoUrl,
      primary_mobile: primaryMobile,
      whatsapp_number: whatsappNumber,
      shop_address: shopAddress,
      email_address: emailAddress,
      opening_hours: openingHours,
      google_maps_url: googleMapsUrl,
      instagram_url: instagramUrl,
      facebook_url: facebookUrl,
    };

    const { data: saved, error } = await admin.supabase
      .from("site_settings")
      .upsert(payload, { onConflict: "id" })
      .select(
        "shop_name, shop_logo_url, primary_mobile, whatsapp_number, shop_address, email_address, opening_hours, google_maps_url, instagram_url, facebook_url, updated_at"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const oldLogo = existing?.shop_logo_url;
    if (oldLogo && oldLogo !== shopLogoUrl) {
      after(async () => {
        try {
          await cleanupUnusedStorageImages(admin.supabase, [oldLogo]);
        } catch {
          // Best-effort storage cleanup
        }
      });
    }

    invalidateSettingsCache();

    return NextResponse.json({ settings: normalizeSiteSettings(saved) });
  } catch {
    return NextResponse.json(
      { error: "Failed to save shop settings." },
      { status: 500 }
    );
  }
}
