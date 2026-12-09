/** Exact integer minor-unit math for LYD (dirhams = 1000 millimes conceptually; we use cents-style ×100). */
export const CURRENCY_LABEL = 'د.ل'

export function formatMoney(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.max(0, Math.round(cents)) : 0
  const major = Math.floor(safe / 100)
  const minor = safe % 100
  const formatted = minor === 0
    ? major.toLocaleString('ar-LY')
    : `${major.toLocaleString('ar-LY')}.${minor.toString().padStart(2, '0')}`
  return `${formatted} ${CURRENCY_LABEL}`
}

export function applyPercentDiscount(subtotalCents: number, percent: number): number {
  const p = Math.min(100, Math.max(0, percent))
  return Math.round((subtotalCents * p) / 100)
}

export function clampNonNegative(cents: number): number {
  return Math.max(0, Math.round(cents))
}
