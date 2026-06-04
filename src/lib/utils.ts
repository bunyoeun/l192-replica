import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { OrderStatus, ProductStatus } from '@/types'

// ── Tailwind ──────────────────────────────────────────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ── Formatting ────────────────────────────────────────────────────────────────

export function formatPrice(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(dateString))
}

export function formatDateTime(dateString: string): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateString))
}

// ── Order / Product helpers ───────────────────────────────────────────────────

export const ORDER_STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; color: string; bg: string }
> = {
  pending:    { label: 'Pending',    color: '#7c3aed', bg: '#f5f3ff' },
  confirmed:  { label: 'Confirmed',  color: '#059669', bg: '#ecfdf5' },
  processing: { label: 'Processing', color: '#1d4ed8', bg: '#eff6ff' },
  shipped:    { label: 'Shipped',    color: '#d97706', bg: '#fff8e1' },
  delivered:  { label: 'Delivered',  color: '#16a34a', bg: '#f0fdf4' },
  cancelled:  { label: 'Cancelled',  color: '#dc2626', bg: '#fef2f2' },
  refunded:   { label: 'Refunded',   color: '#c2410c', bg: '#fff7ed' },
}

export const PRODUCT_STATUS_CONFIG: Record<
  ProductStatus,
  { label: string; color: string; bg: string }
> = {
  active:   { label: 'Active',   color: '#16a34a', bg: '#f0fdf4' },
  draft:    { label: 'Draft',    color: '#1d4ed8', bg: '#eff6ff' },
  archived: { label: 'Archived', color: '#dc2626', bg: '#fef2f2' },
}

// ── Slugs ─────────────────────────────────────────────────────────────────────

export function toSlug(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// ── Order calculations ────────────────────────────────────────────────────────

export const SHIPPING_COST = 2.5
export const TAX_RATE = 0.1

export function calculateOrderTotals(subtotal: number) {
  const tax = +(subtotal * TAX_RATE).toFixed(2)
  const total = +(subtotal + SHIPPING_COST + tax).toFixed(2)
  return { subtotal, shippingCost: SHIPPING_COST, tax, total }
}

// ── Truncation ────────────────────────────────────────────────────────────────

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length).trimEnd() + '…'
}

// ── XSS safety ───────────────────────────────────────────────────────────────

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// ── URL helpers ───────────────────────────────────────────────────────────────

export function buildSearchUrl(params: Record<string, string | number | undefined>): string {
  const url = new URLSearchParams()
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== '') url.set(key, String(val))
  }
  const qs = url.toString()
  return qs ? `?${qs}` : ''
}

// ── Initials ──────────────────────────────────────────────────────────────────

export function getInitials(name: string | null | undefined): string {
  if (!name) return 'U'
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}
