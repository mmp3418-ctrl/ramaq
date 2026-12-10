import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pickLocalized } from '../../lib/normalize'

/** Brand story strip — uses refined defaults when admin copy is empty. */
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

  if (!title && !body) return null

  return (
    <section className="craft" aria-labelledby="craft-title">
      <div className="container craft-inner">
        <div className="craft-copy">
          {title ? <h2 id="craft-title">{title}</h2> : null}
          {body ? <p>{body}</p> : null}
          <Link to="/about" className="btn btn-outline">{t('learnStory')}</Link>
        </div>

        {settings.about_image_url ? (
          <div className="craft-visual">
            <div className="craft-media">
              <img src={settings.about_image_url} alt="" width={560} height={640} loading="lazy" />
            </div>
          </div>
        ) : null}
      </div>

      <style>{`
        .craft {
          background: var(--grad-accent);
          color: #fff;
          padding-block: 3.5rem;
          margin-block: 0.5rem;
        }
        @media (min-width: 768px) { .craft { padding-block: 4.5rem; } }
        .craft-inner {
          display: grid;
          grid-template-columns: 1fr;
          gap: 2rem;
          align-items: center;
        }
        @media (min-width: 900px) {
          .craft-inner {
            grid-template-columns: 1.15fr 0.85fr;
            gap: 3rem;
          }
        }
        .craft-copy h2 {
          font-size: clamp(1.75rem, 3.2vw, 2.4rem);
          margin-bottom: 1rem;
          max-width: 16ch;
        }
        .craft-copy > p {
          opacity: 0.95;
          max-width: 44ch;
          margin-bottom: 1.5rem;
          line-height: 1.8;
          font-size: 1.02rem;
        }
        .craft-visual { justify-self: center; width: min(100%, 380px); }
        .craft-media {
          aspect-ratio: 4 / 5;
          border-radius: var(--radius-lg);
          overflow: hidden;
          border: 1px solid rgba(255,255,255,0.28);
          box-shadow: var(--shadow-hover);
        }
        .craft-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
      `}</style>
    </section>
  )
}
