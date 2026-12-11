import type { LoyaltyBalance, LoyaltyLedgerEntry, LoyaltySettings } from '../types'
import { normalizePhone } from './phone'
import { supabase } from './supabase'

const BALANCES_KEY = 'ramaq_loyalty_balances'
const HISTORY_KEY = 'ramaq_loyalty_history'
const LOCAL_PHONE_KEY = 'ramaq_customer_phone'
const LOCAL_NAME_KEY = 'ramaq_customer_name'
const CACHE_META_KEY = 'ramaq_loyalty_synced_at'

export const DEFAULT_LOYALTY: LoyaltySettings = {
  points_per_dinar: 1,
  points_per_10_lyd: 1,
  min_redeem_points: 100,
  lyd_per_100_points: 10,
  is_enabled: true,
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore quota / private mode */
  }
}

export function loadBalances(): LoyaltyBalance[] {
  const parsed = readJson<LoyaltyBalance[]>(BALANCES_KEY, [])
  return Array.isArray(parsed) ? parsed : []
}

function saveBalances(list: LoyaltyBalance[]): void {
  writeJson(BALANCES_KEY, list)
}

export function loadHistory(phone?: string): LoyaltyLedgerEntry[] {
  const parsed = readJson<LoyaltyLedgerEntry[]>(HISTORY_KEY, [])
  const list = Array.isArray(parsed) ? parsed : []
  const key = phone ? normalizePhone(phone) : ''
  if (!key) return list
  return list.filter((e) => normalizePhone(e.customer_phone) === key)
}

function saveHistoryForPhone(phone: string, entries: LoyaltyLedgerEntry[]): void {
  const key = normalizePhone(phone)
  if (!key) return
  const others = loadHistory().filter((e) => normalizePhone(e.customer_phone) !== key)
  writeJson(HISTORY_KEY, [...others, ...entries].slice(-400))
}

export function getSavedPhone(): string {
  try {
    return normalizePhone(localStorage.getItem(LOCAL_PHONE_KEY) || '')
  } catch {
    return ''
  }
}

export function getSavedCustomerName(): string {
  try {
    return (localStorage.getItem(LOCAL_NAME_KEY) || '').trim()
  } catch {
    return ''
  }
}

export function savePhone(phone: string): void {
  const key = normalizePhone(phone)
  if (!key) return
  try {
    localStorage.setItem(LOCAL_PHONE_KEY, key)
  } catch {
    /* ignore */
  }
}

export function saveCustomerName(name: string): void {
  try {
    localStorage.setItem(LOCAL_NAME_KEY, (name || '').trim())
  } catch {
    /* ignore */
  }
}

export function markSyncedAt(iso = new Date().toISOString()): void {
  try {
    localStorage.setItem(CACHE_META_KEY, iso)
  } catch {
    /* ignore */
  }
}

export function getSyncedAt(): string {
  try {
    return localStorage.getItem(CACHE_META_KEY) || ''
  } catch {
    return ''
  }
}

export function getBalance(phone: string): number {
  const key = normalizePhone(phone)
  if (!key) return 0
  const found = loadBalances().find((b) => b.phone === key)
  return found?.points ?? 0
}

export function setBalance(phone: string, points: number, customerName = ''): void {
  const key = normalizePhone(phone)
  if (!key) return
  const list = loadBalances().filter((b) => b.phone !== key)
  const prev = loadBalances().find((b) => b.phone === key)
  list.push({
    phone: key,
    points: Math.max(0, Math.round(points)),
    updatedAt: new Date().toISOString(),
    customerName: customerName || prev?.customerName || getSavedCustomerName() || '',
  })
  saveBalances(list)
  markSyncedAt()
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

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return error.code === 'PGRST205' || /could not find the table/i.test(error.message || '')
}

function pointsFromRow(row: Record<string, unknown>): number {
  const raw =
    row.points ??
    row.balance ??
    row.points_balance ??
    row.current_points ??
    row.loyalty_points
  const n = Number(raw)
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0
}

function phoneFromRow(row: Record<string, unknown>): string {
  return normalizePhone(
    String(row.customer_phone || row.phone || row.phone_number || row.mobile || ''),
  )
}

