import { Languages, MessageCircle, Moon, Sun } from 'lucide-react'
import { useLocale } from '../context/LocaleContext'
import { useStore } from '../context/StoreContext'
import { useTheme } from '../context/ThemeContext'
import { useBrandName } from '../hooks/useBrandName'
import { useLocalizedText } from '../hooks/useLocalizedText'
import { toWhatsAppDigits } from '../lib/phone'

const DEFAULT_WA = '0910594676'

export function MaintenanceScreen() {
  const { settings } = useStore()
  const { locale, t, toggleLocale } = useLocale()
  const { theme, toggleTheme } = useTheme()
  const { nameAr, nameEn } = useBrandName()

  const title = useLocalizedText(
    settings.maintenance_title_ar,
    settings.maintenance_title_en,
    t('maintenanceTitleFallback'),
  )

  const message = useLocalizedText(
    settings.maintenance_message_ar,
    settings.maintenance_message_en,
    t('maintenanceMessageFallback'),
  )

  const waRaw = settings.whatsapp || settings.phone || DEFAULT_WA
  const waHref = `https://wa.me/${toWhatsAppDigits(waRaw)}`

  return (
    <div className="maint">
      <div className="maint__toolbar">
        <button type="button" className="icon-btn" aria-label={t('language')} onClick={toggleLocale}>
          <Languages size={18} />
          <span>{locale === 'ar' ? 'EN' : 'ع'}</span>
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={theme === 'light' ? t('darkMode') : t('lightMode')}
          onClick={toggleTheme}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </div>

      <div className="maint__card reveal">
        <p className="maint__brand">
          <span>{nameAr}</span>
          <span className="sep">|</span>
          <span className="en">{nameEn}</span>
        </p>
        <h1>{title}</h1>
        <p className="maint__msg">{message}</p>
        <a
          className="btn btn-primary maint__wa"
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} aria-hidden />
          <span>{t('contactWhatsApp')}</span>
        </a>
      </div>

      <style>{`
        .maint {
          min-height: 100vh;
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
          display: grid;
          place-items: center;
          padding: 1.5rem;
          background:
            radial-gradient(ellipse at 20% 10%, var(--home-glow-a), transparent 50%),
            radial-gradient(ellipse at 90% 80%, var(--home-glow-b), transparent 45%),
            var(--color-surface);
          position: relative;
        }
        .maint__toolbar {
          position: absolute;
          top: 1rem;
          inset-inline-end: 1rem;
          display: flex;
          gap: 0.35rem;
        }
        .maint__toolbar .icon-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          min-height: 40px;
          padding: 0.4rem 0.7rem;
          border-radius: var(--radius-sm);
          border: 1px solid var(--color-border);
          background: var(--color-surface-elevated);
          color: var(--color-text);
          font-family: var(--font-ui);
          font-weight: 700;
          font-size: 0.8rem;
        }
        .maint__card {
          width: min(560px, 100%);
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-lg);
          padding: 2.25rem 1.6rem;
          text-align: center;
          box-shadow: var(--shadow-hover);
        }
        .maint__brand {
          font-family: var(--font-display);
          font-size: 1.35rem;
          font-weight: 700;
          margin-bottom: 1.25rem;
          display: inline-flex;
          align-items: baseline;
          gap: 0.35rem;
        }
        .maint__brand .sep { color: var(--color-border-strong); }
        .maint__brand .en {
          font-family: 'Cormorant Garamond', var(--font-display);
          font-size: 0.85rem;
          letter-spacing: 0.16em;
          color: var(--color-text-muted);
        }
        .maint__card h1 {
          font-size: clamp(1.7rem, 4vw, 2.3rem);
          margin-bottom: 0.85rem;
          color: var(--color-primary-deeper);
        }
        .maint__msg {
          color: var(--color-text-muted);
          line-height: 1.8;
          margin-bottom: 1.5rem;
          font-size: 1.02rem;
        }
        .maint__wa {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          min-height: 46px;
          text-decoration: none;
        }
      `}</style>
    </div>
  )
}
