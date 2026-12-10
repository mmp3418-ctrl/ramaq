import { Search, SlidersHorizontal } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/common/EmptyState'
import { ProductCard } from '../components/product/ProductCard'
import { ProductModal } from '../components/product/ProductModal'
import { useLocale } from '../context/LocaleContext'
import { useStore } from '../context/StoreContext'
import { useLocalizedText } from '../hooks/useLocalizedText'
import { translateArToEnSync } from '../lib/translate'
import type { Product } from '../types'

function CategoryOption({
  nameAr,
  nameEn,
  value,
}: {
  nameAr: string
  nameEn: string
  value: string
}) {
  const label = useLocalizedText(nameAr, nameEn, nameAr)
  return <option value={value}>{label}</option>
}

export function Products() {
  const { products, catalogCategories, categories, loading } = useStore()
  const { locale, t } = useLocale()
  const [params, setParams] = useSearchParams()
  const [selected, setSelected] = useState<Product | null>(null)

  const q = params.get('q') || ''
  const cat = params.get('cat') || ''

  const categoryOptions = useMemo(() => {
    if (catalogCategories.length > 0) {
      return catalogCategories.map((c) => ({
        value: c.name_ar,
        nameAr: c.name_ar,
        nameEn: c.name_en,
      }))
    }
    return categories.map((c) => ({ value: c, nameAr: c, nameEn: '' }))
  }, [catalogCategories, categories])

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return products
      .filter((p) => p.is_active)
      .filter((p) => {
        if (!cat) return true
        return (p.category_ar || p.category) === cat
      })
      .filter((p) => {
        if (!term) return true
        const nameAr = (p.name_ar || p.name || '').toLowerCase()
        const nameEn = (p.name_en || translateArToEnSync(p.name_ar || p.name || '')).toLowerCase()
        const descAr = (p.description_ar || p.description || '').toLowerCase()
        const descEn = (p.description_en || translateArToEnSync(p.description_ar || p.description || '')).toLowerCase()
        const catAr = (p.category_ar || p.category || '').toLowerCase()
        const catEn = (p.category_en || translateArToEnSync(p.category_ar || p.category || '')).toLowerCase()
        const hay = locale === 'en'
          ? `${nameEn} ${descEn} ${catEn} ${nameAr}`
          : `${nameAr} ${descAr} ${catAr}`
        return hay.includes(term)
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
              {categoryOptions.map((c) => (
                <CategoryOption key={c.value} value={c.value} nameAr={c.nameAr} nameEn={c.nameEn} />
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
        .products-page { padding-block: 2.5rem 4rem; }
        .products-hero { text-align: center; margin-bottom: 1.75rem; max-width: 40rem; margin-inline: auto; }
        .products-hero h1 { font-size: clamp(1.7rem, 3vw, 2.4rem); margin-bottom: 0.45rem; }
        .products-hero p { color: var(--color-text-muted); }
        .products-toolbar {
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.75rem;
          margin-bottom: 1.5rem;
        }
        @media (min-width: 720px) {
          .products-toolbar { grid-template-columns: 1.4fr 0.8fr; }
        }
        .search-wrap, .filter-wrap {
          display: flex;
          align-items: center;
          gap: 0.55rem;
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding-inline: 0.75rem;
        }
        .search-wrap .input, .filter-wrap .input {
          border: none;
          background: transparent;
          box-shadow: none;
        }
        .products-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.9rem;
        }
        @media (min-width: 768px) {
          .products-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.15rem; }
        }
        @media (min-width: 1100px) {
          .products-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        .state-msg { text-align: center; color: var(--color-text-muted); padding: 2rem 0; }
      `}</style>
    </div>
  )
}
