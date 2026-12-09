import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Search, User, Heart, ShoppingBag, Menu, X, Sun, Moon, Languages } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useCart } from '../../context/CartContext'
import { useLocale } from '../../context/LocaleContext'
import { useTheme } from '../../context/ThemeContext'

export function Header() {
  const { itemCount, openCart, wishlist } = useCart()
  const { t, locale, toggleLocale } = useLocale()
  const { theme, toggleTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [q, setQ] = useState('')
  const navigate = useNavigate()

  const NAV = [
    { to: '/', label: t('navHome') },
    { to: '/products', label: t('navProducts') },
    { to: '/about', label: t('navAbout') },
    { to: '/contact', label: t('navContact') },
  ]

  const submitSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const term = q.trim()
      navigate(term ? `/products?q=${encodeURIComponent(term)}` : '/products')
      setSearchOpen(false)
      setMobileOpen(false)
    },
    [q, navigate],
  )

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

        <Link to="/" className="brand" aria-label={`${t('brand')} ${t('brandEn')}`}>
          <span className="brand-ar">{t('brand')}</span>
          <span className="brand-sep">|</span>
          <span className="brand-en">{t('brandEn')}</span>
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
          <button type="button" className="icon-btn" aria-label={t('search')} onClick={() => setSearchOpen((v) => !v)}>
            <Search size={18} />
            <span className="icon-label">{t('search')}</span>
          </button>
          <Link to="/contact" className="icon-btn desktop-only" aria-label={t('account')}>
            <User size={18} />
            <span className="icon-label">{t('account')}</span>
          </Link>
          <button type="button" className="icon-btn desktop-only" aria-label={`${t('wishlist')} ${wishlist.length}`}>
            <Heart size={18} />
            <span className="icon-label">{t('wishlist')}</span>
          </button>
          <button type="button" className="icon-btn" aria-label={`${t('cart')} ${itemCount}`} onClick={openCart}>
            <ShoppingBag size={18} />
            <span className="icon-label">{t('cart')} ({itemCount})</span>
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="search-bar">
          <form className="container search-form" onSubmit={submitSearch}>
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchProducts')}
              autoFocus
            />
            <button type="submit" className="btn btn-primary">{t('search')}</button>
          </form>
        </div>
      )}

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
        </nav>
      )}

      <style>{`
        .site-header {
          position: sticky;
          top: 0;
          z-index: 50;
          background: var(--header-bg);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--color-border);
        }
        .header-inner {
          min-height: var(--header-h);
          display: grid;
          grid-template-columns: auto 1fr auto;
          align-items: center;
          gap: 0.5rem;
        }
        @media (min-width: 960px) {
          .header-inner {
            grid-template-columns: 1fr auto 1fr;
          }
        }
        .brand {
          display: inline-flex;
          align-items: baseline;
          gap: 0.4rem;
          justify-self: center;
          font-family: var(--font-display);
          white-space: nowrap;
        }
        .brand-ar {
          font-size: 1.45rem;
          font-weight: 700;
          color: var(--color-primary-deeper);
        }
        .brand-sep { color: var(--color-border-strong); font-size: 1rem; }
        .brand-en {
          font-size: 0.82rem;
          letter-spacing: 0.2em;
          font-weight: 700;
          color: var(--color-text-muted);
        }
        .nav-desktop {
          display: none;
          gap: 1rem;
          align-items: center;
        }
        @media (min-width: 960px) {
          .nav-desktop { display: flex; }
          .mobile-only { display: none !important; }
        }
        .nav-link {
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--color-text-muted);
          padding: 0.35rem 0;
          border-bottom: 2px solid transparent;
        }
        .nav-link:hover,
        .nav-link.is-active {
          color: var(--color-primary-deeper);
          border-bottom-color: var(--color-primary);
        }
        .header-actions {
          display: flex;
          align-items: center;
          gap: 0.15rem;
          justify-self: end;
        }
        .icon-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          min-height: 40px;
          min-width: 40px;
          padding: 0.35rem 0.4rem;
          color: var(--color-text);
          border-radius: var(--radius-sm);
        }
        .icon-btn:hover { background: var(--color-primary-soft); color: var(--color-primary-deeper); }
        .icon-label {
          display: none;
          font-size: 0.68rem;
          font-weight: 700;
        }
        @media (min-width: 1180px) {
          .icon-label { display: inline; }
        }
        .desktop-only { display: none; }
        @media (min-width: 960px) {
          .desktop-only { display: inline-flex; }
        }
        .search-bar {
          border-top: 1px solid var(--color-border);
          background: var(--color-surface);
          padding: 0.75rem 0;
        }
        .search-form { display: flex; gap: 0.5rem; }
        .nav-mobile {
          display: flex;
          flex-direction: column;
          border-top: 1px solid var(--color-border);
          background: var(--color-surface-elevated);
          padding: 0.5rem 1rem 1rem;
        }
        @media (min-width: 960px) {
          .nav-mobile { display: none; }
        }
        .nav-mobile-link {
          padding: 0.85rem 0.25rem;
          border-bottom: 1px solid var(--color-border);
          font-weight: 700;
        }
        .nav-mobile-link.is-active { color: var(--color-primary); }
      `}</style>
    </header>
  )
}
