import { X, MessageCircle, ShoppingBag } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { ZonePicker } from '../checkout/ZonePicker'
import { useCart } from '../../context/CartContext'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import {
  canRedeem,
  getBalance,
  pointsFromOrder,
  savePhone,
  settleOrderLoyalty,
} from '../../lib/loyalty'
import { clampNonNegative, formatMoney } from '../../lib/money'
import { useLocalizedText } from '../../hooks/useLocalizedText'
import { createStoreOrder } from '../../lib/orders'
import { isValidPhone } from '../../lib/phone'
import { buildDirectOrderMessage, openWhatsApp } from '../../lib/whatsapp'
import type { Product } from '../../types'
import { ProductPrice } from './ProductPrice'

interface Props {
  product: Product | null
  onClose: () => void
}

const ZONE_KEY = 'ramaq_selected_zone'

export function ProductModal({ product, onClose }: Props) {
  const { addItem } = useCart()
  const { loyalty, settings, deliveryZones } = useStore()
  const { locale, t } = useLocale()
  const navigate = useNavigate()
  const [qty, setQty] = useState(1)
  const [selected, setSelected] = useState<Record<string, string>>({})
  const [directName, setDirectName] = useState('')
  const [directPhone, setDirectPhone] = useState('')
  const [directAddress, setDirectAddress] = useState('')
  const [zoneId, setZoneId] = useState(() => {
    try {
      return localStorage.getItem(ZONE_KEY) || ''
    } catch {
      return ''
    }
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const name = useLocalizedText(
    product?.name_ar || product?.name,
    product?.name_en,
    product?.name || '',
  )
  const description = useLocalizedText(
    product?.description_ar || product?.description,
    product?.description_en,
    product?.description || '',
  )

  const selectedZone = useMemo(
    () => deliveryZones.find((z) => z.id === zoneId) || null,
    [deliveryZones, zoneId],
  )

  const deliveryFeeCents = selectedZone?.delivery_fee_cents ?? 0

  const merchandiseCents = useMemo(
    () => (product ? product.price_cents * qty : 0),
    [product, qty],
  )

  const grandTotalCents = useMemo(
    () => clampNonNegative(merchandiseCents) + Math.max(0, deliveryFeeCents),
    [merchandiseCents, deliveryFeeCents],
  )

  useEffect(() => {
    if (!product) return
    setQty(1)
    const initial: Record<string, string> = {}
    product.options?.forEach((o) => {
      if (o.values[0]) initial[o.name] = o.values[0]
    })
    setSelected(initial)
    setDirectName('')
    setDirectPhone('')
    setDirectAddress('')
    setFieldErrors({})
  }, [product])

  useEffect(() => {
    try {
      if (zoneId) localStorage.setItem(ZONE_KEY, zoneId)
    } catch {
      /* ignore */
    }
  }, [zoneId])

  useEffect(() => {
    if (!product) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [product, onClose])

  const optionsReady = useMemo(() => {
    if (!product?.options?.length) return true
    return product.options.every((o) => Boolean(selected[o.name]))
  }, [product, selected])

  const loyaltyPreview = useMemo(() => {
    if (!product) return null
    const balance = directPhone ? getBalance(directPhone) : 0
    const earn = pointsFromOrder(merchandiseCents, loyalty)
    return {
      balance,
      earn,
      canRedeem: canRedeem(balance, loyalty),
      threshold: loyalty.min_redeem_points,
    }
  }, [product, merchandiseCents, directPhone, loyalty])

  const handleAdd = useCallback(() => {
    if (!product || !optionsReady) return
    addItem({
      productId: product.id,
      name: product.name_ar || product.name || name,
      name_ar: product.name_ar || product.name,
      name_en: product.name_en || '',
      price_cents: product.price_cents,
      compare_at_cents: product.compare_at_cents || 0,
      image_url: product.image_url,
      quantity: qty,
      selectedOptions: Object.keys(selected).length ? selected : undefined,
    })
    onClose()
    navigate('/cart')
  }, [product, optionsReady, addItem, name, qty, selected, onClose, navigate])

  const validateDirect = useCallback(() => {
    const errs: Record<string, string> = {}
    if (!directName.trim()) errs.name = t('nameRequired')
    if (!isValidPhone(directPhone)) errs.phone = t('phoneInvalid')
    if (!selectedZone) errs.zone = t('cityRequired')
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }, [directName, directPhone, selectedZone, t])

  const handleDirect = useCallback(async () => {
    if (!product || !optionsReady || submitting) return
    if (!validateDirect() || !selectedZone) return
    setSubmitting(true)
    try {
      const phone = directPhone.trim()
      savePhone(phone)

      const item = {
        productId: product.id,
        name: product.name_ar || product.name || name,
        name_ar: product.name_ar || product.name,
        name_en: product.name_en || '',
        price_cents: product.price_cents,
        compare_at_cents: product.compare_at_cents || 0,
        image_url: product.image_url,
        quantity: qty,
        selectedOptions: Object.keys(selected).length ? selected : undefined,
      }

      const customer = {
        name: directName.trim(),
        phone,
        address: directAddress.trim() || (locale === 'en' ? selectedZone.city_en : selectedZone.city_ar),
        notes: '',
      }

      const created = await createStoreOrder({
        items: [item],
        customer,
        zone: selectedZone,
        subtotalCents: merchandiseCents,
        discountCents: 0,
        deliveryFeeCents,
        totalCents: grandTotalCents,
        appliedCode: '',
        pointsEarned: pointsFromOrder(merchandiseCents, loyalty),
        pointsRedeemed: 0,
      })

      await settleOrderLoyalty({
        phone,
        totalCents: merchandiseCents,
        settings: loyalty,
        redeem: false,
        orderRef: created.orderCode,
        customerName: customer.name,
      })

      openWhatsApp(
        buildDirectOrderMessage({
          item,
          customer,
          zone: selectedZone,
          deliveryFeeCents,
          totalCents: grandTotalCents,
          orderCode: created.orderCode,
        }),
        settings.whatsapp || '0910594676',
      )
      onClose()
      navigate('/order-status')
    } finally {
      setSubmitting(false)
    }
  }, [
    product,
    optionsReady,
    submitting,
    validateDirect,
    selectedZone,
    name,
    qty,
    selected,
    directName,
    directPhone,
    directAddress,
    locale,
    merchandiseCents,
    deliveryFeeCents,
    grandTotalCents,
    loyalty,
    settings.whatsapp,
    onClose,
    navigate,
  ])

  if (!product) return null

  return createPortal(
    <div className="pm-overlay" role="presentation" onClick={onClose}>
      <div
        className="pm-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="pm-close" aria-label={t('close')} onClick={onClose}>
          <X size={22} />
        </button>

        <div className="pm-media">
          {product.image_url ? (
            <img src={product.image_url} alt={name} width={600} height={600} />
          ) : (
            <div className="pm-ph" aria-hidden />
          )}
        </div>

        <div className="pm-body">
          <h2 id="pm-title">{name}</h2>
          <ProductPrice
            className="pm-price"
            priceCents={product.price_cents}
            compareAtCents={product.compare_at_cents}
            discountPercent={product.discount_percent}
            isOffer={product.is_offer}
          />
          {description ? <p className="pm-desc">{description}</p> : null}

          {product.options?.map((opt) => (
            <div key={opt.name} className="pm-opt">
              <label className="field-label">{opt.name}</label>
              <div className="pm-opt-row">
                {opt.values.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`pm-chip ${selected[opt.name] === v ? 'is-active' : ''}`}
                    onClick={() => setSelected((s) => ({ ...s, [opt.name]: v }))}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="pm-qty">
            <label className="field-label" htmlFor="pm-qty">{t('quantity')}</label>
            <div className="pm-qty-ctrl">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={t('decrease')}>−</button>
              <input
                id="pm-qty"
                className="tabular"
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              />
              <button type="button" onClick={() => setQty((q) => q + 1)} aria-label={t('increase')}>+</button>
            </div>
          </div>

          {loyalty.is_enabled && loyaltyPreview && (
            <div className="pm-loyalty">
              <p>
                {t('loyaltyEarn')}: <strong className="tabular">+{loyaltyPreview.earn}</strong>
              </p>
              <p>
                {t('loyaltyThreshold')}: <strong className="tabular">{loyaltyPreview.threshold}</strong> {t('points')}
              </p>
            </div>
          )}

          <div className="pm-direct-fields">
            <ZonePicker
              zones={deliveryZones}
              value={zoneId}
              onChange={setZoneId}
              error={fieldErrors.zone}
              id="pm-zone"
            />
            <label className="field-label" htmlFor="pm-name">{t('nameForDirect')}</label>
            <input
              id="pm-name"
              className="input"
              value={directName}
              onChange={(e) => setDirectName(e.target.value)}
              placeholder={t('yourName')}
            />
            {fieldErrors.name ? <p className="field-error">{fieldErrors.name}</p> : null}
            <label className="field-label" htmlFor="pm-phone" style={{ marginTop: '0.6rem' }}>
              {t('phone')}
            </label>
            <input
              id="pm-phone"
              className="input"
              value={directPhone}
              onChange={(e) => setDirectPhone(e.target.value)}
              placeholder="09xxxxxxxx"
              inputMode="tel"
            />
            {fieldErrors.phone ? <p className="field-error">{fieldErrors.phone}</p> : null}
            <label className="field-label" htmlFor="pm-address" style={{ marginTop: '0.6rem' }}>
              {t('address')}
            </label>
            <input
              id="pm-address"
              className="input"
              value={directAddress}
              onChange={(e) => setDirectAddress(e.target.value)}
              placeholder={t('cityArea')}
            />
            <p className="pm-total-line">
              {t('total')}: <strong className="tabular">{formatMoney(grandTotalCents)}</strong>
            </p>
          </div>

          <div className="pm-actions">
            <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={!optionsReady}>
              <ShoppingBag size={18} />
              {t('addToCart')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleDirect}
              disabled={!optionsReady || submitting}
            >
              <MessageCircle size={18} />
              {submitting ? t('preparing') : t('orderNow')}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .pm-overlay {
          position: fixed; inset: 0; z-index: 80;
          background: rgba(21, 40, 33, 0.5);
          display: flex; justify-content: center; align-items: flex-end;
        }
        @media (min-width: 768px) {
          .pm-overlay { align-items: center; padding: 1.5rem; }
        }
        .pm-drawer {
          width: min(920px, 100%);
          max-height: 94vh;
          overflow: auto;
          background: var(--color-surface-elevated);
          border-radius: var(--radius-lg) var(--radius-lg) 0 0;
          position: relative;
          display: grid;
          grid-template-columns: 1fr;
          border: 1px solid var(--color-border);
        }
        @media (min-width: 768px) {
          .pm-drawer {
            border-radius: var(--radius-lg);
            grid-template-columns: 1fr 1fr;
          }
        }
        .pm-close {
          position: absolute; top: 0.75rem; inset-inline-start: 0.75rem; z-index: 2;
          width: 40px; height: 40px; border-radius: 50%;
          background: var(--color-surface-elevated);
          display: grid; place-items: center;
          box-shadow: var(--shadow-soft);
        }
        .pm-media { aspect-ratio: 1; background: var(--color-surface-muted); }
        .pm-media img, .pm-ph { width: 100%; height: 100%; object-fit: cover; }
        .pm-ph { background: linear-gradient(145deg, var(--color-primary-soft), var(--color-surface)); }
        .pm-body {
          padding: 1.25rem 1.25rem 1.75rem;
          display: flex; flex-direction: column; gap: 0.7rem; min-width: 0;
        }
        .pm-body h2 { font-size: 1.35rem; }
        .pm-price { font-size: 1.2rem; margin-block: 0.15rem 0.35rem; }
        .pm-desc { color: var(--color-text-muted); font-size: 0.95rem; }
        .pm-opt-row { display: flex; flex-wrap: wrap; gap: 0.45rem; }
        .pm-chip {
          min-height: 40px; padding: 0.4rem 0.85rem; border-radius: 999px;
          border: 1px solid var(--color-border); background: var(--color-surface); font-size: 0.875rem;
        }
        .pm-chip.is-active {
          background: var(--color-primary); color: #fff; border-color: var(--color-primary);
        }
        .pm-qty-ctrl {
          display: inline-flex; align-items: center;
          border: 1px solid var(--color-border); border-radius: var(--radius-sm); overflow: hidden;
        }
        .pm-qty-ctrl button {
          width: 40px; height: 40px; background: var(--color-surface); font-size: 1.1rem;
        }
        .pm-qty-ctrl input {
          width: 52px; height: 40px; border: none; text-align: center; outline: none;
          background: var(--color-surface-elevated);
        }
        .pm-loyalty {
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          padding: 0.75rem 1rem;
          font-size: 0.875rem;
          color: var(--color-text-muted);
        }
        .pm-total-line {
          margin-top: 0.65rem;
          font-size: 0.95rem;
          font-weight: 700;
        }
        .pm-actions { display: flex; flex-direction: column; gap: 0.6rem; margin-top: 0.4rem; }
        .pm-actions .btn { width: 100%; }
      `}</style>
    </div>,
    document.body,
  )
}
