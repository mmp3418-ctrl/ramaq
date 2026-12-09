import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { applyPercentDiscount, clampNonNegative } from '../lib/money'
import {
  getBalance,
  getSavedPhone,
  pointsFromOrder,
  redeemDiscountCents,
  savePhone,
  setBalance,
  writeLedgerEntry,
} from '../lib/loyalty'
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
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  addItem: (item: CartItem) => void
  removeItem: (productId: string, optionsKey?: string) => void
  updateQty: (productId: string, quantity: number, optionsKey?: string) => void
  clearCart: () => void
  promoCode: string
  setPromoCode: (code: string) => void
  appliedPromo: PromoCode | null
  applyPromo: (promos: PromoCode[]) => 'enterCode' | 'invalidCode' | 'codeMinOrder' | null
  clearPromo: () => void
  redeemLoyalty: boolean
  setRedeemLoyalty: (v: boolean) => void
  customer: CustomerDetails
  setCustomer: (patch: Partial<CustomerDetails>) => void
  getTotals: (loyalty: LoyaltySettings) => CartTotals
  commitLoyaltyAfterOrder: (loyalty: LoyaltySettings, phone: string, totalCents: number) => void
  wishlist: string[]
  toggleWishlist: (productId: string) => void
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

function loadWishlist(): string[] {
  try {
    const raw = localStorage.getItem('ramaq_wishlist')
    if (!raw) return []
    const parsed = JSON.parse(raw) as string[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadCart())
  const [isOpen, setIsOpen] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null)
  const [redeemLoyalty, setRedeemLoyalty] = useState(false)
  const [wishlist, setWishlist] = useState<string[]>(() => loadWishlist())
  const [customer, setCustomerState] = useState<CustomerDetails>(() => ({
    name: '',
    phone: getSavedPhone(),
    address: '',
    notes: '',
  }))

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items))
    } catch {
      /* ignore */
    }
  }, [items])

  useEffect(() => {
    try {
      localStorage.setItem('ramaq_wishlist', JSON.stringify(wishlist))
    } catch {
      /* ignore */
    }
  }, [wishlist])

  const openCart = useCallback(() => setIsOpen(true), [])
  const closeCart = useCallback(() => setIsOpen(false), [])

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
    setIsOpen(true)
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
      const found = promos.find((p) => p.is_active && p.code.toUpperCase() === code)
      if (!found) return 'invalidCode' as const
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
      if (patch.phone !== undefined) savePhone(patch.phone)
      return next
    })
  }, [])

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    )
  }, [])

  const getTotals = useCallback(
    (loyalty: LoyaltySettings): CartTotals => {
      const subtotalCents = items.reduce((s, i) => s + i.price_cents * i.quantity, 0)
      let promoDiscountCents = 0
      if (appliedPromo) {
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
    [items, appliedPromo, customer.phone, redeemLoyalty],
  )

  const commitLoyaltyAfterOrder = useCallback(
    (loyalty: LoyaltySettings, phone: string, totalCents: number) => {
      if (!phone) return
      const balance = getBalance(phone)
      let redeemed = 0
      if (redeemLoyalty && loyalty.is_enabled && balance >= loyalty.min_redeem_points) {
        redeemed = redeemDiscountCents(balance, loyalty).pointsUsed
      }
      const earned = pointsFromOrder(totalCents, loyalty)
      const next = Math.max(0, balance - redeemed + earned)
      setBalance(phone, next)
      void writeLedgerEntry({
        phone,
        delta: earned - redeemed,
        balance: next,
        note: redeemed ? 'order_redeem_earn' : 'order_earn',
      })
      setRedeemLoyalty(false)
    },
    [redeemLoyalty],
  )

  const itemCount = useMemo(
    () => items.reduce((s, i) => s + i.quantity, 0),
    [items],
  )

  const value = useMemo(
    () => ({
      items,
      itemCount,
      isOpen,
      openCart,
      closeCart,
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
      getTotals,
      commitLoyaltyAfterOrder,
      wishlist,
      toggleWishlist,
    }),
    [
      items,
      itemCount,
      isOpen,
      openCart,
      closeCart,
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
      getTotals,
      commitLoyaltyAfterOrder,
      wishlist,
      toggleWishlist,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartState {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
