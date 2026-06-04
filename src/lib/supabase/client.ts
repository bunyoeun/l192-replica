'use client'

import { createBrowserClient } from '@supabase/ssr'

/**
 * Browser-side Supabase client — uses anon key, respects RLS.
 * Use this in Client Components for real-time subscriptions and
 * operations that need to run in the browser.
 *
 * Singleton pattern: creates one client per browser session.
 */
let client: ReturnType<typeof createBrowserClient> | null = null

export function createClient() {
  if (client) return client

  client = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  return client
}
