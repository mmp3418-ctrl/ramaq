import { formatMoney } from '../../lib/money'
import { useLocale } from '../../context/LocaleContext'

interface Props {
  priceCents: number
  compareAtCents?: number
  discountPercent?: number
  isOffer?: boolean
  className?: string
  showBadge?: boolean
}

export function ProductPrice({
  priceCents,
  compareAtCents = 0,
  discountPercent = 0,
  isOffer = false,
  className = '',
  showBadge = true,
}: Props) {
  const { t } = useLocale()
  const hasDiscount = isOffer && compareAtCents > priceCents && priceCents >= 0
  const percent =
    discountPercent > 0
      ? Math.round(discountPercent)
      : hasDiscount
        ? Math.round(((compareAtCents - priceCents) * 100) / compareAtCents)
        : 0

  return (
    <div className={`product-price ${className}`.trim()}>
      <span className="product-price__now tabular">{formatMoney(priceCents)}</span>
      {hasDiscount ? (
        <span className="product-price__was tabular">{formatMoney(compareAtCents)}</span>
      ) : null}
      {showBadge && hasDiscount && percent > 0 ? (
        <span className="product-price__badge">−{percent}%</span>
      ) : null}
      {showBadge && hasDiscount && percent <= 0 ? (
        <span className="product-price__badge">{t('discount')}</span>
      ) : null}

      <style>{`
        .product-price {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 0.4rem 0.55rem;
          min-width: 0;
        }
        .product-price__now {
          font-weight: 800;
          color: var(--color-primary-deeper);
        }
        .product-price__was {
          font-size: 0.85em;
          color: var(--color-text-muted);
          text-decoration: line-through;
          font-weight: 600;
        }
        .product-price__badge {
          display: inline-flex;
          align-items: center;
          min-height: 22px;
          padding: 0.1rem 0.45rem;
          border-radius: 6px;
          background: color-mix(in srgb, var(--color-primary) 18%, transparent);
          color: var(--color-primary-deeper);
          font-family: var(--font-ui);
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.02em;
        }
      `}</style>
    </div>
  )
}
