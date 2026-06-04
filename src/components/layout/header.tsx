import Link from 'next/link'
import { ShoppingCart, Search, Bell, User, ChevronDown } from 'lucide-react'
import { createClient, getUserProfile } from '@/lib/supabase/server'
import { getCartCount } from '@/lib/actions/cart'
import { CartButton } from '@/components/cart/cart-button'

export async function Header() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const profile = user ? await getUserProfile() : null
  const cartCount = user ? await getCartCount() : 0

  return (
    <header className="bg-gradient-to-r from-navy-dark via-navy to-navy-mid sticky top-0 z-50 shadow-lg">
      {/* Top bar */}
      <div className="bg-navy-dark text-white text-xs py-1.5 text-center">
        <span>🚀 Free delivery within Phnom Penh 1–2 hours!</span>
        <strong className="text-gold mx-2">|</strong>
        <span>📞 016 955 598 (8AM–11PM)</span>
      </div>

      {/* Main header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-4 h-16">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-10 h-10 bg-gold rounded flex items-center justify-center font-black text-navy-dark text-base">
            L1
          </div>
          <span className="text-white font-extrabold text-xl hidden sm:block">
            L<span className="text-gold">198</span>
          </span>
        </Link>

        {/* Search bar */}
        <form action="/search" className="flex-1 max-w-2xl">
          <div className="flex items-center bg-white rounded overflow-hidden h-10">
            <input
              name="q"
              type="text"
              placeholder="Search products, stores, brands…"
              className="flex-1 px-4 text-sm outline-none text-gray-900 h-full font-sans"
            />
            <button
              type="submit"
              className="w-12 h-full bg-accent text-white flex items-center justify-center hover:bg-accent-light transition-colors"
              aria-label="Search"
            >
              <Search size={16} />
            </button>
          </div>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-1 ml-auto">
          {user ? (
            <>
              <Link
                href="/account/notifications"
                className="flex flex-col items-center gap-0.5 text-white/90 hover:bg-white/10 px-2.5 py-1.5 rounded text-xs min-w-12 transition-colors"
              >
                <Bell size={20} />
                <span>Alerts</span>
              </Link>

              {/* Cart */}
              <CartButton initialCount={cartCount} />

              {/* Account */}
              <Link
                href="/account/profile"
                className="flex flex-col items-center gap-0.5 text-gold hover:bg-white/10 px-2.5 py-1.5 rounded text-xs min-w-12 transition-colors"
              >
                <User size={20} />
                <span className="truncate max-w-[64px]">
                  {profile?.full_name?.split(' ')[0] ?? 'Account'}
                </span>
              </Link>

              {profile?.role === 'admin' && (
                <Link
                  href="/admin"
                  className="ml-1 px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded hover:bg-red-700 transition-colors"
                >
                  Admin
                </Link>
              )}
            </>
          ) : (
            <>
              <CartButton initialCount={0} />
              <Link
                href="/login"
                className="flex flex-col items-center gap-0.5 text-white/90 hover:bg-white/10 px-2.5 py-1.5 rounded text-xs min-w-12 transition-colors"
              >
                <User size={20} />
                <span>Sign In</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Category nav */}
      <nav className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto py-1 scrollbar-none">
          {NAV_LINKS.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className="flex-shrink-0 text-white/80 hover:text-white hover:bg-white/10 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  )
}

const NAV_LINKS = [
  { label: '🔥 Flash Sale', href: '/search?sale=true' },
  { label: '📱 Electronics', href: '/category/electronics' },
  { label: '👗 Fashion', href: '/category/fashion' },
  { label: '🏠 Home & Living', href: '/category/home-living' },
  { label: '💄 Beauty', href: '/category/beauty' },
  { label: '🍔 Food & Drink', href: '/category/food-drink' },
  { label: '🏪 Stores', href: '/stores' },
  { label: '📦 My Orders', href: '/account/orders' },
]
