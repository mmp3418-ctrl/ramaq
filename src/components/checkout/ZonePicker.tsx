import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { formatMoney } from '../../lib/money'
import type { LibyaDeliveryZone } from '../../types'

interface Props {
  zones: LibyaDeliveryZone[]
  value: string
  onChange: (zoneId: string) => void
  error?: string
  id?: string
}

export function ZonePicker({ zones, value, onChange, error, id = 'zone-picker' }: Props) {
  const { locale, t } = useLocale()

  const grouped = useMemo(() => {
    const map = new Map<string, LibyaDeliveryZone[]>()
    for (const z of zones) {
      const region = locale === 'en'
        ? (z.region_en || z.region_ar || t('libyaRegions'))
        : (z.region_ar || z.region_en || t('libyaRegions'))
      const list = map.get(region) || []
      list.push(z)
      map.set(region, list)
    }
    return Array.from(map.entries())
  }, [zones, locale, t])

  const selected = useMemo(
    () => zones.find((z) => z.id === value) || null,
    [zones, value],
  )

  return (
    <div className="zone-picker">
      <label className="field-label" htmlFor={id}>{t('selectCity')}</label>
      <select
        id={id}
        className="input zone-picker__select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
      >
        <option value="">{t('selectCityPlaceholder')}</option>
        {grouped.map(([region, list]) => (
          <optgroup key={region} label={region}>
            {list.map((z) => {
              const city = locale === 'en' ? (z.city_en || z.city_ar) : (z.city_ar || z.city_en)
              return (
                <option key={z.id} value={z.id}>
                  {city} — {formatMoney(z.delivery_fee_cents)}
                </option>
              )
            })}
          </optgroup>
        ))}
      </select>
      {error ? <p className="field-error">{error}</p> : null}
      {selected ? (
        <p className="zone-picker__fee">
          {t('deliveryFee')}: <strong className="tabular">{formatMoney(selected.delivery_fee_cents)}</strong>
        </p>
      ) : null}

      <style>{`
        .zone-picker { min-width: 0; }
        .zone-picker__select { width: 100%; }
        .zone-picker__fee {
          margin-top: 0.4rem;
          font-size: 0.85rem;
          color: var(--color-text-muted);
        }
        .zone-picker__fee strong {
          color: var(--color-primary-deeper);
        }
      `}</style>
    </div>
  )
}
