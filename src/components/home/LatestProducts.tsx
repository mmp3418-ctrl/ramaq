import { Link } from 'react-router-dom'
import { useCallback, useMemo, useState } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import type { Product } from '../../types'
import { ProductCard } from '../product/ProductCard'
import { ProductModal } from '../product/ProductModal'

export function LatestProducts() {
  const { products, loading } = useStore()
  const { t } = useLocale()
  const [selected, setSelected] = useState<Product | null>(null)

  const list = useMemo(
    () => products.filter((p) => p.is_active).slice(0, 4),
    [products],
  )

  const open = useCallback((p: Product) => setSelected(p), [])
  const close = useCallback(() => setSelected(null), [])

  if (loading || list.length === 0) return null

  return (
    <section className="section latest" aria-labelledby="latest-title">
      <div className="container">
        <div className="latest-head">
          <div>
            <span className="section-eyebrow" style={{ textAlign: 'start' }}>{t('curatedForYou')}</span>
            <h2 id="latest-title">{t('latestProducts')}</h2>
          </div>
          <Link to="/products" className="latest-all">{t('viewAll')}</Link>
        </div>
        <div className="latest-grid">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} onOpen={open} />
          ))}
        </div>
      </div>
      <ProductModal product={selected} onClose={close} />

      <style>{`
        .latest { background: transparent; }
        .latest-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 1.6rem;
        }
        .latest-head h2 {
          font-size: clamp(1.7rem, 3vw, 2.3rem);
          margin-top: 0.25rem;
        }
        .latest-all {
          font-family: var(--font-ui);
          font-size: 0.82rem;
          font-weight: 800;
          letter-spacing: 0.06em;
          color: var(--color-primary);
          border-bottom: 1px solid currentColor;
          white-space: nowrap;
          padding-bottom: 2px;
        }
        .latest-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.9rem;
        }
        @media (min-width: 768px) {
          .latest-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 1.15rem;
          }
        }
      `}</style>
    </section>
  )
}
