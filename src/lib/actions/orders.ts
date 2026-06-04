'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { placeOrderSchema, addReviewSchema } from '@/lib/validations'
import { calculateOrderTotals } from '@/lib/utils'
import type { ApiResult, Order } from '@/types'

export async function getOrders(): Promise<Order[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function getOrder(orderId: string): Promise<Order | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('orders')
    .select(`
      *,
      items:order_items(*),
      shipping_address:addresses(*)
    `)
    .eq('id', orderId)
    .eq('user_id', user.id) // users can only see their own orders
    .single()

  return data
}

export async function placeOrder(
  input: { shippingAddressId: string; notes?: string }
): Promise<ApiResult<{ orderId: string }>> {
  const parsed = placeOrderSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message }
  }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Please sign in to place an order' }

  // Fetch cart with product details
  const { data: cartItems, error: cartError } = await supabase
    .from('cart_items')
    .select(`
      *,
      product:products (
        id, name, price, status, store_id,
        images:product_images (url, position)
      )
    `)
    .eq('user_id', user.id)

  if (cartError) return { success: false, error: cartError.message }
  if (!cartItems?.length) return { success: false, error: 'Your cart is empty' }

  // Validate all products are still active
  const unavailable = cartItems.filter(i => i.product?.status !== 'active')
  if (unavailable.length) {
    return {
      success: false,
      error: `Some items are no longer available: ${unavailable.map(i => i.product?.name).join(', ')}`,
    }
  }

  // Calculate totals server-side (never trust client)
  const rawSubtotal = cartItems.reduce(
    (sum, item) => sum + (item.product!.price * item.quantity),
    0
  )
  const subtotal = +rawSubtotal.toFixed(2)
  const { shippingCost, tax, total } = calculateOrderTotals(subtotal)

  // Create the order in a transaction-like sequence
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      shipping_address_id: parsed.data.shippingAddressId,
      subtotal,
      shipping_cost: shippingCost,
      tax,
      total,
      notes: parsed.data.notes ?? null,
      status: 'pending',
    })
    .select()
    .single()

  if (orderError) return { success: false, error: orderError.message }

  // Snapshot order items (price lock at purchase time)
  const orderItems = cartItems.map(item => ({
    order_id: order.id,
    product_id: item.product!.id,
    store_id: item.product!.store_id,
    product_name: item.product!.name,
    product_image_url: item.product!.images?.sort((a: { position: number }, b: { position: number }) => a.position - b.position)?.[0]?.url ?? null,
    unit_price: item.product!.price,
    quantity: item.quantity,
    subtotal: +(item.product!.price * item.quantity).toFixed(2),
  }))

  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(orderItems)

  if (itemsError) {
    // Rollback: delete the created order
    await supabase.from('orders').delete().eq('id', order.id)
    return { success: false, error: 'Failed to create order items. Please try again.' }
  }

  // Clear cart after successful order
  await supabase.from('cart_items').delete().eq('user_id', user.id)

  revalidatePath('/account/orders')
  revalidatePath('/', 'layout')

  return { success: true, data: { orderId: order.id } }
}

export async function addReview(input: {
  productId: string
  rating: number
  title?: string
  body?: string
}): Promise<ApiResult<null>> {
  const parsed = addReviewSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message }
  }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Please sign in to leave a review' }

  const { error } = await supabase.from('reviews').upsert({
    product_id: parsed.data.productId,
    user_id: user.id,
    rating: parsed.data.rating,
    title: parsed.data.title ?? null,
    body: parsed.data.body ?? null,
  })

  if (error) return { success: false, error: error.message }

  revalidatePath(`/products/${parsed.data.productId}`)
  return { success: true, data: null }
}

export async function getAddresses() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', user.id)
    .order('is_default', { ascending: false })

  return data ?? []
}

export async function addAddress(input: {
  label: string
  line1: string
  line2?: string
  city: string
  country: string
  postal_code: string
  is_default?: boolean
}): Promise<ApiResult<null>> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  if (input.is_default) {
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', user.id)
  }

  const { error } = await supabase
    .from('addresses')
    .insert({ ...input, user_id: user.id })

  if (error) return { success: false, error: error.message }

  revalidatePath('/account/checkout')
  return { success: true, data: null }
}
