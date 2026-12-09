import { Search, SlidersHorizontal } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/common/EmptyState'
import { ProductCard } from '../components/product/ProductCard'
import { ProductModal } from '../components/product/ProductModal'
import { useLocale } from '../context/LocaleContext'
import { useStore } from '../context/StoreContext'
import { pickLocalized } from '../lib/normalize'
import type { Product } from '../types'

export function Products() {
  const { products, categories, loading } = useStore()
  const { locale, t } = useLocale()
  const [params, setParams] = useSearchParams()
  const [selected, setSelected] = useState<Product | null>(null)

  const q = params.get('q') || ''
  const cat = params.get('cat') || ''

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return products
      .filter((p) => p.is_active)
      .filter((p) => (!cat ? true : p.category === cat))
      .filter((p) => {
        if (!term) return true
        const name = pickLocalized(locale, p.name_ar || p.name, p.name_en || p.name).toLowerCase()
        const desc = pickLocalized(locale, p.description_ar || p.description, p.description_en || p.description).toLowerCase()
        return name.includes(term) || desc.includes(term) || p.category.toLowerCase().includes(term)
      })
      .sort((a, b) => a.sort_order - b.sort_order)
  }, [products, q, cat, locale])

  const setQ = useCallback(
    (value: string) => {
      const next = new URLSearchParams(params)
      if (value) next.set('q', value)
      else next.delete('q')
      setParams(next, { replace: true })
    },
    [params, setParams],
  )

  const setCat = useCallback(
    (value: string) => {
      const next = new URLSearchParams(params)
      if (value) next.set('cat', value)
      else next.delete('cat')
      setParams(next, { replace: true })
    },
    [params, setParams],
  )

  const open = useCallback((p: Product) => setSelected(p), [])
  const close = useCallback(() => setSelected(null), [])

  return (
    <div className="products-page">
      <div className="container">
        <header className="products-hero">
          <span className="section-eyebrow">{t('productsEyebrow')}</span>
          <h1>{t('productsTitle')}</h1>
          <p>{t('productsBlurb')}</p>
        </header>

        <div className="products-toolbar">
          <div className="search-wrap">
            <Search size={18} aria-hidden />
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchProducts')}
            />
          </div>
          <div className="filter-wrap">
            <SlidersHorizontal size={16} aria-hidden />
            <select
              className="input"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              aria-label={t('filterCategory')}
            >
              <option value="">{t('allCategories')}</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="state-msg" role="status">{t('loading')}</p>
        ) : products.length === 0 ? (
          <EmptyState title={t('emptyProducts')} />
        ) : filtered.length === 0 ? (
          <EmptyState title={t('noResults')} />
        ) : (
          <div className="products-grid">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} onOpen={open} />
            ))}
          </div>
        )}
      </div>

      <ProductModal product={selected} onClose={close} />

      <style>{`
        .products-page {
          padding-block: 2.5rem 4rem;
          background: var(--color-surface);
          min-height: 60vh;
        }
        .products-hero { text-align: center; margin-bottom: 2rem; }
        .products-hero h1 {
          font-size: clamp(1.75rem, 3vw, 2.4rem);
          margin-bottom: 0.5rem;
        }
        .products-hero p {
          color: var(--color-text-muted);
          max-width: 42ch;
          margin-inline: auto;
        }
        .products-toolbar {
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.75rem;
          margin-bottom: 1.75rem;
        }
        @media (min-width: 640px) {
          .products-toolbar { grid-template-columns: 1.4fr 0.8fr; }
        }
        .search-wrap, .filter-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .search-wrap svg, .filter-wrap svg {
          position: absolute;
          inset-inline-start: 0.85rem;
          color: var(--color-text-muted);
          pointer-events: none;
        }
        .search-wrap .input, .filter-wrap .input { padding-inline-start: 2.4rem; }
        .products-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.9rem;
        }
        @media (min-width: 640px) {
          .products-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 1.1rem;
          }
        }
        @media (min-width: 1024px) {
          .products-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        .state-msg { text-align: center; color: var(--color-text-muted); padding: 3rem 1rem; }
      `}</style>
    </div>
  )
}
