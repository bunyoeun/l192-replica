import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { placeOrderSchema } from '@/lib/validations'
import { calculateOrderTotals } from '@/lib/utils'

export const dynamic = 'force-dynamic'

/**
 * GET /api/orders
 * Returns the current user's orders. Used by external clients (mobile app).
 */
export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ data })
}

/**
 * POST /api/orders
 * Place a new order from the current cart.
 */
export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const parsed = placeOrderSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    )
  }

  // Fetch cart
  const { data: cartItems } = await supabase
    .from('cart_items')
    .select('*, product:products(id, name, price, status, store_id, images:product_images(url, position))')
    .eq('user_id', user.id)

  if (!cartItems?.length) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
  }

  const unavailable = cartItems.filter(i => i.product?.status !== 'active')
  if (unavailable.length) {
    return NextResponse.json(
      { error: `Unavailable items: ${unavailable.map(i => i.product?.name).join(', ')}` },
      { status: 400 }
    )
  }

  const subtotal = +cartItems
    .reduce((sum, i) => sum + i.product!.price * i.quantity, 0)
    .toFixed(2)
  const { shippingCost, tax, total } = calculateOrderTotals(subtotal)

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

  if (orderError) return NextResponse.json({ error: orderError.message }, { status: 500 })

  const orderItems = cartItems.map(item => ({
    order_id: order.id,
    product_id: item.product!.id,
    store_id: item.product!.store_id,
    product_name: item.product!.name,
    product_image_url: item.product!.images?.sort((a: {position: number}, b: {position: number}) => a.position - b.position)?.[0]?.url ?? null,
    unit_price: item.product!.price,
    quantity: item.quantity,
    subtotal: +(item.product!.price * item.quantity).toFixed(2),
  }))

  const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
  if (itemsError) {
    await supabase.from('orders').delete().eq('id', order.id)
    return NextResponse.json({ error: 'Failed to create order items' }, { status: 500 })
  }

  await supabase.from('cart_items').delete().eq('user_id', user.id)

  return NextResponse.json({ data: { orderId: order.id } }, { status: 201 })
}
