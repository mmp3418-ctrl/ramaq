import { ShoppingBag, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useLocale } from '../../context/LocaleContext'
import { useStore } from '../../context/StoreContext'
import { pointsFromOrder } from '../../lib/loyalty'
import { useLocalizedText } from '../../hooks/useLocalizedText'
import type { Product } from '../../types'
import { ProductPrice } from './ProductPrice'

interface Props {
  product: Product | null
  onClose: () => void
}

export function ProductModal({ product, onClose }: Props) {
  const { addItem } = useCart()
  const { loyalty } = useStore()
  const { t } = useLocale()
  const navigate = useNavigate()
  const [qty, setQty] = useState(1)
  const [selected, setSelected] = useState<Record<string, string>>({})
  const [addedFlash, setAddedFlash] = useState(false)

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

  useEffect(() => {
    if (!product) return
    setQty(1)
    const initial: Record<string, string> = {}
    product.options?.forEach((o) => {
      if (o.values[0]) initial[o.name] = o.values[0]
    })
    setSelected(initial)
    setAddedFlash(false)
  }, [product])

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

  const earnPreview = useMemo(() => {
    if (!product || !loyalty.is_enabled) return 0
    return pointsFromOrder(product.price_cents * qty, loyalty)
  }, [product, qty, loyalty])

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
    setAddedFlash(true)
    window.setTimeout(() => {
      onClose()
      navigate('/cart')
    }, 280)
  }, [product, optionsReady, addItem, name, qty, selected, onClose, navigate])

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
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={t('decrease')}>
                −
              </button>
              <input
                id="pm-qty"
                className="tabular"
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              />
              <button type="button" onClick={() => setQty((q) => q + 1)} aria-label={t('increase')}>
                +
              </button>
            </div>
          </div>

          {loyalty.is_enabled && earnPreview > 0 ? (
            <div className="pm-loyalty">
              <p>
                {t('loyaltyEarn')}: <strong className="tabular">+{earnPreview}</strong>
              </p>
            </div>
          ) : null}

          <div className="pm-actions">
            <button
              type="button"
              className={`btn btn-primary ${addedFlash ? 'is-added' : ''}`}
              onClick={handleAdd}
              disabled={!optionsReady || addedFlash}
            >
              <ShoppingBag size={18} />
              {addedFlash ? t('addedToCart') : t('addToCart')}
            </button>
            <p className="pm-hint">{t('checkoutFromCartHint')}</p>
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
        .pm-actions { display: flex; flex-direction: column; gap: 0.55rem; margin-top: 0.4rem; }
        .pm-actions .btn { width: 100%; }
        .pm-actions .btn.is-added {
          opacity: 0.92;
        }
        .pm-hint {
          font-size: 0.82rem;
          color: var(--color-text-muted);
          text-align: center;
          line-height: 1.5;
        }
      `}</style>
    </div>,
    document.body,
  )
}
