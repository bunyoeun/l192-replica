'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ShoppingCart, Heart } from 'lucide-react'
import { addToCart } from '@/lib/actions/cart'
import { useCartStore } from '@/store/cart'
import { formatPrice, truncate } from '@/lib/utils'
import type { Product } from '@/types'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const [isPending, startTransition] = useTransition()
  const [added, setAdded] = useState(false)
  const { addItem, openCart } = useCartStore()

  const imgUrl = product.images?.sort((a, b) => a.position - b.position)?.[0]?.url

  const handleAddToCart = () => {
    startTransition(async () => {
      const result = await addToCart(product.id, 1)
      if (result.success) {
        // Optimistic update to cart store
        addItem({
          id: result.data.id,
          user_id: result.data.user_id,
          product_id: product.id,
          quantity: 1,
          created_at: new Date().toISOString(),
          product,
        })
        setAdded(true)
        openCart()
        setTimeout(() => setAdded(false), 2000)
      }
    })
  }

  return (
    <article className="group bg-white rounded shadow-sm hover:shadow transition-shadow duration-200 overflow-hidden flex flex-col">
      {/* Image */}
      <Link href={`/products/${product.slug}`} className="block relative aspect-square overflow-hidden bg-gray-50">
        {imgUrl ? (
          <Image
            src={imgUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 text-4xl">
            🛍️
          </div>
        )}
      </Link>

      {/* Info */}
      <div className="p-3 flex flex-col flex-1 gap-2">
        <div>
          {product.category && (
            <p className="text-xs text-gray-400 font-medium mb-0.5">{product.category.name}</p>
          )}
          <Link href={`/products/${product.slug}`}>
            <h3 className="text-sm font-semibold text-gray-900 hover:text-accent transition-colors leading-snug line-clamp-2">
              {product.name}
            </h3>
          </Link>
        </div>

        {product.store && (
          <p className="text-xs text-gray-400 truncate">by {product.store.name}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="text-base font-bold text-navy">{formatPrice(product.price)}</span>

          <button
            onClick={handleAddToCart}
            disabled={isPending}
            className={`
              flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-all
              ${added
                ? 'bg-green-600 text-white'
                : 'bg-navy text-white hover:bg-navy-light'
              }
              disabled:opacity-60 disabled:cursor-not-allowed
            `}
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingCart size={13} />
            {isPending ? '…' : added ? 'Added!' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  )
}
