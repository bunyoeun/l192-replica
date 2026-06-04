import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { ProductCard } from '@/components/products/product-card'
import { AddToCartSection } from './add-to-cart-section'
import { ReviewSection } from './review-section'
import { OrderStatusBadge } from '@/components/ui/badge'
import { formatPrice, formatDate } from '@/lib/utils'
import type { Product } from '@/types'

interface Props {
  params: { slug: string }
}

async function getProduct(slug: string): Promise<Product | null> {
  const supabase = createClient()
  const { data } = await supabase
    .from('products')
    .select(`
      *,
      store:stores(id, name, slug),
      category:categories(id, name),
      images:product_images(id, url, position),
      reviews(
        id, rating, title, body, created_at,
        user:profiles(full_name, avatar_url)
      )
    `)
    .eq('slug', slug)
    .eq('status', 'active')
    .single()

  return data as Product | null
}

async function getRelated(categoryId: string | null, currentId: string): Promise<Product[]> {
  if (!categoryId) return []
  const supabase = createClient()
  const { data } = await supabase
    .from('products')
    .select('*, images:product_images(url, position), category:categories(name), store:stores(name)')
    .eq('category_id', categoryId)
    .eq('status', 'active')
    .neq('id', currentId)
    .limit(6)
  return (data ?? []) as Product[]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct(params.slug)
  if (!product) return { title: 'Product not found' }
  return {
    title: product.name,
    description: product.description ?? undefined,
  }
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct(params.slug)
  if (!product) notFound()

  const related = await getRelated(product.category_id, product.id)
  const images = product.images?.sort((a, b) => a.position - b.position) ?? []
  const avgRating =
    product.reviews?.length
      ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
      : null

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-400 mb-6 flex items-center gap-1.5">
        <a href="/" className="hover:text-navy">Home</a>
        <span>/</span>
        {product.category && (
          <>
            <a href={`/category/${product.category.id}`} className="hover:text-navy">
              {product.category.name}
            </a>
            <span>/</span>
          </>
        )}
        <span className="text-gray-600 truncate max-w-[200px]">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-8 mb-12">
        {/* Image gallery */}
        <div className="space-y-3">
          <div className="aspect-square rounded-lg overflow-hidden bg-gray-100">
            {images[0] ? (
              <img
                src={images[0].url}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl bg-gradient-to-br from-blue-50 to-blue-100">
                🛍️
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto scrollbar-none">
              {images.map(img => (
                <div key={img.id} className="w-16 h-16 flex-shrink-0 rounded overflow-hidden bg-gray-100 border border-gray-200">
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="flex flex-col gap-4">
          {product.category && (
            <a
              href={`/category/${product.category.id}`}
              className="text-xs font-bold text-accent uppercase tracking-wide hover:underline w-fit"
            >
              {product.category.name}
            </a>
          )}

          <h1 className="text-2xl font-extrabold text-navy leading-tight">{product.name}</h1>

          {/* Rating */}
          {avgRating !== null && (
            <div className="flex items-center gap-2">
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map(star => (
                  <span key={star} className={star <= Math.round(avgRating) ? 'text-gold' : 'text-gray-200'}>
                    ★
                  </span>
                ))}
              </div>
              <span className="text-sm text-gray-500">
                {avgRating.toFixed(1)} ({product.reviews?.length} review{product.reviews?.length !== 1 ? 's' : ''})
              </span>
            </div>
          )}

          <div className="text-3xl font-extrabold text-navy">{formatPrice(product.price)}</div>

          {product.store && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500">Sold by</span>
              <a href={`/stores/${product.store.slug}`} className="font-semibold text-accent hover:underline">
                {product.store.name}
              </a>
            </div>
          )}

          {product.description && (
            <div className="text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-4">
              {product.description}
            </div>
          )}

          {/* Add to cart — Client Component */}
          <AddToCartSection product={product} />
        </div>
      </div>

      {/* Reviews */}
      <ReviewSection product={product} />

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-bold text-navy mb-5">Related Products</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {related.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  )
}
