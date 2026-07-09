-- ══════════════════════════════════════════════════════════════════════════════
-- L192 Marketplace — catalog seed data
-- Fixed UUIDs + ON CONFLICT DO NOTHING so this file is safe to re-run.
-- No auth users are seeded; promote your own account to admin afterwards:
--   UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
-- ══════════════════════════════════════════════════════════════════════════════

-- ── CATEGORIES (match the site nav in category.html) ─────────────────────────
INSERT INTO public.categories (id, name) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Fashion'),
  ('c0000000-0000-4000-8000-000000000002', 'Electronics'),
  ('c0000000-0000-4000-8000-000000000003', 'Home & Living'),
  ('c0000000-0000-4000-8000-000000000004', 'Beauty'),
  ('c0000000-0000-4000-8000-000000000005', 'Footwear'),
  ('c0000000-0000-4000-8000-000000000006', 'Bags'),
  ('c0000000-0000-4000-8000-000000000007', 'Accessories'),
  ('c0000000-0000-4000-8000-000000000008', 'Baby & Kids'),
  ('c0000000-0000-4000-8000-000000000009', 'Sports')
ON CONFLICT (id) DO NOTHING;

-- ── DEMO STORE ────────────────────────────────────────────────────────────────
INSERT INTO public.stores (id, owner_id, name, slug, description) VALUES
  ('d0000000-0000-4000-8000-000000000001', NULL,
   'L192 Official Store', 'l192-official',
   'The official L192 marketplace store — quality products, fast delivery across Cambodia.')
ON CONFLICT (id) DO NOTHING;

-- ── PRODUCTS ──────────────────────────────────────────────────────────────────
INSERT INTO public.products (id, store_id, category_id, name, slug, description, price, status, stock) VALUES
  -- Fashion
  ('e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001',
   'Classic Cotton T-Shirt', 'classic-cotton-t-shirt',
   'Soft 100% cotton tee with a relaxed fit. Available in multiple colors.', 9.99, 'active', 250),
  ('e0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001',
   'Slim Fit Denim Jeans', 'slim-fit-denim-jeans',
   'Stretch denim jeans with a modern slim cut. Durable and comfortable.', 24.50, 'active', 120),
  -- Electronics
  ('e0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002',
   'Wireless Bluetooth Earbuds', 'wireless-bluetooth-earbuds',
   'True wireless earbuds with noise isolation, touch controls, and 24h battery with the charging case.', 19.99, 'active', 300),
  ('e0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002',
   'Smart Watch Fitness Tracker', 'smart-watch-fitness-tracker',
   'Heart-rate monitor, sleep tracking, and 7-day battery life. Water resistant.', 34.99, 'active', 150),
  ('e0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002',
   '20000mAh Power Bank', '20000mah-power-bank',
   'Fast-charging dual-USB power bank. Charges two devices at once.', 15.75, 'active', 200),
  -- Home & Living
  ('e0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003',
   'Ceramic Coffee Mug Set (4pc)', 'ceramic-coffee-mug-set-4pc',
   'Set of four 350ml ceramic mugs in assorted pastel colors. Dishwasher safe.', 12.00, 'active', 80),
  ('e0000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003',
   'Memory Foam Pillow', 'memory-foam-pillow',
   'Ergonomic contour pillow with breathable bamboo cover.', 16.90, 'active', 95),
  -- Beauty
  ('e0000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000004',
   'Vitamin C Face Serum', 'vitamin-c-face-serum',
   'Brightening serum with 15% vitamin C and hyaluronic acid. 30ml.', 11.50, 'active', 140),
  ('e0000000-0000-4000-8000-000000000009', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000004',
   'Sunscreen SPF50+ 50ml', 'sunscreen-spf50-50ml',
   'Lightweight, non-greasy daily sunscreen. Suitable for all skin types.', 8.25, 'active', 180),
  -- Footwear
  ('e0000000-0000-4000-8000-000000000010', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000005',
   'Canvas Low-Top Sneakers', 'canvas-low-top-sneakers',
   'Classic lace-up canvas sneakers with rubber sole. Unisex sizing.', 18.00, 'active', 110),
  -- Bags
  ('e0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000006',
   'Anti-Theft Laptop Backpack', 'anti-theft-laptop-backpack',
   'Water-resistant 15.6" laptop backpack with USB charging port and hidden zippers.', 22.99, 'active', 90),
  ('e0000000-0000-4000-8000-000000000012', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000006',
   'Mini Crossbody Bag', 'mini-crossbody-bag',
   'Compact vegan-leather crossbody with adjustable strap.', 13.50, 'active', 75),
  -- Accessories
  ('e0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000007',
   'Polarized Sunglasses', 'polarized-sunglasses',
   'UV400 polarized lenses in a lightweight matte frame. Case included.', 10.99, 'active', 160),
  -- Baby & Kids
  ('e0000000-0000-4000-8000-000000000014', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000008',
   'Wooden Building Blocks (100pc)', 'wooden-building-blocks-100pc',
   'Colorful non-toxic wooden blocks in a storage bucket. Ages 3+.', 14.25, 'active', 60),
  -- Sports
  ('e0000000-0000-4000-8000-000000000015', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000009',
   'Non-Slip Yoga Mat 6mm', 'non-slip-yoga-mat-6mm',
   'Extra-thick TPE yoga mat with carrying strap. 183 × 61 cm.', 17.40, 'active', 85),
  ('e0000000-0000-4000-8000-000000000016', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000009',
   'Adjustable Dumbbell Set 20kg', 'adjustable-dumbbell-set-20kg',
   'Pair of adjustable dumbbells with plates and connecting bar.', 39.99, 'active', 40)
