const CACHE_KEY = 'ramaq_ar_en_cache_v1'
const memory = new Map<string, string>()

const DICT: Record<string, string> = {
  الرمق: 'RAMAQ',
  رمق: 'RAMAQ',
  إكسسوارات: 'Accessories',
  إكسسوار: 'Accessory',
  منتجات: 'Products',
  منتج: 'Product',
  عروض: 'Offers',
  عرض: 'Offer',
  قلائد: 'Necklaces',
  قلادة: 'Necklace',
  خواتم: 'Rings',
  خاتم: 'Ring',
  أساور: 'Bracelets',
  سوار: 'Bracelet',
  أقراط: 'Earrings',
  قرط: 'Earring',
  ساعات: 'Watches',
  ساعة: 'Watch',
  حقائب: 'Bags',
  حقيبة: 'Bag',
  نظارات: 'Glasses',
  سلسلة: 'Chain',
  سلاسل: 'Chains',
  ذهب: 'Gold',
  فضة: 'Silver',
  ذهبي: 'Gold',
  فضي: 'Silver',
  لؤلؤ: 'Pearl',
  كريستال: 'Crystal',
  حجر: 'Stone',
  أحجار: 'Stones',
  جلد: 'Leather',
  حرير: 'Silk',
  أنيق: 'Elegant',
  أنيقة: 'Elegant',
  كلاسيكي: 'Classic',
  كلاسيكية: 'Classic',
  عصري: 'Modern',
  عصرية: 'Modern',
  فاخر: 'Luxury',
  فاخرة: 'Luxury',
  يومي: 'Everyday',
  يومية: 'Everyday',
  مناسبات: 'Occasions',
  مناسبة: 'Occasion',
  هدية: 'Gift',
  هدايا: 'Gifts',
  جديد: 'New',
  جديدة: 'New',
  مميز: 'Featured',
  مميزة: 'Featured',
  تشكيلة: 'Collection',
  مجموعة: 'Collection',
  مجموعات: 'Collections',
  توصيل: 'Delivery',
  شحن: 'Shipping',
  طلب: 'Order',
  الطلب: 'Order',
  خصم: 'Discount',
  نقاط: 'Points',
  ولاء: 'Loyalty',
  صيانة: 'Maintenance',
  متوقف: 'Unavailable',
  مؤقتًا: 'temporarily',
  مؤقتا: 'temporarily',
  مرحبًا: 'Welcome',
  مرحبا: 'Welcome',
  قصة: 'Story',
  قصّة: 'Story',
  العلامة: 'Brand',
  تفاصيل: 'Details',
  جودة: 'Quality',
  مختارة: 'Selected',
  مختارات: 'Picks',
  بعناية: 'Carefully',
  حضور: 'Presence',
  أناقة: 'Elegance',
  تواصل: 'Contact',
  واتساب: 'WhatsApp',
  فيسبوك: 'Facebook',
  تيك: 'TikTok',
  'تيك توك': 'TikTok',
  طرابلس: 'Tripoli',
  بنغازي: 'Benghazi',
  مصراتة: 'Misrata',
  الزاوية: 'Zawiya',
  غريان: 'Gharyan',
  سبها: 'Sebha',
  البيضاء: 'Al Bayda',
  درنة: 'Derna',
  سرت: 'Sirte',
  الخمس: 'Al Khums',
  زليتن: 'Zliten',
  نالوت: 'Nalut',
  غات: 'Ghat',
  أوباري: 'Ubari',
  'قيد المراجعة': 'Under review',
  'قيد التجهيز': 'Preparing',
  'قيد التوصيل': 'Out for delivery',
  'تم التوصيل': 'Delivered',
  'قطع تروي حكايتك': 'Pieces that tell your story',
  'قصّة الرمق': 'The RAMAQ story',
  'قصة الرمق': 'The RAMAQ story',
  'قصّة رمق': 'The RAMAQ story',
  'قصة رمق': 'The RAMAQ story',
}

function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text)
}

function normalizeKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}

function loadDiskCache(): void {
  if (memory.size > 0) return
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Record<string, string>
    Object.entries(parsed).forEach(([k, v]) => {
      if (k && v) memory.set(k, v)
    })
  } catch {
    /* ignore */
  }
}

function saveDiskCache(key: string, value: string): void {
  memory.set(key, value)
  try {
    const obj: Record<string, string> = {}
    memory.forEach((v, k) => {
      obj[k] = v
    })
    // Keep cache bounded
    const keys = Object.keys(obj)
    if (keys.length > 400) {
      keys.slice(0, keys.length - 400).forEach((k) => delete obj[k])
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj))
  } catch {
    /* ignore */
  }
}

function dictionaryTranslate(text: string): string | null {
  const key = normalizeKey(text)
  if (!key) return ''
  if (DICT[key]) return DICT[key]

  // Phrase-level replacements (longer keys first)
  const phrases = Object.keys(DICT).sort((a, b) => b.length - a.length)
  let out = key
  let hit = false
  for (const ar of phrases) {
    if (out.includes(ar)) {
      out = out.split(ar).join(DICT[ar])
      hit = true
    }
  }
  if (hit && !hasArabic(out)) return out.trim()

  // Word-by-word mapping
  const words = key.split(/\s+/)
  const mapped = words.map((w) => {
    const clean = w.replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '')
    if (DICT[w]) return DICT[w]
    if (DICT[clean]) return w.replace(clean, DICT[clean])
    return w
  })
  const joined = mapped.join(' ').trim()
  if (joined && !hasArabic(joined) && joined !== key) return joined
  return null
}

async function fetchMyMemory(text: string): Promise<string | null> {
  try {
    const endpoint = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=ar|en`
    const res = await fetch(endpoint, { cache: 'no-store' })
    if (!res.ok) return null
    const json = (await res.json()) as {
      responseData?: { translatedText?: string }
      responseStatus?: number
    }
    const translated = json.responseData?.translatedText?.trim()
    if (!translated || /MYMEMORY WARNING/i.test(translated)) return null
    if (translated.toLowerCase() === text.toLowerCase()) return null
    return translated
  } catch {
    return null
  }
}

/**
 * Translate Arabic admin content to English.
 * Uses local dictionary first, then cached/network MyMemory fallback.
 */
export async function translateArToEn(raw: string): Promise<string> {
  const text = normalizeKey(raw)
  if (!text) return ''
  if (!hasArabic(text)) return text

  loadDiskCache()
  const cached = memory.get(text)
  if (cached) return cached

  const fromDict = dictionaryTranslate(text)
  if (fromDict) {
    saveDiskCache(text, fromDict)
    return fromDict
  }

  const remote = await fetchMyMemory(text)
  if (remote) {
    saveDiskCache(text, remote)
    return remote
  }

  // Soft fallback: keep original rather than breaking UI
  return text
}

/** Sync-safe preview using dictionary/cache only (no network). */
export function translateArToEnSync(raw: string): string {
  const text = normalizeKey(raw)
  if (!text) return ''
  if (!hasArabic(text)) return text
  loadDiskCache()
  return memory.get(text) || dictionaryTranslate(text) || text
}

export function needsTranslation(ar?: string | null, en?: string | null): boolean {
  const a = (ar || '').trim()
  const e = (en || '').trim()
  if (!a) return false
  if (!e) return hasArabic(a)
  if (e === a) return hasArabic(a)
  return hasArabic(e)
}
