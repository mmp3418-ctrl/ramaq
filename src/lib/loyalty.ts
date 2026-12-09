import type { LoyaltyBalance, LoyaltySettings } from '../types'
import { normalizePhone } from './phone'
import { supabase } from './supabase'

const STORAGE_KEY = 'ramaq_loyalty_balances'
const LOCAL_PHONE_KEY = 'ramaq_customer_phone'

export const DEFAULT_LOYALTY: LoyaltySettings = {
  points_per_dinar: 1,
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

export function pointsFromOrder(totalCents: number, settings: LoyaltySettings): number {
  if (!settings.is_enabled || settings.points_per_dinar <= 0) return 0
  const dinars = Math.floor(totalCents / 100)
  return dinars * settings.points_per_dinar
}

/** Discount cents for redeeming `pointsUsed` given lyd_per_100_points. */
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
  // Redeem at least the threshold, in whole hundreds when possible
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
    row.lyd_per_100_points ??
      row.lyd_per_100 ??
      DEFAULT_LOYALTY.lyd_per_100_points,
  )
  const per = Number(row.points_per_dinar ?? row.points_per_lyd ?? DEFAULT_LOYALTY.points_per_dinar)
  const enabled = row.is_enabled === false || row.is_enabled === 'false' ? false : true
  return {
    min_redeem_points: Number.isFinite(min) ? Math.max(0, Math.round(min)) : DEFAULT_LOYALTY.min_redeem_points,
    lyd_per_100_points: Number.isFinite(lyd) ? Math.max(0, lyd) : DEFAULT_LOYALTY.lyd_per_100_points,
    points_per_dinar: Number.isFinite(per) ? Math.max(0, per) : DEFAULT_LOYALTY.points_per_dinar,
    is_enabled: enabled,
  }
}

/** Sync local balance with remote loyalty_ledger when possible. */
export async function syncBalanceFromLedger(phone: string): Promise<number> {
  const key = normalizePhone(phone)
  if (!key || !supabase) return getBalance(phone)
  try {
    const { data } = await supabase
      .from('loyalty_ledger')
      .select('points, balance, customer_phone, phone, delta')
      .or(`customer_phone.eq.${key},phone.eq.${key}`)
      .order('created_at', { ascending: false })
      .limit(50)

    if (!data?.length) return getBalance(phone)

    const latest = data[0] as Record<string, unknown>
    if (latest.balance != null && Number.isFinite(Number(latest.balance))) {
      const bal = Math.max(0, Math.round(Number(latest.balance)))
      setBalance(key, bal)
      return bal
    }

    const sum = data.reduce((s, row) => {
      const r = row as Record<string, unknown>
      const d = Number(r.delta ?? r.points ?? 0)
      return s + (Number.isFinite(d) ? d : 0)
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
  note?: string
}): Promise<void> {
  if (!supabase) return
  const key = normalizePhone(params.phone)
  if (!key) return
  try {
    await supabase.from('loyalty_ledger').insert({
      customer_phone: key,
      phone: key,
      delta: params.delta,
      points: params.delta,
      balance: params.balance,
      note: params.note || null,
      created_at: new Date().toISOString(),
    })
  } catch {
    /* silent — local balance already updated */
  }
}
