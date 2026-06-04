import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { ProductCard } from '@/components/products/product-card'
import type { Product, Category } from '@/types'

interface Props {
  searchParams: { q?: string; category?: string; sort?: string; page?: string }
}

export function generateMetadata({ searchParams }: Props): Metadata {
  return {
    title: searchParams.q ? `"${searchParams.q}" — Search` : 'All Products',
  }
}

const PAGE_SIZE = 24

async function searchProducts(params: Props['searchParams']): Promise<{
  products: Product[]
  categories: Category[]
  total: number
}> {
  const supabase = createClient()
  const page = Math.max(1, Number(params.page ?? 1))
  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let query = supabase
    .from('products')
    .select(
      '*, store:stores(name, slug), category:categories(name), images:product_images(url, position)',
      { count: 'exact' }
    )
    .eq('status', 'active')
    .range(from, to)

  if (params.q) query = query.ilike('name', `%${params.q}%`)
  if (params.category) query = query.eq('category_id', params.category)

  switch (params.sort) {
    case 'price_asc':  query = query.order('price', { ascending: true }); break
    case 'price_desc': query = query.order('price', { ascending: false }); break
    case 'name':       query = query.order('name', { ascending: true }); break
    default:           query = query.order('created_at', { ascending: false })
  }

  const [productsRes, categoriesRes] = await Promise.all([
    query,
    supabase.from('categories').select('*').order('name'),
  ])

  return {
    products: (productsRes.data ?? []) as Product[],
    categories: (categoriesRes.data ?? []) as Category[],
    total: productsRes.count ?? 0,
  }
}

const SORT_OPTIONS = [
  { value: 'created_at', label: 'Newest' },
  { value: 'price_asc',  label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name',       label: 'Name A–Z' },
]

export default async function SearchPage({ searchParams }: Props) {
  const { products, categories, total } = await searchProducts(searchParams)
  const page = Number(searchParams.page ?? 1)
  const totalPages = Math.ceil(total / PAGE_SIZE)

  const buildUrl = (updates: Record<string, string | undefined>) => {
    const p = new URLSearchParams(searchParams as Record<string, string>)
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined) p.delete(k)
      else p.set(k, v)
    }
    p.delete('page')
    return `/search?${p.toString()}`
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy">
            {searchParams.q ? `Results for "${searchParams.q}"` : 'All Products'}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">{total} product{total !== 1 ? 's' : ''} found</p>
        </div>

        {/* Sort */}
        <form method="GET" action="/search" className="sm:ml-auto">
          {searchParams.q && <input type="hidden" name="q" value={searchParams.q} />}
          {searchParams.category && <input type="hidden" name="category" value={searchParams.category} />}
          <select
            name="sort"
            onChange={e => {
              const form = e.target.closest('form') as HTMLFormElement
              form?.submit()
            }}
            defaultValue={searchParams.sort ?? 'created_at'}
            className="border border-gray-200 rounded px-3 py-2 text-sm bg-white outline-none focus:border-navy"
          >
            {SORT_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </form>
      </div>

      <div className="flex gap-6">
        {/* Sidebar filters */}
        <aside className="w-52 flex-shrink-0 hidden md:block">
          <div className="bg-white rounded shadow-sm p-4 sticky top-20">
            <h3 className="font-bold text-navy text-sm mb-3">Categories</h3>
            <ul className="space-y-1">
              <li>
                <a
                  href={buildUrl({ category: undefined })}
                  className={`block px-2 py-1.5 rounded text-sm transition-colors ${
                    !searchParams.category
                      ? 'bg-navy text-white font-semibold'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  All Categories
                </a>
              </li>
              {categories.map(cat => (
                <li key={cat.id}>
                  <a
                    href={buildUrl({ category: cat.id })}
                    className={`block px-2 py-1.5 rounded text-sm transition-colors ${
                      searchParams.category === cat.id
                        ? 'bg-navy text-white font-semibold'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {cat.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Product grid */}
        <div className="flex-1 min-w-0">
          {products.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-5xl mb-4">🔍</p>
              <h3 className="font-bold text-gray-700 text-lg mb-2">No products found</h3>
              <p className="text-gray-500 text-sm">
                {searchParams.q ? `Try different keywords for "${searchParams.q}"` : 'No products available yet.'}
              </p>
              <a href="/search" className="mt-4 inline-block text-accent font-semibold text-sm hover:underline">
                Browse all products
              </a>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-8">
                {products.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2">
                  {page > 1 && (
                    <a
                      href={buildUrl({ page: String(page - 1) })}
                      className="px-4 py-2 border border-gray-200 rounded text-sm font-semibold hover:border-navy transition-colors"
                    >
                      ← Previous
                    </a>
                  )}
                  <span className="px-4 py-2 text-sm text-gray-500">
                    Page {page} of {totalPages}
                  </span>
                  {page < totalPages && (
                    <a
                      href={buildUrl({ page: String(page + 1) })}
                      className="px-4 py-2 border border-gray-200 rounded text-sm font-semibold hover:border-navy transition-colors"
                    >
                      Next →
                    </a>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
