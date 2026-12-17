-- ============================================================================
-- Lucky Hardwares - Phase 3: Row Level Security (RLS) & Order RPC
-- Run this second in the Supabase SQL Editor.
-- ============================================================================

-- Helper: Check if the logged-in user is an authorized admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Categories Policies (Public read, Admin write)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view categories" ON public.categories;
CREATE POLICY "Public can view categories"
  ON public.categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can insert categories" ON public.categories;
CREATE POLICY "Admins can insert categories"
  ON public.categories FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;
CREATE POLICY "Admins can update categories"
  ON public.categories FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;
CREATE POLICY "Admins can delete categories"
  ON public.categories FOR DELETE
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- Products Policies (Public read, Admin write)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view products" ON public.products;
CREATE POLICY "Public can view products"
  ON public.products FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products"
  ON public.products FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products"
  ON public.products FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products"
  ON public.products FOR DELETE
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- Admin Profiles Policies (Only the admin can read their own profile)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can read own profile" ON public.admin_profiles;
CREATE POLICY "Admins can read own profile"
  ON public.admin_profiles FOR SELECT
  USING (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- Orders & Order Items Policies (Strictly Admin-only direct table access)
-- Guests place orders safely via public.create_guest_order() RPC below.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders"
  ON public.orders FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders"
  ON public.orders FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all order items" ON public.order_items;
CREATE POLICY "Admins can view all order items"
  ON public.order_items FOR SELECT
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- Secure Guest Order Creation Function (Server-calculated prices & totals)
-- ----------------------------------------------------------------------------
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

  -- Generate unique order number e.g. LH-20261215-A1B2C3
  v_order_number := 'LH-' || to_char(NOW(), 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  -- Create order shell with initial total 0 (updated after summing verified DB prices)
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

  -- Loop through items and look up current database price for each product
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);

    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be at least 1';
    END IF;

    SELECT id, name, price, stock_status
    INTO v_product
    FROM public.products
    WHERE id = v_product_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found', v_product_id;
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

-- Allow anonymous & authenticated clients to call create_guest_order
REVOKE ALL ON FUNCTION public.create_guest_order(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_guest_order(TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;
