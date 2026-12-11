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
  normalizeCategory,
  normalizeOffer,
  normalizeProduct,
  normalizePromo,
  normalizeSettings,
  normalizeSocial,
} from '../lib/normalize'
import { cleanupOldOrders, normalizeZone } from '../lib/orders'
import { supabase } from '../lib/supabase'
import type {
  CatalogCategory,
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
  catalogCategories: CatalogCategory[]
  loyalty: LoyaltySettings
  settings: SiteSettings
  /** Canonical Arabic category keys used for filtering */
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
  'categories',
  'offers',
  'social_links',
  'discount_codes',
  'loyalty_settings',
  'loyalty_balances',
  'loyalty_ledger',
  'libya_delivery_zones',
  'orders',
] as const

function asRows(data: unknown): Record<string, unknown>[] {
  return Array.isArray(data) ? (data as Record<string, unknown>[]) : []
}

function applyContactFallbacks(settings: SiteSettings, socialRows: SocialLink[]): SiteSettings {
  const next = { ...settings }
  const byPlatform = (needle: RegExp) =>
    socialRows.find((s) => needle.test(`${s.platform} ${s.label} ${s.url}`))

  const wa = byPlatform(/whatsapp|واتس/i)
  const fb = byPlatform(/facebook|فيسبوك/i)
  const tt = byPlatform(/tiktok|تيك/i)
  const ig = byPlatform(/instagram|انستغرام|إنستغرام/i)

  if (wa?.url) {
    const digits = wa.url.replace(/\D/g, '')
    if (digits) {
      next.whatsapp = digits.startsWith('218') ? `0${digits.slice(3)}` : digits.startsWith('0') ? digits : wa.url
    }
  }
  if (fb?.url) next.facebook = fb.url
  if (tt?.url) next.tiktok = tt.url
  if (ig?.url) next.instagram = ig.url

  if (!next.facebook) next.facebook = CONTACT_DEFAULTS.facebook
  if (!next.tiktok) next.tiktok = CONTACT_DEFAULTS.tiktok
  if (!next.whatsapp) next.whatsapp = CONTACT_DEFAULTS.whatsapp
  if (!next.phone) next.phone = CONTACT_DEFAULTS.phone
  return next
}

async function fetchSingleton(
  table: 'site_settings' | 'loyalty_settings',
): Promise<Record<string, unknown> | null> {
  if (!supabase) return null
  const byId = await supabase.from(table).select('*').eq('id', 1).maybeSingle()
  if (byId.data) return byId.data as Record<string, unknown>
  const fallback = await supabase.from(table).select('*').limit(1).maybeSingle()
  return (fallback.data as Record<string, unknown> | null) || null
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [offers, setOffers] = useState<Offer[]>([])
  const [promos, setPromos] = useState<PromoCode[]>([])
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([])
  const [deliveryZones, setDeliveryZones] = useState<LibyaDeliveryZone[]>([])
  const [catalogCategories, setCatalogCategories] = useState<CatalogCategory[]>([])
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
      setCatalogCategories([])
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
        zonesRes,
        categoriesRes,
        settingsData,
        loyaltyData,
      ] = await Promise.all([
        supabase.from('products').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase.from('offers').select('*').eq('is_active', true),
        supabase
          .from('discount_codes')
          .select('*')
          .eq('is_active', true)
          .eq('is_published', true)
          .eq('is_used', false),
        supabase.from('social_links').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase
          .from('libya_delivery_zones')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('categories')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        fetchSingleton('site_settings'),
        fetchSingleton('loyalty_settings'),
      ])

      if (gen !== fetchGen.current) return

      // Soft-fallback if filtered queries fail (column/RLS edge cases)
      let productSource = asRows(productsRes.data)
      if (productsRes.error) {
        const all = await supabase.from('products').select('*')
        if (gen !== fetchGen.current) return
        productSource = asRows(all.data)
      }

      let offerSource = asRows(offersRes.data)
      if (offersRes.error) {
        const all = await supabase.from('offers').select('*')
        if (gen !== fetchGen.current) return
        offerSource = asRows(all.data)
      }

      const productRows = productSource
        .map(normalizeProduct)
        .filter((p) => p.is_active)
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'ar'))

      const offerRows = offerSource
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

      let categorySource = asRows(categoriesRes.data)
      if (categoriesRes.error) {
        const all = await supabase.from('categories').select('*')
        if (gen !== fetchGen.current) return
        categorySource = asRows(all.data)
      }

      const categoryRows = categorySource
        .map(normalizeCategory)
        .filter((c) => c.is_active && c.name_ar)
        .sort((a, b) => a.sort_order - b.sort_order || a.name_ar.localeCompare(b.name_ar, 'ar'))

      const nextSettings = applyContactFallbacks(
        normalizeSettings(settingsData),
        socialRows,
      )

      setProducts(productRows)
      setOffers(offerRows)
      setPromos(promoRows)
      setSocialLinks(socialRows)
      setDeliveryZones(zoneRows)
      setCatalogCategories(categoryRows)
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
    }, 120)
  }, [refresh])

  useEffect(() => {
    void refresh()
    void cleanupOldOrders(30)
  }, [refresh])

  // Focus / visibility / pageshow / online → fresh pull
  useEffect(() => {
    const onFocus = () => scheduleRefresh()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') scheduleRefresh()
    }
    const onPageShow = () => scheduleRefresh()
    const onOnline = () => scheduleRefresh()

    window.addEventListener('focus', onFocus)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisibility)
      if (focusTimer.current) clearTimeout(focusTimer.current)
    }
  }, [scheduleRefresh])

  // Live channel across all dashboard-linked tables
  useEffect(() => {
    const client = supabase
    if (!client) return

    const channelName = `ramaq-storefront-sync-${Math.random().toString(36).slice(2, 8)}`
    const channel = client.channel(channelName)

    for (const table of SYNC_TABLES) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => scheduleRefresh(),
      )
    }

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') scheduleRefresh()
    })

    return () => {
      void client.removeChannel(channel)
    }
  }, [scheduleRefresh])

  const invalidatePromo = useCallback((promoId: string) => {
    setPromos((prev) => prev.filter((p) => p.id !== promoId))
  }, [])

  const categories = useMemo(() => {
    if (catalogCategories.length > 0) {
      return catalogCategories.map((c) => c.name_ar).filter(Boolean)
    }
    const set = new Set<string>()
    products.forEach((p) => {
      const key = (p.category_ar || p.category).trim()
      if (key) set.add(key)
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ar'))
  }, [catalogCategories, products])

  const value = useMemo(
    () => ({
      products,
      offers,
      promos,
      socialLinks,
      deliveryZones,
      catalogCategories,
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
      catalogCategories,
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
