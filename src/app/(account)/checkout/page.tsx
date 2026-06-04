import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { getCart } from '@/lib/actions/cart'
import { getAddresses } from '@/lib/actions/orders'
import { CheckoutClient } from './checkout-client'
import { formatPrice, SHIPPING_COST, TAX_RATE } from '@/lib/utils'

export const metadata: Metadata = { title: 'Checkout' }

// Disable caching — cart and addresses change frequently
export const dynamic = 'force-dynamic'

export default async function CheckoutPage() {
  const [cart, addresses] = await Promise.all([getCart(), getAddresses()])

  if (!cart.length) {
    redirect('/')
  }

  const subtotal = cart.reduce((sum, item) => sum + (item.product?.price ?? 0) * item.quantity, 0)
  const tax = +(subtotal * TAX_RATE).toFixed(2)
  const total = +(subtotal + SHIPPING_COST + tax).toFixed(2)

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold text-navy mb-8">Checkout</h1>

      <div className="grid md:grid-cols-5 gap-8">
        {/* Left: Address + Payment form */}
        <div className="md:col-span-3">
          <CheckoutClient addresses={addresses} cartItems={cart} />
        </div>

        {/* Right: Order summary */}
        <div className="md:col-span-2">
          <div className="bg-white rounded-lg shadow-sm p-5 sticky top-20">
            <h2 className="font-bold text-navy mb-4">Order Summary</h2>

            <ul className="space-y-3 mb-4">
              {cart.map(item => {
                const imgUrl = item.product?.images?.sort((a, b) => a.position - b.position)?.[0]?.url
                return (
                  <li key={item.id} className="flex gap-3">
                    <div className="w-12 h-12 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                      {imgUrl ? (
                        <img src={imgUrl} alt={item.product?.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xl">🛍️</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 line-clamp-2 leading-tight">
                        {item.product?.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-sm font-bold text-navy flex-shrink-0">
                      {formatPrice((item.product?.price ?? 0) * item.quantity)}
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="border-t border-gray-200 pt-4 space-y-2 text-sm">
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
              <div className="flex justify-between font-extrabold text-navy text-base border-t border-gray-200 pt-2 mt-2">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
