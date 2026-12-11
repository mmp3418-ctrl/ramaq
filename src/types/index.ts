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
  /** Original price before discount (minor units); 0 when no discount */
  compare_at_cents: number
  discount_percent: number
  discount_amount_cents: number
  is_offer: boolean
  image_url: string
  category: string
  category_ar?: string
  category_en?: string
  is_featured: boolean
  is_active: boolean
  rating: number
  review_count: number
  options?: ProductOption[]
  sort_order: number
}

export interface CatalogCategory {
  id: string
  name_ar: string
  name_en: string
  is_active: boolean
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
  is_published: boolean
  is_used: boolean
  expires_at: string | null
  used_at: string | null
  used_by_phone: string | null
  min_order_cents: number
}

export interface LoyaltySettings {
  /** @deprecated prefer points_per_10_lyd */
  points_per_dinar: number
  /** Points earned per 10 LYD of paid order total */
  points_per_10_lyd: number
  min_redeem_points: number
  /** LYD value granted per 100 redeemed points */
  lyd_per_100_points: number
  is_enabled: boolean
}

export interface SiteSettings {
  site_name_ar: string
  site_name_en: string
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
  maintenance_mode: boolean
  maintenance_title_ar: string
  maintenance_title_en: string
  maintenance_message_ar: string
  maintenance_message_en: string
}

export interface CartItem {
  productId: string
  name: string
  name_ar?: string
  name_en?: string
  price_cents: number
  compare_at_cents?: number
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

export interface LibyaDeliveryZone {
  id: string
  zone_key: string
  region_ar: string
  region_en: string
  city_ar: string
  city_en: string
  /** Integer minor units (×100 LYD) */
  delivery_fee_cents: number
  is_active: boolean
  sort_order: number
}

export type OrderStatus =
  | 'pending_review'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | string

export interface StoreOrderItem {
  productId?: string
  name: string
  qty: number
  price: number
  options?: Record<string, string>
}

export interface StoreOrder {
  id: string
  order_code: string
  status: OrderStatus
  city_ar: string
  city_en: string
  delivery_fee: number
  subtotal: number
  discount_amount: number
  total_amount: number
  customer_name: string
  customer_phone: string
  customer_address: string
  notes: string
  items: StoreOrderItem[]
  applied_code: string
  points_earned: number
  points_redeemed: number
  created_at?: string
  updated_at?: string
}

export interface LoyaltyBalance {
  phone: string
  points: number
  updatedAt: string
  customerName?: string
}

export interface LoyaltyLedgerEntry {
  id: string
  customer_phone: string
  customer_name: string
  order_ref: string
  points_earned: number
  points_redeemed: number
  status: string
  created_at: string
  note?: string
}

export type Locale = 'ar' | 'en'
export type ThemeMode = 'light' | 'dark'
