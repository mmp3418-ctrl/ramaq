import { normalizePhone } from './phone'
import { supabase } from './supabase'
import type {
  CartItem,
  CustomerDetails,
  LibyaDeliveryZone,
  Locale,
  OrderStatus,
  StoreOrder,
  StoreOrderItem,
} from '../types'

export const ORDER_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  pending_review: { ar: 'قيد المراجعة', en: 'Under review' },
  preparing: { ar: 'قيد التجهيز', en: 'Preparing' },
  out_for_delivery: { ar: 'قيد التوصيل', en: 'Out for delivery' },
  delivered: { ar: 'تم التوصيل', en: 'Delivered' },
}

const STATUS_ALIASES: Record<string, string> = {
  pending_review: 'pending_review',
  pending: 'pending_review',
  review: 'pending_review',
  قيد_المراجعة: 'pending_review',
  preparing: 'preparing',
  preparation: 'preparing',
  in_preparation: 'preparing',
  pending_prep: 'preparing',
  قيد_التجهيز: 'preparing',
  out_for_delivery: 'out_for_delivery',
  delivering: 'out_for_delivery',
  in_delivery: 'out_for_delivery',
  shipping: 'out_for_delivery',
  قيد_التوصيل: 'out_for_delivery',
  delivered: 'delivered',
  completed: 'delivered',
  done: 'delivered',
  تم_التوصيل: 'delivered',
}

export function normalizeOrderStatus(raw: unknown): OrderStatus {
  const key = String(raw || 'pending_review')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
  return STATUS_ALIASES[key] || key || 'pending_review'
}

export function orderStatusLabel(status: OrderStatus, locale: Locale): string {
  const normalized = normalizeOrderStatus(status)
  const row = ORDER_STATUS_LABELS[normalized]
  if (row) return locale === 'en' ? row.en : row.ar
  return String(status)
}

export function generateOrderCode(): string {
  const stamp = Date.now().toString(36).toUpperCase()
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `RMQ-${stamp}-${rand}`
}

function centsToMajor(cents: number): number {
  return Math.round(Math.max(0, cents)) / 100
}

function toOrderItems(items: CartItem[]): StoreOrderItem[] {
  return items.map((item) => ({
    productId: item.productId,
    name: item.name,
    qty: item.quantity,
    price: centsToMajor(item.price_cents),
    options: item.selectedOptions,
  }))
}

export interface CreateOrderInput {
  items: CartItem[]
  customer: CustomerDetails
  zone: LibyaDeliveryZone
  subtotalCents: number
  discountCents: number
  deliveryFeeCents: number
  totalCents: number
  appliedCode?: string
  pointsEarned?: number
  pointsRedeemed?: number
}

export interface CreateOrderResult {
  ok: boolean
  orderCode: string
  order?: StoreOrder
  error?: string
}

export async function createStoreOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  const orderCode = generateOrderCode()
  const payload = {
    order_code: orderCode,
    status: 'pending_review',
    city_ar: input.zone.city_ar,
    city_en: input.zone.city_en,
    delivery_fee: centsToMajor(input.deliveryFeeCents),
    subtotal: centsToMajor(input.subtotalCents),
    discount_amount: centsToMajor(input.discountCents),
    total_amount: centsToMajor(input.totalCents),
    customer_name: input.customer.name.trim(),
    customer_phone: normalizePhone(input.customer.phone) || input.customer.phone.trim(),
    customer_address: input.customer.address.trim(),
    notes: input.customer.notes?.trim() || '',
    items: toOrderItems(input.items),
    applied_code: (input.appliedCode || '').trim().toUpperCase(),
    points_earned: Math.max(0, Math.round(input.pointsEarned || 0)),
    points_redeemed: Math.max(0, Math.round(input.pointsRedeemed || 0)),
    delivery_company: '',
    tracking_note: '',
  }

  if (!supabase) {
    return { ok: false, orderCode, error: 'unavailable' }
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .insert(payload)
      .select('*')
      .maybeSingle()

    if (error) {
      return { ok: false, orderCode, error: error.message || 'insert_failed' }
    }

    return {
      ok: true,
      orderCode,
      order: data ? normalizeStoreOrder(data as Record<string, unknown>) : undefined,
    }
  } catch {
    return { ok: false, orderCode, error: 'insert_failed' }
  }
}

