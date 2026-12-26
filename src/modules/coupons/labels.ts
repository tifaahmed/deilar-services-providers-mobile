import type { Coupon, CouponForm } from '@/lib/types'

export const STATE: Record<Coupon['state'], { ar: string; en: string; tone: 'ok' | 'muted' | 'warn' | 'danger' }> = {
  running: { ar: 'شغال', en: 'Running', tone: 'ok' }, off: { ar: 'موقوف', en: 'Off', tone: 'muted' },
  scheduled: { ar: 'مجدول', en: 'Scheduled', tone: 'warn' }, expired: { ar: 'منتهي', en: 'Expired', tone: 'danger' },
}
export const discountText = (c: Pick<Coupon, 'discount_type' | 'value'>, ar: boolean) => (c.discount_type === 'percent' ? `${Number(c.value)}%` : `${Number(c.value)} ${ar ? 'ج.م' : 'EGP'}`)
export const scopeText = (c: Pick<Coupon, 'scope' | 'products'>, ar: boolean) => (c.scope === 'all' ? (ar ? 'كل منتجاتي' : 'All my products') : `${c.products.length} ${ar ? 'منتج مختار' : 'chosen products'}`)

export const EMPTY_COUPON: CouponForm = { code: '', title: '', is_active: true, discount_type: 'percent', value: '', max_discount: '', min_amount: '', starts_at: '', ends_at: '', usage_limit: '', per_user_limit: '', scope: 'all', product_ids: [] }
const dt = (v: string | null) => (v ? v.slice(0, 16).replace(' ', 'T') : '')
export const toForm = (c: Coupon): CouponForm => ({
  code: c.code, title: c.title ?? '', is_active: c.is_active, discount_type: c.discount_type, value: String(c.value), max_discount: c.max_discount == null ? '' : String(c.max_discount),
  min_amount: c.min_amount == null ? '' : String(c.min_amount), starts_at: dt(c.starts_at), ends_at: dt(c.ends_at), usage_limit: c.usage_limit == null ? '' : String(c.usage_limit),
  per_user_limit: c.per_user_limit == null ? '' : String(c.per_user_limit), scope: c.scope, product_ids: c.product_ids ?? c.products.map((p) => p.id),
})
/** Accepts "2026-12-31 23:59" or "2026-12-31T23:59" or just a date; returns the datetime-local form the server expects, or null if it is not a date. */
export function parseWhen(v: string): string | null {
  const m = v.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/)
  if (!m) return null
  const [, y, mo, d, h = '00', mi = '00'] = m
  if (Number(mo) < 1 || Number(mo) > 12 || Number(d) < 1 || Number(d) > 31 || Number(h) > 23 || Number(mi) > 59) return null
  return `${y}-${mo}-${d}T${h}:${mi}`
}
export const inDays = (n: number) => { const d = new Date(Date.now() + n * 864e5); const p = (x: number) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T23:59` }
