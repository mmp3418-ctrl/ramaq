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

/** Mark a single-use discount as used/expired so it cannot be reused. */
export async function markDiscountCodeUsed(params: {
  promo: PromoCode
  customerPhone: string
}): Promise<boolean> {
  const { promo, customerPhone } = params
  if (!supabase || !promo.id) return false
  const phone = normalizePhone(customerPhone)
  const usedAt = new Date().toISOString()
  try {
    const { error } = await supabase
      .from('discount_codes')
      .update({
        is_used: true,
        is_active: false,
        is_published: false,
        used_at: usedAt,
        used_by_phone: phone || null,
      })
      .eq('id', promo.id)

    if (error) {
      // Fallback by code if id match fails
      const { error: byCodeErr } = await supabase
        .from('discount_codes')
        .update({
          is_used: true,
          is_active: false,
          is_published: false,
          used_at: usedAt,
          used_by_phone: phone || null,
        })
        .eq('code', promo.code)
      return !byCodeErr
    }
    return true
  } catch {
    return false
  }
}
