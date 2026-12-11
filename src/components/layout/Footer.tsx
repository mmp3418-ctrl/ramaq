import { Link } from 'react-router-dom'
import { Truck, ShieldCheck, Gem } from 'lucide-react'
import { useMemo } from 'react'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { useBrandName } from '../../hooks/useBrandName'
import { useLocalizedText } from '../../hooks/useLocalizedText'
import { toWhatsAppDigits } from '../../lib/phone'

function FooterCategoryLink({ nameAr, nameEn }: { nameAr: string; nameEn: string }) {
  const label = useLocalizedText(nameAr, nameEn, nameAr)
  return <Link to={`/products?cat=${encodeURIComponent(nameAr)}`}>{label}</Link>
}

function FacebookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 13.5h2.5l.5-3H14v-1.5c0-.9.3-1.5 1.5-1.5H17V4.1C16.7 4 15.7 4 14.7 4 12.5 4 11 5.3 11 7.6V10.5H8.5v3H11V20h3v-6.5z" />
    </svg>
  )
}

function TikTokIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 16.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.19 8.19 0 0 0 4.76 1.52V6.84a4.84 4.84 0 0 1-1-.15z" />
    </svg>
  )
}

export function Footer() {
  const { settings, socialLinks, catalogCategories, categories } = useStore()
  const { t } = useLocale()
  const { nameAr, nameEn } = useBrandName()
  const footerCats = catalogCategories.length > 0
    ? catalogCategories.slice(0, 4)
    : categories.slice(0, 4).map((name) => ({ id: name, name_ar: name, name_en: '', is_active: true, sort_order: 0 }))
  const year = new Date().getFullYear()
  const wa = `https://wa.me/${toWhatsAppDigits(settings.whatsapp)}`

  const extras = useMemo(
    () =>
      socialLinks.filter(
        (s) =>
          !/facebook|tiktok|فيسبوك|تيك/i.test(`${s.platform} ${s.label} ${s.url}`),
      ),
    [socialLinks],
  )

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <p className="footer-logo">
            <span>{nameAr}</span>
            <span className="sep">|</span>
            <span className="en">{nameEn}</span>
          </p>
          <div className="footer-social">
            {settings.facebook && (
              <a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label={t('facebook')}>
                <FacebookIcon />
              </a>
            )}
            {settings.tiktok && (
              <a href={settings.tiktok} target="_blank" rel="noopener noreferrer" aria-label={t('tiktok')}>
                <TikTokIcon />
              </a>
            )}
            {extras.map((s) => (
              <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
                <span className="extra-dot" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3>{t('shop')}</h3>
          <ul>
            <li><Link to="/products">{t('allProducts')}</Link></li>
            {footerCats.map((c) => (
              <li key={c.id || c.name_ar}>
                <FooterCategoryLink nameAr={c.name_ar} nameEn={c.name_en} />
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3>{t('collections')}</h3>
          <ul>
            <li><Link to="/products">{t('bestSellers')}</Link></li>
            <li><Link to="/#offers">{t('offers')}</Link></li>
            <li><Link to="/about">{t('brandStory')}</Link></li>
          </ul>
        </div>

        <div>
          <h3>{t('customerCare')}</h3>
          <ul>
            <li><Link to="/contact">{t('navContact')}</Link></li>
            <li><Link to="/order-status">{t('navOrderStatus')}</Link></li>
            <li><a href={wa} target="_blank" rel="noopener noreferrer">{t('whatsapp')}</a></li>
            <li><a href={`tel:${settings.phone}`} dir="ltr">{settings.phone}</a></li>
          </ul>
        </div>

        <div className="footer-perks">
          <div className="perk"><Truck size={18} /><span>{t('freeShipping')}</span></div>
          <div className="perk"><Gem size={18} /><span>{t('expert')}</span></div>
          <div className="perk"><ShieldCheck size={18} /><span>{t('secureOrder')}</span></div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>© {year} {nameAr} | {nameEn}. {t('rights')}</p>
          <div className="footer-legal">
            <span>{t('privacy')}</span>
            <span>{t('terms')}</span>
          </div>
        </div>
      </div>

      <style>{`
        .site-footer {
          background: var(--color-surface);
          border-top: 1px solid var(--color-border);
          padding-top: 3rem;
        }
        .footer-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 2rem;
          padding-bottom: 2.5rem;
        }
        @media (min-width: 640px) {
          .footer-grid { grid-template-columns: 1fr 1fr; }
        }
        @media (min-width: 1024px) {
          .footer-grid { grid-template-columns: 1.3fr repeat(3, 1fr) 1.1fr; }
        }
        .footer-logo {
          font-family: var(--font-display);
          font-size: 1.35rem;
          font-weight: 700;
          display: flex;
          align-items: baseline;
          gap: 0.35rem;
          margin-bottom: 1rem;
        }
        .footer-logo .sep { color: var(--color-border-strong); }
        .footer-logo .en {
          font-size: 0.8rem;
          letter-spacing: 0.18em;
          color: var(--color-text-muted);
        }
        .footer-social { display: flex; gap: 0.6rem; flex-wrap: wrap; }
        .footer-social a {
          width: 40px; height: 40px; border-radius: 50%;
          border: 1px solid var(--color-border);
          display: grid; place-items: center;
          color: var(--color-primary-deeper);
          background: var(--color-surface-elevated);
        }
        .footer-social a:hover {
          background: var(--color-primary);
          color: #fff;
          border-color: var(--color-primary);
        }
        .extra-dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: currentColor;
        }
        .site-footer h3 {
          font-family: var(--font-body);
          font-size: 0.85rem;
          letter-spacing: 0.06em;
          margin-bottom: 0.9rem;
        }
        .site-footer ul { display: flex; flex-direction: column; gap: 0.55rem; }
        .site-footer li a { font-size: 0.9rem; color: var(--color-text-muted); }
        .site-footer li a:hover { color: var(--color-primary); }
        .footer-perks { display: flex; flex-direction: column; gap: 0.85rem; }
        .perk {
          display: flex; align-items: center; gap: 0.6rem;
          font-size: 0.875rem; font-weight: 700;
        }
        .perk svg { color: var(--color-primary); flex-shrink: 0; }
        .footer-bottom { border-top: 1px solid var(--color-border); padding: 1rem 0; }
        .footer-bottom-inner {
          display: flex; flex-wrap: wrap; gap: 0.75rem;
          justify-content: space-between; align-items: center;
          font-size: 0.8rem; color: var(--color-text-muted);
        }
        .footer-legal { display: flex; gap: 1rem; }
      `}</style>
    </footer>
  )
}
