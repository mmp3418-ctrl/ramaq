export interface ProductOption {
  name: string
  values: string[]
}

export interface Product {
  id: string
  name: string
  name_ar?: string
  name_en?: string
  description: string
  description_ar?: string
  description_en?: string
  price_cents: number
  image_url: string
  category: string
  is_featured: boolean
  is_active: boolean
  rating: number
  review_count: number
  options?: ProductOption[]
  sort_order: number
}

export interface Offer {
  id: string
  title: string
  title_ar?: string
  title_en?: string
  subtitle: string
  subtitle_ar?: string
  subtitle_en?: string
  image_url: string
  link_path: string
  is_active: boolean
  sort_order: number
}

export interface SocialLink {
  id: string
  label: string
  url: string
  platform: string
  sort_order: number
  is_active: boolean
}

export interface PromoCode {
  id: string
  code: string
  discount_type: 'percent' | 'fixed'
  /** percent: 0–100; fixed: minor units (cents) */
  discount_value: number
  is_active: boolean
  min_order_cents: number
}

export interface LoyaltySettings {
  points_per_dinar: number
  min_redeem_points: number
  /** LYD value granted per 100 redeemed points */
  lyd_per_100_points: number
  is_enabled: boolean
}

export interface SiteSettings {
  about_title: string
  about_title_ar: string
  about_title_en: string
  about_body: string
  about_body_ar: string
  about_body_en: string
  about_image_url: string
  craftsmanship_title: string
  craftsmanship_title_ar: string
  craftsmanship_title_en: string
  craftsmanship_body: string
  craftsmanship_body_ar: string
  craftsmanship_body_en: string
  hero_title: string
  hero_title_ar: string
  hero_title_en: string
  hero_subtitle: string
  hero_subtitle_ar: string
  hero_subtitle_en: string
  hero_image_url: string
  hero_cta: string
  hero_cta_ar: string
  hero_cta_en: string
  phone: string
  whatsapp: string
  facebook: string
  tiktok: string
  instagram: string
  email: string
  address: string
  announcement: string
  announcement_ar: string
  announcement_en: string
}

export interface CartItem {
  productId: string
  name: string
  price_cents: number
  image_url: string
  quantity: number
  selectedOptions?: Record<string, string>
}

export interface CustomerDetails {
  name: string
  phone: string
  address: string
  notes: string
}

export interface LoyaltyBalance {
  phone: string
  points: number
  updatedAt: string
}

export type Locale = 'ar' | 'en'
export type ThemeMode = 'light' | 'dark'
