import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Zap, Shield, Truck } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { ProductCard } from '@/components/products/product-card'
import type { Product, Category } from '@/types'

// Revalidate every 5 minutes (ISR)
export const revalidate = 300

async function getHomeData() {
  const supabase = createClient()

  const [featuredRes, categoriesRes] = await Promise.all([
    supabase
      .from('products')
      .select('*, store:stores(name, slug), category:categories(name), images:product_images(url, position)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(12),
    supabase
      .from('categories')
      .select('*')
      .order('name')
      .limit(8),
  ])

  return {
    featured: (featuredRes.data ?? []) as Product[],
    categories: (categoriesRes.data ?? []) as Category[],
  }
}

export default async function HomePage() {
  const { featured, categories } = await getHomeData()

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-navy-dark via-navy to-navy-mid text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 flex flex-col sm:flex-row items-center gap-10">
          <div className="flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full text-xs font-semibold text-gold mb-6">
              <Zap size={12} /> Flash Sale — Up to 60% off today
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-5">
              Shop Everything
              <br />
              <span className="text-gold">Delivered Fast</span>
            </h1>
            <p className="text-white/70 text-base sm:text-lg mb-8 max-w-md mx-auto sm:mx-0">
              Cambodia&apos;s largest online marketplace. Thousands of products, same-day delivery in Phnom Penh.
            </p>
            <div className="flex gap-3 justify-center sm:justify-start">
              <Link
                href="/search"
                className="bg-gold text-navy-dark font-bold px-6 py-3 rounded text-sm hover:bg-gold-light transition-colors"
              >
                Shop Now →
              </Link>
              <Link
                href="/register"
                className="border border-white/30 text-white font-semibold px-6 py-3 rounded text-sm hover:bg-white/10 transition-colors"
              >
                Join Free
              </Link>
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex sm:flex-col gap-4">
            {[
              { icon: <Truck size={20} />, text: 'Same-day delivery' },
              { icon: <Shield size={20} />, text: 'Buyer protection' },
              { icon: <Zap size={20} />, text: '10,000+ products' },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-center gap-2.5 bg-white/10 rounded-lg px-4 py-3">
                <span className="text-gold">{icon}</span>
                <span className="text-sm font-semibold">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <h2 className="text-xl font-bold text-navy mb-5">Shop by Category</h2>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
            {categories.map(cat => (
              <Link
                key={cat.id}
                href={`/category/${cat.id}`}
                className="flex flex-col items-center gap-2 p-3 bg-white rounded shadow-sm hover:shadow transition-shadow text-center group"
              >
                <div className="w-10 h-10 rounded-full bg-blue-50 group-hover:bg-accent group-hover:text-white flex items-center justify-center text-xl transition-colors">
                  🛍️
                </div>
                <span className="text-xs font-semibold text-gray-700 group-hover:text-accent transition-colors line-clamp-2">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Flash Sale Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-8">
        <div className="bg-gradient-to-r from-red-600 to-orange-500 rounded-lg p-6 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Zap size={16} className="fill-current" />
              <span className="text-xs font-bold uppercase tracking-wide">Flash Sale</span>
            </div>
            <h3 className="text-xl font-extrabold">Up to 60% Off</h3>
            <p className="text-white/80 text-sm">Limited time offers, shop now!</p>
          </div>
          <Link
            href="/search?sale=true"
            className="bg-white text-red-600 font-bold px-5 py-2.5 rounded text-sm hover:bg-gray-50 transition-colors flex items-center gap-1.5"
          >
            Shop Sale <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-navy">Featured Products</h2>
          <Link href="/search" className="text-sm text-accent font-semibold hover:underline flex items-center gap-1">
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {featured.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {featured.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🛍️</p>
            <p className="font-semibold">No products yet. Check back soon!</p>
          </div>
        )}
      </section>
    </div>
  )
}
