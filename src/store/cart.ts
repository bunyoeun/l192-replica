'use client'

import { create } from 'zustand'
import { persist, subscribeWithSelector } from 'zustand/middleware'
import type { CartItem } from '@/types'

interface CartStore {
  items: CartItem[]
  isOpen: boolean

  // Actions
  setItems: (items: CartItem[]) => void
  addItem: (item: CartItem) => void
  removeItem: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  clearItems: () => void
  openCart: () => void
  closeCart: () => void
  toggleCart: () => void

  // Computed (called as functions to avoid stale closures)
  itemCount: () => number
  subtotal: () => number
}

export const useCartStore = create<CartStore>()(
  subscribeWithSelector(
    persist(
      (set, get) => ({
        items: [],
        isOpen: false,

        setItems: (items) => set({ items }),

        addItem: (newItem) =>
          set((state) => {
            const existing = state.items.find(
              (i) => i.product_id === newItem.product_id
            )
            if (existing) {
              return {
                items: state.items.map((i) =>
                  i.product_id === newItem.product_id
                    ? { ...i, quantity: i.quantity + newItem.quantity }
                    : i
                ),
              }
            }
            return { items: [...state.items, newItem] }
          }),

        removeItem: (id) =>
          set((state) => ({
            items: state.items.filter((i) => i.id !== id),
          })),

        updateQuantity: (id, quantity) =>
          set((state) => {
            if (quantity <= 0) {
              return { items: state.items.filter((i) => i.id !== id) }
            }
            return {
              items: state.items.map((i) =>
                i.id === id ? { ...i, quantity } : i
              ),
            }
          }),

        clearItems: () => set({ items: [] }),

        openCart: () => set({ isOpen: true }),
        closeCart: () => set({ isOpen: false }),
        toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

        itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

        subtotal: () =>
          get().items.reduce(
            (sum, i) => sum + (i.product?.price ?? 0) * i.quantity,
            0
          ),
      }),
      {
        name: 'l198-cart',
        // Only persist item IDs + quantities — product data comes from server
        partialize: (state) =>
          ({
            items: state.items.map(({ id, product_id, quantity, user_id, created_at }) => ({
              id,
              product_id,
              quantity,
              user_id,
              created_at,
            })),
          }) as Partial<CartStore>,
      }
    )
  )
)
