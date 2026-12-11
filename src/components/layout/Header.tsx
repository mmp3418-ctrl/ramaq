import { Link, NavLink } from 'react-router-dom'
import { ShoppingBag, Menu, X, Sun, Moon, Languages } from 'lucide-react'
import { useState } from 'react'
import { useCart } from '../../context/CartContext'
import { useLocale } from '../../context/LocaleContext'
import { useTheme } from '../../context/ThemeContext'
import { useBrandName } from '../../hooks/useBrandName'

export function Header() {
  const { itemCount } = useCart()
  const { t, locale, toggleLocale } = useLocale()
  const { theme, toggleTheme } = useTheme()
  const { nameAr, nameEn, dualLabel } = useBrandName()
  const [mobileOpen, setMobileOpen] = useState(false)

  const NAV = [
    { to: '/', label: t('navHome') },
    { to: '/products', label: t('navProducts') },
    { to: '/about', label: t('navAbout') },
    { to: '/contact', label: t('navContact') },
    { to: '/order-status', label: t('navOrderStatus') },
  ]

  return (
    <header className="site-header">
      <div className="container header-inner">
        <button
          type="button"
          className="icon-btn mobile-only"
          aria-label={mobileOpen ? t('closeMenu') : t('openMenu')}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav className="nav-desktop" aria-label="main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}>
              {n.label}
            </NavLink>
          ))}
        </nav>

        <Link to="/" className="brand" aria-label={dualLabel}>
          <span className="brand-ar">{nameAr}</span>
          <span className="brand-sep">|</span>
          <span className="brand-en">{nameEn}</span>
        </Link>

        <div className="header-actions">
          <button type="button" className="icon-btn" aria-label={t('language')} onClick={toggleLocale} title={t('language')}>
            <Languages size={18} />
            <span className="icon-label">{locale === 'ar' ? 'EN' : 'ع'}</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={theme === 'light' ? t('darkMode') : t('lightMode')}
            onClick={toggleTheme}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <Link to="/cart" className="icon-btn cart-btn" aria-label={`${t('cart')} ${itemCount}`}>
            <ShoppingBag size={18} />
            <span className="icon-label">{t('cart')}</span>
            {itemCount > 0 ? <span className="cart-count tabular">{itemCount}</span> : null}
          </Link>
        </div>
      </div>

      {mobileOpen && (
        <nav className="nav-mobile" aria-label="mobile">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) => (isActive ? 'nav-mobile-link is-active' : 'nav-mobile-link')}
              onClick={() => setMobileOpen(false)}
            >
              {n.label}
            </NavLink>
          ))}
          <Link to="/cart" className="nav-mobile-link" onClick={() => setMobileOpen(false)}>
            {t('cart')} ({itemCount})
          </Link>
        </nav>
      )}

      <style>{`
        .site-header {
          position: sticky;
          top: 0;
          z-index: 50;
          background: var(--header-bg);
          backdrop-filter: blur(14px);
          border-bottom: 1px solid var(--color-border);
        }
        .header-inner {
          min-height: var(--header-h);
          display: grid;
          grid-template-columns: 44px minmax(0, 1fr) auto;
          align-items: center;
          gap: 0.35rem;
          width: 100%;
          max-width: 100%;
        }
        @media (min-width: 900px) {
          .header-inner {
            grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
            gap: 1rem;
          }
        }
        .brand {
          display: inline-flex;
          align-items: baseline;
          justify-content: center;
          gap: 0.35rem;
          justify-self: center;
          font-family: var(--font-display);
          white-space: nowrap;
          min-width: 0;
          max-width: 100%;
        }
        .brand-ar {
          font-size: clamp(1.2rem, 3.5vw, 1.55rem);
          font-weight: 700;
          color: var(--color-primary-deeper);
        }
        .brand-sep {
          color: var(--color-border-strong);
          font-size: 0.95rem;
        }
        .brand-en {
          font-family: 'Cormorant Garamond', var(--font-display);
          font-size: clamp(0.72rem, 2vw, 0.88rem);
          letter-spacing: 0.18em;
          font-weight: 600;
          color: var(--color-text-muted);
        }
        .nav-desktop {
          display: none;
          gap: 0.15rem 1rem;
          align-items: center;
          flex-wrap: wrap;
          min-width: 0;
        }
        @media (min-width: 900px) {
          .nav-desktop { display: flex; }
          .mobile-only { display: none !important; }
        }
        .nav-link {
          font-family: var(--font-ui);
          font-size: 0.82rem;
          font-weight: 700;
          color: var(--color-text-muted);
          padding: 0.4rem 0.1rem;
          border-bottom: 2px solid transparent;
          white-space: nowrap;
        }
        .nav-link:hover,
        .nav-link.is-active {
          color: var(--color-primary-deeper);
          border-bottom-color: var(--color-primary);
        }
        .header-actions {
          display: flex;
          align-items: center;
          gap: 0.1rem;
          justify-self: end;
          flex-shrink: 0;
        }
        .icon-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.28rem;
          min-height: 40px;
          min-width: 40px;
          padding: 0.35rem;
          color: var(--color-text);
          border-radius: var(--radius-sm);
          position: relative;
          font-family: var(--font-ui);
        }
        .icon-btn:hover {
          background: var(--color-primary-soft);
          color: var(--color-primary-deeper);
        }
        .icon-label {
          display: none;
          font-size: 0.7rem;
          font-weight: 700;
        }
        @media (min-width: 1100px) {
          .icon-label { display: inline; }
          .icon-btn { padding-inline: 0.55rem; }
        }
        .cart-count {
          position: absolute;
          top: 4px;
          inset-inline-end: 4px;
          min-width: 16px;
          height: 16px;
          padding-inline: 4px;
          border-radius: 999px;
          background: var(--color-primary);
          color: #fff;
          font-size: 0.65rem;
          font-weight: 800;
          display: grid;
          place-items: center;
          line-height: 1;
        }
        .nav-mobile {
          display: flex;
          flex-direction: column;
          border-top: 1px solid var(--color-border);
          background: var(--color-surface-elevated);
          padding: 0.35rem 1rem 1rem;
        }
        @media (min-width: 900px) {
          .nav-mobile { display: none; }
        }
        .nav-mobile-link {
          padding: 0.9rem 0.25rem;
          border-bottom: 1px solid var(--color-border);
          font-family: var(--font-ui);
          font-weight: 700;
        }
        .nav-mobile-link.is-active { color: var(--color-primary); }
      `}</style>
    </header>
  )
}
