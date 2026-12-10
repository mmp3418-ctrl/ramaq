import type { PromoCode } from '../types'
import { normalizePhone } from './phone'
import { supabase } from './supabase'

export function isPromoCurrentlyValid(promo: PromoCode, now = new Date()): boolean {
  if (!promo.is_active || !promo.is_published || promo.is_used) return false
  if (!promo.code) return false
  if (promo.expires_at) {
    const exp = new Date(promo.expires_at)
    if (!Number.isNaN(exp.getTime()) && exp.getTime() <= now.getTime()) return false
  }
  return true
}

/** Mark a single-use discount as used so it cannot be reused. */
export async function markDiscountCodeUsed(params: {
  promo: PromoCode
  customerPhone: string
  orderRef?: string
}): Promise<boolean> {
  const { promo, customerPhone, orderRef } = params
  if (!supabase || (!promo.id && !promo.code)) return false
  const phone = normalizePhone(customerPhone)
  const usedAt = new Date().toISOString()
  const patch = {
    is_used: true,
    is_active: false,
    is_published: false,
    used_at: usedAt,
    used_by_phone: phone || '',
    used_in_order_ref: orderRef || '',
  }

  try {
    if (promo.id) {
      const { error } = await supabase.from('discount_codes').update(patch).eq('id', promo.id)
      if (!error) return true
    }
    const { error: byCodeErr } = await supabase
      .from('discount_codes')
      .update(patch)
      .eq('code', promo.code)
    return !byCodeErr
  } catch {
    return false
  }
}
