'use client'

import { useEffect } from 'react'
import { useCartStore } from '@/store/cart'
import { createClient } from '@/lib/supabase/client'

interface ProvidersProps {
  children: React.ReactNode
}

/**
 * Client-side providers:
 * - Syncs cart with DB when the user logs in/out
 * - Sets up Supabase auth state listener
 */
export function Providers({ children }: ProvidersProps) {
  const { setItems, clearItems } = useCartStore()

  useEffect(() => {
    const supabase = createClient()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          // Sync server cart to local store on login
          const { data } = await supabase
            .from('cart_items')
            .select(`
              *,
              product:products(
                id, name, price, slug,
                images:product_images(url, position)
              )
            `)
            .eq('user_id', session.user.id)
          setItems(data ?? [])
        }

        if (event === 'SIGNED_OUT') {
          clearItems()
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [setItems, clearItems])

  return <>{children}</>
}
