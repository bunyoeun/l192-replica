'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signUp } from '@/lib/actions/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function RegisterPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    const formData = new FormData(e.currentTarget)

    // Client-side password confirmation check
    if (formData.get('password') !== formData.get('confirmPassword')) {
      setError('Passwords do not match')
      return
    }

    startTransition(async () => {
      const result = await signUp(formData)
      if (result.success) {
        setSuccess(true)
      } else {
        setError(result.error)
      }
    })
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">📧</div>
          <h2 className="text-xl font-bold text-navy mb-2">Check your email</h2>
          <p className="text-gray-500 text-sm mb-6">
            We sent a confirmation link to your email. Click it to activate your account.
          </p>
          <Link href="/login">
            <Button variant="outline" fullWidth>Back to Sign In</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow p-8">
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="w-10 h-10 bg-gold rounded flex items-center justify-center font-black text-navy-dark">
                L1
              </div>
              <span className="text-navy font-extrabold text-2xl">
                L<span className="text-gold">198</span>
              </span>
            </Link>
            <h1 className="text-xl font-bold text-navy mt-4">Create your account</h1>
            <p className="text-sm text-gray-500 mt-1">Start shopping in seconds</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              name="fullName"
              type="text"
              label="Full name"
              placeholder="Sokheng Ratana"
              required
              minLength={2}
              autoComplete="name"
            />
            <Input
              name="email"
              type="email"
              label="Email address"
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
            <Input
              name="phone"
              type="tel"
              label="Phone (optional)"
              placeholder="012 345 678"
              autoComplete="tel"
            />
            <Input
              name="password"
              type="password"
              label="Password"
              placeholder="Min 8 characters"
              required
              minLength={8}
              autoComplete="new-password"
            />
            <Input
              name="confirmPassword"
              type="password"
              label="Confirm password"
              placeholder="••••••••"
              required
              autoComplete="new-password"
            />

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
                {error}
              </p>
            )}

            <Button type="submit" fullWidth size="lg" loading={isPending}>
              Create Account
            </Button>

            <p className="text-xs text-gray-400 text-center">
              By registering you agree to our{' '}
              <Link href="/terms" className="text-accent hover:underline">Terms</Link>
              {' '}and{' '}
              <Link href="/privacy" className="text-accent hover:underline">Privacy Policy</Link>
            </p>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Already have an account?{' '}
            <Link href="/login" className="text-accent font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
