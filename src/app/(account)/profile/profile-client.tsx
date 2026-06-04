'use client'

import { useState, useTransition } from 'react'
import { User } from '@supabase/supabase-js'
import { updateProfile, sendPasswordReset, signOut } from '@/lib/actions/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getInitials, formatDate } from '@/lib/utils'
import type { Profile } from '@/types'

interface Props {
  user: User
  profile: Profile | null
}

export function ProfileClient({ user, profile }: Props) {
  const [editing, setEditing] = useState(false)
  const [toast, setToast] = useState('')
  const [isPending, startTransition] = useTransition()

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const r = await updateProfile({
        full_name: fd.get('full_name') as string,
        phone: fd.get('phone') as string || undefined,
      })
      if (r.success) { showToast('Profile updated!'); setEditing(false) }
      else showToast(r.error)
    })
  }

  const handlePasswordReset = () => {
    const fd = new FormData()
    fd.set('email', user.email ?? '')
    startTransition(async () => {
      const r = await sendPasswordReset(fd)
      showToast(r.success ? `Reset link sent to ${user.email}` : r.error)
    })
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm font-medium px-4 py-3 rounded-lg">
          {toast}
        </div>
      )}

      {/* Avatar + name card */}
      <div className="bg-white rounded-lg shadow-sm p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-navy to-navy-light flex items-center justify-center text-white font-extrabold text-xl overflow-hidden flex-shrink-0">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
          ) : (
            getInitials(profile?.full_name ?? user.email)
          )}
        </div>
        <div>
          <h2 className="text-lg font-bold text-navy">{profile?.full_name ?? user.email?.split('@')[0]}</h2>
          <p className="text-sm text-gray-500">{user.email}</p>
          <span className="inline-block mt-1 bg-blue-50 text-blue-700 text-xs font-bold px-2 py-0.5 rounded capitalize">
            {profile?.role ?? 'buyer'}
          </span>
        </div>
      </div>

      {/* Personal info */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-navy">Personal Information</h3>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="text-xs text-accent font-semibold border border-accent rounded px-3 py-1.5 hover:bg-accent hover:text-white transition-colors"
            >
              Edit
            </button>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input name="full_name" label="Full Name" defaultValue={profile?.full_name ?? ''} required />
              <Input name="phone" label="Phone" type="tel" defaultValue={profile?.phone ?? ''} />
            </div>
            <div className="flex gap-2">
              <Button type="submit" loading={isPending} size="sm">Save Changes</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['Full Name', profile?.full_name ?? '—'],
              ['Email', user.email ?? '—'],
              ['Phone', profile?.phone ?? '—'],
              ['Member Since', formatDate(user.created_at)],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-0.5">{label}</p>
                <p className="text-gray-900 font-medium">{value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Security */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="font-bold text-navy mb-5">Security</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div>
              <p className="font-semibold text-sm">Change Password</p>
              <p className="text-xs text-gray-400 mt-0.5">Send a reset link to your email</p>
            </div>
            <Button onClick={handlePasswordReset} variant="outline" size="sm" loading={isPending}>
              Send Reset Link
            </Button>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-semibold text-sm text-red-600">Sign Out</p>
              <p className="text-xs text-gray-400 mt-0.5">Sign out of your account on this device</p>
            </div>
            <Button onClick={() => signOut()} variant="danger" size="sm">
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
