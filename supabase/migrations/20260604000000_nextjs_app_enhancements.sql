-- ============================================================
-- Next.js App Enhancements Migration
-- Adds missing columns and indexes to support the new Next.js
-- full-stack application. Safe to run on existing data.
-- ============================================================

-- Add slug + icon to categories (used in nav + category pages)
ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS slug    TEXT,
  ADD COLUMN IF NOT EXISTS icon    TEXT;

-- Auto-populate slug from name for existing rows
UPDATE categories
SET slug = LOWER(REGEXP_REPLACE(name, '[^a-zA-Z0-9]+', '-', 'g'))
WHERE slug IS NULL;

-- Enforce unique slugs going forward
CREATE UNIQUE INDEX IF NOT EXISTS categories_slug_idx ON categories(slug);

-- Add missing fields to stores
ALTER TABLE stores
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS logo_url    TEXT,
  ADD COLUMN IF NOT EXISTS banner_url  TEXT;

-- Add type + title + body to notifications (referenced in webhook handler)
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS type  TEXT DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS body  TEXT;

-- Performance indexes for common query patterns
CREATE INDEX IF NOT EXISTS products_status_idx       ON products(status);
CREATE INDEX IF NOT EXISTS products_category_id_idx  ON products(category_id);
CREATE INDEX IF NOT EXISTS products_store_id_idx     ON products(store_id);
CREATE INDEX IF NOT EXISTS products_slug_idx         ON products(slug);
CREATE INDEX IF NOT EXISTS products_created_at_idx   ON products(created_at DESC);

CREATE INDEX IF NOT EXISTS orders_user_id_idx        ON orders(user_id);
CREATE INDEX IF NOT EXISTS orders_status_idx         ON orders(status);
CREATE INDEX IF NOT EXISTS orders_created_at_idx     ON orders(created_at DESC);

CREATE INDEX IF NOT EXISTS cart_items_user_id_idx    ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON notifications(user_id);
CREATE INDEX IF NOT EXISTS notifications_read_idx    ON notifications(user_id, read);

-- Full-text search index on products.name (enables fast ilike queries)
CREATE INDEX IF NOT EXISTS products_name_trgm_idx
  ON products USING GIN(name gin_trgm_ops);

-- RLS: ensure users can only read/write their own notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Users can view own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "System can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY IF NOT EXISTS "Users can mark own notifications read"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS policies already exist for cart_items, orders, addresses, reviews, wishlists
-- This migration adds the remaining pieces for production-readiness.
