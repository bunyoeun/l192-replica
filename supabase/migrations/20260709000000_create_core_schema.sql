-- ══════════════════════════════════════════════════════════════════════════════
-- L192 Marketplace — core schema
-- Tables, helper functions, triggers, row-level security, realtime.
-- Ordering: functions → tables → indexes → triggers → RLS → realtime.
-- ══════════════════════════════════════════════════════════════════════════════

-- Function bodies reference tables created later in this file.
SET check_function_bodies = off;

-- ── HELPER FUNCTIONS ──────────────────────────────────────────────────────────

-- True when the current request is from a signed-in admin.
-- SECURITY DEFINER so policies on profiles itself can call it without recursing.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Auto-create a profile row on signup. signUp() passes { full_name, phone }
-- in user metadata; Google OAuth provides name/avatar under different keys.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'phone',
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Only admins may change a profile's role (the UPDATE policy alone would let
-- users edit their own row, including role — this trigger closes that hole).
CREATE OR REPLACE FUNCTION public.enforce_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND auth.uid() IS NOT NULL
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can change user roles';
  END IF;
  RETURN NEW;
END;
$$;

-- Non-admin buyers may only update their orders to cancel them while active;
-- money fields and ownership are immutable to them. Admins (and direct SQL /
-- service role, where auth.uid() is NULL) are unrestricted.
CREATE OR REPLACE FUNCTION public.guard_order_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.user_id    IS DISTINCT FROM OLD.user_id
    OR NEW.subtotal   IS DISTINCT FROM OLD.subtotal
    OR NEW.shipping_cost IS DISTINCT FROM OLD.shipping_cost
    OR NEW.tax        IS DISTINCT FROM OLD.tax
    OR NEW.total      IS DISTINCT FROM OLD.total THEN
      RAISE EXCEPTION 'Order amounts cannot be modified';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NOT (NEW.status = 'cancelled'
                AND OLD.status IN ('pending','confirmed','processing','shipped')) THEN
      RAISE EXCEPTION 'Only cancellation of active orders is allowed';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Notify the buyer whenever their order status changes.
CREATE OR REPLACE FUNCTION public.notify_order_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, title, body)
  VALUES (
    NEW.user_id,
    'order',
    'Order #' || upper(left(NEW.id::text, 8)) || ' — ' || initcap(NEW.status),
    'Your order status changed to "' || NEW.status || '".'
  );
  RETURN NEW;
END;
$$;

-- ── TABLES ────────────────────────────────────────────────────────────────────

