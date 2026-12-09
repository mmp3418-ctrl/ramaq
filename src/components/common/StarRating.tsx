import { Star } from 'lucide-react'

interface Props {
  rating: number
  count?: number
  size?: number
}

export function StarRating({ rating, count, size = 14 }: Props) {
  const safe = Math.min(5, Math.max(0, Math.round(rating)))
  return (
    <div className="star-rating" aria-label={`تقييم ${safe} من 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={size}
          fill={i < safe ? 'var(--color-gold)' : 'transparent'}
          stroke={i < safe ? 'var(--color-gold)' : 'var(--color-border-strong)'}
        />
      ))}
      {typeof count === 'number' && (
        <span className="star-count tabular">({count})</span>
      )}
      <style>{`
        .star-rating {
          display: inline-flex;
          align-items: center;
          gap: 2px;
        }
        .star-count {
          margin-inline-start: 0.35rem;
          font-size: 0.75rem;
          color: var(--color-text-muted);
        }
      `}</style>
    </div>
  )
}
