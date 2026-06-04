'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { addToCartSchema, updateCartItemSchema } from '@/lib/validations'
import type { ApiResult, CartItem } from '@/types'

export async function getCart(): Promise<CartItem[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('cart_items')
    .select(`
      *,
      product:products (
        id, name, price, slug, status,
        images:product_images (url, position)
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function addToCart(
  productId: string,
  quantity = 1
): Promise<ApiResult<CartItem>> {
  const parsed = addToCartSchema.safeParse({ productId, quantity })
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message }
  }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Please sign in to add items to your cart' }

  // Verify product is active
  const { data: product } = await supabase
    .from('products')
    .select('id, status')
    .eq('id', parsed.data.productId)
    .eq('status', 'active')
    .single()

  if (!product) return { success: false, error: 'Product is not available' }

  // Upsert: increment quantity if already in cart
  const { data: existing } = await supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('user_id', user.id)
    .eq('product_id', parsed.data.productId)
    .single()

  let result
  if (existing) {
    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity: existing.quantity + parsed.data.quantity })
      .eq('id', existing.id)
      .select('*')
      .single()
    if (error) return { success: false, error: error.message }
    result = data
  } else {
    const { data, error } = await supabase
      .from('cart_items')
      .insert({ user_id: user.id, product_id: parsed.data.productId, quantity: parsed.data.quantity })
      .select('*')
      .single()
    if (error) return { success: false, error: error.message }
    result = data
  }

  revalidatePath('/', 'layout')
  return { success: true, data: result }
}

export async function updateCartItem(
  cartItemId: string,
  quantity: number
): Promise<ApiResult<null>> {
  const parsed = updateCartItemSchema.safeParse({ cartItemId, quantity })
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message }
  }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  if (parsed.data.quantity <= 0) {
    return removeFromCart(cartItemId)
  }

  const { error } = await supabase
    .from('cart_items')
    .update({ quantity: parsed.data.quantity })
    .eq('id', cartItemId)
    .eq('user_id', user.id) // security: ensure ownership

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  return { success: true, data: null }
}

export async function removeFromCart(cartItemId: string): Promise<ApiResult<null>> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', cartItemId)
    .eq('user_id', user.id) // security: ensure ownership

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  return { success: true, data: null }
}

export async function clearCart(): Promise<ApiResult<null>> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('user_id', user.id)

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  return { success: true, data: null }
}

export async function getCartCount(): Promise<number> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 0

  const { count } = await supabase
    .from('cart_items')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)

  return count ?? 0
}
