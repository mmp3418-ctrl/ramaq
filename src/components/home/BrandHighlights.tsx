import { Gem, Leaf, Sparkles, Truck } from 'lucide-react'
import { useLocale } from '../../context/LocaleContext'

export function BrandHighlights() {
  const { t } = useLocale()

  const items = [
    { icon: Gem, title: t('expert'), text: t('valueDetailText') },
    { icon: Leaf, title: t('ethically'), text: t('valueSelectText') },
    { icon: Sparkles, title: t('timeless'), text: t('valueCloseText') },
    { icon: Truck, title: t('secureOrder'), text: t('freeShipping') },
  ]

  return (
    <section className="section highlights" aria-label={t('valuesTitle')}>
      <div className="container">
        <div className="highlights-grid">
          {items.map(({ icon: Icon, title, text }) => (
            <article key={title} className="highlight-card">
              <span className="highlight-icon"><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>

      <style>{`
        .highlights { padding-block: 2rem 3.5rem; }
        .highlights-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.85rem;
        }
        @media (min-width: 640px) {
          .highlights-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (min-width: 1024px) {
          .highlights-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        .highlight-card {
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          padding: 1.35rem 1.2rem;
          min-width: 0;
          transition: transform var(--transition), box-shadow var(--transition), border-color var(--transition);
        }
        .highlight-card:hover {
          transform: translateY(-3px);
          box-shadow: var(--shadow-hover);
          border-color: var(--color-primary);
        }
        .highlight-icon {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          margin-bottom: 0.9rem;
          color: #fff;
          background: var(--grad-accent);
          box-shadow: 0 8px 18px var(--color-primary-glow);
        }
        .highlight-card h3 {
          font-family: var(--font-display);
          font-size: 1.15rem;
          margin-bottom: 0.4rem;
        }
        .highlight-card p {
          color: var(--color-text-muted);
          font-size: 0.9rem;
          line-height: 1.65;
        }
      `}</style>
    </section>
  )
}
