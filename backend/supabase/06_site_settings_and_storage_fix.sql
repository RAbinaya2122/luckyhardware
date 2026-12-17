-- ============================================================================
-- Lucky Hardwares - Migration 06: Dynamic Shop Settings & Storage Policy Fix
-- Run this in the Supabase SQL Editor.
-- Safe to re-run (idempotent).
-- ============================================================================

-- 1. Harden Storage UPDATE policy with WITH CHECK so admins can overwrite
--    objects safely while non-admins remain blocked.
DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
CREATE POLICY "Admins can update product images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'product-images'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND public.is_admin()
  );

-- 2. Single-shop Settings Table (enforced singleton row via id = TRUE)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id = TRUE),
  shop_name TEXT NOT NULL DEFAULT 'Lucky Hardwares',
  shop_logo_url TEXT NOT NULL DEFAULT '',
  primary_mobile TEXT NOT NULL DEFAULT '6381644177',
  whatsapp_number TEXT NOT NULL DEFAULT '6381644177',
  shop_address TEXT NOT NULL DEFAULT '120 Railway Road, Aduthurai, Tamil Nadu – 612101.',
  email_address TEXT NOT NULL DEFAULT '',
  opening_hours TEXT NOT NULL DEFAULT E'Monday – Saturday: 8:30 AM – 8:30 PM\nSunday: 9:00 AM – 2:00 PM',
  google_maps_url TEXT NOT NULL DEFAULT '',
  instagram_url TEXT NOT NULL DEFAULT '',
  facebook_url TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep updated_at current on every update (reuses existing set_updated_at())
DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Enable RLS on site_settings
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Public visitors can read shop settings
DROP POLICY IF EXISTS "Public can view site settings" ON public.site_settings;
CREATE POLICY "Public can view site settings"
  ON public.site_settings FOR SELECT
  USING (true);

-- Only authenticated, verified admins can insert/update shop settings
DROP POLICY IF EXISTS "Admins can insert site settings" ON public.site_settings;
CREATE POLICY "Admins can insert site settings"
  ON public.site_settings FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update site settings" ON public.site_settings;
CREATE POLICY "Admins can update site settings"
  ON public.site_settings FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Seed initial singleton shop settings row (without overwriting existing edits)
INSERT INTO public.site_settings (
  id,
  shop_name,
  shop_logo_url,
  primary_mobile,
  whatsapp_number,
  shop_address,
  email_address,
  opening_hours,
  google_maps_url,
  instagram_url,
  facebook_url
)
VALUES (
  TRUE,
  'Lucky Hardwares',
  '',
  '6381644177',
  '6381644177',
  '120 Railway Road, Aduthurai, Tamil Nadu – 612101.',
  '',
  E'Monday – Saturday: 8:30 AM – 8:30 PM\nSunday: 9:00 AM – 2:00 PM',
  '',
  '',
  ''
)
ON CONFLICT (id) DO NOTHING;
