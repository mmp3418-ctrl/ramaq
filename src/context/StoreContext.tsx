import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { isPromoCurrentlyValid } from '../lib/discounts'
import { DEFAULT_LOYALTY, normalizeLoyaltySettings } from '../lib/loyalty'
import {
  CONTACT_DEFAULTS,
  emptySettings,
  normalizeOffer,
  normalizeProduct,
  normalizePromo,
  normalizeSettings,
  normalizeSocial,
} from '../lib/normalize'
import { supabase } from '../lib/supabase'
import type {
  LoyaltySettings,
  Offer,
  Product,
  PromoCode,
  SiteSettings,
  SocialLink,
} from '../types'

interface StoreState {
  products: Product[]
  offers: Offer[]
  promos: PromoCode[]
  socialLinks: SocialLink[]
  loyalty: LoyaltySettings
  settings: SiteSettings
  categories: string[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  invalidatePromo: (promoId: string) => void
}

const StoreContext = createContext<StoreState | null>(null)

function asRows(data: unknown): Record<string, unknown>[] {
  return Array.isArray(data) ? (data as Record<string, unknown>[]) : []
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [offers, setOffers] = useState<Offer[]>([])
  const [promos, setPromos] = useState<PromoCode[]>([])
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([])
  const [loyalty, setLoyalty] = useState<LoyaltySettings>(DEFAULT_LOYALTY)
  const [settings, setSettings] = useState<SiteSettings>(() => emptySettings())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!supabase) {
      setProducts([])
      setOffers([])
      setPromos([])
      setSocialLinks([])
      setLoyalty(DEFAULT_LOYALTY)
      setSettings(emptySettings())
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [
        productsRes,
        offersRes,
        codesRes,
        socialRes,
        loyaltyRes,
        settingsRes,
      ] = await Promise.all([
        supabase.from('products').select('*'),
        supabase.from('offers').select('*'),
        supabase.from('discount_codes').select('*'),
        supabase.from('social_links').select('*'),
        supabase.from('loyalty_settings').select('*').limit(1).maybeSingle(),
        supabase.from('site_settings').select('*').limit(1).maybeSingle(),
      ])

      const productRows = asRows(productsRes.data)
        .map(normalizeProduct)
        .filter((p) => p.is_active)
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
      setProducts(productRows)

      const offerRows = asRows(offersRes.data)
        .map(normalizeOffer)
        .filter((o) => o.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
      setOffers(offerRows)

      const promoRows = asRows(codesRes.data)
        .map(normalizePromo)
        .filter((p) => p.code && isPromoCurrentlyValid(p))
      setPromos(promoRows)

      const socialRows = asRows(socialRes.data)
        .map(normalizeSocial)
        .filter((s) => s.is_active && s.url)
        .sort((a, b) => a.sort_order - b.sort_order)
      setSocialLinks(socialRows)

      setLoyalty(normalizeLoyaltySettings(loyaltyRes.data as Record<string, unknown> | null))

      const nextSettings = normalizeSettings(settingsRes.data as Record<string, unknown> | null)
      // Prefer social_links table for facebook/tiktok when present
      const fb = socialRows.find((s) => s.platform.includes('face') || s.label.includes('فيسبوك') || /facebook/i.test(s.url))
      const tt = socialRows.find((s) => s.platform.includes('tik') || s.label.includes('تيك') || /tiktok/i.test(s.url))
      if (fb?.url) nextSettings.facebook = fb.url
      if (tt?.url) nextSettings.tiktok = tt.url
      if (!nextSettings.facebook) nextSettings.facebook = CONTACT_DEFAULTS.facebook
      if (!nextSettings.tiktok) nextSettings.tiktok = CONTACT_DEFAULTS.tiktok
      if (!nextSettings.whatsapp) nextSettings.whatsapp = CONTACT_DEFAULTS.whatsapp
      if (!nextSettings.phone) nextSettings.phone = CONTACT_DEFAULTS.phone
      setSettings(nextSettings)
    } catch {
      setError('fetch_failed')
      setProducts([])
      setOffers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const invalidatePromo = useCallback((promoId: string) => {
    setPromos((prev) => prev.filter((p) => p.id !== promoId))
  }, [])

  const categories = useMemo(() => {
    const set = new Set<string>()
    products.forEach((p) => {
      if (p.category.trim()) set.add(p.category.trim())
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ar'))
  }, [products])

  const value = useMemo(
    () => ({
      products,
      offers,
      promos,
      socialLinks,
      loyalty,
      settings,
      categories,
      loading,
      error,
      refresh,
      invalidatePromo,
    }),
    [
      products,
      offers,
      promos,
      socialLinks,
      loyalty,
      settings,
      categories,
      loading,
      error,
      refresh,
      invalidatePromo,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreState {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
