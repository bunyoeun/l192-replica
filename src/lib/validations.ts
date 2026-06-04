import { z } from 'zod'

// ── Auth ──────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().optional(),
})

export const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
})

// ── Profile ───────────────────────────────────────────────────────────────────

export const updateProfileSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  phone: z.string().max(20).optional(),
})

// ── Address ───────────────────────────────────────────────────────────────────

export const addAddressSchema = z.object({
  label: z.string().min(1).max(50).default('Home'),
  line1: z.string().min(3, 'Street address is required').max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(2, 'City is required').max(100),
  country: z.string().length(2).default('KH'),
  postal_code: z.string().max(20).default('00000'),
  is_default: z.boolean().default(false),
})

// ── Cart ──────────────────────────────────────────────────────────────────────

export const addToCartSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  quantity: z.number().int().min(1).max(99).default(1),
})

export const updateCartItemSchema = z.object({
  cartItemId: z.string().uuid(),
  quantity: z.number().int().min(0).max(99),
})

// ── Order ─────────────────────────────────────────────────────────────────────

export const placeOrderSchema = z.object({
  shippingAddressId: z.string().uuid('Please select a shipping address'),
  notes: z.string().max(500).optional(),
})

// ── Review ────────────────────────────────────────────────────────────────────

export const addReviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(100).optional(),
  body: z.string().max(2000).optional(),
})

// ── Product (admin) ───────────────────────────────────────────────────────────

export const createProductSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z.string().min(2).max(200).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase with hyphens only'),
  description: z.string().max(5000).optional(),
  price: z.number().positive('Price must be positive').max(999999),
  category_id: z.string().uuid().nullable().optional(),
  status: z.enum(['active', 'draft', 'archived']).default('draft'),
})

export const updateProductSchema = createProductSchema.partial()

export const updateOrderStatusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']),
})

export const updateUserRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(['buyer', 'seller', 'admin']),
})

// ── Query params ──────────────────────────────────────────────────────────────

export const productsQuerySchema = z.object({
  category: z.string().optional(),
  search: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['created_at', 'price_asc', 'price_desc', 'name']).default('created_at'),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type AddAddressInput = z.infer<typeof addAddressSchema>
export type AddToCartInput = z.infer<typeof addToCartSchema>
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>
export type CreateProductInput = z.infer<typeof createProductSchema>
export type ProductsQuery = z.infer<typeof productsQuerySchema>
