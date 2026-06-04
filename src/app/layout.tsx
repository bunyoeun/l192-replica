import type { Metadata } from 'next'
import './globals.css'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Providers } from '@/components/layout/providers'
import { CartDrawer } from '@/components/cart/cart-drawer'

export const metadata: Metadata = {
  title: {
    template: '%s | L198 Marketplace',
    default: 'L198 — Cambodia Online Shopping',
  },
  description:
    "Cambodia's trusted online marketplace. Fast delivery, authentic products, best prices in Phnom Penh.",
  keywords: ['Cambodia', 'online shopping', 'marketplace', 'Phnom Penh', 'delivery'],
  openGraph: {
    siteName: 'L198 Marketplace',
    locale: 'en_US',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Header />
          <CartDrawer />
          <main className="min-h-screen">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  )
}
