'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient, getUserProfile } from '@/lib/supabase/server'
import {
  updateOrderStatusSchema,
  updateUserRoleSchema,
  createProductSchema,
  updateProductSchema,
} from '@/lib/validations'
import type { ApiResult, AdminStats } from '@/types'

async function requireAdmin() {
  const profile = await getUserProfile()
  if (profile?.role !== 'admin') throw new Error('Unauthorized')
  return profile
}

// ── Stats ─────────────────────────────────────────────────────────────────────

export async function getAdminStats(): Promise<AdminStats> {
  await requireAdmin()
  const supabase = createAdminClient()

  const [ordersRes, usersRes, productsRes, recentRes] = await Promise.all([
    supabase.from('orders').select('id, total', { count: 'exact' }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase
      .from('orders')
      .select('*, user:profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const totalRevenue = (ordersRes.data ?? []).reduce(
    (sum, o) => sum + Number(o.total),
    0
  )

  return {
    totalOrders: ordersRes.count ?? 0,
    totalRevenue,
    totalUsers: usersRes.count ?? 0,
    totalProducts: productsRes.count ?? 0,
    recentOrders: recentRes.data ?? [],
  }
}

// ── Orders ────────────────────────────────────────────────────────────────────

export async function adminGetOrders() {
  await requireAdmin()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('orders')
    .select('*, user:profiles(full_name), items:order_items(*)')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function adminUpdateOrderStatus(
  orderId: string,
  status: string
): Promise<ApiResult<null>> {
  await requireAdmin()
  const parsed = updateOrderStatusSchema.safeParse({ orderId, status })
  if (!parsed.success) return { success: false, error: parsed.error.errors[0].message }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from('orders')
    .update({ status: parsed.data.status })
    .eq('id', orderId)

  if (error) return { success: false, error: error.message }
  revalidatePath('/admin')
  return { success: true, data: null }
}

// ── Products ──────────────────────────────────────────────────────────────────

export async function adminGetProducts() {
  await requireAdmin()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('products')
    .select('*, store:stores(name), category:categories(name), images:product_images(url, position)')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function adminCreateProduct(input: unknown): Promise<ApiResult<null>> {
  await requireAdmin()
  const parsed = createProductSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: parsed.error.errors[0].message }

  const supabase = createAdminClient()
  const { error } = await supabase.from('products').insert(parsed.data)

  if (error) return { success: false, error: error.message }
  revalidatePath('/admin')
  revalidatePath('/')
  return { success: true, data: null }
}

export async function adminUpdateProduct(
  productId: string,
  input: unknown
): Promise<ApiResult<null>> {
  await requireAdmin()
  const parsed = updateProductSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: parsed.error.errors[0].message }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from('products')
    .update(parsed.data)
    .eq('id', productId)

  if (error) return { success: false, error: error.message }
  revalidatePath('/admin')
  revalidatePath('/')
  return { success: true, data: null }
}

// ── Users ─────────────────────────────────────────────────────────────────────

export async function adminGetUsers() {
  await requireAdmin()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function adminUpdateUserRole(
  userId: string,
  role: string
): Promise<ApiResult<null>> {
  await requireAdmin()
  const parsed = updateUserRoleSchema.safeParse({ userId, role })
  if (!parsed.success) return { success: false, error: parsed.error.errors[0].message }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from('profiles')
    .update({ role: parsed.data.role })
    .eq('id', userId)

  if (error) return { success: false, error: error.message }
  revalidatePath('/admin')
  return { success: true, data: null }
}

// ── Categories ────────────────────────────────────────────────────────────────

export async function adminGetCategories() {
  await requireAdmin()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('categories')
    .select('*, productCount:products(count)')
    .order('name')

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function adminCreateCategory(name: string): Promise<ApiResult<null>> {
  await requireAdmin()
  if (!name.trim()) return { success: false, error: 'Name is required' }

  const supabase = createAdminClient()
  const { error } = await supabase.from('categories').insert({ name: name.trim() })

  if (error) return { success: false, error: error.message }
  revalidatePath('/admin')
  return { success: true, data: null }
}

export async function adminDeleteCategory(id: string): Promise<ApiResult<null>> {
  await requireAdmin()
  const supabase = createAdminClient()

  const { count } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id)

  if ((count ?? 0) > 0) {
    return { success: false, error: `Cannot delete — ${count} product(s) use this category` }
  }

  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) return { success: false, error: error.message }

  revalidatePath('/admin')
  return { success: true, data: null }
}
