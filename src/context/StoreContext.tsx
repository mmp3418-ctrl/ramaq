import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
import { cleanupOldOrders, normalizeZone } from '../lib/orders'
import { supabase } from '../lib/supabase'
import type {
  LibyaDeliveryZone,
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
  deliveryZones: LibyaDeliveryZone[]
  loyalty: LoyaltySettings
  settings: SiteSettings
  categories: string[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  invalidatePromo: (promoId: string) => void
}

const StoreContext = createContext<StoreState | null>(null)

const SYNC_TABLES = [
  'site_settings',
  'products',
  'offers',
  'social_links',
  'discount_codes',
  'loyalty_settings',
  'libya_delivery_zones',
  'orders',
] as const

function asRows(data: unknown): Record<string, unknown>[] {
  return Array.isArray(data) ? (data as Record<string, unknown>[]) : []
}

function applyContactFallbacks(settings: SiteSettings, socialRows: SocialLink[]): SiteSettings {
  const next = { ...settings }
  const fb = socialRows.find(
    (s) => s.platform.includes('face') || s.label.includes('فيسبوك') || /facebook/i.test(s.url),
  )
  const tt = socialRows.find(
    (s) => s.platform.includes('tik') || s.label.includes('تيك') || /tiktok/i.test(s.url),
  )
  if (fb?.url) next.facebook = fb.url
  if (tt?.url) next.tiktok = tt.url
  if (!next.facebook) next.facebook = CONTACT_DEFAULTS.facebook
  if (!next.tiktok) next.tiktok = CONTACT_DEFAULTS.tiktok
  if (!next.whatsapp) next.whatsapp = CONTACT_DEFAULTS.whatsapp
  if (!next.phone) next.phone = CONTACT_DEFAULTS.phone
  return next
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [offers, setOffers] = useState<Offer[]>([])
  const [promos, setPromos] = useState<PromoCode[]>([])
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([])
  const [deliveryZones, setDeliveryZones] = useState<LibyaDeliveryZone[]>([])
  const [loyalty, setLoyalty] = useState<LoyaltySettings>(DEFAULT_LOYALTY)
  const [settings, setSettings] = useState<SiteSettings>(() => emptySettings())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const initialDone = useRef(false)
  const fetchGen = useRef(0)
  const focusTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const refresh = useCallback(async () => {
    if (!supabase) {
      setProducts([])
      setOffers([])
      setPromos([])
      setSocialLinks([])
      setDeliveryZones([])
      setLoyalty(DEFAULT_LOYALTY)
      setSettings(emptySettings())
      setLoading(false)
      setError(null)
      initialDone.current = true
      return
    }

    const gen = ++fetchGen.current
    const isInitial = !initialDone.current
    if (isInitial) {
      setLoading(true)
      setError(null)
    }

    try {
      const [
        productsRes,
        offersRes,
        codesRes,
        socialRes,
        loyaltyRes,
        settingsRes,
        zonesRes,
      ] = await Promise.all([
        supabase.from('products').select('*').eq('is_active', true),
        supabase.from('offers').select('*').eq('is_active', true),
        supabase
          .from('discount_codes')
          .select('*')
          .eq('is_active', true)
          .eq('is_published', true)
          .eq('is_used', false),
        supabase.from('social_links').select('*').eq('is_active', true),
        supabase.from('loyalty_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        supabase
          .from('libya_delivery_zones')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
      ])

      if (gen !== fetchGen.current) return

      // If id=1 filters miss (schema without numeric id), soft-fallback once
      let loyaltyData = loyaltyRes.data as Record<string, unknown> | null
      let settingsData = settingsRes.data as Record<string, unknown> | null

      if (!settingsData && settingsRes.error) {
        const fallback = await supabase.from('site_settings').select('*').limit(1).maybeSingle()
        if (gen !== fetchGen.current) return
        settingsData = fallback.data as Record<string, unknown> | null
      }
      if (!loyaltyData && loyaltyRes.error) {
        const fallback = await supabase.from('loyalty_settings').select('*').limit(1).maybeSingle()
        if (gen !== fetchGen.current) return
        loyaltyData = fallback.data as Record<string, unknown> | null
      }

      const productRows = asRows(productsRes.data)
        .map(normalizeProduct)
        .filter((p) => p.is_active)
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))

      const offerRows = asRows(offersRes.data)
        .map(normalizeOffer)
        .filter((o) => o.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)

      const promoRows = asRows(codesRes.data)
        .map(normalizePromo)
        .filter((p) => p.code && isPromoCurrentlyValid(p))

      const socialRows = asRows(socialRes.data)
        .map(normalizeSocial)
        .filter((s) => s.is_active && s.url)
        .sort((a, b) => a.sort_order - b.sort_order)

      const zoneRows = asRows(zonesRes.data)
        .map(normalizeZone)
        .filter((z) => z.is_active && (z.city_ar || z.city_en))
        .sort((a, b) => a.sort_order - b.sort_order || a.city_ar.localeCompare(b.city_ar, 'ar'))

      const nextSettings = applyContactFallbacks(
        normalizeSettings(settingsData),
        socialRows,
      )

      setProducts(productRows)
      setOffers(offerRows)
      setPromos(promoRows)
      setSocialLinks(socialRows)
      setDeliveryZones(zoneRows)
      setLoyalty(normalizeLoyaltySettings(loyaltyData))
      setSettings(nextSettings)
      setError(null)
    } catch {
      if (gen !== fetchGen.current) return
      setError('fetch_failed')
      if (isInitial) {
        setProducts([])
        setOffers([])
        setSettings(emptySettings())
      }
    } finally {
      if (gen === fetchGen.current) {
        setLoading(false)
        initialDone.current = true
      }
    }
  }, [])

  const scheduleRefresh = useCallback(() => {
    if (focusTimer.current) clearTimeout(focusTimer.current)
    focusTimer.current = setTimeout(() => {
      void refresh()
    }, 180)
  }, [refresh])

  useEffect(() => {
    void refresh()
    void cleanupOldOrders(30)
  }, [refresh])

  // Refresh when the tab/window regains focus so dashboard edits appear promptly
  useEffect(() => {
    const onFocus = () => scheduleRefresh()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') scheduleRefresh()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
      if (focusTimer.current) clearTimeout(focusTimer.current)
    }
  }, [scheduleRefresh])

  // Live channel: admin edits propagate without a hard reload
  useEffect(() => {
    const client = supabase
    if (!client) return

    const channel = client.channel('ramaq-storefront-sync')
    for (const table of SYNC_TABLES) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => scheduleRefresh(),
      )
    }
    channel.subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [scheduleRefresh])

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
      deliveryZones,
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
      deliveryZones,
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
