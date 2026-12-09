import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import type { Product } from '../../types'
import { EmptyState } from '../common/EmptyState'
import { ProductCard } from '../product/ProductCard'

interface Props {
  onOpenProduct: (product: Product) => void
}

export function BestSellers({ onOpenProduct }: Props) {
  const { products, loading } = useStore()
  const { t } = useLocale()

  const featured = useMemo(() => {
    const active = products.filter((p) => p.is_active)
    const marked = active.filter((p) => p.is_featured)
    const list = (marked.length ? marked : active).slice(0, 5)
    return list
  }, [products])

  return (
    <section className="section bestsellers" aria-labelledby="bestsellers-title">
      <div className="container">
        <div className="bestsellers-head">
          <h2 id="bestsellers-title">{t('bestSellers')}</h2>
          <Link to="/products" className="view-all">{t('viewAll')}</Link>
        </div>

        {loading ? (
          <p className="empty-msg">{t('loading')}</p>
        ) : featured.length === 0 ? (
          <EmptyState title={t('emptyProducts')} />
        ) : (
          <div className="bestsellers-grid">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} onOpen={onOpenProduct} />
            ))}
          </div>
        )}
      </div>

      <style>{`
        .bestsellers { background: var(--color-surface); }
        .bestsellers-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 1.75rem;
        }
        .bestsellers-head h2 { font-size: clamp(1.5rem, 3vw, 2rem); }
        .view-all {
          font-size: 0.8rem;
          font-weight: 800;
          letter-spacing: 0.06em;
          color: var(--color-primary);
          border-bottom: 1px solid var(--color-primary);
          padding-bottom: 2px;
          white-space: nowrap;
        }
        .bestsellers-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.9rem;
        }
        @media (min-width: 640px) {
          .bestsellers-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 1.1rem;
          }
        }
        @media (min-width: 1024px) {
          .bestsellers-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
        }
        .empty-msg { text-align: center; color: var(--color-text-muted); padding: 2rem; }
      `}</style>
    </section>
  )
}
