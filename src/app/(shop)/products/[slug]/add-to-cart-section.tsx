'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ShoppingCart, Zap, Minus, Plus } from 'lucide-react'
import { addToCart } from '@/lib/actions/cart'
import { useCartStore } from '@/store/cart'
import { Button } from '@/components/ui/button'
import type { Product } from '@/types'

export function AddToCartSection({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1)
  const [isPending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<string | null>(null)
  const { addItem, openCart } = useCartStore()
  const router = useRouter()

  const handleAddToCart = () => {
    startTransition(async () => {
      const result = await addToCart(product.id, quantity)
      if (result.success) {
        addItem({ ...result.data, product })
        openCart()
        setFeedback('Added to cart!')
        setTimeout(() => setFeedback(null), 2000)
      } else {
        setFeedback(result.error)
      }
    })
  }

  const handleBuyNow = () => {
    startTransition(async () => {
      const result = await addToCart(product.id, quantity)
      if (result.success) {
        addItem({ ...result.data, product })
        router.push('/account/checkout')
      } else {
        setFeedback(result.error)
      }
    })
  }

  return (
    <div className="space-y-4 pt-4 border-t border-gray-100">
      {/* Quantity */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold text-gray-700 w-20">Quantity</span>
        <div className="flex items-center border border-gray-200 rounded overflow-hidden">
          <button
            onClick={() => setQuantity(q => Math.max(1, q - 1))}
            className="w-9 h-9 flex items-center justify-center hover:bg-gray-100 transition-colors"
            aria-label="Decrease"
          >
            <Minus size={14} />
          </button>
          <span className="w-12 text-center text-sm font-semibold">{quantity}</span>
          <button
            onClick={() => setQuantity(q => Math.min(99, q + 1))}
            className="w-9 h-9 flex items-center justify-center hover:bg-gray-100 transition-colors"
            aria-label="Increase"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <Button
          onClick={handleAddToCart}
          disabled={isPending}
          variant="outline"
          size="lg"
          className="flex-1"
        >
          <ShoppingCart size={16} />
          Add to Cart
        </Button>
        <Button
          onClick={handleBuyNow}
          disabled={isPending}
          size="lg"
          className="flex-1"
        >
          <Zap size={16} />
          Buy Now
        </Button>
      </div>

      {/* Feedback */}
      {feedback && (
        <p className={`text-sm font-medium ${feedback.includes('!') ? 'text-green-600' : 'text-red-600'}`}>
          {feedback}
        </p>
      )}

      {/* Trust badges */}
      <div className="flex flex-wrap gap-3 pt-2 text-xs text-gray-500">
        {['🛡️ Buyer protection', '🔄 Easy returns', '🚀 Fast delivery'].map(t => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  )
}
