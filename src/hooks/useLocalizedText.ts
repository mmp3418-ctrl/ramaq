import { useEffect, useMemo, useState } from 'react'
import { useLocale } from '../context/LocaleContext'
import { pickLocalized } from '../lib/normalize'
import { needsTranslation, translateArToEn, translateArToEnSync } from '../lib/translate'

/**
 * Returns localized dynamic text.
 * AR → admin Arabic as-is.
 * EN → admin English when clean; otherwise auto-translates Arabic.
 */
export function useLocalizedText(
  ar?: string | null,
  en?: string | null,
  fallback = '',
): string {
  const { locale } = useLocale()
  const base = useMemo(
    () => pickLocalized(locale, ar, en, fallback),
    [locale, ar, en, fallback],
  )

  const shouldTranslate = locale === 'en' && needsTranslation(ar, en)
  const syncPreview = useMemo(() => {
    if (!shouldTranslate) return base
    return translateArToEnSync(ar || base || fallback)
  }, [shouldTranslate, ar, base, fallback])

  const [text, setText] = useState(syncPreview)

  useEffect(() => {
    let cancelled = false
    setText(syncPreview)
    if (!shouldTranslate) return () => {
      cancelled = true
    }

    void translateArToEn(ar || base || fallback).then((out) => {
      if (!cancelled && out) setText(out)
    })

    return () => {
      cancelled = true
    }
  }, [shouldTranslate, ar, base, fallback, syncPreview])

  return text
}
