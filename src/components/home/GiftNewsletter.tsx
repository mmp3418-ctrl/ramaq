import { useCallback, useState } from 'react'
import { useLocale } from '../../context/LocaleContext'

/** Community / newsletter block on Home — offers live in HomeOffers only. */
export function GiftNewsletter() {
  const { t } = useLocale()
  const [email, setEmail] = useState('')
  const [prefs, setPrefs] = useState({ offers: true, arrivals: false, style: false })
  const [done, setDone] = useState(false)

  const toggle = useCallback((key: keyof typeof prefs) => {
    setPrefs((p) => ({ ...p, [key]: !p[key] }))
  }, [])

  const submit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      if (!email.trim()) return
      setDone(true)
      setEmail('')
    },
    [email],
  )

  return (
    <section className="news-alone" aria-label={t('joinCommunity')}>
      <div className="container news-alone__inner">
        <div className="news-panel">
          <h2>{t('joinCommunity')}</h2>
          <p>{t('communityBlurb')}</p>
          {done ? (
            <p className="news-ok" role="status">{t('thanksJoin')}</p>
          ) : (
            <form onSubmit={submit} className="news-form">
              <div className="news-row">
                <input
                  className="input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('emailPlaceholder')}
                  aria-label={t('emailPlaceholder')}
                />
                <button type="submit" className="btn news-btn">{t('subscribe')}</button>
              </div>
              <div className="news-prefs">
                <label>
                  <input type="checkbox" checked={prefs.offers} onChange={() => toggle('offers')} />
                  {t('prefOffers')}
                </label>
                <label>
                  <input type="checkbox" checked={prefs.arrivals} onChange={() => toggle('arrivals')} />
                  {t('prefArrivals')}
                </label>
                <label>
                  <input type="checkbox" checked={prefs.style} onChange={() => toggle('style')} />
                  {t('prefStyle')}
                </label>
              </div>
            </form>
          )}
        </div>
      </div>

      <style>{`
        .news-alone {
          padding-block: 0 0;
          background: var(--color-surface);
        }
        .news-alone__inner {
          padding-block: 0 3rem;
        }
        .news-panel {
          background: linear-gradient(160deg, var(--color-primary-dark), var(--color-primary));
          color: #fff;
          padding: 2.5rem 1.5rem;
          border-radius: var(--radius-lg);
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 0.75rem;
          max-width: 720px;
          margin-inline: auto;
          box-shadow: var(--shadow-soft);
        }
        @media (min-width: 768px) {
          .news-panel { padding: 2.75rem 2.5rem; }
        }
        .news-panel h2 { font-size: 1.6rem; }
        .news-panel > p { opacity: 0.92; max-width: 40ch; }
        .news-row {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 0.5rem;
          margin-top: 0.5rem;
        }
        .news-row .input { border-color: transparent; }
        .news-btn {
          background: var(--color-gold);
          color: #1A2B24;
          font-weight: 800;
          border-radius: var(--radius-sm);
          padding-inline: 1.1rem;
          white-space: nowrap;
        }
        .news-prefs {
          display: flex;
          flex-direction: column;
          gap: 0.45rem;
          margin-top: 0.85rem;
          font-size: 0.85rem;
        }
        .news-prefs label { display: flex; align-items: center; gap: 0.5rem; }
        .news-ok { font-weight: 700; margin-top: 0.75rem; }
      `}</style>
    </section>
  )
}
