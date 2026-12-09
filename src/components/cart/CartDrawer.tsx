import { Minus, Plus, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useCart } from '../../context/CartContext'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { syncBalanceFromLedger } from '../../lib/loyalty'
import { formatMoney } from '../../lib/money'
import { isValidPhone } from '../../lib/phone'
import { buildCartOrderMessage, openWhatsApp } from '../../lib/whatsapp'
import type { MessageKey } from '../../i18n/messages'

export function CartDrawer() {
  const {
    isOpen,
    closeCart,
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
    commitLoyaltyAfterOrder,
  } = useCart()
  const { promos, loyalty, settings } = useStore()
  const { t, dir } = useLocale()
  const [promoError, setPromoError] = useState<MessageKey | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [step, setStep] = useState<'cart' | 'checkout'>('cart')
  const [balanceTick, setBalanceTick] = useState(0)

  const totals = useMemo(() => {
    void balanceTick
    return getTotals(loyalty)
  }, [getTotals, loyalty, balanceTick])

  useEffect(() => {
    if (!isOpen) {
      setStep('cart')
      setPromoError(null)
      setFieldErrors({})
      return
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, closeCart])

  useEffect(() => {
    if (!isOpen || !customer.phone) return
    let cancelled = false
    void syncBalanceFromLedger(customer.phone).then(() => {
      if (!cancelled) setBalanceTick((n) => n + 1)
    })
    return () => {
      cancelled = true
    }
  }, [isOpen, customer.phone])

  const onApplyPromo = useCallback(() => {
    const err = applyPromo(promos)
    setPromoError(err)
  }, [applyPromo, promos])

  const validate = useCallback(() => {
    const errs: Record<string, string> = {}
    if (!customer.name.trim()) errs.name = t('nameRequired')
    if (!isValidPhone(customer.phone)) errs.phone = t('phoneInvalid')
    if (!customer.address.trim()) errs.address = t('addressRequired')
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }, [customer, t])

  const submitOrder = useCallback(() => {
    if (!validate() || submitting || items.length === 0) return
    setSubmitting(true)
    try {
      const msg = buildCartOrderMessage({
        items,
        customer,
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        totalCents: totals.totalCents,
        promoCode: appliedPromo?.code,
        loyaltyRedeemed: totals.loyaltyPointsToRedeem,
        loyaltyEarned: totals.loyaltyPointsToEarn,
      })
      openWhatsApp(msg, settings.whatsapp)
      commitLoyaltyAfterOrder(loyalty, customer.phone, totals.totalCents)
      clearCart()
      closeCart()
    } finally {
      setSubmitting(false)
    }
  }, [
    validate,
    submitting,
    items,
    customer,
    totals,
    appliedPromo,
    settings.whatsapp,
    commitLoyaltyAfterOrder,
    loyalty,
    clearCart,
    closeCart,
  ])

  if (!isOpen) return null

  return createPortal(
    <div className="cart-overlay" role="presentation" onClick={closeCart}>
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        onClick={(e) => e.stopPropagation()}
        style={{ [dir === 'rtl' ? 'left' : 'right']: 0, [dir === 'rtl' ? 'right' : 'left']: 'auto' } as CSSProperties}
      >
        <div className="cart-head">
          <h2 id="cart-title">{step === 'cart' ? t('cartTitle') : t('checkoutTitle')}</h2>
          <button type="button" aria-label={t('close')} onClick={closeCart}>
            <X size={22} />
          </button>
        </div>

        {step === 'cart' ? (
          <>
            <div className="cart-body">
              {items.length === 0 ? (
                <p className="cart-empty">{t('cartEmpty')}</p>
              ) : (
                items.map((item) => {
                  const optKey = item.selectedOptions
                    ? Object.entries(item.selectedOptions)
                        .sort(([a], [b]) => a.localeCompare(b))
                        .map(([k, v]) => `${k}:${v}`)
                        .join('|')
                    : ''
                  return (
                    <div key={`${item.productId}-${optKey}`} className="cart-row">
                      {item.image_url ? (
                        <img src={item.image_url} alt="" width={72} height={72} />
                      ) : (
                        <div className="cart-ph" />
                      )}
                      <div className="cart-row-info">
                        <p className="cart-row-name">{item.name}</p>
                        {item.selectedOptions && (
                          <p className="cart-row-opts">
                            {Object.entries(item.selectedOptions)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(' · ')}
                          </p>
                        )}
                        <p className="tabular">{formatMoney(item.price_cents)}</p>
                        <div className="cart-qty">
                          <button type="button" aria-label={t('decrease')} onClick={() => updateQty(item.productId, item.quantity - 1, optKey)}>
                            <Minus size={14} />
                          </button>
                          <span className="tabular">{item.quantity}</span>
                          <button type="button" aria-label={t('increase')} onClick={() => updateQty(item.productId, item.quantity + 1, optKey)}>
                            <Plus size={14} />
                          </button>
                          <button type="button" className="cart-trash" aria-label={t('remove')} onClick={() => removeItem(item.productId, optKey)}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="cart-foot">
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

                <div className="totals">
                  <div><span>{t('subtotal')}</span><span className="tabular">{formatMoney(totals.subtotalCents)}</span></div>
                  {totals.discountCents > 0 && (
                    <div><span>{t('discount')}</span><span className="tabular">−{formatMoney(totals.discountCents)}</span></div>
                  )}
                  <div className="grand"><span>{t('total')}</span><span className="tabular">{formatMoney(totals.totalCents)}</span></div>
                </div>

                <button type="button" className="btn btn-primary cart-cta" onClick={() => setStep('checkout')}>
                  {t('continueCheckout')}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="checkout-body">
            <button type="button" className="back-link" onClick={() => setStep('cart')}>
              {t('backToCart')}
            </button>

            <label className="field-label" htmlFor="c-name">{t('fullName')}</label>
            <input
              id="c-name"
              className="input"
              value={customer.name}
              onChange={(e) => setCustomer({ name: e.target.value })}
              placeholder={t('yourName')}
            />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}

            <label className="field-label" htmlFor="c-phone" style={{ marginTop: '0.75rem' }}>{t('phone')}</label>
            <input
              id="c-phone"
              className="input"
              value={customer.phone}
              onChange={(e) => setCustomer({ phone: e.target.value })}
              placeholder="09xxxxxxxx"
              inputMode="tel"
            />
            {fieldErrors.phone && <p className="field-error">{fieldErrors.phone}</p>}

            <label className="field-label" htmlFor="c-address" style={{ marginTop: '0.75rem' }}>{t('address')}</label>
            <input
              id="c-address"
              className="input"
              value={customer.address}
              onChange={(e) => setCustomer({ address: e.target.value })}
              placeholder={t('cityArea')}
            />
            {fieldErrors.address && <p className="field-error">{fieldErrors.address}</p>}

            <label className="field-label" htmlFor="c-notes" style={{ marginTop: '0.75rem' }}>{t('notes')}</label>
            <textarea
              id="c-notes"
              className="input"
              rows={3}
              value={customer.notes}
              onChange={(e) => setCustomer({ notes: e.target.value })}
              placeholder={t('notesPlaceholder')}
            />

            <div className="totals" style={{ marginTop: '1rem' }}>
              <div className="grand"><span>{t('total')}</span><span className="tabular">{formatMoney(totals.totalCents)}</span></div>
              {loyalty.is_enabled && (
                <p className="earn-hint">{t('expectedPoints')}: +{totals.loyaltyPointsToEarn}</p>
              )}
            </div>

            <button type="button" className="btn btn-primary cart-cta" onClick={submitOrder} disabled={submitting}>
              {submitting ? t('preparing') : t('sendOrderWa')}
            </button>
          </div>
        )}
      </aside>

      <style>{`
        .cart-overlay {
          position: fixed; inset: 0; z-index: 90;
          background: rgba(21, 40, 33, 0.45);
        }
        .cart-drawer {
          position: absolute;
          inset-block: 0;
          width: min(420px, 100%);
          background: var(--color-surface-elevated);
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-hover);
          border-inline-end: 1px solid var(--color-border);
        }
        .cart-head {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1rem 1.1rem; border-bottom: 1px solid var(--color-border);
        }
        .cart-head h2 { font-size: 1.15rem; font-family: var(--font-body); }
        .cart-body { flex: 1; overflow: auto; padding: 1rem; }
        .cart-empty { text-align: center; color: var(--color-text-muted); padding: 2rem 1rem; }
        .cart-row {
          display: grid; grid-template-columns: 72px 1fr; gap: 0.75rem;
          padding: 0.75rem 0; border-bottom: 1px solid var(--color-border);
        }
        .cart-row img, .cart-ph {
          width: 72px; height: 72px; object-fit: cover;
          border-radius: var(--radius-sm); background: var(--color-surface-muted);
        }
        .cart-row-name { font-weight: 700; font-size: 0.9rem; }
        .cart-row-opts { font-size: 0.75rem; color: var(--color-text-muted); }
        .cart-qty { display: inline-flex; align-items: center; gap: 0.4rem; margin-top: 0.4rem; }
        .cart-qty button {
          width: 28px; height: 28px; border: 1px solid var(--color-border);
          border-radius: 4px; display: grid; place-items: center;
          background: var(--color-surface);
        }
        .cart-trash { margin-inline-start: 0.4rem; color: var(--color-danger); border: none !important; background: transparent !important; }
        .cart-foot, .checkout-body {
          border-top: 1px solid var(--color-border);
          padding: 1rem 1.1rem 1.25rem;
          background: var(--color-surface);
        }
        .checkout-body { flex: 1; overflow: auto; background: var(--color-surface-elevated); }
        .promo-row { display: grid; grid-template-columns: 1fr auto; gap: 0.5rem; }
        .promo-ok { color: var(--color-primary); font-size: 0.8rem; margin-top: 0.35rem; font-weight: 700; }
        .loyalty-check {
          display: flex; gap: 0.5rem; align-items: flex-start;
          margin: 0.85rem 0; font-size: 0.85rem; color: var(--color-text-muted);
        }
        .totals { display: flex; flex-direction: column; gap: 0.4rem; font-size: 0.9rem; margin-bottom: 0.85rem; }
        .totals > div { display: flex; justify-content: space-between; }
        .totals .grand {
          font-weight: 800; font-size: 1.05rem; padding-top: 0.4rem;
          border-top: 1px dashed var(--color-border);
        }
        .cart-cta { width: 100%; }
        .back-link { color: var(--color-primary); font-weight: 700; margin-bottom: 1rem; font-size: 0.9rem; }
        .earn-hint { font-size: 0.8rem; color: var(--color-text-muted); }
      `}</style>
    </div>,
    document.body,
  )
}
