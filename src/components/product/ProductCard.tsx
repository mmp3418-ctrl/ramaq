import { useLocalizedText } from '../../hooks/useLocalizedText'
import type { Product } from '../../types'
import { StarRating } from '../common/StarRating'
import { ProductPrice } from './ProductPrice'

interface Props {
  product: Product
  onOpen: (product: Product) => void
}

export function ProductCard({ product, onOpen }: Props) {
  const name = useLocalizedText(product.name_ar || product.name, product.name_en, product.name)

  return (
    <article
      className="product-card"
      onClick={() => onOpen(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onOpen(product)
      }}
    >
      <div className="product-card__media">
        {product.image_url ? (
          <img src={product.image_url} alt={name} width={400} height={400} loading="lazy" />
        ) : (
          <div className="product-card__ph" aria-hidden />
        )}
        {product.is_offer && product.discount_percent > 0 ? (
          <span className="product-card__sale">−{Math.round(product.discount_percent)}%</span>
        ) : null}
        <span className="product-card__sheen" aria-hidden />
      </div>
      <div className="product-card__body">
        <h3 className="product-card__name">{name}</h3>
        <ProductPrice
          priceCents={product.price_cents}
          compareAtCents={product.compare_at_cents}
          discountPercent={product.discount_percent}
          isOffer={product.is_offer}
          showBadge={false}
        />
        {product.review_count > 0 ? (
          <StarRating rating={product.rating} count={product.review_count} />
        ) : null}
      </div>
      <style>{`
        .product-card {
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          overflow: hidden;
          cursor: pointer;
          transition: box-shadow var(--transition), transform var(--transition), border-color var(--transition);
          display: flex;
          flex-direction: column;
          min-width: 0;
        }
        .product-card:hover {
          box-shadow: var(--shadow-hover);
          transform: translateY(-4px);
          border-color: var(--color-primary);
        }
        .product-card:focus-visible {
          outline: 2px solid var(--color-primary);
          outline-offset: 2px;
        }
        .product-card__media {
          position: relative;
          aspect-ratio: 1;
          background: var(--color-surface-muted);
          overflow: hidden;
        }
        .product-card__media img,
        .product-card__ph {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.45s ease;
        }
        .product-card:hover .product-card__media img {
          transform: scale(1.04);
        }
        .product-card__ph {
          background: linear-gradient(145deg, var(--color-primary-soft), var(--color-surface));
        }
        .product-card__sale {
          position: absolute;
          top: 0.65rem;
          inset-inline-start: 0.65rem;
          z-index: 1;
          min-height: 28px;
          padding: 0.2rem 0.55rem;
          border-radius: 8px;
          background: var(--color-primary);
          color: #fff;
          font-family: var(--font-ui);
          font-size: 0.75rem;
          font-weight: 800;
        }
        .product-card__sheen {
          position: absolute;
          inset: 0;
          background: linear-gradient(120deg, transparent 35%, rgba(255,255,255,0.18) 50%, transparent 65%);
          background-size: 220% 100%;
          opacity: 0;
          pointer-events: none;
        }
        .product-card:hover .product-card__sheen {
          opacity: 1;
          animation: softSheen 1.1s ease;
        }
        .product-card__body {
          padding: 1rem 1.05rem 1.2rem;
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          min-width: 0;
        }
        .product-card__name {
          font-family: var(--font-ui);
          font-size: 0.95rem;
          font-weight: 700;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
    </article>
  )
}
