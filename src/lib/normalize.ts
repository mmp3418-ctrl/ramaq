import { DEFAULT_BRAND_COPY } from './brandCopy'
import { resolveMediaUrl } from './media'
import { resolveProductPricing } from './pricing'
import type { CatalogCategory, Locale, Offer, Product, PromoCode, SiteSettings, SocialLink } from '../types'

function str(v: unknown, fallback = ''): string {
  if (typeof v === 'string') return v
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  return fallback
}

function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : fallback
}

function bool(v: unknown, fallback = true): boolean {
  if (typeof v === 'boolean') return v
  if (v === 'false' || v === 0 || v === '0') return false
  if (v === 'true' || v === 1 || v === '1') return true
  return fallback
}

/** Convert admin price fields into integer minor units (×100). */
export function toPriceCents(row: Record<string, unknown>): number {
  if (row.price_cents != null) return Math.max(0, Math.round(num(row.price_cents)))
  if (row.price_lyd != null) return Math.max(0, Math.round(num(row.price_lyd) * 100))
  if (row.price != null) {
    const p = num(row.price)
    // Heuristic: values with decimals or small integers are LYD majors
    if (!Number.isInteger(p) || Math.abs(p) < 5000) {
      return Math.max(0, Math.round(p * 100))
    }
    return Math.max(0, Math.round(p))
  }
  return 0
}

export function pickLocalized(
  locale: Locale,
  ar?: string | null,
  en?: string | null,
  fallback = '',
): string {
  if (locale === 'en') return (en || ar || fallback).trim()
  return (ar || en || fallback).trim()
}

export function normalizeProduct(row: Record<string, unknown>): Product {
  const name = str(row.name_ar || row.name_en || row.name || row.title)
  const description = str(row.description_ar || row.description_en || row.description || row.details)
  const category_ar = str(row.category_ar || row.category || row.category_name || row.collection)
  const category_en = str(row.category_en || '')
  const category = category_ar || category_en
  let options = undefined as Product['options']
  try {
    if (Array.isArray(row.options)) options = row.options as Product['options']
    else if (typeof row.options === 'string' && row.options.trim()) {
      options = JSON.parse(row.options) as Product['options']
    }
  } catch {
    options = undefined
  }

  const pricing = resolveProductPricing(row)

  return {
    id: str(row.id || row.uuid, cryptoRandom()),
    name,
    name_ar: str(row.name_ar || row.name || name),
    name_en: str(row.name_en || ''),
    description,
    description_ar: str(row.description_ar || row.description || description),
    description_en: str(row.description_en || ''),
    price_cents: pricing.price_cents || toPriceCents(row),
    compare_at_cents: pricing.compare_at_cents,
    discount_percent: pricing.discount_percent,
    discount_amount_cents: pricing.discount_amount_cents,
    is_offer: pricing.is_offer,
    image_url: resolveMediaUrl(str(row.image_url || row.image || row.photo_url || row.thumbnail)),
    category,
    category_ar,
    category_en,
    is_featured: bool(row.is_featured ?? row.featured, false),
    is_active: bool(row.is_active ?? row.active, true),
    rating: num(row.rating, 5),
    review_count: Math.round(num(row.review_count ?? row.reviews_count, 0)),
    options,
    sort_order: Math.round(num(row.sort_order ?? row.position, 0)),
  }
}

export function normalizeCategory(row: Record<string, unknown>): CatalogCategory {
  return {
    id: str(row.id, cryptoRandom()),
    name_ar: str(row.name_ar || row.name || row.title_ar || row.title),
    name_en: str(row.name_en || row.title_en || ''),
    is_active: bool(row.is_active ?? row.active, true),
    sort_order: Math.round(num(row.sort_order ?? row.position, 0)),
  }
}

export function normalizeOffer(row: Record<string, unknown>): Offer {
  return {
    id: str(row.id, cryptoRandom()),
    title: str(row.title_ar || row.title_en || row.title || row.name),
    title_ar: str(row.title_ar || row.title),
    title_en: str(row.title_en || ''),
    subtitle: str(row.subtitle_ar || row.subtitle_en || row.subtitle || row.description),
    subtitle_ar: str(row.subtitle_ar || row.subtitle),
    subtitle_en: str(row.subtitle_en || ''),
    image_url: resolveMediaUrl(str(row.image_url || row.image)),
    link_path: str(row.link_path || row.link || row.href, '/products'),
    is_active: bool(row.is_active ?? row.active, true),
    sort_order: Math.round(num(row.sort_order ?? row.discount_percent, 0)),
  }
}

