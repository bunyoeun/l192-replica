import { cn } from '@/lib/utils'
import type { OrderStatus, ProductStatus } from '@/types'
import { ORDER_STATUS_CONFIG, PRODUCT_STATUS_CONFIG } from '@/lib/utils'

interface BadgeProps {
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
}

export function Badge({ children, className, style }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm text-xs font-bold',
        className
      )}
      style={style}
    >
      {children}
    </span>
  )
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const config = ORDER_STATUS_CONFIG[status] ?? { label: status, color: '#666', bg: '#f5f5f5' }
  return (
    <Badge style={{ color: config.color, background: config.bg }}>
      {config.label}
    </Badge>
  )
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const config = PRODUCT_STATUS_CONFIG[status] ?? { label: status, color: '#666', bg: '#f5f5f5' }
  return (
    <Badge style={{ color: config.color, background: config.bg }}>
      ● {config.label}
    </Badge>
  )
}

export function RoleBadge({ role }: { role: string }) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    admin:  { label: '🛡️ Admin',  color: '#7e22ce', bg: '#fdf4ff' },
    seller: { label: '🏪 Seller', color: '#d97706', bg: '#fff8e1' },
    buyer:  { label: '👤 Buyer',  color: '#1d4ed8', bg: '#eff6ff' },
  }
  const config = map[role] ?? { label: role, color: '#666', bg: '#f5f5f5' }
  return <Badge style={{ color: config.color, background: config.bg }}>{config.label}</Badge>
}
