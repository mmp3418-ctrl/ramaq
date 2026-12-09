import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCallback, useMemo, useState } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pickLocalized } from '../../lib/normalize'
import { EmptyState } from '../common/EmptyState'

export function GiftNewsletter() {
  const { offers } = useStore()
  const { locale, dir, t } = useLocale()
  const offer = offers[0]
  const [email, setEmail] = useState('')
  const [prefs, setPrefs] = useState({ offers: true, arrivals: false, style: false })
  const [done, setDone] = useState(false)

  const title = useMemo(
    () => (offer ? pickLocalized(locale, offer.title_ar || offer.title, offer.title_en || offer.title, t('giftGuide')) : t('giftGuide')),
    [offer, locale, t],
  )
  const subtitle = useMemo(
    () => (offer ? pickLocalized(locale, offer.subtitle_ar || offer.subtitle, offer.subtitle_en || offer.subtitle) : ''),
    [offer, locale],
  )

  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight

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
    <section className="gift-news" id="offers" aria-label={t('offers')}>
      <div className="gift-panel">
        {offer?.image_url ? (
          <img src={offer.image_url} alt="" width={1000} height={700} loading="lazy" />
        ) : (
          <div className="gift-ph" aria-hidden />
        )}
        <div className="gift-overlay">
          {offer ? (
            <>
              <h2>{title}</h2>
              {subtitle ? <p>{subtitle}</p> : null}
              <Link to={offer.link_path || '/products'} className="gift-link">
                {t('exploreGift')}
                <Arrow size={16} />
              </Link>
            </>
          ) : (
            <div className="gift-empty">
              <EmptyState title={t('emptyOffers')} />
            </div>
          )}
        </div>
      </div>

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

      <style>{`
        .gift-news {
          display: grid;
          grid-template-columns: 1fr;
        }
        @media (min-width: 900px) {
          .gift-news {
            grid-template-columns: 1.15fr 0.85fr;
            min-height: 380px;
          }
        }
        .gift-panel {
          position: relative;
          min-height: 280px;
          overflow: hidden;
          background: var(--color-surface-muted);
        }
        .gift-panel img, .gift-ph {
          width: 100%;
          height: 100%;
          object-fit: cover;
          position: absolute;
          inset: 0;
        }
        .gift-ph {
          background: linear-gradient(145deg, var(--color-primary-soft), var(--color-surface));
        }
        .gift-overlay {
          position: relative;
          z-index: 1;
          height: 100%;
          min-height: 280px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 2rem 1.5rem;
          background: linear-gradient(to top, rgba(21,40,33,0.75), transparent 55%);
          color: #fff;
        }
        .gift-empty :global(.empty-state),
        .gift-empty .empty-state {
          background: rgba(255,255,255,0.92);
          color: var(--color-text);
        }
        [data-theme='dark'] .gift-empty .empty-state {
          background: rgba(18,26,23,0.92);
        }
        .gift-overlay h2 { font-size: 1.75rem; margin-bottom: 0.35rem; }
        .gift-overlay p { opacity: 0.92; margin-bottom: 0.85rem; }
        .gift-link {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          font-weight: 800;
          font-size: 0.85rem;
          border-bottom: 1px solid currentColor;
          align-self: flex-start;
          padding-bottom: 2px;
        }
        .news-panel {
          background: linear-gradient(160deg, var(--color-primary-dark), var(--color-primary));
          color: #fff;
          padding: 2.5rem 1.5rem;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 0.75rem;
        }
        @media (min-width: 900px) { .news-panel { padding: 2.5rem 2.25rem; } }
        .news-panel h2 { font-size: 1.6rem; }
        .news-panel > p { opacity: 0.92; max-width: 36ch; }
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
