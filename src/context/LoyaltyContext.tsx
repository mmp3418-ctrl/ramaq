import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  getBalance,
  getSavedCustomerName,
  getSavedPhone,
  loadHistory,
  saveCustomerName,
  savePhone,
  syncLoyaltyForPhone,
} from '../lib/loyalty'
import { normalizePhone } from '../lib/phone'
import { supabase } from '../lib/supabase'
import type { LoyaltyLedgerEntry } from '../types'

interface LoyaltyState {
  phone: string
  balance: number
  history: LoyaltyLedgerEntry[]
  syncing: boolean
  lastSyncedAt: string
  setPhone: (phone: string, customerName?: string) => void
  refresh: () => Promise<void>
}

const LoyaltyContext = createContext<LoyaltyState | null>(null)

export function LoyaltyProvider({ children }: { children: ReactNode }) {
  const [phone, setPhoneState] = useState(() => getSavedPhone())
  const [balance, setBalanceState] = useState(() => {
    const saved = getSavedPhone()
    return saved ? getBalance(saved) : 0
  })
  const [history, setHistory] = useState<LoyaltyLedgerEntry[]>(() => {
    const saved = getSavedPhone()
    return saved ? loadHistory(saved) : []
  })
  const [syncing, setSyncing] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState('')
  const phoneRef = useRef(phone)
  const syncGen = useRef(0)
  const focusTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const paintLocal = useCallback((key: string) => {
    phoneRef.current = key
    setPhoneState(key)
    setBalanceState(key ? getBalance(key) : 0)
    setHistory(key ? loadHistory(key) : [])
  }, [])

  const syncKey = useCallback(async (rawPhone: string, customerName?: string) => {
    const key = normalizePhone(rawPhone)
    if (!key) {
      paintLocal('')
      return
    }

    paintLocal(key)
    const gen = ++syncGen.current
    setSyncing(true)
    try {
      const result = await syncLoyaltyForPhone(key, {
        customerName: customerName || getSavedCustomerName(),
      })
      if (gen !== syncGen.current || phoneRef.current !== key) return
      setBalanceState(result.balance)
      setHistory(result.history)
      setLastSyncedAt(new Date().toISOString())
    } finally {
      if (gen === syncGen.current) setSyncing(false)
    }
  }, [paintLocal])

  const refresh = useCallback(async () => {
    const key = phoneRef.current || getSavedPhone()
    if (!key) return
    await syncKey(key)
  }, [syncKey])

  const setPhone = useCallback(
    (raw: string, customerName?: string) => {
      const key = normalizePhone(raw)
      if (!key) {
        paintLocal('')
        return
      }
      savePhone(key)
      if (customerName) saveCustomerName(customerName)
      void syncKey(key, customerName)
    },
    [paintLocal, syncKey],
  )

  // Boot + focus/visibility soft refresh
  useEffect(() => {
    const saved = getSavedPhone()
    if (saved) void syncKey(saved)

    const schedule = () => {
      if (focusTimer.current) clearTimeout(focusTimer.current)
      focusTimer.current = setTimeout(() => {
        if (phoneRef.current || getSavedPhone()) void refresh()
      }, 180)
    }

    const onFocus = () => schedule()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') schedule()
    }
    const onOnline = () => schedule()

    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisibility)
      if (focusTimer.current) clearTimeout(focusTimer.current)
    }
  }, [syncKey, refresh])

  // Realtime: loyalty_balances + loyalty_ledger for the active phone
  useEffect(() => {
    const client = supabase
    const key = normalizePhone(phone)
    if (!client || !key) return

    const channel = client
      .channel(`ramaq-loyalty-${key}-${Math.random().toString(36).slice(2, 7)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'loyalty_balances' },
        (payload) => {
          const row = (payload.new || payload.old) as Record<string, unknown> | undefined
          if (!row) {
            void refresh()
            return
          }
          const rowPhone = normalizePhone(
            String(row.customer_phone || row.phone || row.phone_number || ''),
          )
          if (!rowPhone || rowPhone === key) void refresh()
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'loyalty_ledger' },
        (payload) => {
          const row = (payload.new || payload.old) as Record<string, unknown> | undefined
          if (!row) {
            void refresh()
            return
          }
          const rowPhone = normalizePhone(String(row.customer_phone || row.phone || ''))
          if (!rowPhone || rowPhone === key) void refresh()
        },
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [phone, refresh])

  const value = useMemo(
    () => ({
      phone,
      balance,
      history,
      syncing,
      lastSyncedAt,
      setPhone,
      refresh,
    }),
    [phone, balance, history, syncing, lastSyncedAt, setPhone, refresh],
  )

  return <LoyaltyContext.Provider value={value}>{children}</LoyaltyContext.Provider>
}

export function useLoyalty(): LoyaltyState {
  const ctx = useContext(LoyaltyContext)
  if (!ctx) throw new Error('useLoyalty must be used within LoyaltyProvider')
  return ctx
}