export function normalizeLedgerEntry(row: Record<string, unknown>): LoyaltyLedgerEntry {
  return {
    id: String(row.id || `${row.created_at || ''}-${row.order_ref || Math.random()}`),
    customer_phone: phoneFromRow(row),
    customer_name: String(row.customer_name || row.name || ''),
    order_ref: String(row.order_ref || row.order_code || row.note || ''),
    points_earned: Math.max(0, Math.round(Number(row.points_earned ?? row.earned ?? 0) || 0)),
    points_redeemed: Math.max(0, Math.round(Number(row.points_redeemed ?? row.redeemed ?? 0) || 0)),
    status: String(row.status || 'approved'),
    created_at: String(row.created_at || row.updated_at || new Date().toISOString()),
    note: String(row.note || row.reason || ''),
  }
}

function sumLedgerPoints(entries: LoyaltyLedgerEntry[]): number {
  return entries.reduce((s, e) => {
    const status = (e.status || 'approved').toLowerCase()
    if (status === 'rejected' || status === 'void' || status === 'cancelled') return s
    return s + e.points_earned - e.points_redeemed
  }, 0)
}

/** Read confirmed balance from loyalty_balances when the table exists. */
export async function fetchBalanceFromDb(phone: string): Promise<number | null> {
  const key = normalizePhone(phone)
  if (!key || !supabase) return null
  try {
    const { data, error } = await supabase
      .from('loyalty_balances')
      .select('*')
      .eq('customer_phone', key)
      .maybeSingle()

    if (error) {
      if (isMissingTableError(error)) return null
      // Some schemas use `phone` instead of `customer_phone`
      const alt = await supabase.from('loyalty_balances').select('*').eq('phone', key).maybeSingle()
      if (alt.error) {
        if (!isMissingTableError(alt.error)) {
          console.warn('[loyalty] balance read failed', alt.error.message)
        }
        return null
      }
      if (!alt.data) return null
      const pts = pointsFromRow(alt.data as Record<string, unknown>)
      setBalance(key, pts, String((alt.data as Record<string, unknown>).customer_name || ''))
      return pts
    }

    if (!data) return null
    const row = data as Record<string, unknown>
    const pts = pointsFromRow(row)
    setBalance(key, pts, String(row.customer_name || ''))
    return pts
  } catch (err) {
    console.warn('[loyalty] balance fetch exception', err)
    return null
  }
}

/** Upsert current points into loyalty_balances (no-op if table missing). */
export async function upsertBalanceToDb(params: {
  phone: string
  points: number
  customerName?: string
}): Promise<boolean> {
  const key = normalizePhone(params.phone)
  if (!key || !supabase) return false
  const points = Math.max(0, Math.round(params.points))
  const payload = {
    customer_phone: key,
    customer_name: (params.customerName || getSavedCustomerName() || '').trim(),
    points,
    updated_at: new Date().toISOString(),
  }

  try {
    const { error } = await supabase
      .from('loyalty_balances')
      .upsert(payload, { onConflict: 'customer_phone' })

    if (!error) {
      setBalance(key, points, payload.customer_name)
      return true
    }

    if (isMissingTableError(error)) return false

    // Fallback schemas: unique on `phone`
    const altPayload = {
      phone: key,
      customer_phone: key,
      customer_name: payload.customer_name,
      points,
      balance: points,
      updated_at: payload.updated_at,
    }
    const { error: altError } = await supabase
      .from('loyalty_balances')
      .upsert(altPayload, { onConflict: 'phone' })

    if (altError) {
      if (!isMissingTableError(altError)) {
        console.warn('[loyalty] balance upsert failed', altError.message)
      }
      return false
    }
    setBalance(key, points, payload.customer_name)
    return true
  } catch (err) {
    console.warn('[loyalty] balance upsert exception', err)
    return false
  }
}

/** Fetch ledger history, cache locally, and return entries for phone. */
export async function fetchLedgerHistory(phone: string): Promise<LoyaltyLedgerEntry[]> {
  const key = normalizePhone(phone)
  if (!key) return []
  const cached = loadHistory(key)
  if (!supabase) return cached

  try {
    const { data, error } = await supabase
      .from('loyalty_ledger')
      .select('*')
      .eq('customer_phone', key)
      .order('created_at', { ascending: false })
      .limit(200)

    if (error) {
      console.warn('[loyalty] ledger read failed', error.message)
      return cached
    }

    const entries = (data || []).map((row) => normalizeLedgerEntry(row as Record<string, unknown>))
    saveHistoryForPhone(key, entries)
    markSyncedAt()
    return entries
  } catch (err) {
    console.warn('[loyalty] ledger fetch exception', err)
    return cached
  }
}

