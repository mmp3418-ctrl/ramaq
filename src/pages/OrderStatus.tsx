import { Search, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useLocale } from '../context/LocaleContext'
import { formatMoney } from '../lib/money'
import { lookupOrders, orderStatusLabel } from '../lib/orders'
import { supabase } from '../lib/supabase'
import type { StoreOrder } from '../types'

export function OrderStatus() {
  const { locale, t } = useLocale()
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [orders, setOrders] = useState<StoreOrder[]>([])
  const queryRef = useRef(query)
  queryRef.current = query

  const search = useCallback(async (silent = false) => {
    const q = queryRef.current.trim()
    if (!q) return
    if (!silent) setLoading(true)
    setSearched(true)
    try {
      const rows = await lookupOrders(q)
      setOrders(rows)
    } catch {
      if (!silent) setOrders([])
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const onFocus = () => {
      if (queryRef.current.trim()) void search(true)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && queryRef.current.trim()) void search(true)
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [search])

  useEffect(() => {
    const client = supabase
    if (!client) return
    const channel = client
      .channel(`ramaq-order-status-${Math.random().toString(36).slice(2, 7)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          if (queryRef.current.trim()) void search(true)
        },
      )
      .subscribe()
    return () => {
      void client.removeChannel(channel)
    }
  }, [search])

  const onSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault()
      void search(false)
    },
    [search],
  )

  const emptyHint = useMemo(() => {
    if (!searched) return t('orderTrackHint')
    if (loading) return t('loading')
    return t('orderNotFound')
  }, [searched, loading, t])

  return (
    <div className="order-status-page">
      <div className="container">
        <header className="order-status-page__hero">
          <span className="section-eyebrow">{t('orderTrackEyebrow')}</span>
          <h1>{t('orderTrackTitle')}</h1>
          <p>{t('orderTrackBlurb')}</p>
        </header>

        <form className="order-status-page__form" onSubmit={onSubmit}>
          <label className="field-label" htmlFor="order-query">{t('orderTrackQuery')}</label>
          <div className="order-status-page__row">
            <input
              id="order-query"
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('orderTrackPlaceholder')}
              autoComplete="tel"
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !query.trim()}>
              {loading ? <RefreshCw size={16} className="spin" /> : <Search size={16} />}
              {t('orderTrackSearch')}
            </button>
          </div>
        </form>

        {orders.length === 0 ? (
          <p className="order-status-page__empty">{emptyHint}</p>
        ) : (
          <ul className="order-status-page__list">
            {orders.map((order) => (
              <li key={order.id || order.order_code} className="order-card">
                <div className="order-card__top">
                  <div>
                    <p className="order-card__code tabular">{order.order_code}</p>
                    <p className="order-card__meta">
                      {locale === 'en' ? order.city_en || order.city_ar : order.city_ar || order.city_en}
                      {order.created_at
                        ? ` · ${new Date(order.created_at).toLocaleString(locale === 'en' ? 'en-GB' : 'ar-LY')}`
                        : ''}
                    </p>
                  </div>
                  <span className={`order-badge status-${order.status}`}>
                    {orderStatusLabel(order.status, locale)}
                  </span>
                </div>
                <div className="order-card__totals">
                  <span>{t('total')}</span>
                  <strong className="tabular">{formatMoney(Math.round(order.total_amount * 100))}</strong>
                </div>
                <ol className="order-steps" aria-label={t('orderStatus')}>
                  {(['pending_review', 'preparing', 'out_for_delivery', 'delivered'] as const).map((step, idx) => {
                    const currentIdx = ['pending_review', 'preparing', 'out_for_delivery', 'delivered'].indexOf(
                      String(order.status),
                    )
                    const active = currentIdx >= idx
                    return (
                      <li key={step} className={active ? 'is-active' : ''}>
                        {orderStatusLabel(step, locale)}
                      </li>
                    )
                  })}
                </ol>
              </li>
            ))}
          </ul>
        )}
      </div>

      <style>{`
        .order-status-page {
          padding-block: 2.5rem 4rem;
          background: var(--color-surface);
          min-height: 60vh;
        }
        .order-status-page__hero {
          text-align: center;
          margin-bottom: 1.75rem;
          max-width: 40rem;
          margin-inline: auto;
        }
        .order-status-page__hero h1 {
          font-size: clamp(1.7rem, 3vw, 2.3rem);
          margin-bottom: 0.55rem;
        }
        .order-status-page__hero p {
          color: var(--color-text-muted);
          line-height: 1.7;
        }
        .order-status-page__form {
          max-width: 560px;
          margin: 0 auto 1.5rem;
        }
        .order-status-page__row {
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.6rem;
        }
        @media (min-width: 560px) {
          .order-status-page__row {
            grid-template-columns: 1fr auto;
          }
        }
        .order-status-page__empty {
          text-align: center;
          color: var(--color-text-muted);
          font-size: 0.95rem;
        }
        .order-status-page__list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 0.9rem;
          max-width: 720px;
          margin-inline: auto;
          padding: 0;
        }
        .order-card {
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          padding: 1.15rem 1.2rem;
          box-shadow: var(--shadow-soft);
          min-width: 0;
        }
        .order-card__top {
          display: flex;
          justify-content: space-between;
          gap: 0.75rem;
          align-items: flex-start;
          margin-bottom: 0.75rem;
        }
        .order-card__code {
          font-family: var(--font-ui);
          font-weight: 800;
          font-size: 1rem;
        }
        .order-card__meta {
          color: var(--color-text-muted);
          font-size: 0.82rem;
          margin-top: 0.2rem;
        }
        .order-badge {
          font-family: var(--font-ui);
          font-size: 0.75rem;
          font-weight: 800;
          padding: 0.35rem 0.65rem;
          border-radius: 999px;
          white-space: nowrap;
          background: var(--color-primary-soft);
          color: var(--color-primary-deeper);
          border: 1px solid var(--color-border);
        }
        .order-card__totals {
          display: flex;
          justify-content: space-between;
          font-size: 0.92rem;
          margin-bottom: 0.85rem;
          padding-bottom: 0.75rem;
          border-bottom: 1px dashed var(--color-border);
        }
        .order-steps {
          list-style: none;
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.35rem;
          padding: 0;
          margin: 0;
        }
        @media (min-width: 640px) {
          .order-steps {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 0.45rem;
          }
        }
        .order-steps li {
          font-size: 0.78rem;
          text-align: center;
          padding: 0.45rem 0.35rem;
          border-radius: var(--radius-sm);
          border: 1px solid var(--color-border);
          color: var(--color-text-muted);
          background: var(--color-surface);
        }
        .order-steps li.is-active {
          background: var(--grad-accent);
          color: #fff;
          border-color: transparent;
          font-weight: 700;
        }
        .spin { animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
