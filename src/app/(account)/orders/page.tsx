import Link from 'next/link'
import type { Metadata } from 'next'
import { getOrders } from '@/lib/actions/orders'
import { OrderStatusBadge } from '@/components/ui/badge'
import { formatPrice, formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'My Orders' }
export const dynamic = 'force-dynamic'

export default async function OrdersPage() {
  const orders = await getOrders()

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold text-navy mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <p className="text-4xl mb-4">📦</p>
          <h2 className="font-bold text-gray-700 mb-2">No orders yet</h2>
          <p className="text-sm text-gray-500 mb-6">When you place an order, it will appear here.</p>
          <Link
            href="/"
            className="bg-navy text-white font-bold px-6 py-3 rounded text-sm hover:bg-navy-light transition-colors"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.id} className="bg-white rounded-lg shadow-sm overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-200">
                <div>
                  <span className="font-bold text-xs text-gray-700">
                    Order #{order.id.slice(0, 8).toUpperCase()}
                  </span>
                  <span className="text-xs text-gray-400 ml-3">{formatDate(order.created_at)}</span>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>

              {/* Items */}
              <div className="px-5 py-4">
                {order.items?.slice(0, 3).map(item => (
                  <div key={item.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                    <div className="w-10 h-10 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                      {item.product_image_url ? (
                        <img src={item.product_image_url} alt={item.product_name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">🛍️</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.product_name}</p>
                      <p className="text-xs text-gray-500">
                        {item.quantity} × {formatPrice(item.unit_price)}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-navy">{formatPrice(item.subtotal)}</span>
                  </div>
                ))}
                {(order.items?.length ?? 0) > 3 && (
                  <p className="text-xs text-gray-400 mt-2 pl-13">
                    +{(order.items?.length ?? 0) - 3} more item{(order.items?.length ?? 0) - 3 !== 1 ? 's' : ''}
                  </p>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
                <div className="text-sm">
                  <span className="text-gray-500">Total: </span>
                  <span className="font-extrabold text-navy">{formatPrice(order.total)}</span>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="text-xs font-semibold text-accent border border-accent rounded px-3 py-1.5 hover:bg-accent hover:text-white transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
