import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pickLocalized } from '../../lib/normalize'
import { HeroAccessoriesShowcase } from './HeroAccessoriesShowcase'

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
      <div className="hero-panel">
        <div className="hero-content animate-in">
          <p className="hero-kicker">{t('brand')} · {t('brandEn')}</p>
          <h1 id="hero-title">{title || `${t('brand')} | ${t('brandEn')}`}</h1>
          {subtitle ? <p className="hero-sub">{subtitle}</p> : null}
          <div className="hero-actions">
            <Link to="/products" className="btn btn-primary">
              {cta}
              <Arrow size={18} />
            </Link>
            <Link to="/about" className="hero-link">{t('learnStory')}</Link>
          </div>
        </div>

        <div className="hero-visual animate-in-delay">
          <div className={`hero-frame ${settings.hero_image_url ? '' : 'is-showcase'}`}>
            {settings.hero_image_url ? (
              <img src={settings.hero_image_url} alt="" width={900} height={1100} fetchPriority="high" />
            ) : (
              <HeroAccessoriesShowcase />
            )}
            <span className="hero-frame__glow" aria-hidden />
          </div>
        </div>
      </div>

      <style>{`
        .hero {
          padding: 1.25rem 0 0.5rem;
          overflow: hidden;
        }
        .hero-panel {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1.5rem;
          margin-inline: 1rem;
          padding: 1.5rem 1.15rem 1.75rem;
          border-radius: calc(var(--radius-lg) + 4px);
          background: var(--grad-hero);
          border: 1px solid var(--color-border);
          box-shadow: var(--shadow-soft);
          overflow: hidden;
          max-width: calc(var(--max-w) + 2rem);
          margin-inline: auto;
          width: calc(100% - 2rem);
        }
        @media (min-width: 900px) {
          .hero-panel {
            grid-template-columns: 1.05fr 0.95fr;
            align-items: center;
            gap: 2rem;
            padding: 2.5rem 2.25rem;
            min-height: min(70vh, 640px);
          }
        }
        .hero-content {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          min-width: 0;
        }
        .hero-kicker {
          font-family: var(--font-ui);
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 0;
          color: var(--color-primary);
        }
        .hero-content h1 {
          font-size: clamp(2.15rem, 5vw, 3.45rem);
          max-width: 12ch;
          line-height: 1.2;
        }
        .hero-sub {
          color: var(--color-text-muted);
          max-width: 38ch;
          font-size: 1.05rem;
          line-height: 1.8;
        }
        .hero-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.85rem 1.15rem;
          margin-top: 0.35rem;
        }
        .hero-link {
          font-family: var(--font-ui);
          font-weight: 800;
          font-size: 0.9rem;
          color: var(--color-primary-deeper);
          border-bottom: 1px solid currentColor;
          padding-bottom: 2px;
        }
        .hero-visual {
          min-width: 0;
        }
        .hero-frame {
          position: relative;
          aspect-ratio: 4 / 5;
          max-width: 480px;
          margin-inline: auto;
          border-radius: 28% 28% 18px 18px / 22% 22% 18px 18px;
          overflow: hidden;
          background: var(--color-surface-muted);
          border: 1px solid var(--color-border);
          box-shadow: var(--shadow-hover);
        }
        .hero-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .hero-frame.is-showcase {
          background:
            radial-gradient(circle at 38% 28%, var(--color-primary-soft), transparent 52%),
            radial-gradient(circle at 70% 70%, var(--color-gold-soft), transparent 48%),
            linear-gradient(165deg, var(--color-surface-elevated), var(--color-primary-soft) 70%, var(--color-surface));
        }
        .hero-frame__glow {
          position: absolute;
          inset: auto -10% -18% -10%;
          height: 45%;
          background: radial-gradient(ellipse at center, var(--color-primary-glow), transparent 70%);
          pointer-events: none;
        }
      `}</style>
    </section>
  )
}