export function normalizeSocial(row: Record<string, unknown>): SocialLink {
  const platform = str(row.platform || row.type || row.label_ar || row.label).toLowerCase()
  const rawUrl = str(
    row.value_or_url || row.url || row.link || row.href || row.value || row.phone,
  )
  let url = rawUrl
  if (url && platform.includes('whatsapp') && !/^https?:/i.test(url) && !url.includes('wa.me')) {
    const digits = url.replace(/\D/g, '')
    url = digits ? `https://wa.me/${digits.startsWith('218') ? digits : digits.replace(/^0/, '218')}` : url
  }
  return {
    id: str(row.id, cryptoRandom()),
    label: str(row.label_ar || row.label_en || row.label || row.name || row.platform),
    url,
    platform,
    sort_order: Math.round(num(row.sort_order, 0)),
    is_active: bool(row.is_active ?? row.active, true),
  }
}

export function normalizePromo(row: Record<string, unknown>): PromoCode {
  const typeRaw = str(row.discount_type || row.type, 'percent').toLowerCase()
  const discount_type: PromoCode['discount_type'] =
    typeRaw.includes('fixed') || typeRaw.includes('amount') ? 'fixed' : 'percent'
  let discount_value = num(row.discount_value ?? row.value ?? row.amount)
  if (discount_type === 'fixed') {
    // Schema stores fixed amounts in LYD majors
    if (row.discount_cents != null) discount_value = num(row.discount_cents)
    else discount_value = Math.round(discount_value * 100)
  }
  // Schema uses min_order_amount (LYD majors)
  let min_order_cents = 0
  if (row.min_order_cents != null) {
    min_order_cents = Math.round(num(row.min_order_cents))
  } else if (row.min_order_amount != null) {
    min_order_cents = Math.round(num(row.min_order_amount) * 100)
  } else {
    const minRaw = num(row.min_order ?? row.min_amount, 0)
    min_order_cents = Math.round(minRaw < 500 && minRaw > 0 ? minRaw * 100 : minRaw)
  }

  return {
    id: str(row.id, cryptoRandom()),
    code: str(row.code).toUpperCase(),
    discount_type,
    discount_value,
    is_active: bool(row.is_active ?? row.active, true),
    is_published: bool(row.is_published ?? row.published, true),
    is_used: bool(row.is_used ?? row.used, false),
    expires_at: row.expires_at ? str(row.expires_at) : null,
    used_at: row.used_at ? str(row.used_at) : null,
    used_by_phone: row.used_by_phone ? str(row.used_by_phone) : null,
    min_order_cents,
  }
}

export const CONTACT_DEFAULTS = {
  phone: '0910594676',
  whatsapp: '0910594676',
  facebook: 'https://www.facebook.com/share/1EEbhbyPF6/',
  tiktok: 'https://www.tiktok.com/@ramaq.shop?_r=1&_t=ZS-9C5dLPhY1vY',
} as const

export function emptySettings(): SiteSettings {
  return {
    site_name_ar: 'الرمق',
    site_name_en: 'RAMAQ',
    about_title: DEFAULT_BRAND_COPY.about_title_ar,
    about_title_ar: DEFAULT_BRAND_COPY.about_title_ar,
    about_title_en: DEFAULT_BRAND_COPY.about_title_en,
    about_body: DEFAULT_BRAND_COPY.about_body_ar,
    about_body_ar: DEFAULT_BRAND_COPY.about_body_ar,
    about_body_en: DEFAULT_BRAND_COPY.about_body_en,
    about_image_url: '',
    craftsmanship_title: DEFAULT_BRAND_COPY.craftsmanship_title_ar,
    craftsmanship_title_ar: DEFAULT_BRAND_COPY.craftsmanship_title_ar,
    craftsmanship_title_en: DEFAULT_BRAND_COPY.craftsmanship_title_en,
    craftsmanship_body: DEFAULT_BRAND_COPY.craftsmanship_body_ar,
    craftsmanship_body_ar: DEFAULT_BRAND_COPY.craftsmanship_body_ar,
    craftsmanship_body_en: DEFAULT_BRAND_COPY.craftsmanship_body_en,
    hero_title: DEFAULT_BRAND_COPY.hero_title_ar,
    hero_title_ar: DEFAULT_BRAND_COPY.hero_title_ar,
    hero_title_en: DEFAULT_BRAND_COPY.hero_title_en,
    hero_subtitle: DEFAULT_BRAND_COPY.hero_subtitle_ar,
    hero_subtitle_ar: DEFAULT_BRAND_COPY.hero_subtitle_ar,
    hero_subtitle_en: DEFAULT_BRAND_COPY.hero_subtitle_en,
    hero_image_url: '',
    hero_cta: DEFAULT_BRAND_COPY.hero_cta_ar,
    hero_cta_ar: DEFAULT_BRAND_COPY.hero_cta_ar,
    hero_cta_en: DEFAULT_BRAND_COPY.hero_cta_en,
    phone: CONTACT_DEFAULTS.phone,
    whatsapp: CONTACT_DEFAULTS.whatsapp,
    facebook: CONTACT_DEFAULTS.facebook,
    tiktok: CONTACT_DEFAULTS.tiktok,
    instagram: '',
    email: '',
    address: '',
    announcement: '',
    announcement_ar: '',
    announcement_en: '',
    maintenance_mode: false,
    maintenance_title_ar: '',
    maintenance_title_en: '',
    maintenance_message_ar: '',
    maintenance_message_en: '',
  }
}

