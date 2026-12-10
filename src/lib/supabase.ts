import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

const isConfigured =
  Boolean(url) &&
  Boolean(key) &&
  !url.includes('[ضع_هنا') &&
  !key.includes('[ضع_هنا') &&
  url.startsWith('http')

/** Always bypass HTTP cache so admin edits are not served stale. */
const freshFetch: typeof fetch = (input, init) =>
  fetch(input, {
    ...init,
    cache: 'no-store',
  })

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url, key, {
      global: { fetch: freshFetch },
      realtime: { params: { eventsPerSecond: 8 } },
    })
  : null

export function isBackendReady(): boolean {
  return supabase !== null
}
