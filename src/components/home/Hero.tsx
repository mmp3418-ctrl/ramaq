import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { lazy, Suspense, useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pickLocalized } from '../../lib/normalize'

const HeroAccessoriesShowcase = lazy(async () => {
  const mod = await import('./HeroAccessoriesShowcase')
  return { default: mod.HeroAccessoriesShowcase }
})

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
              <Suspense fallback={null}>
                <HeroAccessoriesShowcase />
              </Suspense>
            )}
            <span className="hero-frame__glow" aria-hidden />
          </div>
        </div>
      </div>

      <style>{`
        .hero {
          padding: 1.1rem 0 0.35rem;
          overflow: hidden;
        }
        .hero-panel {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1.35rem;
          padding: 1.35rem 1.1rem 1.5rem;
          border-radius: calc(var(--radius-lg) + 2px);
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
            grid-template-columns: 1.2fr 0.8fr;
            align-items: center;
            gap: 1.75rem;
            padding: 2.1rem 2rem;
            min-height: min(58vh, 520px);
          }
        }
        .hero-content {
          display: flex;
          flex-direction: column;
          gap: 0.95rem;
          min-width: 0;
        }
        .hero-kicker {
          font-family: var(--font-ui);
          font-size: 0.82rem;
          font-weight: 700;
          letter-spacing: 0;
          color: var(--color-primary);
        }
        .hero-content h1 {
          font-size: clamp(1.95rem, 4.4vw, 3.05rem);
          max-width: 14ch;
          line-height: 1.35;
        }
        .hero-sub {
          color: var(--color-text-muted);
          max-width: 40ch;
          font-size: 1.02rem;
          line-height: 1.85;
        }
        .hero-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.85rem 1.15rem;
          margin-top: 0.2rem;
        }
        .hero-link {
          font-family: var(--font-ui);
          font-weight: 700;
          font-size: 0.92rem;
          color: var(--color-primary-deeper);
          border-bottom: 1px solid currentColor;
          padding-bottom: 2px;
        }
        .hero-visual {
          min-width: 0;
          display: flex;
          justify-content: center;
        }
        .hero-frame {
          position: relative;
          aspect-ratio: 4 / 5;
          width: min(100%, 280px);
          max-width: 280px;
          margin-inline: auto;
          border-radius: 34% 34% 16px 16px / 26% 26% 16px 16px;
          overflow: hidden;
          background: var(--color-surface-muted);
          border: 1px solid var(--color-border);
          box-shadow: var(--shadow-soft);
        }
        @media (min-width: 900px) {
          .hero-frame {
            width: min(100%, 320px);
            max-width: 320px;
          }
        }
        .hero-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .hero-frame.is-showcase {
          background:
            radial-gradient(circle at 40% 30%, var(--color-primary-soft), transparent 55%),
            radial-gradient(circle at 72% 68%, var(--color-gold-soft), transparent 50%),
            linear-gradient(165deg, var(--color-surface-elevated), var(--color-primary-soft) 78%, var(--color-surface));
        }
        .hero-frame__glow {
          position: absolute;
          inset: auto -8% -14% -8%;
          height: 36%;
          background: radial-gradient(ellipse at center, var(--color-primary-glow), transparent 72%);
          pointer-events: none;
        }
      `}</style>
    </section>
  )
}
