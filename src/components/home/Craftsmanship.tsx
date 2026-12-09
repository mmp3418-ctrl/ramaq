import { Leaf, Gem, Infinity } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pickLocalized } from '../../lib/normalize'
import { EmptyState } from '../common/EmptyState'

export function Craftsmanship() {
  const { settings } = useStore()
  const { locale, t } = useLocale()

  const title = useMemo(
    () =>
      pickLocalized(
        locale,
        settings.craftsmanship_title_ar || settings.craftsmanship_title || settings.about_title_ar || settings.about_title,
        settings.craftsmanship_title_en || settings.craftsmanship_title || settings.about_title_en || settings.about_title,
      ),
    [locale, settings],
  )
  const body = useMemo(
    () =>
      pickLocalized(
        locale,
        settings.craftsmanship_body_ar || settings.craftsmanship_body || settings.about_body_ar || settings.about_body,
        settings.craftsmanship_body_en || settings.craftsmanship_body || settings.about_body_en || settings.about_body,
      ),
    [locale, settings],
  )

  const features = [
    { icon: Leaf, label: t('ethically') },
    { icon: Gem, label: t('expert') },
    { icon: Infinity, label: t('timeless') },
  ]

  if (!title && !body) {
    return (
      <section className="section" style={{ background: 'var(--color-surface)' }}>
        <div className="container">
          <EmptyState title={t('emptyAbout')} />
        </div>
      </section>
    )
  }

  return (
    <section className="craft" aria-labelledby="craft-title">
      <div className="container craft-inner">
        <div className="craft-copy">
          {title ? <h2 id="craft-title">{title}</h2> : null}
          {body ? <p>{body}</p> : null}
          <ul className="craft-features">
            {features.map(({ icon: Icon, label }) => (
              <li key={label}>
                <span className="craft-icon"><Icon size={18} /></span>
                <span>{label}</span>
              </li>
            ))}
          </ul>
          <Link to="/about" className="btn btn-outline">{t('learnStory')}</Link>
        </div>

        <div className="craft-visual">
          <div className="craft-circle">
            {settings.about_image_url ? (
              <img src={settings.about_image_url} alt="" width={500} height={500} loading="lazy" />
            ) : (
              <div className="craft-ph" aria-hidden />
            )}
          </div>
          <div className="badge-seal craft-seal" aria-hidden>
            {t('passionSeal').split(' ').map((w) => (
              <span key={w}>{w}<br /></span>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .craft {
          background: linear-gradient(135deg, var(--color-primary-dark), var(--color-primary) 50%, var(--color-primary-dark));
          color: #fff;
          padding-block: 3.5rem;
        }
        @media (min-width: 768px) { .craft { padding-block: 4.5rem; } }
        .craft-inner {
          display: grid;
          grid-template-columns: 1fr;
          gap: 2.5rem;
          align-items: center;
        }
        @media (min-width: 900px) {
          .craft-inner { grid-template-columns: 1.1fr 0.9fr; gap: 3rem; }
        }
        .craft-copy h2 {
          font-size: clamp(1.6rem, 3vw, 2.2rem);
          margin-bottom: 1rem;
          max-width: 16ch;
        }
        .craft-copy > p {
          opacity: 0.94;
          max-width: 42ch;
          margin-bottom: 1.5rem;
          line-height: 1.75;
        }
        .craft-features {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          margin-bottom: 1.75rem;
        }
        .craft-features li {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-weight: 700;
        }
        .craft-icon {
          width: 36px; height: 36px; border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.4);
          display: grid; place-items: center; flex-shrink: 0;
          background: rgba(255,255,255,0.08);
        }
        .craft-visual {
          position: relative;
          justify-self: center;
          width: min(100%, 360px);
        }
        .craft-circle {
          aspect-ratio: 1;
          border-radius: 50%;
          overflow: hidden;
          border: 6px solid rgba(255,255,255,0.2);
          box-shadow: var(--shadow-hover);
          background: rgba(255,255,255,0.08);
        }
        .craft-circle img, .craft-ph { width: 100%; height: 100%; object-fit: cover; }
        .craft-ph { background: linear-gradient(160deg, rgba(255,255,255,0.2), rgba(0,0,0,0.15)); }
        .craft-seal {
          position: absolute;
          bottom: 0.5rem;
          inset-inline-end: 0.25rem;
          background: var(--color-gold);
          color: #1A2B24;
          border-color: #fff;
        }
      `}</style>
    </section>
  )
}
