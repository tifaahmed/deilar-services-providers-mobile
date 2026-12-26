import { api, requestRaw } from '@/core/http'
import { qs } from '@/core/query'
import type { OrderDetail, OrderPrint, OrderSummary, Paginated } from '@/lib/types'

type ListParams = { q?: string; status?: string; page?: number; perPage?: number; hidden?: boolean; color?: string }
const S = (st: number) => `/api/merchant/v1/stores/${st}`

export const fetchOrders = (st: number, p: ListParams = {}) =>
  requestRaw<Paginated<OrderDetail>>(`${`${S(st)}/orders`}${qs({ q: p.q, status: p.status && p.status !== 'all' ? p.status : '', page: p.page, hidden: p.hidden, color: p.color })}`)
export const fetchOrder = (st: number, id: number) => api.get<OrderDetail>(`${S(st)}/orders/${id}`)
export function orderAction(st: number, id: number, action: 'accept' | 'reject' | 'prepare' | 'ship', body?: unknown) {
  return api.post<OrderDetail>(`${S(st)}/orders/${id}/${action}`, body)
}
export const requestCourier = (st: number, id: number) => api.post<OrderDetail>(`${S(st)}/orders/${id}/request-courier`)
export type OrderPatch = { delivery_status?: 'pending' | 'processing' | 'on-delivery' | 'completed'; payment_status?: 'pending' | 'accepted' | 'rejected' | 'canceled' }
export const setOrderStatus = (st: number, id: number, patch: OrderPatch) => api.patch<OrderDetail>(`${S(st)}/orders/${id}/status`, patch)
export const markOrder = (st: number, id: number, patch: { hidden?: boolean; color?: string | null }) => api.patch<OrderSummary>(`${S(st)}/orders/${id}/mark`, patch)
export async function fetchOrderPrint(st: number, id: number, format: 'a4' | 'receipt'): Promise<OrderPrint> {
  const { data } = await requestRaw<{ data: OrderPrint }>(`${`${S(st)}/orders/${id}`}/print?format=${format}`)
  return data
}

