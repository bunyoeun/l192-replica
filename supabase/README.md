# Supabase Backend

The entire backend for this site lives in the Supabase project referenced by
`supabase.js` (`SUPABASE_URL` / `SUPABASE_ANON_KEY`). This folder contains the
migrations that define it.

## Migrations (apply in order)

| File | What it creates |
|------|-----------------|
| `migrations/20260516000000_create_storage_buckets.sql` | `avatars` + `product-images` storage buckets and their policies |
| `migrations/20260709000000_create_core_schema.sql` | All 13 tables, helper functions, triggers (profile auto-create on signup, order-status notifications, role/status guards), row-level security, realtime publication for `orders` + `cart_items` |
| `migrations/20260709000001_seed_catalog.sql` | 9 categories, 1 demo store, 16 products with images, 3 coupons (`SAVE10`, `L198`, `WELCOME15`). Idempotent — safe to re-run |

### How to apply

Pick one:

1. **Supabase Dashboard** — open the project's *SQL Editor* and run each file's
   contents in the order above.
2. **Supabase CLI**
   ```sh
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```
3. **Supabase MCP** (from an agent session with the Supabase server authorized) —
   `apply_migration` once per file, in order.

## One-time setup after applying

1. **Create your admin account**: sign up normally through `login.html`, then run
   in the SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
   ```
   (Only admins can change roles afterwards — enforced by a DB trigger.)
2. **Google sign-in** (`signInWithGoogle`): enable the Google provider under
   *Authentication → Providers* in the dashboard and add your OAuth credentials.
   Email/password auth works out of the box.

## Security model (summary)

- Catalog (`stores`, `categories`, `products`, `product_images`, `reviews`) is
  publicly readable; shoppers only see `status = 'active'` products.
- `cart_items`, `wishlists`, `addresses`, `notifications` are strictly
  owner-scoped.
- Buyers can read/insert their own `orders`/`order_items`; the only update a
  buyer may make is cancelling an active order (DB trigger). Admins manage all
  orders, products, categories, and user roles.
- `profiles.email` / `profiles.phone` are hidden from anonymous visitors via
  column-level grants.
- Notifications are written only by a `SECURITY DEFINER` trigger when an order's
  status changes.

Known limitation (client architecture, not schema): `placeOrder()` computes
order totals in the browser, so a malicious client could post arbitrary totals.
Hardening would move order creation into a `SECURITY DEFINER` RPC that prices
the cart server-side.
