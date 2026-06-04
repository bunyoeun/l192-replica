import Link from 'next/link'

export function Footer() {
  return (
    <footer className="bg-navy-dark text-gray-400 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 bg-gold rounded flex items-center justify-center font-black text-navy-dark text-sm">
                L1
              </div>
              <span className="text-white font-extrabold text-lg">
                L<span className="text-gold">198</span>
              </span>
            </div>
            <p className="text-sm text-gray-500 leading-relaxed">
              Cambodia&apos;s trusted online marketplace. Fast delivery, authentic products, great prices.
            </p>
          </div>

          {/* Shop */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">Shop</h4>
            <ul className="space-y-2 text-sm">
              {[
                ['/', 'Home'],
                ['/search', 'All Products'],
                ['/category/electronics', 'Electronics'],
                ['/category/fashion', 'Fashion'],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">Account</h4>
            <ul className="space-y-2 text-sm">
              {[
                ['/account/profile', 'My Profile'],
                ['/account/orders', 'My Orders'],
                ['/login', 'Sign In'],
                ['/register', 'Register'],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Help */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">Help</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="tel:016955598" className="hover:text-white transition-colors">📞 016 955 598</a></li>
              <li className="text-gray-600 text-xs">Mon–Sun 8AM–11PM</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
          <p>© 2010–2025 L198.COM · Little Digital (Cambodia) Co., Ltd.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-gray-400 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-gray-400 transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
