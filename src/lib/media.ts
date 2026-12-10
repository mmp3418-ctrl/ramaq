const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
const MEDIA_BUCKET = 'ramaq-media'

/** Resolve dashboard/media paths into absolute public URLs. */
export function resolveMediaUrl(raw?: string | null): string {
  const value = (raw || '').trim()
  if (!value) return ''

  if (/^(https?:|data:|blob:)/i.test(value)) return value

  if (!SUPABASE_URL) return value

  let path = value.replace(/^\/+/, '')
  if (path.startsWith(`${MEDIA_BUCKET}/`)) {
    path = path.slice(MEDIA_BUCKET.length + 1)
  }
  if (path.startsWith('storage/v1/object/public/')) {
    return `${SUPABASE_URL}/${path}`
  }
  if (path.startsWith('object/public/')) {
    return `${SUPABASE_URL}/storage/v1/${path}`
  }

  return `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`
}
