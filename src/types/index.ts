// ── Enums ─────────────────────────────────────────────────────────────────────

export type UserRole = 'buyer' | 'seller' | 'admin'
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
export type ProductStatus = 'active' | 'draft' | 'archived'

// ── Domain Models ─────────────────────────────────────────────────────────────

export interface Profile {
  id: string
  full_name: string | null
  phone: string | null
  avatar_url: string | null
  role: UserRole
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  name: string
  created_at: string
}

export interface Store {
  id: string
  name: string
  slug: string
  description: string | null
  logo_url: string | null
  created_at: string
}

export interface ProductImage {
  id: string
  product_id: string
  url: string
  position: number
}

export interface Product {
  id: string
  name: string
  slug: string
  description: string | null
  price: number
  store_id: string
  category_id: string | null
  status: ProductStatus
  created_at: string
  updated_at: string
  // Joined relations
  store?: Store
  category?: Category | null
  images?: ProductImage[]
  reviews?: Review[]
}

export interface CartItem {
  id: string
  user_id: string
  product_id: string
  quantity: number
  created_at: string
  product?: Product
}

export interface Order {
  id: string
  user_id: string
  status: OrderStatus
  shipping_address_id: string | null
  subtotal: number
  shipping_cost: number
  tax: number
  total: number
  notes: string | null
  created_at: string
  updated_at: string
  // Joined relations
  items?: OrderItem[]
  user?: Pick<Profile, 'full_name' | 'id'>
  shipping_address?: Address
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  store_id: string
  product_name: string
  product_image_url: string | null
  unit_price: number
  quantity: number
  subtotal: number
  created_at: string
}

export interface Address {
  id: string
  user_id: string
  label: string
  line1: string
  line2: string | null
  city: string
  country: string
  postal_code: string
  is_default: boolean
  created_at: string
}

export interface Review {
  id: string
  product_id: string
  user_id: string
  rating: number
  title: string | null
  body: string | null
  created_at: string
  updated_at: string
  user?: Pick<Profile, 'full_name' | 'avatar_url'>
}

export interface Notification {
  id: string
  user_id: string
  type: string
  title: string
  body: string | null
  read: boolean
  created_at: string
}

// ── API Contracts ──────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  limit: number
  totalPages: number
}

export type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: string }

// ── Form Input Types ───────────────────────────────────────────────────────────

export interface PlaceOrderInput {
  shippingAddressId: string
  notes?: string
}

export interface AddAddressInput {
  label: string
  line1: string
  line2?: string
  city: string
  country: string
  postal_code: string
  is_default?: boolean
}

export interface UpdateProfileInput {
  full_name?: string
  phone?: string
  avatar_url?: string
}

export interface AddReviewInput {
  productId: string
  rating: number
  title?: string
  body?: string
}

export interface GetProductsInput {
  categoryId?: string
  storeId?: string
  search?: string
  status?: ProductStatus
  limit?: number
  page?: number
  sortBy?: 'created_at' | 'price' | 'name'
  sortOrder?: 'asc' | 'desc'
}

// ── Admin ─────────────────────────────────────────────────────────────────────

export interface AdminStats {
  totalOrders: number
  totalRevenue: number
  totalUsers: number
  totalProducts: number
  recentOrders: Order[]
}
