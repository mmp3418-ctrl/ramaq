import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pickLocalized } from '../../lib/normalize'

export function AnnouncementBar() {
  const { settings } = useStore()
  const { locale, t } = useLocale()

  const text = useMemo(() => {
    const localized = pickLocalized(
      locale,
      settings.announcement_ar || settings.announcement,
      settings.announcement_en || settings.announcement,
    )
    return localized || t('announcementDefault')
  }, [locale, settings, t])

  return (
    <div className="announce" role="region" aria-label="announcement">
      <p>{text}</p>
      <style>{`
        .announce {
          background: linear-gradient(90deg, var(--color-primary-dark), var(--color-primary), var(--color-primary-dark));
          color: var(--announce-fg);
          min-height: var(--announce-h);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0.45rem 1rem;
          text-align: center;
        }
        .announce p {
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.04em;
        }
        @media (min-width: 768px) {
          .announce p {
            font-size: 0.82rem;
            letter-spacing: 0.1em;
          }
        }
      `}</style>
    </div>
  )
}