ON CONFLICT (id) DO NOTHING;

-- ── PRODUCT IMAGES (deterministic picsum placeholders keyed by slug) ─────────
INSERT INTO public.product_images (id, product_id, url, position) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'https://picsum.photos/seed/classic-cotton-t-shirt/600/600', 0),
  ('f0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'https://picsum.photos/seed/classic-cotton-t-shirt-2/600/600', 1),
  ('f0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', 'https://picsum.photos/seed/slim-fit-denim-jeans/600/600', 0),
  ('f0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000003', 'https://picsum.photos/seed/wireless-bluetooth-earbuds/600/600', 0),
  ('f0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000003', 'https://picsum.photos/seed/wireless-bluetooth-earbuds-2/600/600', 1),
  ('f0000000-0000-4000-8000-000000000006', 'e0000000-0000-4000-8000-000000000004', 'https://picsum.photos/seed/smart-watch-fitness-tracker/600/600', 0),
  ('f0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000005', 'https://picsum.photos/seed/20000mah-power-bank/600/600', 0),
  ('f0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000006', 'https://picsum.photos/seed/ceramic-coffee-mug-set/600/600', 0),
  ('f0000000-0000-4000-8000-000000000009', 'e0000000-0000-4000-8000-000000000007', 'https://picsum.photos/seed/memory-foam-pillow/600/600', 0),
  ('f0000000-0000-4000-8000-000000000010', 'e0000000-0000-4000-8000-000000000008', 'https://picsum.photos/seed/vitamin-c-face-serum/600/600', 0),
  ('f0000000-0000-4000-8000-000000000011', 'e0000000-0000-4000-8000-000000000009', 'https://picsum.photos/seed/sunscreen-spf50/600/600', 0),
  ('f0000000-0000-4000-8000-000000000012', 'e0000000-0000-4000-8000-000000000010', 'https://picsum.photos/seed/canvas-low-top-sneakers/600/600', 0),
  ('f0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000010', 'https://picsum.photos/seed/canvas-low-top-sneakers-2/600/600', 1),
  ('f0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000011', 'https://picsum.photos/seed/anti-theft-laptop-backpack/600/600', 0),
  ('f0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000012', 'https://picsum.photos/seed/mini-crossbody-bag/600/600', 0),
  ('f0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000013', 'https://picsum.photos/seed/polarized-sunglasses/600/600', 0),
  ('f0000000-0000-4000-8000-000000000017', 'e0000000-0000-4000-8000-000000000014', 'https://picsum.photos/seed/wooden-building-blocks/600/600', 0),
  ('f0000000-0000-4000-8000-000000000018', 'e0000000-0000-4000-8000-000000000015', 'https://picsum.photos/seed/non-slip-yoga-mat/600/600', 0),
  ('f0000000-0000-4000-8000-000000000019', 'e0000000-0000-4000-8000-000000000016', 'https://picsum.photos/seed/adjustable-dumbbell-set/600/600', 0)
ON CONFLICT (id) DO NOTHING;

-- ── COUPONS (match the fallback codes hardcoded in cart.html) ────────────────
INSERT INTO public.coupons (code, discount_percent, is_active) VALUES
  ('SAVE10',    10, true),
  ('L198',      10, true),
  ('WELCOME15', 15, true)
ON CONFLICT (code) DO NOTHING;
