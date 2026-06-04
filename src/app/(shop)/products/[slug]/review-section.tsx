'use client'

import { useState, useTransition } from 'react'
import { addReview } from '@/lib/actions/orders'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { formatDate, getInitials } from '@/lib/utils'
import type { Product } from '@/types'

export function ReviewSection({ product }: { product: Product }) {
  const reviews = product.reviews ?? []
  const [isPending, startTransition] = useTransition()
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const avgRating = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!rating) { setError('Please select a rating'); return }
    setError('')
    const fd = new FormData(e.currentTarget)

    startTransition(async () => {
      const result = await addReview({
        productId: product.id,
        rating,
        title: fd.get('title') as string | undefined,
        body: fd.get('body') as string | undefined,
      })
      if (result.success) {
        setSubmitted(true)
      } else {
        setError(result.error)
      }
    })
  }

  return (
    <section className="border-t border-gray-200 pt-8">
      <h2 className="text-lg font-bold text-navy mb-6">
        Reviews {reviews.length > 0 && `(${reviews.length})`}
      </h2>

      {reviews.length > 0 && (
        <div className="flex items-center gap-6 mb-8 p-5 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="text-4xl font-extrabold text-navy">{avgRating.toFixed(1)}</div>
            <div className="flex gap-0.5 justify-center mt-1">
              {[1,2,3,4,5].map(s => (
                <span key={s} className={s <= Math.round(avgRating) ? 'text-gold' : 'text-gray-300'}>★</span>
              ))}
            </div>
            <div className="text-xs text-gray-500 mt-1">{reviews.length} review{reviews.length !== 1 ? 's' : ''}</div>
          </div>
          <div className="flex-1 space-y-1.5">
            {[5,4,3,2,1].map(star => {
              const count = reviews.filter(r => r.rating === star).length
              const pct = reviews.length ? (count / reviews.length) * 100 : 0
              return (
                <div key={star} className="flex items-center gap-2 text-xs">
                  <span className="w-4 text-right">{star}</span>
                  <span className="text-gold text-xs">★</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-gold h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-gray-400 w-5">{count}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Review list */}
      {reviews.length > 0 && (
        <div className="space-y-5 mb-8">
          {reviews.map(review => (
            <div key={review.id} className="border-b border-gray-100 pb-5 last:border-0">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-navy flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {review.user?.avatar_url ? (
                    <img src={review.user.avatar_url} alt="" className="w-full h-full object-cover rounded-full" />
                  ) : (
                    getInitials(review.user?.full_name)
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{review.user?.full_name ?? 'Anonymous'}</span>
                    <span className="text-xs text-gray-400">{formatDate(review.created_at)}</span>
                  </div>
                  <div className="flex gap-0.5 my-1">
                    {[1,2,3,4,5].map(s => (
                      <span key={s} className={`text-xs ${s <= review.rating ? 'text-gold' : 'text-gray-200'}`}>★</span>
                    ))}
                  </div>
                  {review.title && <p className="font-semibold text-sm mb-0.5">{review.title}</p>}
                  {review.body && <p className="text-sm text-gray-600 leading-relaxed">{review.body}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Write review */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="font-bold text-navy mb-4">Write a Review</h3>

        {submitted ? (
          <div className="text-center py-4">
            <p className="text-green-600 font-semibold">✅ Review submitted! Thank you.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Star selector */}
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-2">
                Rating
              </label>
              <div className="flex gap-1">
                {[1,2,3,4,5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHovered(star)}
                    onMouseLeave={() => setHovered(0)}
                    className="text-3xl transition-colors"
                  >
                    <span className={(hovered || rating) >= star ? 'text-gold' : 'text-gray-200'}>★</span>
                  </button>
                ))}
              </div>
            </div>

            <Input name="title" label="Title (optional)" placeholder="Summary of your experience" />
            <Textarea name="body" label="Review (optional)" placeholder="Tell others about this product…" rows={4} />

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button type="submit" loading={isPending} size="md">
              Submit Review
            </Button>
          </form>
        )}
      </div>
    </section>
  )
}
