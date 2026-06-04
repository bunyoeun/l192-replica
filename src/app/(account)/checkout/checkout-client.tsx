'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { MapPin, Plus, CreditCard, CheckCircle2 } from 'lucide-react'
import { placeOrder, addAddress } from '@/lib/actions/orders'
import { useCartStore } from '@/store/cart'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Address, CartItem } from '@/types'

interface Props {
  addresses: Address[]
  cartItems: CartItem[]
}

type Step = 'address' | 'payment' | 'processing'

export function CheckoutClient({ addresses: initialAddresses, cartItems }: Props) {
  const router = useRouter()
  const [step, setStep] = useState<Step>('address')
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    initialAddresses.find(a => a.is_default)?.id ?? initialAddresses[0]?.id ?? null
  )
  const [addresses, setAddresses] = useState(initialAddresses)
  const [showAddForm, setShowAddForm] = useState(addresses.length === 0)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [orderId, setOrderId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const { clearItems } = useCartStore()

  // ── Step 1: Address ──────────────────────────────────────────────────────────

  const handleAddAddress = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await addAddress({
        label: fd.get('label') as string,
        line1: fd.get('line1') as string,
        line2: (fd.get('line2') as string) || undefined,
        city: fd.get('city') as string,
        country: (fd.get('country') as string) || 'KH',
        postal_code: (fd.get('postal_code') as string) || '00000',
        is_default: addresses.length === 0,
      })
      if (result.success) {
        // Re-fetch addresses by reloading — simpler than managing state manually
        router.refresh()
        setShowAddForm(false)
      } else {
        setError(result.error)
      }
    })
  }

  // ── Step 2: Payment ──────────────────────────────────────────────────────────

  const handlePlaceOrder = () => {
    if (!selectedAddressId) { setError('Please select a shipping address'); return }
    setStep('processing')
    startTransition(async () => {
      const result = await placeOrder({ shippingAddressId: selectedAddressId, notes })
      if (result.success) {
        clearItems()
        setOrderId(result.data.orderId)
        setStep('payment') // show success state
      } else {
        setError(result.error)
        setStep('payment')
      }
    })
  }

  // ── Success screen ───────────────────────────────────────────────────────────

  if (orderId) {
    return (
      <div className="text-center py-12">
        <CheckCircle2 size={56} className="text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-extrabold text-navy mb-2">Order Placed!</h2>
        <p className="text-gray-500 mb-2">
          Your order <strong className="text-navy">#{orderId.slice(0,8).toUpperCase()}</strong> has been received.
        </p>
        <p className="text-sm text-gray-400 mb-8">We&apos;ll send updates to your email.</p>
        <div className="flex gap-3 justify-center">
          <Button onClick={() => router.push('/account/orders')} size="lg">
            View My Orders
          </Button>
          <Button onClick={() => router.push('/')} variant="outline" size="lg">
            Keep Shopping
          </Button>
        </div>
      </div>
    )
  }

  // ── Processing overlay ───────────────────────────────────────────────────────

  if (step === 'processing') {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-14 h-14 border-4 border-navy/20 border-t-navy rounded-full animate-spin" />
        <p className="font-semibold text-navy">Processing your order…</p>
        <p className="text-sm text-gray-400">Please don&apos;t close this page</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Shipping address */}
      <div className="bg-white rounded-lg shadow-sm p-5">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-7 h-7 rounded-full bg-navy text-white text-xs font-bold flex items-center justify-center">1</div>
          <h2 className="font-bold text-navy">Shipping Address</h2>
        </div>

        {/* Saved addresses */}
        {addresses.length > 0 && (
          <div className="space-y-2 mb-4">
            {addresses.map(addr => (
              <label
                key={addr.id}
                className={`flex items-start gap-3 border rounded-lg p-3.5 cursor-pointer transition-colors ${
                  selectedAddressId === addr.id ? 'border-navy bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  value={addr.id}
                  checked={selectedAddressId === addr.id}
                  onChange={() => setSelectedAddressId(addr.id)}
                  className="mt-0.5"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{addr.label}</span>
                    {addr.is_default && (
                      <span className="bg-navy text-white text-xs px-2 py-0.5 rounded font-semibold">Default</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-0.5">
                    {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.country} {addr.postal_code}
                  </p>
                </div>
              </label>
            ))}
          </div>
        )}

        {/* Add new address form */}
        {showAddForm ? (
          <form onSubmit={handleAddAddress} className="space-y-3 bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-sm text-navy">New Address</h3>
            <div className="grid grid-cols-2 gap-3">
              <Input name="label" label="Label" placeholder="Home" defaultValue="Home" />
              <Input name="country" label="Country" placeholder="KH" defaultValue="KH" />
            </div>
            <Input name="line1" label="Street Address" placeholder="Street, building, unit" required />
            <Input name="line2" label="Address Line 2 (optional)" placeholder="Apartment, floor…" />
            <div className="grid grid-cols-2 gap-3">
              <Input name="city" label="City" placeholder="Phnom Penh" required />
              <Input name="postal_code" label="Postal Code" placeholder="12000" />
            </div>
            <div className="flex gap-2">
              <Button type="submit" loading={isPending} size="sm">Save Address</Button>
              {addresses.length > 0 && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        ) : (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 text-sm text-accent font-semibold hover:underline"
          >
            <Plus size={14} /> Add new address
          </button>
        )}
      </div>

      {/* Step 2: Payment */}
      <div className="bg-white rounded-lg shadow-sm p-5">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-7 h-7 rounded-full bg-navy text-white text-xs font-bold flex items-center justify-center">2</div>
          <h2 className="font-bold text-navy">Payment</h2>
        </div>

        {/* Payment methods (MVP: Cash on Delivery only) */}
        <label className="flex items-center gap-3 border border-navy bg-blue-50 rounded-lg p-3.5 cursor-pointer mb-4">
          <input type="radio" defaultChecked />
          <CreditCard size={18} className="text-navy" />
          <div>
            <p className="font-semibold text-sm">Cash on Delivery</p>
            <p className="text-xs text-gray-500">Pay when your order arrives</p>
          </div>
        </label>

        <div>
          <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1.5">
            Order Notes (optional)
          </label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Special instructions for your order…"
            rows={3}
            className="w-full border border-gray-200 rounded px-3 py-2 text-sm font-sans outline-none focus:border-navy resize-none"
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-4 py-3">
          {error}
        </p>
      )}

      <Button
        onClick={handlePlaceOrder}
        disabled={!selectedAddressId || isPending}
        size="lg"
        fullWidth
      >
        Place Order →
      </Button>
    </div>
  )
}
