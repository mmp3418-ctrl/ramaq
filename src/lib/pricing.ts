import { applyPercentDiscount, clampNonNegative } from './money'

function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : fallback
}

function bool(v: unknown, fallback = false): boolean {
  if (typeof v === 'boolean') return v
  if (v === 'false' || v === 0 || v === '0') return false
  if (v === 'true' || v === 1 || v === '1') return true
  return fallback
}

/** Convert a monetary admin field into integer minor units (×100). */
function toCents(v: unknown): number {
  if (v == null || v === '') return 0
  if (typeof v === 'number' && Number.isFinite(v)) {
    if (!Number.isInteger(v) || Math.abs(v) < 5000) return Math.max(0, Math.round(v * 100))
    return Math.max(0, Math.round(v))
  }
  const n = num(v)
  if (!n) return 0
  if (!Number.isInteger(n) || Math.abs(n) < 5000) return Math.max(0, Math.round(n * 100))
  return Math.max(0, Math.round(n))
}

export interface ProductPricing {
  /** Final selling price in minor units */
  price_cents: number
  /** Original / compare-at price when discounted */
  compare_at_cents: number
  discount_percent: number
  discount_amount_cents: number
  is_offer: boolean
}

/**
 * Resolve product sale vs compare-at from admin fields:
 * price, old_price, discount_percent, discount_amount, is_offer.
 */
export function resolveProductPricing(row: Record<string, unknown>): ProductPricing {
  const baseCents = (() => {
    if (row.price_cents != null) return Math.max(0, Math.round(num(row.price_cents)))
    if (row.price_lyd != null) return Math.max(0, Math.round(num(row.price_lyd) * 100))
    return toCents(row.price)
  })()

  const oldCents = toCents(
    row.old_price ?? row.compare_at_price ?? row.original_price ?? row.was_price,
  )

  const discountPercent = Math.min(100, Math.max(0, num(row.discount_percent ?? row.sale_percent)))
  let discountAmountCents = 0
  if (row.discount_amount_cents != null) {
    discountAmountCents = Math.max(0, Math.round(num(row.discount_amount_cents)))
  } else if (row.discount_amount != null) {
    discountAmountCents = toCents(row.discount_amount)
  }

  let priceCents = baseCents
  let compareAt = 0

  if (oldCents > baseCents && baseCents > 0) {
    // Admin already stored sale in `price` and list in `old_price`
    priceCents = baseCents
    compareAt = oldCents
  } else if (discountPercent > 0 && baseCents > 0) {
    const cut = applyPercentDiscount(baseCents, discountPercent)
    priceCents = clampNonNegative(baseCents - cut)
    compareAt = baseCents
  } else if (discountAmountCents > 0 && discountAmountCents < baseCents) {
    priceCents = clampNonNegative(baseCents - discountAmountCents)
    compareAt = baseCents
  } else if (oldCents > 0 && oldCents > baseCents) {
    priceCents = baseCents
    compareAt = oldCents
  }

  const saved = compareAt > priceCents ? compareAt - priceCents : 0
  const derivedPercent =
    compareAt > 0 && saved > 0 ? Math.round((saved * 100) / compareAt) : discountPercent

  const isOffer =
    bool(row.is_offer ?? row.on_sale ?? row.is_sale, false) ||
    (compareAt > priceCents && priceCents > 0) ||
    discountPercent > 0 ||
    discountAmountCents > 0

  return {
    price_cents: priceCents,
    compare_at_cents: compareAt > priceCents ? compareAt : 0,
    discount_percent: Math.min(100, Math.max(0, derivedPercent)),
    discount_amount_cents: saved > 0 ? saved : discountAmountCents,
    is_offer: isOffer && compareAt > priceCents,
  }
}
