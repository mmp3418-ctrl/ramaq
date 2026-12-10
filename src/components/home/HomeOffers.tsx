import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pickLocalized } from '../../lib/normalize'
import { EmptyState } from '../common/EmptyState'

export function HomeOffers() {
  const { offers, loading } = useStore()
  const { locale, dir, t } = useLocale()
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight

  const cards = useMemo(
    () =>
      offers.map((offer) => ({
        ...offer,
        title: pickLocalized(locale, offer.title_ar || offer.title, offer.title_en || offer.title),
        subtitle: pickLocalized(
          locale,
          offer.subtitle_ar || offer.subtitle,
          offer.subtitle_en || offer.subtitle,
        ),
      })),
    [offers, locale],
  )

  return (
    <section className="section home-offers" id="offers" aria-labelledby="offers-title">
      <div className="container">
        <span className="section-eyebrow">{t('offers')}</span>
        <h2 id="offers-title" className="section-title">{t('offersTitle')}</h2>

        {loading ? (
          <p className="state-msg">{t('loading')}</p>
        ) : cards.length === 0 ? (
          <EmptyState title={t('emptyOffers')} />
        ) : (
          <div className={`offers-grid ${cards.length === 1 ? 'is-single' : ''}`}>
            {cards.map((offer) => (
              <article key={offer.id} className="offer-card">
                <div className="offer-card__media">
                  {offer.image_url ? (
                    <img src={offer.image_url} alt="" width={800} height={500} loading="lazy" />
                  ) : (
                    <div className="offer-card__ph" aria-hidden />
                  )}
                </div>
                <div className="offer-card__body">
                  <h3>{offer.title}</h3>
                  {offer.subtitle ? <p>{offer.subtitle}</p> : null}
                  <Link to={offer.link_path || '/products'} className="offer-card__link">
                    {t('exploreOffer')}
                    <Arrow size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .home-offers {
          background: var(--color-secondary);
        }
        .offers-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1.1rem;
        }
        @media (min-width: 768px) {
          .offers-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .offers-grid.is-single {
            grid-template-columns: minmax(0, 720px);
            justify-content: center;
          }
        }
        .offer-card {
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          overflow: hidden;
          min-width: 0;
          transition: transform var(--transition), box-shadow var(--transition), border-color var(--transition);
        }
        .offer-card:hover {
          transform: translateY(-3px);
          box-shadow: var(--shadow-hover);
          border-color: var(--color-primary);
        }
        .offer-card__media {
          aspect-ratio: 16 / 10;
          background: var(--color-surface-muted);
        }
        .offer-card__media img,
        .offer-card__ph {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .offer-card__ph {
          background: linear-gradient(145deg, var(--color-primary-soft), var(--color-surface));
        }
        .offer-card__body {
          padding: 1.15rem 1.2rem 1.35rem;
          display: flex;
          flex-direction: column;
          gap: 0.45rem;
        }
        .offer-card__body h3 {
          font-family: var(--font-body);
          font-size: 1.15rem;
          font-weight: 800;
        }
        .offer-card__body p {
          color: var(--color-text-muted);
          font-size: 0.92rem;
        }
        .offer-card__link {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          margin-top: 0.35rem;
          align-self: flex-start;
          font-weight: 800;
          font-size: 0.85rem;
          color: var(--color-primary);
          border-bottom: 1px solid currentColor;
          padding-bottom: 2px;
        }
        .state-msg {
          text-align: center;
          color: var(--color-text-muted);
          padding: 2rem;
        }
      `}</style>
    </section>
  )
}
