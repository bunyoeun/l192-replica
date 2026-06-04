import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { productsQuerySchema } from '@/lib/validations'
import type { PaginatedResponse, Product } from '@/types'

export const dynamic = 'force-dynamic'

/**
 * GET /api/products
 * Public endpoint for listing products with filtering, pagination, and sorting.
 * Consumed by the storefront and can be used by mobile apps.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const parsed = productsQuerySchema.safeParse({
    search:   searchParams.get('search') ?? undefined,
    category: searchParams.get('category') ?? undefined,
    page:     searchParams.get('page') ?? undefined,
    limit:    searchParams.get('limit') ?? undefined,
    sort:     searchParams.get('sort') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    )
  }

  const { page, limit, search, category, sort } = parsed.data
  const from = (page - 1) * limit
  const to = from + limit - 1

  const supabase = createClient()
  let query = supabase
    .from('products')
    .select(
      `id, name, slug, price, status, created_at,
       store:stores(id, name, slug),
       category:categories(id, name),
       images:product_images(url, position)`,
      { count: 'exact' }
    )
    .eq('status', 'active')
    .range(from, to)

  if (search)   query = query.ilike('name', `%${search}%`)
  if (category) query = query.eq('category_id', category)

  switch (sort) {
    case 'price_asc':  query = query.order('price', { ascending: true }); break
    case 'price_desc': query = query.order('price', { ascending: false }); break
    case 'name':       query = query.order('name', { ascending: true }); break
    default:           query = query.order('created_at', { ascending: false })
  }

  const { data, count, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const response: PaginatedResponse<Product> = {
    data: (data ?? []) as Product[],
    count: count ?? 0,
    page,
    limit,
    totalPages: Math.ceil((count ?? 0) / limit),
  }

  return NextResponse.json(response, {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  })
}