CREATE TABLE public.profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       text,
  full_name   text,
  phone       text,
  avatar_url  text,
  role        text NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer','seller','admin')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.stores (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name        text NOT NULL,
  slug        text NOT NULL UNIQUE,
  description text,
  logo_url    text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL UNIQUE,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.products (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- nullable: the admin dashboard creates products without a store
  store_id    uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
  name        text NOT NULL,
  slug        text NOT NULL UNIQUE,
  description text,
  price       numeric(10,2) NOT NULL CHECK (price >= 0),
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active','draft','archived')),
  stock       integer NOT NULL DEFAULT 100 CHECK (stock >= 0),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.product_images (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url         text NOT NULL,
  position    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.cart_items (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity    integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE public.wishlists (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE public.addresses (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label       text DEFAULT 'Home',
  line1       text NOT NULL,
  line2       text,
  city        text NOT NULL,
  country     text NOT NULL DEFAULT 'KH',
  postal_code text,
  is_default  boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.orders (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- FK to profiles (not auth.users) so PostgREST resolves user:profiles(...) embeds
  user_id             uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shipping_address_id uuid REFERENCES public.addresses(id) ON DELETE SET NULL,
  status              text NOT NULL DEFAULT 'pending' CHECK (status IN
                        ('pending','confirmed','processing','shipped','delivered','cancelled','refunded')),
  subtotal            numeric(10,2) NOT NULL CHECK (subtotal >= 0),
  shipping_cost       numeric(10,2) NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
  tax                 numeric(10,2) NOT NULL DEFAULT 0 CHECK (tax >= 0),
  total               numeric(10,2) NOT NULL CHECK (total >= 0),
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.order_items (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id          uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  -- SET NULL: order history must survive product/store deletion (snapshot columns below)
  product_id        uuid REFERENCES public.products(id) ON DELETE SET NULL,
  store_id          uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  product_name      text NOT NULL,
  product_image_url text,
  unit_price        numeric(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity          integer NOT NULL CHECK (quantity > 0),
  subtotal          numeric(10,2) NOT NULL CHECK (subtotal >= 0),
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- Composite PK: addReview() upserts without onConflict, so the upsert must
-- resolve against the primary key (a surrogate id would break re-reviews).
CREATE TABLE public.reviews (
  product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating      integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title       text,
  body        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, user_id)
);

CREATE TABLE public.notifications (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type        text NOT NULL DEFAULT 'system',
  title       text NOT NULL,
  body        text,
  read        boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.coupons (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code             text NOT NULL UNIQUE,
  -- whole-number percent (10 = 10% off); the frontend divides by 100
  discount_percent numeric(5,2) NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
  is_active        boolean NOT NULL DEFAULT true,
  expires_at       timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);

-- ── INDEXES ───────────────────────────────────────────────────────────────────

CREATE INDEX products_status_idx        ON public.products (status);
CREATE INDEX products_category_id_idx   ON public.products (category_id);
CREATE INDEX products_store_id_idx      ON public.products (store_id);
CREATE INDEX products_created_at_idx    ON public.products (created_at DESC);
CREATE INDEX product_images_product_idx ON public.product_images (product_id, position);
CREATE INDEX cart_items_user_idx        ON public.cart_items (user_id);
CREATE INDEX wishlists_user_idx         ON public.wishlists (user_id);
CREATE INDEX addresses_user_idx         ON public.addresses (user_id);
CREATE INDEX orders_user_idx            ON public.orders (user_id);
CREATE INDEX orders_created_at_idx      ON public.orders (created_at DESC);
CREATE INDEX order_items_order_idx      ON public.order_items (order_id);
CREATE INDEX reviews_product_idx        ON public.reviews (product_id);
CREATE INDEX notifications_user_idx     ON public.notifications (user_id, created_at DESC);

-- ── TRIGGERS ──────────────────────────────────────────────────────────────────

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER profiles_enforce_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_role_change();

CREATE TRIGGER products_set_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER cart_items_set_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER reviews_set_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER orders_set_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER orders_guard_update
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_order_update();

CREATE TRIGGER orders_notify_status
  AFTER UPDATE ON public.orders
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.notify_order_status();

-- ── ROW LEVEL SECURITY ────────────────────────────────────────────────────────

ALTER TABLE public.profiles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons        ENABLE ROW LEVEL SECURITY;

-- profiles: readable (product-page reviewer embeds + admin user list); users
-- edit their own row (role changes blocked by trigger); admins edit anyone.
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- Hide contact columns from anonymous visitors (anon code paths only ever
-- embed full_name/avatar_url). Signed-in clients keep full column access.
REVOKE SELECT ON public.profiles FROM anon;
GRANT SELECT (id, full_name, avatar_url, role, created_at) ON public.profiles TO anon;

-- stores: public catalog data; admin-managed.
CREATE POLICY "stores_select" ON public.stores
  FOR SELECT USING (true);
CREATE POLICY "stores_admin_write" ON public.stores
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- categories: public; admin-managed (admin.html category CRUD).
CREATE POLICY "categories_select" ON public.categories
  FOR SELECT USING (true);
CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- products: shoppers see only active; admin dashboard sees and manages all.
CREATE POLICY "products_select" ON public.products
  FOR SELECT USING (status = 'active' OR public.is_admin());
CREATE POLICY "products_admin_write" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- product_images: public; admin-managed.
CREATE POLICY "product_images_select" ON public.product_images
  FOR SELECT USING (true);
CREATE POLICY "product_images_admin_write" ON public.product_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- cart_items / wishlists / addresses: strictly owner-scoped.
CREATE POLICY "cart_items_owner" ON public.cart_items
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "wishlists_owner" ON public.wishlists
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "addresses_owner" ON public.addresses
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- orders: buyers see/place/cancel their own (guard trigger limits updates to
-- cancellation); admins see and manage all.
CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "orders_insert_own" ON public.orders
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "orders_update_own_or_admin" ON public.orders
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- order_items: visible/insertable only through your own order; immutable after.
CREATE POLICY "order_items_select" ON public.order_items
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.user_id = auth.uid()
    )
  );
CREATE POLICY "order_items_insert_own_order" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.user_id = auth.uid()
    )
  );

-- reviews: public read; authors write their own (upsert needs INSERT+UPDATE).
CREATE POLICY "reviews_select" ON public.reviews
  FOR SELECT USING (true);
CREATE POLICY "reviews_insert_own" ON public.reviews
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "reviews_update_own" ON public.reviews
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "reviews_delete_own_or_admin" ON public.reviews
  FOR DELETE USING (user_id = auth.uid() OR public.is_admin());

-- notifications: owner read/mark-read; rows are created only by the
-- SECURITY DEFINER order-status trigger (no client INSERT policy).
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- coupons: shoppers can look up active codes; admin-managed.
CREATE POLICY "coupons_select_active_or_admin" ON public.coupons
  FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "coupons_admin_write" ON public.coupons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ── REALTIME ──────────────────────────────────────────────────────────────────
-- subscribeToOrder() listens for order UPDATEs; subscribeToCart() syncs the
-- cart across tabs. RLS filters events per subscriber. Guarded so the
-- migration also applies on plain Postgres (no supabase_realtime publication).

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.cart_items;
EXCEPTION
  WHEN undefined_object THEN NULL;  -- publication doesn't exist (local dev)
  WHEN duplicate_object THEN NULL;  -- tables already in the publication
END $$;
