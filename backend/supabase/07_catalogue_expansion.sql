-- ============================================================================
-- Lucky Hardwares - Migration 07: Complete Catalogue Expansion
-- Adds category hierarchy (subcategories), active flags, rich product specs
-- (brand, model_number, variants, specifications, sample price flag, image flag),
-- updates public RLS & guest order RPC for active-only enforcement, and preserves
-- all existing categories, products, orders, and site_settings.
-- Run this in the Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Extend categories table to support subcategories & active/inactive status
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_is_active ON public.categories(is_active);

-- 2. Extend products table with brand, model, variants, specs, subcategory,
--    sample-price notice, missing-image flag, and active/inactive toggle
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS subcategory TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS subcategory_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS brand TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS model_number TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS variants TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_sample_price BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS needs_image BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_products_subcategory_id ON public.products(subcategory_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products(brand);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);

-- 3. Tighten public SELECT RLS policies so disabled categories/products are
--    hidden from the customer storefront while admins retain full visibility.
DROP POLICY IF EXISTS "Public can view categories" ON public.categories;
CREATE POLICY "Public can view categories"
  ON public.categories FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Public can view products" ON public.products;
CREATE POLICY "Public can view products"
  ON public.products FOR SELECT
  USING (is_active = true OR public.is_admin());

-- 4. Update create_guest_order() RPC to reject inactive products as well
CREATE OR REPLACE FUNCTION public.create_guest_order(
  p_customer_name TEXT,
  p_customer_mobile TEXT,
  p_delivery_address TEXT,
  p_items JSONB
)
RETURNS TABLE (
  order_id UUID,
  order_number TEXT,
  total_amount NUMERIC,
  status TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id UUID;
  v_order_number TEXT;
  v_total NUMERIC(10, 2) := 0;
  v_created_at TIMESTAMPTZ;
  v_item JSONB;
  v_product_id UUID;
  v_qty INTEGER;
  v_product RECORD;
BEGIN
  IF trim(COALESCE(p_customer_name, '')) = '' THEN
    RAISE EXCEPTION 'Customer name is required';
  END IF;

  IF trim(COALESCE(p_customer_mobile, '')) !~ '^[0-9]{10,15}$' THEN
    RAISE EXCEPTION 'Valid mobile number (10-15 digits) is required';
  END IF;

  IF trim(COALESCE(p_delivery_address, '')) = '' THEN
    RAISE EXCEPTION 'Delivery address is required';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  v_order_number := 'LH-' || to_char(NOW(), 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    order_number,
    customer_name,
    customer_mobile,
    delivery_address,
    total_amount,
    status
  )
  VALUES (
    v_order_number,
    trim(p_customer_name),
    trim(p_customer_mobile),
    trim(p_delivery_address),
    0,
    'Pending'
  )
  RETURNING id, orders.created_at INTO v_order_id, v_created_at;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);

    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be at least 1';
    END IF;

    SELECT id, name, price, stock_status, is_active
    INTO v_product
    FROM public.products
    WHERE id = v_product_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found', v_product_id;
    END IF;

    IF NOT COALESCE(v_product.is_active, TRUE) THEN
      RAISE EXCEPTION 'Product "%" is currently unavailable', v_product.name;
    END IF;

    IF v_product.stock_status = 'out_of_stock' THEN
      RAISE EXCEPTION 'Product "%" is currently out of stock', v_product.name;
    END IF;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      unit_price,
      quantity,
      line_total
    )
    VALUES (
      v_order_id,
      v_product.id,
      v_product.name,
      v_product.price,
      v_qty,
      v_product.price * v_qty
    );

    v_total := v_total + (v_product.price * v_qty);
  END LOOP;

  UPDATE public.orders
  SET total_amount = v_total
  WHERE id = v_order_id;

  RETURN QUERY
  SELECT v_order_id, v_order_number, v_total, 'Pending'::TEXT, v_created_at;
END;
$$;