export function normalizeStoreOrder(row: Record<string, unknown>): StoreOrder {
  let items: StoreOrderItem[] = []
  try {
    if (Array.isArray(row.items)) items = row.items as StoreOrderItem[]
    else if (typeof row.items === 'string' && row.items.trim()) {
      items = JSON.parse(row.items) as StoreOrderItem[]
    }
  } catch {
    items = []
  }

  return {
    id: String(row.id || ''),
    order_code: String(row.order_code || ''),
    status: normalizeOrderStatus(row.status),
    city_ar: String(row.city_ar || ''),
    city_en: String(row.city_en || ''),
    delivery_fee: Number(row.delivery_fee) || 0,
    subtotal: Number(row.subtotal) || 0,
    discount_amount: Number(row.discount_amount) || 0,
    total_amount: Number(row.total_amount) || 0,
    customer_name: String(row.customer_name || ''),
    customer_phone: String(row.customer_phone || ''),
    customer_address: String(row.customer_address || ''),
    notes: String(row.notes || ''),
    items,
    applied_code: String(row.applied_code || ''),
    points_earned: Math.round(Number(row.points_earned) || 0),
    points_redeemed: Math.round(Number(row.points_redeemed) || 0),
    created_at: row.created_at ? String(row.created_at) : undefined,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  }
}

export async function lookupOrders(query: string): Promise<StoreOrder[]> {
  if (!supabase) return []
  const q = query.trim()
  if (!q) return []

  try {
    const phone = normalizePhone(q)
    const code = q.toUpperCase()
    const isCode = /^RMQ[-_]/i.test(code) || code.includes('-')

    let rows: Record<string, unknown>[] = []

    if (isCode || !phone) {
      const exact = await supabase
        .from('orders')
        .select('*')
        .eq('order_code', code)
        .order('created_at', { ascending: false })
        .limit(5)
      rows = Array.isArray(exact.data) ? (exact.data as Record<string, unknown>[]) : []

      if (rows.length === 0) {
        const fuzzy = await supabase
          .from('orders')
          .select('*')
          .ilike('order_code', `%${code.replace(/[%*,()]/g, '')}%`)
          .order('created_at', { ascending: false })
          .limit(10)
        rows = Array.isArray(fuzzy.data) ? (fuzzy.data as Record<string, unknown>[]) : []
      }
    }

    if (rows.length === 0 && phone) {
      const byPhone = await supabase
        .from('orders')
        .select('*')
        .eq('customer_phone', phone)
        .order('created_at', { ascending: false })
        .limit(20)
      rows = Array.isArray(byPhone.data) ? (byPhone.data as Record<string, unknown>[]) : []
    }

    return rows.map(normalizeStoreOrder)
  } catch {
    return []
  }
}

export function normalizeZone(row: Record<string, unknown>): LibyaDeliveryZone {
  const feeRaw = Number(row.delivery_fee ?? row.fee ?? 0)
  const feeCents = Number.isFinite(feeRaw)
    ? Math.max(0, Math.round(feeRaw * 100))
    : 0

  return {
    id: String(row.id || row.zone_key || cryptoRandom()),
    zone_key: String(row.zone_key || ''),
    region_ar: String(row.region_ar || ''),
    region_en: String(row.region_en || ''),
    city_ar: String(row.city_ar || row.city || ''),
    city_en: String(row.city_en || row.city || ''),
    delivery_fee_cents: feeCents,
    is_active: row.is_active === false || row.is_active === 'false' ? false : true,
    sort_order: Math.round(Number(row.sort_order) || 0),
  }
}

function cryptoRandom(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `zone_${Date.now()}`
  }
}

const CLEANUP_FLAG = 'ramaq_orders_cleanup_day'

/** Delete orders older than 30 days. Safe no-op on failure / offline. */
export async function cleanupOldOrders(retentionDays = 30): Promise<number> {
  if (!supabase) return 0

  try {
    const dayKey = new Date().toISOString().slice(0, 10)
    try {
      if (localStorage.getItem(CLEANUP_FLAG) === dayKey) return 0
    } catch {
      /* ignore storage */
    }

    const cutoff = new Date()
    cutoff.setUTCDate(cutoff.getUTCDate() - Math.max(1, retentionDays))
    const iso = cutoff.toISOString()

    const { data, error } = await supabase
      .from('orders')
      .delete()
      .lt('created_at', iso)
      .select('id')

    if (error) return 0

    try {
      localStorage.setItem(CLEANUP_FLAG, dayKey)
    } catch {
      /* ignore */
    }

    return Array.isArray(data) ? data.length : 0
  } catch {
    return 0
  }
}
