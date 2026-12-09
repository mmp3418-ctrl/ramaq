import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pickLocalized } from '../../lib/normalize'

export function Hero() {
  const { settings } = useStore()
  const { locale, dir, t } = useLocale()

  const title = useMemo(
    () => pickLocalized(locale, settings.hero_title_ar || settings.hero_title, settings.hero_title_en || settings.hero_title),
    [locale, settings],
  )
  const subtitle = useMemo(
    () => pickLocalized(locale, settings.hero_subtitle_ar || settings.hero_subtitle, settings.hero_subtitle_en || settings.hero_subtitle),
    [locale, settings],
  )
  const cta = useMemo(
    () => pickLocalized(locale, settings.hero_cta_ar || settings.hero_cta, settings.hero_cta_en || settings.hero_cta, t('shopCollection')),
    [locale, settings, t],
  )

  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-content animate-in">
        <div className="hero-sparkles" aria-hidden />
        {title ? <h1 id="hero-title">{title}</h1> : <h1 id="hero-title">{t('brand')} | {t('brandEn')}</h1>}
        {subtitle ? <p>{subtitle}</p> : null}
        <Link to="/products" className="btn btn-primary">
          {cta}
          <Arrow size={18} />
        </Link>
      </div>

      <div className="hero-visual animate-in-delay">
        {settings.hero_image_url ? (
          <div className="hero-arch">
            <img src={settings.hero_image_url} alt="" width={900} height={1100} fetchPriority="high" />
          </div>
        ) : (
          <div className="hero-arch hero-arch--placeholder" aria-hidden />
        )}
        <div className="badge-seal hero-seal" aria-hidden>
          {t('craftSeal').split(' ').map((w) => (
            <span key={w}>{w}<br /></span>
          ))}
        </div>
      </div>

      <style>{`
        .hero {
          display: grid;
          grid-template-columns: 1fr;
          background:
            radial-gradient(ellipse at 20% 20%, var(--color-primary-glow), transparent 45%),
            var(--color-surface);
          overflow: hidden;
        }
        @media (min-width: 900px) {
          .hero {
            grid-template-columns: 1fr 1fr;
            min-height: min(78vh, 720px);
          }
        }
        .hero-content {
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 1.1rem;
          padding: 3rem 1.25rem;
          z-index: 1;
        }
        @media (min-width: 900px) {
          .hero-content { padding: 4rem 3rem 4rem 2rem; }
        }
        .hero-sparkles {
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(circle at 20% 30%, var(--color-gold) 0 1.2px, transparent 2px),
            radial-gradient(circle at 70% 20%, var(--color-primary) 0 1.2px, transparent 2px),
            radial-gradient(circle at 40% 75%, var(--color-gold) 0 1px, transparent 2px);
          background-size: 160px 160px;
          pointer-events: none;
          opacity: 0.35;
        }
        .hero-content h1 {
          font-size: clamp(2rem, 4.5vw, 3.2rem);
          max-width: 14ch;
          position: relative;
        }
        .hero-content p {
          color: var(--color-text-muted);
          max-width: 38ch;
          position: relative;
        }
        .hero-content .btn { align-self: flex-start; position: relative; }
        .hero-visual {
          position: relative;
          padding: 0 1.25rem 2.5rem;
        }
        @media (min-width: 900px) {
          .hero-visual {
            padding: 2.5rem 2.5rem 2.5rem 1rem;
            display: flex;
            align-items: center;
          }
        }
        .hero-arch {
          width: 100%;
          max-width: 520px;
          margin-inline: auto;
          aspect-ratio: 4 / 5;
          border-radius: 50% 50% 14px 14px / 38% 38% 14px 14px;
          overflow: hidden;
          background: var(--color-surface-elevated);
          box-shadow: var(--shadow-hover);
          border: 1px solid var(--color-border);
        }
        .hero-arch img { width: 100%; height: 100%; object-fit: cover; }
        .hero-arch--placeholder {
          background: linear-gradient(160deg, var(--color-primary-soft), var(--color-surface-muted));
        }
        .hero-seal {
          position: absolute;
          bottom: 1.5rem;
          inset-inline-start: 0.5rem;
        }
        @media (min-width: 900px) {
          .hero-seal { bottom: 18%; inset-inline-start: -0.5rem; }
        }
      `}</style>
    </section>
  )
}
