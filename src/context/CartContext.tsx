import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { isPromoCurrentlyValid, markDiscountCodeUsed } from '../lib/discounts'
import { applyPercentDiscount, clampNonNegative } from '../lib/money'
import {
  getBalance,
  getSavedCustomerName,
  getSavedPhone,
  pointsFromOrder,
  redeemDiscountCents,
  saveCustomerName,
  savePhone,
  settleOrderLoyalty,
} from '../lib/loyalty'
import { normalizePhone } from '../lib/phone'
import type { CartItem, CustomerDetails, LoyaltySettings, PromoCode } from '../types'

const CART_KEY = 'ramaq_cart_v1'

interface CartTotals {
  subtotalCents: number
  promoDiscountCents: number
  loyaltyDiscountCents: number
  discountCents: number
  totalCents: number
  loyaltyPointsToEarn: number
  loyaltyPointsToRedeem: number
  canRedeemLoyalty: boolean
  balance: number
}

interface CartState {
  items: CartItem[]
  itemCount: number
  addItem: (item: CartItem) => void
  removeItem: (productId: string, optionsKey?: string) => void
  updateQty: (productId: string, quantity: number, optionsKey?: string) => void
  clearCart: () => void
  promoCode: string
  setPromoCode: (code: string) => void
  appliedPromo: PromoCode | null
  applyPromo: (promos: PromoCode[]) => 'enterCode' | 'invalidCode' | 'codeMinOrder' | 'codeExpired' | null
  clearPromo: () => void
  redeemLoyalty: boolean
  setRedeemLoyalty: (v: boolean) => void
  customer: CustomerDetails
  setCustomer: (patch: Partial<CustomerDetails>) => void
  notifyLoyaltyChange: () => void
  getTotals: (loyalty: LoyaltySettings) => CartTotals
  finalizeOrder: (params: {
    loyalty: LoyaltySettings
    phone: string
    totalCents: number
    orderRef?: string
    customerName?: string
    onPromoUsed?: (promoId: string) => void
  }) => Promise<void>
}

const CartContext = createContext<CartState | null>(null)

