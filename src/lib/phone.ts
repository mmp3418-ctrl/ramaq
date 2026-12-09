/** Normalize Libyan / regional phone numbers for loyalty lookup. */
export function normalizePhone(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('218') && digits.length >= 12) {
    return `0${digits.slice(3)}`
  }
  if (digits.startsWith('00218')) {
    return `0${digits.slice(5)}`
  }
  if (digits.length === 9 && digits.startsWith('9')) {
    return `0${digits}`
  }
  return digits
}

export function isValidPhone(raw: string): boolean {
  const n = normalizePhone(raw)
  return /^09\d{8}$/.test(n) || /^0\d{9}$/.test(n)
}

export function toWhatsAppDigits(raw: string): string {
  const n = normalizePhone(raw)
  if (n.startsWith('0')) return `218${n.slice(1)}`
  if (n.startsWith('218')) return n
  return n
}
