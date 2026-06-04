import type { Metadata } from 'next'
import {
  getAdminStats,
  adminGetOrders,
  adminGetProducts,
  adminGetUsers,
  adminGetCategories,
} from '@/lib/actions/admin'
import { AdminShell } from './admin-shell'

export const metadata: Metadata = { title: 'Admin Panel' }
export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const [stats, orders, products, users, categories] = await Promise.all([
    getAdminStats(),
    adminGetOrders(),
    adminGetProducts(),
    adminGetUsers(),
    adminGetCategories(),
  ])

  return (
    <AdminShell
      stats={stats}
      orders={orders}
      products={products}
      users={users}
      categories={categories}
    />
  )
}
