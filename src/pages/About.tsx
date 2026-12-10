import { Leaf, Gem, HeartHandshake, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { EmptyState } from '../components/common/EmptyState'
import { useLocale } from '../context/LocaleContext'
import { useStore } from '../context/StoreContext'
import { pickLocalized } from '../lib/normalize'

export function About() {
  const { settings } = useStore()
  const { locale, t } = useLocale()

  const title = useMemo(
    () => pickLocalized(locale, settings.about_title_ar || settings.about_title, settings.about_title_en || settings.about_title),
    [locale, settings],
  )
  const body = useMemo(
    () => pickLocalized(locale, settings.about_body_ar || settings.about_body, settings.about_body_en || settings.about_body),
    [locale, settings],
  )

  const values = [
    { icon: Leaf, title: t('valueSelect'), text: t('valueSelectText') },
    { icon: Gem, title: t('valueDetail'), text: t('valueDetailText') },
    { icon: HeartHandshake, title: t('valueClose'), text: t('valueCloseText') },
    { icon: Sparkles, title: t('timeless'), text: t('valueSelectText') },
  ]

  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="container about-hero-inner">
          {!title && !body ? (
            <EmptyState title={t('emptyAbout')} />
          ) : (
            <>
              <div className="about-copy reveal">
                <span className="section-eyebrow" style={{ textAlign: 'start' }}>{t('aboutEyebrow')}</span>
                {title ? <h1>{title}</h1> : null}
                {body ? <p>{body}</p> : null}
                <Link to="/products" className="btn btn-primary">{t('shopNow')}</Link>
              </div>
              <div className="about-media reveal">
                {settings.about_image_url ? (
                  <img src={settings.about_image_url} alt="" width={640} height={720} loading="lazy" />
                ) : (
                  <div className="about-ph" aria-hidden />
                )}
              </div>
            </>
          )}
        </div>
      </section>

      <section className="section about-values">
        <div className="container">
          <span className="section-eyebrow">{t('brandStory')}</span>
          <h2 className="section-title">{t('valuesTitle')}</h2>
          <div className="values-grid">
            {values.map(({ icon: Icon, title: vt, text }) => (
              <article key={vt} className="value-card">
                <span className="value-icon"><Icon size={22} /></span>
                <h3>{vt}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <style>{`
        .about-page {
          background:
            radial-gradient(ellipse at top right, var(--home-glow-b), transparent 45%),
            var(--color-surface);
        }
        .about-hero {
          padding-block: 3rem;
        }
        .about-hero-inner {
          display: grid;
          grid-template-columns: 1fr;
          gap: 2rem;
          align-items: center;
        }
        @media (min-width: 900px) {
          .about-hero-inner {
            grid-template-columns: 1.1fr 0.9fr;
            gap: 3rem;
          }
        }
        .about-copy h1 {
          font-size: clamp(2rem, 3.8vw, 2.85rem);
          margin: 0.55rem 0 1rem;
        }
        .about-copy p {
          color: var(--color-text-muted);
          line-height: 1.85;
          margin-bottom: 1.5rem;
          max-width: 48ch;
          font-size: 1.02rem;
        }
        .about-media,
        .about-ph {
          border-radius: var(--radius-lg);
          overflow: hidden;
          aspect-ratio: 4 / 5;
          max-width: 480px;
          margin-inline: auto;
          box-shadow: var(--shadow-hover);
          border: 1px solid var(--color-border);
          background: var(--color-surface-muted);
        }
        .about-media img,
        .about-ph {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .about-ph {
          background:
            radial-gradient(circle at 30% 30%, var(--color-primary-soft), transparent 55%),
            linear-gradient(160deg, var(--color-primary-soft), var(--color-surface));
        }
        .about-values {
          background: var(--color-secondary);
        }
        .values-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1rem;
        }
        @media (min-width: 640px) {
          .values-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (min-width: 1024px) {
          .values-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }
        .value-card {
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          padding: 1.55rem 1.3rem;
          background: var(--color-surface-elevated);
          min-width: 0;
          position: relative;
          overflow: hidden;
          transition: transform var(--transition), box-shadow var(--transition), border-color var(--transition);
        }
        .value-card::after {
          content: '';
          position: absolute;
          inset-inline-start: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background: linear-gradient(180deg, var(--color-primary), var(--color-gold));
          opacity: 0.85;
        }
        .value-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-hover);
          border-color: var(--color-primary);
        }
        .value-icon {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--color-primary);
          color: #fff;
          display: grid;
          place-items: center;
          margin-bottom: 1.1rem;
          box-shadow: 0 8px 18px var(--color-primary-glow);
        }
        .value-card h3 {
          font-family: var(--font-display);
          font-size: 1.2rem;
          margin-bottom: 0.55rem;
        }
        .value-card p {
          color: var(--color-text-muted);
          font-size: 0.95rem;
          line-height: 1.7;
        }
      `}</style>
    </div>
  )
}
