'use client'

import { ShoppingCart } from 'lucide-react'
import { useCartStore } from '@/store/cart'

interface CartButtonProps {
  initialCount: number
}

export function CartButton({ initialCount }: CartButtonProps) {
  const { itemCount, toggleCart } = useCartStore()
  const count = itemCount() || initialCount

  return (
    <button
      onClick={toggleCart}
      className="relative flex flex-col items-center gap-0.5 text-white/90 hover:bg-white/10 px-2.5 py-1.5 rounded text-xs min-w-12 transition-colors"
      aria-label={`Cart (${count} items)`}
    >
      <ShoppingCart size={20} />
      <span>Cart</span>
      {count > 0 && (
        <span className="absolute -top-0.5 right-1 min-w-5 h-5 bg-gold text-navy-dark text-xs font-black rounded-full flex items-center justify-center px-1">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  )
}
