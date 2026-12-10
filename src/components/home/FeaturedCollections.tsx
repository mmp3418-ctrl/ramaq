import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { useLocalizedText } from '../../hooks/useLocalizedText'
import { resolveMediaUrl } from '../../lib/media'

function CollectionCard({
  keyName,
  nameAr,
  nameEn,
  imageUrl,
}: {
  keyName: string
  nameAr: string
  nameEn: string
  imageUrl: string
}) {
  const label = useLocalizedText(nameAr, nameEn, nameAr || nameEn)
  return (
    <Link to={`/products?cat=${encodeURIComponent(keyName)}`} className="collection-card">
      <div className="collection-media">
        {imageUrl ? (
          <img src={imageUrl} alt={label} width={400} height={500} loading="lazy" />
        ) : (
          <div className="collection-ph" aria-hidden />
        )}
      </div>
      <div className="collection-label">
        <span>{label}</span>
        <Plus size={16} aria-hidden />
      </div>
    </Link>
  )
}

export function FeaturedCollections() {
  const { products, catalogCategories, categories, loading } = useStore()
  const { t } = useLocale()

  const cards = useMemo(() => {
    if (catalogCategories.length > 0) {
      return catalogCategories.slice(0, 4).map((c) => {
        const sample = products.find(
          (p) => (p.category_ar || p.category) === c.name_ar && p.image_url,
        )
        return {
          keyName: c.name_ar,
          nameAr: c.name_ar,
          nameEn: c.name_en,
          imageUrl: resolveMediaUrl(sample?.image_url || ''),
        }
      })
    }
    return categories.slice(0, 4).map((name) => {
      const sample = products.find((p) => (p.category_ar || p.category) === name && p.image_url)
      return {
        keyName: name,
        nameAr: name,
        nameEn: '',
        imageUrl: resolveMediaUrl(sample?.image_url || ''),
      }
    })
  }, [catalogCategories, categories, products])

  if (loading || cards.length === 0) return null

  return (
    <section className="section collections" aria-labelledby="collections-title">
      <div className="container">
        <span className="section-eyebrow">{t('curatedForYou')}</span>
        <h2 id="collections-title" className="section-title">{t('featuredCollections')}</h2>

        <div className="collections-grid">
          {cards.map((cat) => (
            <CollectionCard
              key={cat.keyName}
              keyName={cat.keyName}
              nameAr={cat.nameAr}
              nameEn={cat.nameEn}
              imageUrl={cat.imageUrl}
            />
          ))}
        </div>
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
          border-radius: var(--radius-md);
          overflow: hidden;
          transition: transform var(--transition), box-shadow var(--transition), border-color var(--transition);
        }
        .collection-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-hover);
          border-color: var(--color-primary);
        }
        .collection-media {
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: var(--color-surface-muted);
        }
        .collection-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.45s ease;
        }
        .collection-card:hover .collection-media img {
          transform: scale(1.04);
        }
        .collection-ph {
          width: 100%;
          height: 100%;
          background: linear-gradient(160deg, var(--color-primary-soft), var(--color-surface));
        }
        .collection-label {
          background: var(--grad-accent);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.95rem 1rem;
          font-family: var(--font-ui);
          font-size: 0.84rem;
          font-weight: 800;
          letter-spacing: 0.04em;
        }
      `}</style>
    </section>
  )
}
