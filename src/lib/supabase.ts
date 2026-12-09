import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

const isConfigured =
  Boolean(url) &&
  Boolean(key) &&
  !url.includes('[ضع_هنا') &&
  !key.includes('[ضع_هنا') &&
  url.startsWith('http')

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url, key)
  : null

export function isBackendReady(): boolean {
  return supabase !== null
}
