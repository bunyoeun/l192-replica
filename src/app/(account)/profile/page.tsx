import type { Metadata } from 'next'
import { createClient, getUserProfile } from '@/lib/supabase/server'
import { ProfileClient } from './profile-client'

export const metadata: Metadata = { title: 'My Profile' }
export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const profile = await getUserProfile()

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold text-navy mb-6">My Profile</h1>
      <ProfileClient user={user!} profile={profile} />
    </div>
  )
}
