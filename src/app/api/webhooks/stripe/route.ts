import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/server'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
})

/**
 * POST /api/webhooks/stripe
 * Processes Stripe payment events and updates order status accordingly.
 * Must be registered in Stripe Dashboard → Webhooks.
 *
 * Events handled:
 *   - payment_intent.succeeded  → mark order as confirmed
 *   - payment_intent.payment_failed → mark order as cancelled
 */
export async function POST(request: NextRequest) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid signature'
    return NextResponse.json({ error: `Webhook Error: ${message}` }, { status: 400 })
  }

  const supabase = createAdminClient()

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const pi = event.data.object as Stripe.PaymentIntent
      const orderId = pi.metadata?.order_id

      if (orderId) {
        await supabase
          .from('orders')
          .update({ status: 'confirmed' })
          .eq('id', orderId)

        // Send notification to user (can hook into a notification service here)
        await supabase.from('notifications').insert({
          user_id: pi.metadata.user_id,
          type: 'order',
          title: 'Payment confirmed!',
          body: `Your order #${orderId.slice(0, 8).toUpperCase()} has been paid and is being processed.`,
          read: false,
        })
      }
      break
    }

    case 'payment_intent.payment_failed': {
      const pi = event.data.object as Stripe.PaymentIntent
      const orderId = pi.metadata?.order_id

      if (orderId) {
        await supabase
          .from('orders')
          .update({ status: 'cancelled' })
          .eq('id', orderId)
      }
      break
    }

    default:
      // Unknown event type — acknowledge but don't process
      break
  }

  return NextResponse.json({ received: true })
}
