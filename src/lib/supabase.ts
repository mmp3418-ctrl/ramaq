import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

const isConfigured =
  Boolean(url) &&
  Boolean(key) &&
  !url.includes('[ضع_هنا') &&
  !key.includes('[ضع_هنا') &&
  url.startsWith('http')

/** Bypass HTTP / CDN caches so dashboard edits are never served stale. */
const freshFetch: typeof fetch = (input, init = {}) => {
  const headers = new Headers(init.headers || {})
  headers.set('Cache-Control', 'no-store, no-cache, max-age=0')
  headers.set('Pragma', 'no-cache')
  return fetch(input, {
    ...init,
    cache: 'no-store',
    headers,
  })
}

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: freshFetch,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
      realtime: {
        params: { eventsPerSecond: 12 },
      },
      db: { schema: 'public' },
    })
  : null

export function isBackendReady(): boolean {
  return supabase !== null
}