export function normalizeSettings(row: Record<string, unknown> | null): SiteSettings {
  const base = emptySettings()
  if (!row) return base
  const merged = { ...base }
  for (const key of Object.keys(base) as (keyof SiteSettings)[]) {
    if (key === 'maintenance_mode') continue
    if (row[key] != null && str(row[key])) {
      ;(merged as unknown as Record<string, string>)[key] = str(row[key])
    }
  }
  merged.maintenance_mode = bool(
    row.maintenance_mode ?? row.is_maintenance ?? row.development_mode,
    false,
  )
  // Exact dashboard column names + common aliases
  if (row.site_name_ar) merged.site_name_ar = str(row.site_name_ar)
  if (row.site_name) {
    const sn = str(row.site_name)
    if (!merged.site_name_ar || merged.site_name_ar === 'الرمق') {
      if (/[\u0600-\u06FF]/.test(sn)) merged.site_name_ar = sn
    }
  }
  if (row.site_name_en) merged.site_name_en = str(row.site_name_en)
  if (row.brand_name_ar) merged.site_name_ar = str(row.brand_name_ar)
  if (row.brand_name_en) merged.site_name_en = str(row.brand_name_en)
  if (!merged.site_name_ar || merged.site_name_ar === 'رمق') merged.site_name_ar = 'الرمق'
  if (!merged.site_name_en || merged.site_name_en === 'رمق' || merged.site_name_en === 'الرمق') {
    merged.site_name_en = 'RAMAQ'
  }
  if (row.whatsapp_number) merged.whatsapp = str(row.whatsapp_number)
  if (row.phone_number) merged.phone = str(row.phone_number)
  if (row.contact_phone) merged.phone = str(row.contact_phone)
  if (row.contact_email) merged.email = str(row.contact_email)
  if (row.contact_address_ar || row.contact_address_en) {
    merged.address = str(row.contact_address_ar || row.contact_address_en)
  }
  if (row.hero_image) merged.hero_image_url = str(row.hero_image)
  if (row.about_image) merged.about_image_url = str(row.about_image)
  merged.hero_image_url = resolveMediaUrl(merged.hero_image_url)
  merged.about_image_url = resolveMediaUrl(merged.about_image_url)
  if (row.about_text) merged.about_body = str(row.about_text)
  if (row.about_text_ar) merged.about_body_ar = str(row.about_text_ar)
  if (row.about_text_en) merged.about_body_en = str(row.about_text_en)
  if (row.maintenance_title_ar) merged.maintenance_title_ar = str(row.maintenance_title_ar)
  if (row.maintenance_title_en) merged.maintenance_title_en = str(row.maintenance_title_en)
  if (row.maintenance_message_ar) merged.maintenance_message_ar = str(row.maintenance_message_ar)
  if (row.maintenance_message_en) merged.maintenance_message_en = str(row.maintenance_message_en)
  if (row.maintenance_title && !merged.maintenance_title_ar) {
    merged.maintenance_title_ar = str(row.maintenance_title)
    merged.maintenance_title_en = str(row.maintenance_title_en || row.maintenance_title)
  }
  if (row.maintenance_message && !merged.maintenance_message_ar) {
    merged.maintenance_message_ar = str(row.maintenance_message)
    merged.maintenance_message_en = str(row.maintenance_message_en || row.maintenance_message)
  }
  if (!merged.whatsapp) merged.whatsapp = CONTACT_DEFAULTS.whatsapp
  if (!merged.phone) merged.phone = CONTACT_DEFAULTS.phone
  if (!merged.facebook) merged.facebook = CONTACT_DEFAULTS.facebook
  if (!merged.tiktok) merged.tiktok = CONTACT_DEFAULTS.tiktok
  return merged
}

function cryptoRandom(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`
  }
}
