'use client'

import { useEffect, useTransition } from 'react'
import Link from 'next/link'
import { X, Trash2, Plus, Minus, ShoppingBag } from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { removeFromCart, updateCartItem } from '@/lib/actions/cart'
import { formatPrice } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SHIPPING_COST, TAX_RATE } from '@/lib/utils'

export function CartDrawer() {
  const { isOpen, closeCart, items, removeItem, updateQuantity } = useCartStore()
  const [isPending, startTransition] = useTransition()

  // Prevent body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const subtotal = items.reduce((sum, i) => sum + (i.product?.price ?? 0) * i.quantity, 0)
  const tax = +(subtotal * TAX_RATE).toFixed(2)
  const total = +(subtotal + SHIPPING_COST + tax).toFixed(2)

  const handleRemove = (id: string) => {
    removeItem(id) // optimistic
    startTransition(() => removeFromCart(id))
  }

  const handleQuantity = (id: string, qty: number) => {
    updateQuantity(id, qty) // optimistic
    startTransition(() => updateCartItem(id, qty))
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40 animate-fade-in"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 flex flex-col shadow-lg animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="font-bold text-navy text-lg">
            Shopping Cart
            {items.length > 0 && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                ({items.length} item{items.length !== 1 ? 's' : ''})
              </span>
            )}
          </h2>
          <button
            onClick={closeCart}
            className="p-1.5 hover:bg-gray-100 rounded transition-colors text-gray-500"
            aria-label="Close cart"
          >
            <X size={20} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
              <ShoppingBag size={56} className="text-gray-200" />
              <div>
                <p className="font-semibold text-gray-700 mb-1">Your cart is empty</p>
                <p className="text-sm text-gray-500">Add some products to get started</p>
              </div>
              <Button onClick={closeCart} variant="outline" size="sm" asChild>
                <Link href="/">Browse Products</Link>
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {items.map(item => {
                const imgUrl = item.product?.images?.sort((a, b) => a.position - b.position)?.[0]?.url
                return (
                  <li key={item.id} className="flex gap-3">
                    {/* Image */}
                    <div className="w-16 h-16 flex-shrink-0 rounded bg-gray-100 overflow-hidden">
                      {imgUrl ? (
                        <img src={imgUrl} alt={item.product?.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl">🛍️</div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/products/${item.product?.slug}`}
                        className="text-sm font-semibold text-navy hover:text-accent line-clamp-2 leading-tight"
                        onClick={closeCart}
                      >
                        {item.product?.name}
                      </Link>
                      <p className="text-sm font-bold text-navy mt-1">
                        {formatPrice((item.product?.price ?? 0) * item.quantity)}
                      </p>

                      {/* Quantity controls */}
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => handleQuantity(item.id, item.quantity - 1)}
                          disabled={isPending}
                          className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center hover:border-navy transition-colors disabled:opacity-50"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={10} />
                        </button>
                        <span className="text-sm font-semibold w-6 text-center">{item.quantity}</span>
                        <button
                          onClick={() => handleQuantity(item.id, item.quantity + 1)}
                          disabled={isPending || item.quantity >= 99}
                          className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center hover:border-navy transition-colors disabled:opacity-50"
                          aria-label="Increase quantity"
                        >
                          <Plus size={10} />
                        </button>

                        <button
                          onClick={() => handleRemove(item.id)}
                          disabled={isPending}
                          className="ml-auto p-1 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                          aria-label="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-gray-200 px-5 py-4 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span>{formatPrice(SHIPPING_COST)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Tax (10%)</span>
                <span>{formatPrice(tax)}</span>
              </div>
              <div className="flex justify-between font-bold text-navy text-base pt-1 border-t border-gray-200">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            <Button
              fullWidth
              size="lg"
              asChild
              onClick={closeCart}
            >
              <Link href="/account/checkout">Proceed to Checkout →</Link>
            </Button>

            <button
              onClick={closeCart}
              className="w-full text-sm text-gray-500 hover:text-navy transition-colors text-center"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </>
  )
}
