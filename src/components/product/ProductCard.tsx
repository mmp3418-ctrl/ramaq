import { Heart } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { useCart } from '../../context/CartContext'
import { useLocale } from '../../context/LocaleContext'
import { formatMoney } from '../../lib/money'
import { pickLocalized } from '../../lib/normalize'
import type { Product } from '../../types'
import { StarRating } from '../common/StarRating'

interface Props {
  product: Product
  onOpen: (product: Product) => void
}

export function ProductCard({ product, onOpen }: Props) {
  const { wishlist, toggleWishlist } = useCart()
  const { locale, t } = useLocale()
  const wished = wishlist.includes(product.id)

  const name = useMemo(
    () => pickLocalized(locale, product.name_ar || product.name, product.name_en || product.name),
    [locale, product],
  )

  const handleWish = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      toggleWishlist(product.id)
    },
    [product.id, toggleWishlist],
  )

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
        <button
          type="button"
          className={`product-card__wish ${wished ? 'is-active' : ''}`}
          aria-label={t('wishlist')}
          onClick={handleWish}
        >
          <Heart size={18} fill={wished ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="product-card__body">
        <h3 className="product-card__name">{name}</h3>
        <p className="product-card__price tabular">{formatMoney(product.price_cents)}</p>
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
          transform: translateY(-3px);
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
        }
        .product-card__media img,
        .product-card__ph {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .product-card__ph {
          background: linear-gradient(145deg, var(--color-primary-soft), var(--color-surface));
        }
        .product-card__wish {
          position: absolute;
          top: 0.65rem;
          inset-inline-start: 0.65rem;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--color-surface-elevated);
          color: var(--color-text-muted);
          display: grid;
          place-items: center;
          box-shadow: var(--shadow-soft);
        }
        .product-card__wish.is-active { color: var(--color-primary); }
        .product-card__body {
          padding: 0.95rem 1rem 1.15rem;
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          min-width: 0;
        }
        .product-card__name {
          font-family: var(--font-body);
          font-size: 0.95rem;
          font-weight: 700;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .product-card__price {
          font-size: 0.98rem;
          font-weight: 800;
          color: var(--color-primary-deeper);
        }
      `}</style>
    </article>
  )
}
