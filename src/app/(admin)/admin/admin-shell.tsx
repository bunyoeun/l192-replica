'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Tag,
  LogOut,
  Plus,
  X,
} from 'lucide-react'
import {
  adminUpdateOrderStatus,
  adminUpdateUserRole,
  adminCreateProduct,
  adminUpdateProduct,
  adminCreateCategory,
  adminDeleteCategory,
} from '@/lib/actions/admin'
import { signOut } from '@/lib/actions/auth'
import { OrderStatusBadge, ProductStatusBadge, RoleBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea, Select } from '@/components/ui/input'
import { formatPrice, formatDate, toSlug } from '@/lib/utils'
import type { AdminStats, Order, Product, Profile, Category } from '@/types'

type Section = 'dashboard' | 'orders' | 'products' | 'users' | 'categories'

interface Props {
  stats: AdminStats
  orders: Order[]
  products: Product[]
  users: Profile[]
  categories: Category[]
}

const ORDER_STATUSES = [
  { value: 'pending',    label: 'Pending' },
  { value: 'confirmed',  label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped',    label: 'Shipped' },
  { value: 'delivered',  label: 'Delivered' },
  { value: 'cancelled',  label: 'Cancelled' },
  { value: 'refunded',   label: 'Refunded' },
]

export function AdminShell({ stats, orders, products, users, categories: initialCategories }: Props) {
  const [section, setSection] = useState<Section>('dashboard')
  const [categories, setCategories] = useState(initialCategories)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const [isPending, startTransition] = useTransition()

  // Product form state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [showProductForm, setShowProductForm] = useState(false)
  const [showCatForm, setShowCatForm] = useState(false)

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleOrderStatus = (orderId: string, status: string) => {
    startTransition(async () => {
      const r = await adminUpdateOrderStatus(orderId, status)
      showToast(r.success ? `Status updated to "${status}"` : r.error, r.success)
    })
  }

  const handleUserRole = (userId: string, role: string) => {
    startTransition(async () => {
      const r = await adminUpdateUserRole(userId, role)
      showToast(r.success ? `Role updated to "${role}"` : r.error, r.success)
    })
  }

  const handleSaveProduct = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const input = {
      name: fd.get('name') as string,
      slug: fd.get('slug') as string,
      price: parseFloat(fd.get('price') as string),
      description: (fd.get('description') as string) || undefined,
      category_id: (fd.get('category_id') as string) || null,
      status: fd.get('status') as string,
    }
    startTransition(async () => {
      const r = editingProduct
        ? await adminUpdateProduct(editingProduct.id, input)
        : await adminCreateProduct(input)
      showToast(r.success ? `Product ${editingProduct ? 'updated' : 'created'}!` : r.error, r.success)
      if (r.success) { setShowProductForm(false); setEditingProduct(null) }
    })
  }

  const handleAddCategory = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const name = fd.get('name') as string
    startTransition(async () => {
      const r = await adminCreateCategory(name)
      showToast(r.success ? `Category "${name}" added!` : r.error, r.success)
      if (r.success) { setShowCatForm(false) }
    })
  }

  const handleDeleteCategory = (id: string, name: string) => {
    if (!confirm(`Delete category "${name}"?`)) return
    startTransition(async () => {
      const r = await adminDeleteCategory(id)
      showToast(r.success ? 'Category deleted' : r.error, r.success)
    })
  }

  // ── Sidebar nav item ───────────────────────────────────────────────────────

  const NavItem = ({ id, icon, label, count }: { id: Section; icon: React.ReactNode; label: string; count?: number }) => (
    <button
      onClick={() => setSection(id)}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-all text-left ${
        section === id ? 'bg-gray-100 text-navy font-semibold' : 'text-gray-600 hover:bg-gray-50 hover:text-navy'
      }`}
    >
      <span className="text-lg w-6 text-center">{icon}</span>
      <span className="flex-1">{label}</span>
      {count !== undefined && (
        <span className="bg-navy text-white text-xs font-bold px-2 py-0.5 rounded-full">{count}</span>
      )}
    </button>
  )

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-200 flex flex-col p-3 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-2 py-3 mb-4 border-b border-gray-100">
          <div className="w-8 h-8 bg-gold rounded flex items-center justify-center font-black text-navy-dark text-sm">L1</div>
          <div>
            <span className="font-extrabold text-navy text-sm">L198</span>
            <span className="ml-2 bg-red-100 text-red-700 text-xs font-bold px-1.5 py-0.5 rounded">Admin</span>
          </div>
        </div>

        <nav className="flex flex-col gap-1 flex-1">
          <NavItem id="dashboard"  icon={<LayoutDashboard size={17}/>} label="Dashboard" />
          <NavItem id="orders"     icon={<Package size={17}/>}         label="Orders"     count={orders.length} />
          <NavItem id="products"   icon={<ShoppingBag size={17}/>}     label="Products"   count={products.length} />
          <NavItem id="users"      icon={<Users size={17}/>}           label="Users"      count={users.length} />
          <NavItem id="categories" icon={<Tag size={17}/>}             label="Categories" count={categories.length} />
        </nav>

        <div className="border-t border-gray-100 pt-3 mt-3 space-y-1">
          <Link href="/" className="flex items-center gap-3 px-3 py-2.5 rounded text-sm text-gray-600 hover:bg-gray-50 transition-colors">
            <span className="w-6 text-center">🏠</span> View Store
          </Link>
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut size={17} className="w-6" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6 overflow-y-auto">
        {/* Toast */}
        {toast && (
          <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-lg text-white text-sm font-semibold shadow-lg flex items-center gap-2 ${
            toast.ok ? 'bg-green-600' : 'bg-red-600'
          }`}>
            {toast.ok ? '✅' : '❌'} {toast.msg}
          </div>
        )}

        {/* ── DASHBOARD ── */}
        {section === 'dashboard' && (
          <div>
            <h1 className="text-xl font-bold text-navy mb-6">Dashboard</h1>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { icon: '📦', label: 'Total Orders',   value: stats.totalOrders },
                { icon: '💰', label: 'Total Revenue',  value: formatPrice(stats.totalRevenue) },
                { icon: '👥', label: 'Total Users',    value: stats.totalUsers },
                { icon: '🛍️', label: 'Total Products', value: stats.totalProducts },
              ].map(card => (
                <div key={card.label} className="bg-white rounded-lg shadow-sm p-5 text-center">
                  <div className="text-3xl mb-2">{card.icon}</div>
                  <div className="text-2xl font-extrabold text-navy">{card.value}</div>
                  <div className="text-xs text-gray-500 mt-1">{card.label}</div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-lg shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-navy">Recent Orders</h2>
                <button onClick={() => setSection('orders')} className="text-xs text-accent font-semibold hover:underline">View all →</button>
              </div>
              <AdminTable
                columns={['Order', 'Customer', 'Date', 'Total', 'Status']}
                rows={stats.recentOrders.map(o => [
                  <code key="id" className="text-xs">#{o.id.slice(0,8).toUpperCase()}</code>,
                  <span key="user">{(o as any).user?.full_name ?? '—'}</span>,
                  <span key="date" className="text-gray-500">{formatDate(o.created_at)}</span>,
                  <strong key="total">{formatPrice(o.total)}</strong>,
                  <OrderStatusBadge key="status" status={o.status} />,
                ])}
              />
            </div>
          </div>
        )}

        {/* ── ORDERS ── */}
        {section === 'orders' && (
          <div>
            <h1 className="text-xl font-bold text-navy mb-6">Orders ({orders.length})</h1>
            <div className="bg-white rounded-lg shadow-sm p-5">
              <AdminTable
                columns={['Order', 'Customer', 'Date', 'Items', 'Total', 'Status', 'Update']}
                rows={orders.map(o => [
                  <code key="id" className="text-xs">#{o.id.slice(0,8).toUpperCase()}</code>,
                  <div key="user">
                    <div className="font-semibold">{(o as any).user?.full_name ?? '—'}</div>
                  </div>,
                  <span key="date" className="text-gray-500 whitespace-nowrap">{formatDate(o.created_at)}</span>,
                  <span key="items" className="text-gray-500">{o.items?.length ?? 0}</span>,
                  <strong key="total">{formatPrice(o.total)}</strong>,
                  <OrderStatusBadge key="status" status={o.status} />,
                  <select
                    key="update"
                    defaultValue={o.status}
                    onChange={e => handleOrderStatus(o.id, e.target.value)}
                    disabled={isPending}
                    className="border border-gray-200 rounded px-2 py-1 text-xs font-medium outline-none focus:border-navy"
                  >
                    {ORDER_STATUSES.map(s => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>,
                ])}
              />
            </div>
          </div>
        )}

        {/* ── PRODUCTS ── */}
        {section === 'products' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-xl font-bold text-navy">Products ({products.length})</h1>
              <Button onClick={() => { setEditingProduct(null); setShowProductForm(v => !v) }} size="sm">
                <Plus size={14} /> Add Product
              </Button>
            </div>

            {showProductForm && (
              <div className="bg-white rounded-lg shadow-sm p-5 mb-5 border-t-4 border-accent">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-navy">{editingProduct ? 'Edit Product' : 'New Product'}</h2>
                  <button onClick={() => { setShowProductForm(false); setEditingProduct(null) }}>
                    <X size={18} className="text-gray-400" />
                  </button>
                </div>
                <form onSubmit={handleSaveProduct} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      name="name"
                      label="Product Name"
                      placeholder="Wireless Earbuds"
                      defaultValue={editingProduct?.name}
                      required
                      onChange={e => {
                        const slugEl = document.getElementById('p-slug') as HTMLInputElement
                        if (slugEl && !editingProduct) slugEl.value = toSlug(e.target.value)
                      }}
                    />
                    <Input
                      id="p-slug"
                      name="slug"
                      label="Slug"
                      placeholder="wireless-earbuds"
                      defaultValue={editingProduct?.slug}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <Input
                      name="price"
                      type="number"
                      label="Price ($)"
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      defaultValue={editingProduct?.price}
                      required
                    />
                    <Select
                      name="category_id"
                      label="Category"
                      defaultValue={editingProduct?.category_id ?? ''}
                      options={[
                        { value: '', label: '— None —' },
                        ...categories.map(c => ({ value: c.id, label: c.name })),
                      ]}
                    />
                    <Select
                      name="status"
                      label="Status"
                      defaultValue={editingProduct?.status ?? 'draft'}
                      options={[
                        { value: 'active',   label: 'Active' },
                        { value: 'draft',    label: 'Draft' },
                        { value: 'archived', label: 'Archived' },
                      ]}
                    />
                  </div>
                  <Textarea
                    name="description"
                    label="Description"
                    placeholder="Product description…"
                    defaultValue={editingProduct?.description ?? ''}
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" loading={isPending} size="sm">
                      {editingProduct ? 'Update' : 'Create'} Product
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => { setShowProductForm(false); setEditingProduct(null) }}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white rounded-lg shadow-sm p-5">
              <AdminTable
                columns={['', 'Name', 'Category', 'Price', 'Status', 'Actions']}
                rows={products.map(p => {
                  const img = p.images?.sort((a, b) => a.position - b.position)?.[0]?.url
                  return [
                    <div key="img" className="w-10 h-10 rounded bg-gray-100 overflow-hidden">
                      {img ? <img src={img} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center">🛍️</div>}
                    </div>,
                    <div key="name">
                      <div className="font-semibold text-sm max-w-[180px] truncate">{p.name}</div>
                      <div className="text-xs text-gray-400">{p.slug}</div>
                    </div>,
                    <span key="cat" className="text-gray-500 text-xs">{(p as any).category?.name ?? '—'}</span>,
                    <strong key="price">{formatPrice(p.price)}</strong>,
                    <ProductStatusBadge key="status" status={p.status} />,
                    <button
                      key="edit"
                      onClick={() => { setEditingProduct(p); setShowProductForm(true) }}
                      className="text-xs text-accent font-semibold border border-accent rounded px-2 py-1 hover:bg-accent hover:text-white transition-colors"
                    >
                      Edit
                    </button>,
                  ]
                })}
              />
            </div>
          </div>
        )}

        {/* ── USERS ── */}
        {section === 'users' && (
          <div>
            <h1 className="text-xl font-bold text-navy mb-6">Users ({users.length})</h1>
            <div className="bg-white rounded-lg shadow-sm p-5">
              <AdminTable
                columns={['Name', 'Phone', 'Role', 'Joined', 'Update Role']}
                rows={users.map(u => [
                  <div key="name" className="font-semibold">{u.full_name ?? '—'}</div>,
                  <span key="phone" className="text-gray-500">{u.phone ?? '—'}</span>,
                  <RoleBadge key="role" role={u.role} />,
                  <span key="joined" className="text-gray-500 whitespace-nowrap">{formatDate(u.created_at)}</span>,
                  <select
                    key="update"
                    defaultValue={u.role}
                    onChange={e => handleUserRole(u.id, e.target.value)}
                    disabled={isPending}
                    className="border border-gray-200 rounded px-2 py-1 text-xs font-medium outline-none focus:border-navy"
                  >
                    <option value="buyer">Buyer</option>
                    <option value="seller">Seller</option>
                    <option value="admin">Admin</option>
                  </select>,
                ])}
              />
            </div>
          </div>
        )}

        {/* ── CATEGORIES ── */}
        {section === 'categories' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-xl font-bold text-navy">Categories ({categories.length})</h1>
              <Button onClick={() => setShowCatForm(v => !v)} size="sm">
                <Plus size={14} /> Add Category
              </Button>
            </div>

            {showCatForm && (
              <form onSubmit={handleAddCategory} className="bg-white rounded-lg shadow-sm p-5 mb-5 flex gap-3 items-end">
                <div className="flex-1">
                  <Input name="name" label="Category Name" placeholder="Electronics" required />
                </div>
                <Button type="submit" loading={isPending} size="md">Add</Button>
                <Button type="button" variant="ghost" size="md" onClick={() => setShowCatForm(false)}>Cancel</Button>
              </form>
            )}

            <div className="bg-white rounded-lg shadow-sm divide-y divide-gray-100">
              {categories.map(cat => (
                <div key={cat.id} className="flex items-center justify-between px-5 py-3.5">
                  <span className="font-medium text-sm">🏷️ {cat.name}</span>
                  <button
                    onClick={() => handleDeleteCategory(cat.id, cat.name)}
                    disabled={isPending}
                    className="text-xs text-red-600 border border-red-200 rounded px-2.5 py-1 hover:bg-red-600 hover:text-white transition-colors disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              ))}
              {categories.length === 0 && (
                <p className="px-5 py-8 text-center text-gray-400 text-sm">No categories yet.</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

// ── Reusable admin table ───────────────────────────────────────────────────────

function AdminTable({ columns, rows }: { columns: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col} className="text-left text-xs font-bold text-gray-500 uppercase tracking-wide pb-3 pr-4 border-b-2 border-gray-200">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-gray-50 transition-colors">
              {row.map((cell, j) => (
                <td key={j} className="py-3 pr-4 border-b border-gray-100 align-middle">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="text-center py-12 text-gray-400">
                No data yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
