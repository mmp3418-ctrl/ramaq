import { MessageCircle, Phone } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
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
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [sentHint, setSentHint] = useState(false)

  const waLink = `https://wa.me/${toWhatsAppDigits(settings.whatsapp)}`

  const extras = useMemo(
    () =>
      socialLinks.filter(
        (s) => !/facebook|tiktok|فيسبوك|تيك/i.test(`${s.platform} ${s.label} ${s.url}`),
      ),
    [socialLinks],
  )

  const sendViaWhatsApp = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const text = [
        localeHeader(),
        name.trim() ? `${t('fullName')}: ${name.trim()}` : '',
        message.trim() ? `${t('message')}: ${message.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n')
      window.open(`${waLink}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
      setSentHint(true)
    },
    [name, message, waLink, t],
  )

  function localeHeader() {
    return t('contactTitle')
  }

  return (
    <div className="contact-page">
      <div className="container">
        <header className="contact-hero">
          <span className="section-eyebrow">{t('contactEyebrow')}</span>
          <h1>{t('contactTitle')}</h1>
          <p>{t('contactBlurb')}</p>
        </header>

        <div className="contact-grid">
          <div className="contact-cards">
            <a className="contact-card" href={`tel:${settings.phone}`}>
              <Phone size={22} />
              <div>
                <h2>{t('phone')}</h2>
                <p className="tabular" dir="ltr">{settings.phone}</p>
              </div>
            </a>
            <a className="contact-card" href={waLink} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={22} />
              <div>
                <h2>{t('whatsapp')}</h2>
                <p>{t('directChat')}</p>
              </div>
            </a>
            {settings.facebook && (
              <a className="contact-card" href={settings.facebook} target="_blank" rel="noopener noreferrer">
                <FacebookIcon />
                <div>
                  <h2>{t('facebook')}</h2>
                  <p>{t('followUs')}</p>
                </div>
              </a>
            )}
            {settings.tiktok && (
              <a className="contact-card" href={settings.tiktok} target="_blank" rel="noopener noreferrer">
                <TikTokIcon />
                <div>
                  <h2>{t('tiktok')}</h2>
                  <p>@ramaq.shop</p>
                </div>
              </a>
            )}
            {extras.map((s) => (
              <a key={s.id} className="contact-card" href={s.url} target="_blank" rel="noopener noreferrer">
                <span className="dot" aria-hidden />
                <div>
                  <h2>{s.label || s.platform}</h2>
                  <p>{t('followUs')}</p>
                </div>
              </a>
            ))}
          </div>

          <form className="contact-form" onSubmit={sendViaWhatsApp}>
            <h2>{t('sendMessage')}</h2>
            <label className="field-label" htmlFor="contact-name">{t('fullName')}</label>
            <input
              id="contact-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('yourName')}
              required
            />
            <label className="field-label" htmlFor="contact-msg" style={{ marginTop: '0.75rem' }}>
              {t('message')}
            </label>
            <textarea
              id="contact-msg"
              className="input"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('howHelp')}
              required
            />
            <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem', width: '100%' }}>
              {t('sendWhatsApp')}
            </button>
            {sentHint && (
              <p className="sent-hint" role="status">{t('waOpening')}</p>
            )}
          </form>
        </div>
      </div>

      <style>{`
        .contact-page {
          padding-block: 2.5rem 4rem;
          background: var(--color-surface);
          min-height: 60vh;
        }
        .contact-hero { text-align: center; margin-bottom: 2.5rem; }
        .contact-hero h1 {
          font-size: clamp(1.75rem, 3vw, 2.4rem);
          margin-bottom: 0.5rem;
        }
        .contact-hero p { color: var(--color-text-muted); }
        .contact-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1.5rem;
        }
        @media (min-width: 900px) {
          .contact-grid { grid-template-columns: 1fr 1fr; align-items: start; }
        }
        .contact-cards { display: grid; gap: 0.75rem; }
        .contact-card {
          display: flex; gap: 1rem; align-items: center;
          padding: 1.1rem 1.2rem;
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          transition: border-color var(--transition), box-shadow var(--transition), transform var(--transition);
        }
        .contact-card:hover {
          border-color: var(--color-primary);
          box-shadow: var(--shadow-soft);
          transform: translateY(-2px);
        }
        .contact-card svg, .dot { color: var(--color-primary); flex-shrink: 0; }
        .dot {
          width: 20px; height: 20px; border-radius: 50%;
          background: var(--color-primary); display: inline-block;
        }
        .contact-card h2 {
          font-family: var(--font-body);
          font-size: 0.95rem;
          margin-bottom: 0.15rem;
        }
        .contact-card p { color: var(--color-text-muted); font-size: 0.875rem; }
        .contact-form {
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          padding: 1.5rem;
        }
        .contact-form h2 {
          font-family: var(--font-body);
          font-size: 1.15rem;
          margin-bottom: 1rem;
        }
        .sent-hint {
          margin-top: 0.75rem;
          color: var(--color-primary);
          font-size: 0.875rem;
          font-weight: 700;
        }
      `}</style>
    </div>
  )
}
