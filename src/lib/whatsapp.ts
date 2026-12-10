import { formatMoney } from './money'
import { toWhatsAppDigits } from './phone'
import type { CartItem, CustomerDetails, LibyaDeliveryZone } from '../types'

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

function zoneLabel(zone?: LibyaDeliveryZone | null): string {
  if (!zone) return '—'
  return zone.city_ar || zone.city_en || '—'
}

export function buildCartOrderMessage(params: {
  items: CartItem[]
  customer: CustomerDetails
  subtotalCents: number
  discountCents: number
  deliveryFeeCents: number
  totalCents: number
  zone?: LibyaDeliveryZone | null
  orderCode?: string
  promoCode?: string
  loyaltyRedeemed?: number
  loyaltyEarned?: number
}): string {
  const {
    items,
    customer,
    subtotalCents,
    discountCents,
    deliveryFeeCents,
    totalCents,
    zone,
    orderCode,
    promoCode,
    loyaltyRedeemed,
    loyaltyEarned,
  } = params

  const lines = [
    '✨ طلب جديد من متجر رمق | RAMAQ',
    '─────────────────',
  ]

  if (orderCode) lines.push(`رقم الطلب: ${orderCode}`, 'الحالة: قيد المراجعة')
  lines.push('📦 المنتجات:', ...items.map(lineItem), '─────────────────')
  lines.push(`المجموع الفرعي: ${formatMoney(subtotalCents)}`)

  if (promoCode) lines.push(`كود الخصم: ${promoCode}`)
  if (discountCents > 0) lines.push(`الخصم: −${formatMoney(discountCents)}`)
  if (loyaltyRedeemed && loyaltyRedeemed > 0) {
    lines.push(`نقاط مستبدلة: ${loyaltyRedeemed}`)
  }
  lines.push(`المدينة / المنطقة: ${zoneLabel(zone)}`)
  lines.push(`رسوم التوصيل: ${formatMoney(deliveryFeeCents)}`)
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
  zone?: LibyaDeliveryZone | null
  deliveryFeeCents?: number
  totalCents?: number
  orderCode?: string
}): string {
  const { item, customer, zone, deliveryFeeCents = 0, totalCents, orderCode } = params
  const merchandise = item.price_cents * item.quantity
  const grand = totalCents ?? merchandise + deliveryFeeCents

  const lines = [
    '✨ طلب مباشر من متجر رمق | RAMAQ',
    '─────────────────',
  ]
  if (orderCode) lines.push(`رقم الطلب: ${orderCode}`, 'الحالة: قيد المراجعة')
  lines.push(lineItem(item))
  lines.push(`المدينة / المنطقة: ${zoneLabel(zone)}`)
  lines.push(`رسوم التوصيل: ${formatMoney(deliveryFeeCents)}`)
  lines.push(`الإجمالي: ${formatMoney(grand)}`)

  if (customer?.name || customer?.phone || customer?.address) {
    lines.push('─────────────────', '👤 بيانات العميل:')
    if (customer.name) lines.push(`الاسم: ${customer.name}`)
    if (customer.phone) lines.push(`الهاتف: ${customer.phone}`)
    if (customer.address) lines.push(`العنوان: ${customer.address}`)
    if (customer.notes) lines.push(`ملاحظات: ${customer.notes}`)
  }
  return lines.join('\n')
}
