"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Store,
  Upload,
  Trash2,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Phone,
  MessageCircle,
  Mail,
  MapPin,
  Clock,
  Globe,
  RefreshCw,
  Wrench,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { adminFetch, getFreshAccessToken } from "@/lib/adminFetch";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  PRODUCT_IMAGES_BUCKET,
  compressImageToWebP,
  extractStoragePathFromUrl,
  validateImageFile,
} from "@/lib/storageHelpers";

const emptySubscribe = () => () => {};

export default function AdminSettingsClient({ initialSettings }) {
  const router = useRouter();
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [form, setForm] = useState({
    shop_name: initialSettings?.shop_name || "Lucky Hardwares",
    shop_logo_url: initialSettings?.shop_logo_url || "",
    primary_mobile: initialSettings?.primary_mobile || "",
    whatsapp_number: initialSettings?.whatsapp_number || "",
    shop_address: initialSettings?.shop_address || "",
    email_address: initialSettings?.email_address || "",
    opening_hours: initialSettings?.opening_hours || "",
    google_maps_url: initialSettings?.google_maps_url || "",
    instagram_url: initialSettings?.instagram_url || "",
    facebook_url: initialSettings?.facebook_url || "",
  });

  const [unsavedLogoUrls, setUnsavedLogoUrls] = useState([]);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const cleanupTempLogo = async (urlToClean) => {
    if (!urlToClean || !unsavedLogoUrls.includes(urlToClean)) return;
    const supabase = createSupabaseBrowserClient();
    const path = extractStoragePathFromUrl(urlToClean);
    if (supabase && path) {
      await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
    }
    setUnsavedLogoUrls((prev) => prev.filter((u) => u !== urlToClean));
  };

  const handleLogoUpload = async (file) => {
    if (!file) return;
    setErrorMsg("");
    setSuccessMsg("");

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg("Supabase client is not configured.");
      return;
    }

    setUploadingLogo(true);
    try {
      await getFreshAccessToken();
      validateImageFile(file);
      const webpFile = await compressImageToWebP(file, {
        maxWidth: 512,
        maxHeight: 512,
        preserveTransparency: true,
        defaultBaseName: "shop-logo",
      });

      const filePath = `branding/shop-logo-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.webp`;

      const { error: uploadErr } = await supabase.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .upload(filePath, webpFile, {
          contentType: "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadErr) {
        throw new Error(uploadErr.message);
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(filePath);

      // Clean up any previous unsaved logo uploaded in this session
      if (form.shop_logo_url && unsavedLogoUrls.includes(form.shop_logo_url)) {
        await cleanupTempLogo(form.shop_logo_url);
      }

      setUnsavedLogoUrls((prev) => [...prev, publicUrl]);
      updateField("shop_logo_url", publicUrl);
      setSuccessMsg("Logo uploaded. Click Save Settings to apply it across the store.");
    } catch (err) {
      setErrorMsg(err?.message || "Failed to upload shop logo.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    if (form.shop_logo_url && unsavedLogoUrls.includes(form.shop_logo_url)) {
      await cleanupTempLogo(form.shop_logo_url);
    }
    updateField("shop_logo_url", "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSaving(true);

    try {
      const res = await adminFetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setErrorMsg(
            "Your admin session has expired. Please sign out and sign in again at /admin/login."
          );
          return;
        }
        setErrorMsg(data.error || "Failed to save shop settings.");
        return;
      }

      setForm({
        shop_name: data.settings.shop_name,
        shop_logo_url: data.settings.shop_logo_url,
        primary_mobile: data.settings.primary_mobile,
        whatsapp_number: data.settings.whatsapp_number,
        shop_address: data.settings.shop_address,
        email_address: data.settings.email_address,
        opening_hours: data.settings.opening_hours,
        google_maps_url: data.settings.google_maps_url,
        instagram_url: data.settings.instagram_url,
        facebook_url: data.settings.facebook_url,
      });
      setUnsavedLogoUrls([]);
      setSuccessMsg(
        "Shop settings saved! The customer storefront now reflects your latest details."
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving shop settings.");
    } finally {
      setSaving(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-navy/60 border border-navy/10">
        Loading shop settings...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-orange">
          Store Configuration
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">
          Shop Settings
        </h1>
        <p className="text-sm text-navy/65 mt-1">
          Update your store name, logo, phone numbers, address, hours, and social
          links. Changes appear immediately on the customer website.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Branding & Logo Card */}
        <div className="rounded-2xl bg-white border border-navy/10 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
            <Store className="h-5 w-5 text-orange" />
            <h2 className="text-lg font-extrabold text-navy">
              Store Identity &amp; Logo
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 flex flex-col items-center justify-center rounded-2xl border border-navy/15 bg-offwhite p-5 gap-3">
              <div className="relative h-20 w-20 rounded-2xl overflow-hidden bg-navy flex items-center justify-center border border-navy/10 shadow-sm">
                {form.shop_logo_url ? (
                  <SafeImage
                    src={form.shop_logo_url}
                    alt={`${form.shop_name} logo`}
                    fill
                    sizes="80px"
                    className="object-contain bg-white p-1"
                  />
                ) : (
                  <Wrench className="h-8 w-8 text-orange" />
                )}
              </div>
              <span className="text-[11px] font-semibold text-navy/60 text-center">
                {form.shop_logo_url
                  ? "Custom shop logo active"
                  : "Default icon active"}
              </span>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-bold text-white hover:bg-orange transition-colors cursor-pointer">
                  {uploadingLogo ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : form.shop_logo_url ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Replace Logo</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Logo</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    disabled={uploadingLogo}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleLogoUpload(f);
                      e.target.value = "";
                    }}
                    className="sr-only"
                  />
                </label>

                {form.shop_logo_url && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    disabled={uploadingLogo}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-navy/55 text-center">
                WebP, PNG, or JPG (auto-optimized under 512 KB)
              </p>
            </div>

            <div className="md:col-span-8 space-y-4">
              <div>
                <label
                  htmlFor="shop_name"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                >
                  Shop Name *
                </label>
                <input
                  id="shop_name"
                  type="text"
                  required
                  value={form.shop_name}
                  onChange={(e) => updateField("shop_name", e.target.value)}
                  placeholder="Lucky Hardwares"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>

              <div>
                <label
                  htmlFor="shop_address"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                >
                  Shop Address *
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-navy/40" />
                  <textarea
                    id="shop_address"
                    rows={2}
                    required
                    value={form.shop_address}
                    onChange={(e) => updateField("shop_address", e.target.value)}
                    placeholder="120 Railway Road, Aduthurai, Tamil Nadu – 612101."
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact & Hours Card */}
        <div className="rounded-2xl bg-white border border-navy/10 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
            <Phone className="h-5 w-5 text-orange" />
            <h2 className="text-lg font-extrabold text-navy">
              Contact Numbers &amp; Opening Hours
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="primary_mobile"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
              >
                Primary Mobile Number *
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
                <input
                  id="primary_mobile"
                  type="tel"
                  required
                  value={form.primary_mobile}
                  onChange={(e) => updateField("primary_mobile", e.target.value)}
                  placeholder="6381644177"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="whatsapp_number"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
              >
                WhatsApp Number
              </label>
              <div className="relative">
                <MessageCircle className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
                <input
                  id="whatsapp_number"
                  type="tel"
                  value={form.whatsapp_number}
                  onChange={(e) => updateField("whatsapp_number", e.target.value)}
                  placeholder="6381644177"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email_address"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
                <input
                  id="email_address"
                  type="email"
                  value={form.email_address}
                  onChange={(e) => updateField("email_address", e.target.value)}
                  placeholder="contact@luckyhardwares.com"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="opening_hours"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
              >
                Opening Hours (one line per schedule)
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-navy/40" />
                <textarea
                  id="opening_hours"
                  rows={3}
                  value={form.opening_hours}
                  onChange={(e) => updateField("opening_hours", e.target.value)}
                  placeholder={"Monday – Saturday: 8:30 AM – 8:30 PM\nSunday: 9:00 AM – 2:00 PM"}
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Maps & Social Links Card */}
        <div className="rounded-2xl bg-white border border-navy/10 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
            <Globe className="h-5 w-5 text-orange" />
            <h2 className="text-lg font-extrabold text-navy">
              Maps &amp; Social Links
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label
                htmlFor="google_maps_url"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
              >
                Google Maps URL
              </label>
              <input
                id="google_maps_url"
                type="url"
                value={form.google_maps_url}
                onChange={(e) => updateField("google_maps_url", e.target.value)}
                placeholder="https://maps.google.com/?q=Lucky+Hardwares+Aduthurai"
                className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="instagram_url"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                >
                  Instagram URL
                </label>
                <input
                  id="instagram_url"
                  type="url"
                  value={form.instagram_url}
                  onChange={(e) => updateField("instagram_url", e.target.value)}
                  placeholder="https://instagram.com/luckyhardwares"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>

              <div>
                <label
                  htmlFor="facebook_url"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                >
                  Facebook URL
                </label>
                <input
                  id="facebook_url"
                  type="url"
                  value={form.facebook_url}
                  onChange={(e) => updateField("facebook_url", e.target.value)}
                  placeholder="https://facebook.com/luckyhardwares"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={saving || uploadingLogo}
            className="inline-flex items-center gap-2 rounded-xl bg-orange px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-orange-hover transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Settings...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Settings</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