/**
 * Sync phone loyalty: show local cache first, then refresh from
 * loyalty_balances + loyalty_ledger and rewrite localStorage.
 */
export async function syncLoyaltyForPhone(
  phone: string,
  options?: { customerName?: string },
): Promise<{ balance: number; history: LoyaltyLedgerEntry[] }> {
  const key = normalizePhone(phone)
  if (!key) return { balance: 0, history: [] }

  savePhone(key)
  if (options?.customerName) saveCustomerName(options.customerName)

  const localBalance = getBalance(key)
  const localHistory = loadHistory(key)

  if (!supabase) {
    return { balance: localBalance, history: localHistory }
  }

  try {
    const [dbBalance, history] = await Promise.all([
      fetchBalanceFromDb(key),
      fetchLedgerHistory(key),
    ])

    const ledgerSum = Math.max(0, Math.round(sumLedgerPoints(history)))
    let next = localBalance
    let shouldUpsert = false

    if (dbBalance != null) {
      // loyalty_balances is authoritative when the row exists
      next = dbBalance
    } else if (history.length > 0) {
      // No balance row yet — derive from ledger and create/update the cache row
      next = ledgerSum
      shouldUpsert = true
    } else if (localBalance > 0) {
      // Offline/local-only cache — push to DB when table exists
      shouldUpsert = true
    }

    setBalance(key, next, options?.customerName || getSavedCustomerName())
    if (shouldUpsert || dbBalance == null) {
      await upsertBalanceToDb({
        phone: key,
        points: next,
        customerName: options?.customerName || getSavedCustomerName(),
      })
    }

    return { balance: next, history: history.length ? history : localHistory }
  } catch (err) {
    console.warn('[loyalty] sync exception', err)
    return { balance: getBalance(key), history: loadHistory(key) }
  }
}

/** Rebuild balance from loyalty_ledger (points_earned − points_redeemed). */
export async function syncBalanceFromLedger(phone: string): Promise<number> {
  const { balance } = await syncLoyaltyForPhone(phone)
  return balance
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
      customer_name: params.customerName || getSavedCustomerName() || '',
      customer_phone: key,
      order_subtotal: Math.max(0, Math.round(params.orderSubtotalCents || 0)) / 100,
      points_earned: Math.max(0, Math.round(params.pointsEarned ?? Math.max(0, params.delta))),
      points_redeemed: Math.max(0, Math.round(params.pointsRedeemed ?? Math.max(0, -Math.min(0, params.delta)))),
      discount_amount: 0,
      applied_code: (params.appliedCode || '').trim().toUpperCase(),
      status: 'approved',
      created_at: new Date().toISOString(),
    }
    const { data, error } = await supabase.from('loyalty_ledger').insert(payload).select('*').maybeSingle()
    if (error) {
      console.warn('[loyalty] ledger write failed', error.message)
      return false
    }
    if (data) {
      const entry = normalizeLedgerEntry(data as Record<string, unknown>)
      const existing = loadHistory(key)
      saveHistoryForPhone(key, [entry, ...existing.filter((e) => e.id !== entry.id)].slice(0, 200))
    }
    return true
  } catch (err) {
    console.warn('[loyalty] ledger write exception', err)
    return false
  }
}

/** Apply earn/redeem for a completed purchase and persist locally + ledger + balances. */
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

  if (params.customerName) saveCustomerName(params.customerName)
  savePhone(key)

  await syncLoyaltyForPhone(key, { customerName: params.customerName })
  const balance = getBalance(key)
  let redeemed = 0
  if (params.redeem && canRedeem(balance, params.settings)) {
    redeemed = redeemDiscountCents(balance, params.settings).pointsUsed
  }
  const earned = pointsFromOrder(params.totalCents, params.settings)
  const next = Math.max(0, balance - redeemed + earned)
  setBalance(key, next, params.customerName || getSavedCustomerName())

  await writeLedgerEntry({
    phone: key,
    delta: earned - redeemed,
    balance: next,
    pointsEarned: earned,
    pointsRedeemed: redeemed,
    orderSubtotalCents: params.totalCents,
    orderRef: params.orderRef || '',
    customerName: params.customerName || getSavedCustomerName() || '',
    appliedCode: params.appliedCode || '',
    note: redeemed ? 'order_redeem_earn' : 'order_earn',
  })

  await upsertBalanceToDb({
    phone: key,
    points: next,
    customerName: params.customerName || getSavedCustomerName(),
  })

  return { earned, redeemed, balance: next }
}
