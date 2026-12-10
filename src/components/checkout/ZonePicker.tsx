import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useLocalizedText } from '../../hooks/useLocalizedText'
import { formatMoney } from '../../lib/money'
import type { LibyaDeliveryZone } from '../../types'

interface Props {
  zones: LibyaDeliveryZone[]
  value: string
  onChange: (zoneId: string) => void
  error?: string
  id?: string
}

function ZoneOption({ zone }: { zone: LibyaDeliveryZone }) {
  const city = useLocalizedText(zone.city_ar, zone.city_en, zone.city_ar || zone.city_en)
  return (
    <option value={zone.id}>
      {city} — {formatMoney(zone.delivery_fee_cents)}
    </option>
  )
}

function RegionGroup({
  regionAr,
  regionEn,
  list,
}: {
  regionAr: string
  regionEn: string
  list: LibyaDeliveryZone[]
}) {
  const label = useLocalizedText(regionAr, regionEn, regionAr || regionEn)
  return (
    <optgroup label={label}>
      {list.map((z) => (
        <ZoneOption key={z.id} zone={z} />
      ))}
    </optgroup>
  )
}

export function ZonePicker({ zones, value, onChange, error, id = 'zone-picker' }: Props) {
  const { t } = useLocale()

  const grouped = useMemo(() => {
    const map = new Map<string, { regionAr: string; regionEn: string; list: LibyaDeliveryZone[] }>()
    for (const z of zones) {
      const key = z.region_ar || z.region_en || t('libyaRegions')
      const entry = map.get(key) || {
        regionAr: z.region_ar || t('libyaRegions'),
        regionEn: z.region_en || '',
        list: [],
      }
      entry.list.push(z)
      map.set(key, entry)
    }
    return Array.from(map.values())
  }, [zones, t])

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
        {grouped.map((g) => (
          <RegionGroup
            key={g.regionAr || g.regionEn}
            regionAr={g.regionAr}
            regionEn={g.regionEn}
            list={g.list}
          />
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
