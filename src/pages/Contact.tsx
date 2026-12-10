import { MessageCircle, Phone } from 'lucide-react'
import { useMemo } from 'react'
import { useLocale } from '../context/LocaleContext'
import { useStore } from '../context/StoreContext'
import { toWhatsAppDigits } from '../lib/phone'

function FacebookIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 13.5h2.5l.5-3H14v-1.5c0-.9.3-1.5 1.5-1.5H17V4.1C16.7 4 15.7 4 14.7 4 12.5 4 11 5.3 11 7.6V10.5H8.5v3H11V20h3v-6.5z" />
    </svg>
  )
}

function TikTokIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 16.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.19 8.19 0 0 0 4.76 1.52V6.84a4.84 4.84 0 0 1-1-.15z" />
    </svg>
  )
}

export function Contact() {
  const { settings, socialLinks } = useStore()
  const { t } = useLocale()
  const waLink = `https://wa.me/${toWhatsAppDigits(settings.whatsapp || '0910594676')}`

  const extras = useMemo(
    () =>
      socialLinks.filter(
        (s) => !/facebook|tiktok|فيسبوك|تيك/i.test(`${s.platform} ${s.label} ${s.url}`),
      ),
    [socialLinks],
  )

  return (
    <div className="contact-page">
      <div className="container">
        <header className="contact-hero reveal">
          <span className="section-eyebrow">{t('contactEyebrow')}</span>
          <h1>{t('contactTitle')}</h1>
          <p>{t('contactBlurb')}</p>
        </header>

        <div className="contact-cards">
          <a className="contact-card" href={`tel:${settings.phone || '0910594676'}`}>
            <span className="contact-card__icon"><Phone size={22} /></span>
            <div>
              <h2>{t('phone')}</h2>
              <p className="tabular" dir="ltr">{settings.phone || '0910594676'}</p>
            </div>
          </a>
          <a className="contact-card" href={waLink} target="_blank" rel="noopener noreferrer">
            <span className="contact-card__icon"><MessageCircle size={22} /></span>
            <div>
              <h2>{t('whatsapp')}</h2>
              <p>{t('directChat')}</p>
            </div>
          </a>
          {settings.facebook && (
            <a className="contact-card" href={settings.facebook} target="_blank" rel="noopener noreferrer">
              <span className="contact-card__icon"><FacebookIcon /></span>
              <div>
                <h2>{t('facebook')}</h2>
                <p>{t('followUs')}</p>
              </div>
            </a>
          )}
          {settings.tiktok && (
            <a className="contact-card" href={settings.tiktok} target="_blank" rel="noopener noreferrer">
              <span className="contact-card__icon"><TikTokIcon /></span>
              <div>
                <h2>{t('tiktok')}</h2>
                <p>@ramaq.shop</p>
              </div>
            </a>
          )}
          {extras.map((s) => (
            <a key={s.id} className="contact-card" href={s.url} target="_blank" rel="noopener noreferrer">
              <span className="contact-card__icon"><span className="dot" aria-hidden /></span>
              <div>
                <h2>{s.label || s.platform}</h2>
                <p>{t('followUs')}</p>
              </div>
            </a>
          ))}
        </div>
      </div>

      <style>{`
        .contact-page {
          padding-block: 2.75rem 4rem;
          background:
            radial-gradient(ellipse at top, var(--home-glow-a), transparent 50%),
            var(--color-surface);
          min-height: 60vh;
        }
        .contact-hero {
          text-align: center;
          margin-bottom: 2.5rem;
        }
        .contact-hero h1 {
          font-size: clamp(1.9rem, 3.4vw, 2.6rem);
          margin-bottom: 0.55rem;
        }
        .contact-hero p {
          color: var(--color-text-muted);
          max-width: 40ch;
          margin-inline: auto;
        }
        .contact-cards {
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.9rem;
          max-width: 720px;
          margin-inline: auto;
        }
        @media (min-width: 640px) {
          .contact-cards {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        .contact-card {
          display: flex;
          gap: 1rem;
          align-items: center;
          padding: 1.2rem 1.25rem;
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          min-width: 0;
          transition: border-color var(--transition), box-shadow var(--transition), transform var(--transition);
        }
        .contact-card:hover {
          border-color: var(--color-primary);
          box-shadow: var(--shadow-hover);
          transform: translateY(-3px);
        }
        .contact-card__icon {
          width: 46px;
          height: 46px;
          border-radius: 50%;
          background: var(--color-primary-soft);
          color: var(--color-primary-deeper);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: currentColor;
          display: block;
        }
        .contact-card h2 {
          font-family: var(--font-ui);
          font-size: 0.98rem;
          margin-bottom: 0.2rem;
        }
        .contact-card p {
          color: var(--color-text-muted);
          font-size: 0.875rem;
        }
      `}</style>
    </div>
  )
}
