import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { EmptyState } from '../common/EmptyState'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'

export function FeaturedCollections() {
  const { products, categories, loading } = useStore()
  const { t } = useLocale()

  const cards = useMemo(() => {
    return categories.slice(0, 4).map((name) => {
      const sample = products.find((p) => p.category === name && p.image_url)
      return { name, image_url: sample?.image_url || '' }
    })
  }, [categories, products])

  return (
    <section className="section collections" aria-labelledby="collections-title">
      <div className="container">
        <span className="section-eyebrow">{t('curatedForYou')}</span>
        <h2 id="collections-title" className="section-title">{t('featuredCollections')}</h2>

        {loading ? (
          <p className="state-msg">{t('loading')}</p>
        ) : cards.length === 0 ? (
          <EmptyState title={t('emptyCollections')} />
        ) : (
          <div className="collections-grid">
            {cards.map((cat) => (
              <Link
                key={cat.name}
                to={`/products?cat=${encodeURIComponent(cat.name)}`}
                className="collection-card"
              >
                <div className="collection-arch">
                  {cat.image_url ? (
                    <img src={cat.image_url} alt={cat.name} width={400} height={500} loading="lazy" />
                  ) : (
                    <div className="collection-ph" aria-hidden />
                  )}
                </div>
                <div className="collection-label">
                  <span>{cat.name}</span>
                  <Plus size={16} aria-hidden />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .collections { background: transparent; }
        .collections-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1rem;
        }
        @media (min-width: 768px) {
          .collections-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 1.25rem;
          }
        }
        .collection-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          transition: transform var(--transition), box-shadow var(--transition), border-color var(--transition);
          border-radius: 0 0 var(--radius-md) var(--radius-md);
          overflow: hidden;
        }
        .collection-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-hover);
          border-color: var(--color-primary);
        }
        .collection-arch {
          aspect-ratio: 3 / 4;
          border-radius: 999px 999px 0 0;
          overflow: hidden;
          background: var(--color-surface-muted);
        }
        .collection-arch img { width: 100%; height: 100%; object-fit: cover; }
        .collection-ph {
          width: 100%; height: 100%;
          background: linear-gradient(160deg, var(--color-primary-soft), var(--color-surface));
        }
        .collection-label {
          background: var(--color-primary);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.9rem 1rem;
          font-size: 0.82rem;
          font-weight: 800;
          letter-spacing: 0.04em;
        }
        .state-msg { text-align: center; color: var(--color-text-muted); padding: 2rem; }
      `}</style>
    </section>
  )
}
