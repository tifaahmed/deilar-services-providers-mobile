import { api, requestRaw } from '@/core/http'
import { qs } from '@/core/query'
import type { Coupon, CouponForm, CouponList, CouponProduct } from '@/lib/types'

const S = (st: number) => `/api/merchant/v1/stores/${st}`

export const fetchCoupons = (st: number, p: { q?: string; state?: string; page?: number; trash?: boolean } = {}) =>
  requestRaw<CouponList>(`${`${S(st)}/coupons`}${qs({ q: p.q, state: p.state, page: p.page, trash: p.trash })}`)
export const fetchCoupon = (st: number, id: number) => api.get<Coupon>(`${S(st)}/coupons/${id}`)
export const fetchCouponProducts = (st: number) => api.get<CouponProduct[]>(`${S(st)}/coupon-products`)
export function saveCoupon(st: number, form: CouponForm, id?: number) {
  const num = (v: string) => (v === '' ? null : Number(v))
  const body = { ...form, title: form.title || null, value: Number(form.value), max_discount: num(form.max_discount), min_amount: num(form.min_amount), starts_at: form.starts_at || null, ends_at: form.ends_at || null, usage_limit: num(form.usage_limit), per_user_limit: num(form.per_user_limit) }
  return id ? api.put<Coupon>(`${S(st)}/coupons/${id}`, body) : api.post<Coupon>(`${S(st)}/coupons`, body)
}
export async function couponAction(st: number, id: number, action: 'toggle' | 'delete' | 'restore') {
  if (action === 'delete') await api.del(`${S(st)}/coupons/${id}`)
  else await api.post(`${`${S(st)}/coupons/${id}`}/${action}`)
}
