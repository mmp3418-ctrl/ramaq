import { formatMoney } from './money'
import { toWhatsAppDigits } from './phone'
import type { CartItem, CustomerDetails } from '../types'

const DEFAULT_WA = import.meta.env.VITE_WHATSAPP_NUMBER || '0910594676'

export function openWhatsApp(message: string, phone = DEFAULT_WA): void {
  const digits = toWhatsAppDigits(phone)
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

function lineItem(item: CartItem): string {
  const opts = item.selectedOptions
    ? Object.entries(item.selectedOptions)
        .map(([k, v]) => `${k}: ${v}`)
        .join('، ')
    : ''
  const optPart = opts ? ` (${opts})` : ''
  return `• ${item.name}${optPart} × ${item.quantity} = ${formatMoney(item.price_cents * item.quantity)}`
}

export function buildCartOrderMessage(params: {
  items: CartItem[]
  customer: CustomerDetails
  subtotalCents: number
  discountCents: number
  totalCents: number
  promoCode?: string
  loyaltyRedeemed?: number
  loyaltyEarned?: number
}): string {
  const {
    items,
    customer,
    subtotalCents,
    discountCents,
    totalCents,
    promoCode,
    loyaltyRedeemed,
    loyaltyEarned,
  } = params

  const lines = [
    '✨ طلب جديد من متجر رمق | RAMAQ',
    '─────────────────',
    '📦 المنتجات:',
    ...items.map(lineItem),
    '─────────────────',
    `المجموع الفرعي: ${formatMoney(subtotalCents)}`,
  ]

  if (promoCode) lines.push(`كود الخصم: ${promoCode}`)
  if (discountCents > 0) lines.push(`الخصم: −${formatMoney(discountCents)}`)
  if (loyaltyRedeemed && loyaltyRedeemed > 0) {
    lines.push(`نقاط مستبدلة: ${loyaltyRedeemed}`)
  }
  lines.push(`الإجمالي: ${formatMoney(totalCents)}`)
  if (loyaltyEarned && loyaltyEarned > 0) {
    lines.push(`نقاط متوقعة: +${loyaltyEarned}`)
  }

  lines.push(
    '─────────────────',
    '👤 بيانات العميل:',
    `الاسم: ${customer.name}`,
    `الهاتف: ${customer.phone}`,
    `العنوان: ${customer.address || '—'}`,
  )
  if (customer.notes?.trim()) {
    lines.push(`ملاحظات: ${customer.notes.trim()}`)
  }

  return lines.join('\n')
}

export function buildDirectOrderMessage(params: {
  item: CartItem
  customer?: Partial<CustomerDetails>
}): string {
  const { item, customer } = params
  const lines = [
    '✨ طلب مباشر من متجر رمق | RAMAQ',
    '─────────────────',
    lineItem(item),
    `الإجمالي: ${formatMoney(item.price_cents * item.quantity)}`,
  ]
  if (customer?.name || customer?.phone) {
    lines.push('─────────────────', '👤 بيانات العميل:')
    if (customer.name) lines.push(`الاسم: ${customer.name}`)
    if (customer.phone) lines.push(`الهاتف: ${customer.phone}`)
    if (customer.address) lines.push(`العنوان: ${customer.address}`)
    if (customer.notes) lines.push(`ملاحظات: ${customer.notes}`)
  }
  return lines.join('\n')
}
