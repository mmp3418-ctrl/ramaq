import { Minus, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ZonePicker } from '../components/checkout/ZonePicker'
import { EmptyState } from '../components/common/EmptyState'
import { useCart } from '../context/CartContext'
import { useLocale } from '../context/LocaleContext'
import { useStore } from '../context/StoreContext'
import { useLocalizedText } from '../hooks/useLocalizedText'
import type { MessageKey } from '../i18n/messages'
import { syncBalanceFromLedger } from '../lib/loyalty'
import { clampNonNegative, formatMoney } from '../lib/money'
import { createStoreOrder } from '../lib/orders'
import { isValidPhone } from '../lib/phone'
import { buildCartOrderMessage, openWhatsApp } from '../lib/whatsapp'

function CartItemTitle({
  name,
  nameAr,
  nameEn,
}: {
  name: string
  nameAr?: string
  nameEn?: string
}) {
  const label = useLocalizedText(nameAr || name, nameEn, name)
  return <h2>{label}</h2>
}

const ZONE_KEY = 'ramaq_selected_zone'

function optionsKeyOf(opts?: Record<string, string>): string {
  if (!opts) return ''
  return Object.entries(opts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join('|')
}

export function Cart() {
  const {
    items,
    updateQty,
    removeItem,
    clearCart,
    promoCode,
    setPromoCode,
    appliedPromo,
    applyPromo,
    clearPromo,
    redeemLoyalty,
    setRedeemLoyalty,
    customer,
    setCustomer,
    getTotals,
    finalizeOrder,
  } = useCart()
  const { promos, loyalty, settings, deliveryZones, invalidatePromo } = useStore()
  const { t } = useLocale()
  const [promoError, setPromoError] = useState<MessageKey | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [balanceTick, setBalanceTick] = useState(0)
  const [zoneId, setZoneId] = useState(() => {
    try {
      return localStorage.getItem(ZONE_KEY) || ''
    } catch {
      return ''
    }
  })
  const [lastOrderCode, setLastOrderCode] = useState('')

  const selectedZone = useMemo(
    () => deliveryZones.find((z) => z.id === zoneId) || null,
    [deliveryZones, zoneId],
  )

  const totals = useMemo(() => {
    void balanceTick
    return getTotals(loyalty)
  }, [getTotals, loyalty, balanceTick])

  const deliveryFeeCents = selectedZone?.delivery_fee_cents ?? 0
  const merchandiseCents = totals.totalCents
  const grandTotalCents = useMemo(
    () => clampNonNegative(merchandiseCents) + Math.max(0, deliveryFeeCents),
    [merchandiseCents, deliveryFeeCents],
  )

  useEffect(() => {
    try {
      if (zoneId) localStorage.setItem(ZONE_KEY, zoneId)
    } catch {
      /* ignore */
    }
  }, [zoneId])

  useEffect(() => {
    if (!customer.phone) return
    let cancelled = false
    void syncBalanceFromLedger(customer.phone).then(() => {
      if (!cancelled) setBalanceTick((n) => n + 1)
    })
    return () => {
      cancelled = true
    }
  }, [customer.phone])

  const onApplyPromo = useCallback(() => {
    setPromoError(applyPromo(promos))
  }, [applyPromo, promos])

  const onZoneChange = useCallback((id: string) => {
    setZoneId(id)
    setFieldErrors((prev) => {
      if (!prev.zone) return prev
      const next = { ...prev }
      delete next.zone
      return next
    })
  }, [])

  const validate = useCallback(() => {
    const errs: Record<string, string> = {}
    if (!customer.name.trim()) errs.name = t('nameRequired')
    if (!isValidPhone(customer.phone)) errs.phone = t('phoneInvalid')
    if (!customer.address.trim()) errs.address = t('addressRequired')
    if (!selectedZone) errs.zone = t('cityRequired')
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }, [customer, selectedZone, t])

  const submitOrder = useCallback(async () => {
    if (!validate() || submitting || items.length === 0 || !selectedZone) return
    setSubmitting(true)
    try {
      const created = await createStoreOrder({
        items,
        customer,
        zone: selectedZone,
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        deliveryFeeCents,
        totalCents: grandTotalCents,
        appliedCode: appliedPromo?.code || '',
        pointsEarned: totals.loyaltyPointsToEarn,
        pointsRedeemed: totals.loyaltyPointsToRedeem,
      })

      const msg = buildCartOrderMessage({
        items,
        customer,
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        deliveryFeeCents,
        totalCents: grandTotalCents,
        zone: selectedZone,
        orderCode: created.orderCode,
        promoCode: appliedPromo?.code,
        loyaltyRedeemed: totals.loyaltyPointsToRedeem,
        loyaltyEarned: totals.loyaltyPointsToEarn,
      })

      await finalizeOrder({
        loyalty,
        phone: customer.phone,
        totalCents: merchandiseCents,
        orderRef: created.orderCode,
        customerName: customer.name,
        onPromoUsed: invalidatePromo,
      })

      setLastOrderCode(created.orderCode)
      openWhatsApp(msg, settings.whatsapp || '0910594676')
      clearCart()
    } finally {
      setSubmitting(false)
    }
  }, [
    validate,
    submitting,
    items,
    selectedZone,
    customer,
    totals,
    deliveryFeeCents,
    grandTotalCents,
    merchandiseCents,
    appliedPromo,
    settings.whatsapp,
    finalizeOrder,
    loyalty,
    invalidatePromo,
    clearCart,
  ])

  return (
    <div className="cart-page">
      <div className="container">
        <header className="cart-page__hero">
          <span className="section-eyebrow">{t('cart')}</span>
          <h1>{t('cartTitle')}</h1>
        </header>

        {lastOrderCode ? (
          <div className="cart-page__notice" role="status">
            <p>{t('orderSavedPending')}</p>
            <p>
              {t('orderCodeLabel')}: <strong className="tabular">{lastOrderCode}</strong>
            </p>
            <Link to="/order-status">{t('navOrderStatus')}</Link>
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="cart-page__empty">
            <EmptyState title={t('cartEmpty')} hint={t('productsBlurb')} />
            <Link to="/products" className="btn btn-primary" style={{ marginTop: '1.25rem' }}>
              {t('shopNow')}
            </Link>
          </div>
        ) : (
          <div className="cart-page__grid">
            <section className="cart-page__items" aria-label={t('cartTitle')}>
              {items.map((item) => {
                const optKey = optionsKeyOf(item.selectedOptions)
                return (
                  <article key={`${item.productId}-${optKey}`} className="cart-item">
                    {item.image_url ? (
                      <img src={item.image_url} alt="" width={96} height={96} />
                    ) : (
                      <div className="cart-item__ph" aria-hidden />
                    )}
                    <div className="cart-item__info">
                      <CartItemTitle name={item.name} nameAr={item.name_ar} nameEn={item.name_en} />
                      {item.selectedOptions && (
                        <p className="cart-item__opts">
                          {Object.entries(item.selectedOptions)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(' · ')}
                        </p>
                      )}
                      <p className="cart-item__price tabular">{formatMoney(item.price_cents)}</p>
                      <div className="cart-item__qty">
                        <button
                          type="button"
                          aria-label={t('decrease')}
                          onClick={() => updateQty(item.productId, item.quantity - 1, optKey)}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="tabular">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={t('increase')}
                          onClick={() => updateQty(item.productId, item.quantity + 1, optKey)}
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          type="button"
                          className="cart-item__remove"
                          aria-label={t('remove')}
                          onClick={() => removeItem(item.productId, optKey)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <p className="cart-item__line tabular">
                      {formatMoney(item.price_cents * item.quantity)}
                    </p>
                  </article>
                )
              })}
            </section>

            <aside className="cart-page__summary">
              <h2>{t('checkoutTitle')}</h2>

              <div className="promo-row">
                <input
                  className="input"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder={t('discountCode')}
                  aria-label={t('discountCode')}
                />
                {appliedPromo ? (
                  <button type="button" className="btn btn-ghost" onClick={clearPromo}>{t('cancel')}</button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={onApplyPromo}>{t('apply')}</button>
                )}
              </div>
              {promoError && <p className="field-error">{t(promoError)}</p>}
              {appliedPromo && (
                <p className="promo-ok">{t('codeApplied')} {appliedPromo.code}</p>
              )}

              {loyalty.is_enabled && (
                <label className="loyalty-check">
                  <input
                    type="checkbox"
                    checked={redeemLoyalty}
                    disabled={!totals.canRedeemLoyalty}
                    onChange={(e) => setRedeemLoyalty(e.target.checked)}
                  />
                  <span>
                    {t('redeemPoints')} ({totals.balance}/{loyalty.min_redeem_points})
                    {!totals.canRedeemLoyalty && ` ${t('notReached')}`}
                  </span>
                </label>
              )}

              <div className="checkout-fields">
                <ZonePicker
                  zones={deliveryZones}
                  value={zoneId}
                  onChange={onZoneChange}
                  error={fieldErrors.zone}
                  id="cart-zone"
                />

                <label className="field-label" htmlFor="cart-name">{t('fullName')}</label>
                <input
                  id="cart-name"
                  className="input"
                  value={customer.name}
                  onChange={(e) => setCustomer({ name: e.target.value })}
                  placeholder={t('yourName')}
                  autoComplete="name"
                />
                {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}

                <label className="field-label" htmlFor="cart-phone">{t('phone')}</label>
                <input
                  id="cart-phone"
                  className="input"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ phone: e.target.value })}
                  placeholder="09xxxxxxxx"
                  inputMode="tel"
                  autoComplete="tel"
                />
                {fieldErrors.phone && <p className="field-error">{fieldErrors.phone}</p>}

                <label className="field-label" htmlFor="cart-address">{t('address')}</label>
                <input
                  id="cart-address"
                  className="input"
                  value={customer.address}
                  onChange={(e) => setCustomer({ address: e.target.value })}
                  placeholder={t('cityArea')}
                  autoComplete="street-address"
                />
                {fieldErrors.address && <p className="field-error">{fieldErrors.address}</p>}

                <label className="field-label" htmlFor="cart-notes">{t('notes')}</label>
                <textarea
                  id="cart-notes"
                  className="input"
                  rows={3}
                  value={customer.notes}
                  onChange={(e) => setCustomer({ notes: e.target.value })}
                  placeholder={t('notesPlaceholder')}
                />
              </div>

              <div className="totals">
                <div><span>{t('subtotal')}</span><span className="tabular">{formatMoney(totals.subtotalCents)}</span></div>
                {totals.discountCents > 0 && (
                  <div><span>{t('discount')}</span><span className="tabular">−{formatMoney(totals.discountCents)}</span></div>
                )}
                <div>
                  <span>{t('deliveryFee')}</span>
                  <span className="tabular">{formatMoney(deliveryFeeCents)}</span>
                </div>
                <div className="grand">
                  <span>{t('total')}</span>
                  <span className="tabular">{formatMoney(grandTotalCents)}</span>
                </div>
                {loyalty.is_enabled && (
                  <p className="earn-hint">{t('expectedPoints')}: +{totals.loyaltyPointsToEarn}</p>
                )}
              </div>

              <button
                type="button"
                className="btn btn-primary cart-submit"
                onClick={submitOrder}
                disabled={submitting}
              >
                {submitting ? t('preparing') : t('orderViaWhatsApp')}
              </button>
            </aside>
          </div>
        )}
      </div>

      <style>{`
        .cart-page {
          padding-block: 2.5rem 4rem;
          background: var(--color-surface);
          min-height: 60vh;
        }
        .cart-page__hero {
          text-align: center;
          margin-bottom: 2rem;
        }
        .cart-page__hero h1 {
          font-size: clamp(1.7rem, 3vw, 2.3rem);
        }
        .cart-page__notice {
          max-width: 560px;
          margin: 0 auto 1.5rem;
          padding: 1rem 1.15rem;
          border-radius: var(--radius-md);
          border: 1px solid var(--color-border);
          background: var(--color-primary-soft);
          text-align: center;
          font-size: 0.92rem;
        }
        .cart-page__notice a {
          display: inline-block;
          margin-top: 0.45rem;
          font-weight: 800;
          color: var(--color-primary-deeper);
          border-bottom: 1px solid currentColor;
        }
        .cart-page__empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          max-width: 520px;
          margin-inline: auto;
        }
        .cart-page__grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1.5rem;
          align-items: start;
        }
        @media (min-width: 900px) {
          .cart-page__grid {
            grid-template-columns: 1.25fr 0.9fr;
            gap: 2rem;
          }
        }
        .cart-page__items {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }
        .cart-item {
          display: grid;
          grid-template-columns: 96px 1fr auto;
          gap: 0.9rem;
          align-items: start;
          padding: 1rem;
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          min-width: 0;
        }
        @media (max-width: 520px) {
          .cart-item {
            grid-template-columns: 72px 1fr;
          }
          .cart-item__line {
            grid-column: 2;
            justify-self: start;
          }
        }
        .cart-item img,
        .cart-item__ph {
          width: 96px;
          height: 96px;
          object-fit: cover;
          border-radius: var(--radius-sm);
          background: var(--color-surface-muted);
        }
        @media (max-width: 520px) {
          .cart-item img,
          .cart-item__ph {
            width: 72px;
            height: 72px;
          }
        }
        .cart-item__info { min-width: 0; }
        .cart-item__info h2 {
          font-family: var(--font-body);
          font-size: 1rem;
          font-weight: 700;
          margin-bottom: 0.25rem;
        }
        .cart-item__opts {
          font-size: 0.78rem;
          color: var(--color-text-muted);
          margin-bottom: 0.25rem;
        }
        .cart-item__price {
          font-weight: 700;
          color: var(--color-primary-deeper);
          margin-bottom: 0.45rem;
        }
        .cart-item__qty {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
        }
        .cart-item__qty button {
          width: 32px;
          height: 32px;
          border: 1px solid var(--color-border);
          border-radius: 6px;
          display: grid;
          place-items: center;
          background: var(--color-surface);
        }
        .cart-item__remove {
          margin-inline-start: 0.35rem;
          color: var(--color-danger);
          border: none !important;
          background: transparent !important;
        }
        .cart-item__line {
          font-weight: 800;
          color: var(--color-text);
          white-space: nowrap;
        }
        .cart-page__summary {
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          padding: 1.35rem 1.25rem 1.5rem;
          box-shadow: var(--shadow-soft);
          position: sticky;
          top: calc(var(--header-h) + 1rem);
        }
        .cart-page__summary > h2 {
          font-family: var(--font-body);
          font-size: 1.15rem;
          margin-bottom: 1rem;
        }
        .promo-row {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 0.5rem;
        }
        .promo-ok {
          color: var(--color-primary);
          font-size: 0.8rem;
          margin-top: 0.35rem;
          font-weight: 700;
        }
        .loyalty-check {
          display: flex;
          gap: 0.5rem;
          align-items: flex-start;
          margin: 0.9rem 0;
          font-size: 0.85rem;
          color: var(--color-text-muted);
        }
        .totals {
          display: flex;
          flex-direction: column;
          gap: 0.45rem;
          font-size: 0.92rem;
          margin: 1rem 0 0;
          padding-top: 1rem;
          border-top: 1px dashed var(--color-border);
        }
        .totals > div {
          display: flex;
          justify-content: space-between;
          gap: 0.75rem;
        }
        .totals .grand {
          font-weight: 800;
          font-size: 1.08rem;
          padding-top: 0.35rem;
        }
        .earn-hint {
          font-size: 0.8rem;
          color: var(--color-text-muted);
        }
        .checkout-fields {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          margin-top: 0.35rem;
        }
        .checkout-fields .field-label {
          margin-top: 0.65rem;
        }
        .cart-submit {
          width: 100%;
          margin-top: 1.15rem;
        }
      `}</style>
    </div>
  )
}