function optionsKeyOf(opts?: Record<string, string>): string {
  if (!opts) return ''
  return Object.entries(opts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join('|')
}

function itemMatch(a: CartItem, productId: string, optionsKey?: string): boolean {
  return a.productId === productId && optionsKeyOf(a.selectedOptions) === (optionsKey ?? optionsKeyOf(a.selectedOptions))
}

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CartItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadCart())
  const [promoCode, setPromoCode] = useState('')
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null)
  const [redeemLoyalty, setRedeemLoyalty] = useState(false)
  const [customer, setCustomerState] = useState<CustomerDetails>(() => ({
    name: getSavedCustomerName(),
    phone: getSavedPhone(),
    address: '',
    notes: '',
  }))
  const [loyaltyTick, setLoyaltyTick] = useState(0)

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items))
    } catch {
      /* ignore */
    }
  }, [items])

  const addItem = useCallback((item: CartItem) => {
    setItems((prev) => {
      const key = optionsKeyOf(item.selectedOptions)
      const idx = prev.findIndex((p) => itemMatch(p, item.productId, key))
      if (idx === -1) return [...prev, { ...item, quantity: Math.max(1, item.quantity) }]
      const next = [...prev]
      next[idx] = {
        ...next[idx],
        quantity: next[idx].quantity + Math.max(1, item.quantity),
      }
      return next
    })
  }, [])

  const removeItem = useCallback((productId: string, optionsKey = '') => {
    setItems((prev) => prev.filter((p) => !itemMatch(p, productId, optionsKey)))
  }, [])

  const updateQty = useCallback((productId: string, quantity: number, optionsKey = '') => {
    setItems((prev) =>
      prev
        .map((p) =>
          itemMatch(p, productId, optionsKey)
            ? { ...p, quantity: Math.max(0, Math.round(quantity)) }
            : p,
        )
        .filter((p) => p.quantity > 0),
    )
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setAppliedPromo(null)
    setPromoCode('')
    setRedeemLoyalty(false)
  }, [])

  const applyPromo = useCallback(
    (promos: PromoCode[]) => {
      const code = promoCode.trim().toUpperCase()
      if (!code) return 'enterCode' as const
      const found = promos.find((p) => p.code.toUpperCase() === code)
      if (!found) return 'invalidCode' as const
      if (!isPromoCurrentlyValid(found)) return 'codeExpired' as const
      const subtotal = items.reduce((s, i) => s + i.price_cents * i.quantity, 0)
      if (subtotal < found.min_order_cents) {
        return 'codeMinOrder' as const
      }
      setAppliedPromo(found)
      return null
    },
    [promoCode, items],
  )

  const clearPromo = useCallback(() => {
    setAppliedPromo(null)
    setPromoCode('')
  }, [])

  const setCustomer = useCallback((patch: Partial<CustomerDetails>) => {
    setCustomerState((prev) => {
      const next = { ...prev, ...patch }
      if (patch.name !== undefined) saveCustomerName(patch.name)
      if (patch.phone !== undefined) {
        const normalized = normalizePhone(patch.phone)
        next.phone = normalized || patch.phone
        if (normalized) savePhone(normalized)
      }
      return next
    })
  }, [])

  const notifyLoyaltyChange = useCallback(() => {
    setLoyaltyTick((n) => n + 1)
  }, [])

  const getTotals = useCallback(
    (loyalty: LoyaltySettings): CartTotals => {
      void loyaltyTick
      const subtotalCents = items.reduce((s, i) => s + i.price_cents * i.quantity, 0)
      let promoDiscountCents = 0
      if (appliedPromo && isPromoCurrentlyValid(appliedPromo)) {
        promoDiscountCents =
          appliedPromo.discount_type === 'percent'
            ? applyPercentDiscount(subtotalCents, appliedPromo.discount_value)
            : Math.min(subtotalCents, appliedPromo.discount_value)
      }

      const balance = getBalance(customer.phone)
      let loyaltyDiscountCents = 0
      let loyaltyPointsToRedeem = 0
      const canRedeemLoyalty =
        loyalty.is_enabled && balance >= loyalty.min_redeem_points

      if (redeemLoyalty && canRedeemLoyalty) {
        const r = redeemDiscountCents(balance, loyalty)
        loyaltyPointsToRedeem = r.pointsUsed
        loyaltyDiscountCents = Math.min(
          clampNonNegative(subtotalCents - promoDiscountCents),
          r.discountCents,
        )
      }

      const discountCents = promoDiscountCents + loyaltyDiscountCents
      const totalCents = clampNonNegative(subtotalCents - discountCents)
      const loyaltyPointsToEarn = pointsFromOrder(totalCents, loyalty)

      return {
        subtotalCents,
        promoDiscountCents,
        loyaltyDiscountCents,
        discountCents,
        totalCents,
        loyaltyPointsToEarn,
        loyaltyPointsToRedeem,
        canRedeemLoyalty,
        balance,
      }
    },
    [items, appliedPromo, customer.phone, redeemLoyalty, loyaltyTick],
  )

  const finalizeOrder = useCallback(
    async (params: {
      loyalty: LoyaltySettings
      phone: string
      totalCents: number
      orderRef?: string
      customerName?: string
      onPromoUsed?: (promoId: string) => void
    }) => {
      const promo = appliedPromo
      await settleOrderLoyalty({
        phone: params.phone,
        totalCents: params.totalCents,
        settings: params.loyalty,
        redeem: redeemLoyalty,
        orderRef: params.orderRef,
        customerName: params.customerName || customer.name,
        appliedCode: promo?.code,
      })
      if (promo) {
        const ok = await markDiscountCodeUsed({
          promo,
          customerPhone: params.phone,
          orderRef: params.orderRef,
        })
        if (ok) params.onPromoUsed?.(promo.id)
      }
      setRedeemLoyalty(false)
      setAppliedPromo(null)
      setPromoCode('')
      notifyLoyaltyChange()
    },
    [appliedPromo, redeemLoyalty, customer.name, notifyLoyaltyChange],
  )

  const itemCount = useMemo(
    () => items.reduce((s, i) => s + i.quantity, 0),
    [items],
  )

  const value = useMemo(
    () => ({
      items,
      itemCount,
      addItem,
      removeItem,
      updateQty,
      clearCart,
      promoCode,
      setPromoCode,
      appliedPromo,
      applyPromo,
      clearPromo,
      redeemLoyalty,
      setRedeemLoyalty,
      customer,
      setCustomer,
      notifyLoyaltyChange,
      getTotals,
      finalizeOrder,
    }),
    [
      items,
      itemCount,
      addItem,
      removeItem,
      updateQty,
      clearCart,
      promoCode,
      appliedPromo,
      applyPromo,
      clearPromo,
      redeemLoyalty,
      customer,
      setCustomer,
      notifyLoyaltyChange,
      getTotals,
      finalizeOrder,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartState {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
