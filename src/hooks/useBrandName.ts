import { useEffect, useMemo } from 'react'
import { useLocale } from '../context/LocaleContext'
import { useStore } from '../context/StoreContext'

const DEFAULT_AR = 'الرمق'
const DEFAULT_EN = 'RAMAQ'

/**
 * Live brand name from site_settings.
 * Arabic mode → site_name_ar (default الرمق).
 * English mode → RAMAQ / site_name_en (never a literal translation of الرمق).
 */
export function useBrandName() {
  const { settings } = useStore()
  const { locale } = useLocale()

  const nameAr = useMemo(() => {
    const raw = (settings.site_name_ar || '').trim()
    if (!raw) return DEFAULT_AR
    // Legacy short form → definite article form
    if (raw === 'رمق') return DEFAULT_AR
    return raw
  }, [settings.site_name_ar])

  const nameEn = useMemo(() => {
    const raw = (settings.site_name_en || '').trim()
    if (!raw || raw === 'رمق' || raw === 'الرمق') return DEFAULT_EN
    return raw
  }, [settings.site_name_en])

  const displayName = locale === 'en' ? nameEn : nameAr

  const dualLabel = useMemo(() => `${nameAr} | ${nameEn}`, [nameAr, nameEn])

  useEffect(() => {
    document.title = dualLabel
  }, [dualLabel])

  return { nameAr, nameEn, displayName, dualLabel }
}
