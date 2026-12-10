import type { LoyaltyBalance, LoyaltySettings } from '../types'
import { normalizePhone } from './phone'
import { supabase } from './supabase'

const STORAGE_KEY = 'ramaq_loyalty_balances'
const LOCAL_PHONE_KEY = 'ramaq_customer_phone'

export const DEFAULT_LOYALTY: LoyaltySettings = {
  points_per_dinar: 1,
  points_per_10_lyd: 1,
  min_redeem_points: 100,
  lyd_per_100_points: 10,
  is_enabled: true,
}

export function loadBalances(): LoyaltyBalance[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as LoyaltyBalance[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveBalances(list: LoyaltyBalance[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* ignore */
  }
}

export function getSavedPhone(): string {
  try {
    return localStorage.getItem(LOCAL_PHONE_KEY) || ''
  } catch {
    return ''
  }
}

export function savePhone(phone: string): void {
  try {
    localStorage.setItem(LOCAL_PHONE_KEY, normalizePhone(phone))
  } catch {
    /* ignore */
  }
}

export function getBalance(phone: string): number {
  const key = normalizePhone(phone)
  if (!key) return 0
  const found = loadBalances().find((b) => b.phone === key)
  return found?.points ?? 0
}

export function setBalance(phone: string, points: number): void {
  const key = normalizePhone(phone)
  if (!key) return
  const list = loadBalances().filter((b) => b.phone !== key)
  list.push({
    phone: key,
    points: Math.max(0, Math.round(points)),
    updatedAt: new Date().toISOString(),
  })
  saveBalances(list)
}

export function addPoints(phone: string, delta: number): number {
  const current = getBalance(phone)
  const next = Math.max(0, current + Math.round(delta))
  setBalance(phone, next)
  return next
}

export function canRedeem(balance: number, settings: LoyaltySettings): boolean {
  return settings.is_enabled && balance >= settings.min_redeem_points
}

/** Earn points from paid total using points_per_10_lyd (fallback: points_per_dinar). */
export function pointsFromOrder(totalCents: number, settings: LoyaltySettings): number {
  if (!settings.is_enabled) return 0
  const lyd = Math.floor(Math.max(0, totalCents) / 100)
  if (settings.points_per_10_lyd > 0) {
    return Math.floor(lyd / 10) * settings.points_per_10_lyd
  }
  if (settings.points_per_dinar > 0) {
    return lyd * settings.points_per_dinar
  }
  return 0
}

export function discountCentsForPoints(pointsUsed: number, settings: LoyaltySettings): number {
  if (pointsUsed <= 0 || settings.lyd_per_100_points <= 0) return 0
  const lyd = (pointsUsed / 100) * settings.lyd_per_100_points
  return Math.max(0, Math.round(lyd * 100))
}

export function redeemDiscountCents(
  balance: number,
  settings: LoyaltySettings,
): { pointsUsed: number; discountCents: number } {
  if (!canRedeem(balance, settings)) {
    return { pointsUsed: 0, discountCents: 0 }
  }
  let pointsUsed = settings.min_redeem_points
  const hundreds = Math.floor(balance / 100) * 100
  if (hundreds >= settings.min_redeem_points) {
    pointsUsed = hundreds
  }
  pointsUsed = Math.min(balance, pointsUsed)
  return {
    pointsUsed,
    discountCents: discountCentsForPoints(pointsUsed, settings),
  }
}

export function normalizeLoyaltySettings(row: Record<string, unknown> | null): LoyaltySettings {
  if (!row) return { ...DEFAULT_LOYALTY }
  const min = Number(row.min_redeem_points ?? DEFAULT_LOYALTY.min_redeem_points)
  const lyd = Number(
    row.lyd_per_100_points ?? row.lyd_per_100 ?? DEFAULT_LOYALTY.lyd_per_100_points,
  )
  const per10 = Number(
    row.points_per_10_lyd ?? row.points_per_10 ?? DEFAULT_LOYALTY.points_per_10_lyd,
  )
  const per = Number(row.points_per_dinar ?? row.points_per_lyd ?? DEFAULT_LOYALTY.points_per_dinar)
  const enabled = row.is_enabled === false || row.is_enabled === 'false' ? false : true
  return {
    min_redeem_points: Number.isFinite(min) ? Math.max(0, Math.round(min)) : DEFAULT_LOYALTY.min_redeem_points,
    lyd_per_100_points: Number.isFinite(lyd) ? Math.max(0, lyd) : DEFAULT_LOYALTY.lyd_per_100_points,
    points_per_10_lyd: Number.isFinite(per10) ? Math.max(0, Math.round(per10)) : DEFAULT_LOYALTY.points_per_10_lyd,
    points_per_dinar: Number.isFinite(per) ? Math.max(0, per) : DEFAULT_LOYALTY.points_per_dinar,
    is_enabled: enabled,
  }
}

/** Rebuild balance from loyalty_ledger (points_earned − points_redeemed). */
export async function syncBalanceFromLedger(phone: string): Promise<number> {
  const key = normalizePhone(phone)
  if (!key || !supabase) return getBalance(phone)
  try {
    const { data, error } = await supabase
      .from('loyalty_ledger')
      .select('points_earned, points_redeemed, customer_phone, status')
      .eq('customer_phone', key)
      .order('created_at', { ascending: true })
      .limit(500)

    if (error || !data?.length) return getBalance(phone)

    const sum = data.reduce((s, row) => {
      const r = row as Record<string, unknown>
      const status = String(r.status || 'approved').toLowerCase()
      if (status === 'rejected' || status === 'void' || status === 'cancelled') return s
      const earned = Number(r.points_earned ?? 0)
      const redeemed = Number(r.points_redeemed ?? 0)
      return s + (Number.isFinite(earned) ? earned : 0) - (Number.isFinite(redeemed) ? redeemed : 0)
    }, 0)

    const bal = Math.max(0, Math.round(sum))
    setBalance(key, bal)
    return bal
  } catch {
    return getBalance(phone)
  }
}

export async function writeLedgerEntry(params: {
  phone: string
  delta: number
  balance: number
  pointsEarned?: number
  pointsRedeemed?: number
  orderSubtotalCents?: number
  appliedCode?: string
  orderRef?: string
  customerName?: string
  note?: string
}): Promise<boolean> {
  if (!supabase) return false
  const key = normalizePhone(params.phone)
  if (!key) return false
  try {
    const payload = {
      order_ref: params.orderRef || params.note || '',
      customer_name: params.customerName || '',
      customer_phone: key,
      order_subtotal: Math.max(0, Math.round(params.orderSubtotalCents || 0)) / 100,
      points_earned: Math.max(0, Math.round(params.pointsEarned ?? Math.max(0, params.delta))),
      points_redeemed: Math.max(0, Math.round(params.pointsRedeemed ?? Math.max(0, -Math.min(0, params.delta)))),
      discount_amount: 0,
      applied_code: (params.appliedCode || '').trim().toUpperCase(),
      status: 'approved',
      created_at: new Date().toISOString(),
    }
    const { error } = await supabase.from('loyalty_ledger').insert(payload)
    return !error
  } catch {
    return false
  }
}

/** Apply earn/redeem for a completed purchase and persist locally + ledger. */
export async function settleOrderLoyalty(params: {
  phone: string
  totalCents: number
  settings: LoyaltySettings
  redeem: boolean
  orderRef?: string
  customerName?: string
  appliedCode?: string
}): Promise<{ earned: number; redeemed: number; balance: number }> {
  const key = normalizePhone(params.phone)
  if (!key || !params.settings.is_enabled) {
    return { earned: 0, redeemed: 0, balance: key ? getBalance(key) : 0 }
  }

  await syncBalanceFromLedger(key)
  const balance = getBalance(key)
  let redeemed = 0
  if (params.redeem && canRedeem(balance, params.settings)) {
    redeemed = redeemDiscountCents(balance, params.settings).pointsUsed
  }
  const earned = pointsFromOrder(params.totalCents, params.settings)
  const next = Math.max(0, balance - redeemed + earned)
  setBalance(key, next)
  await writeLedgerEntry({
    phone: key,
    delta: earned - redeemed,
    balance: next,
    pointsEarned: earned,
    pointsRedeemed: redeemed,
    orderSubtotalCents: params.totalCents,
    orderRef: params.orderRef || '',
    customerName: params.customerName || '',
    appliedCode: params.appliedCode || '',
    note: redeemed ? 'order_redeem_earn' : 'order_earn',
  })
  return { earned, redeemed, balance: next }
}
