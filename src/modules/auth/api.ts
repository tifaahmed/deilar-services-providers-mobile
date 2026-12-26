import { api } from '@/core/http'
import type { MerchantStore, MerchantUser } from '@/lib/types'

export type Session = { token?: string; user: MerchantUser; stores?: MerchantStore[] }
export const loginRequest = (login: string, password: string) => api.post<Session>('/api/merchant/v1/auth/login', { login: login.trim(), password, device_name: 'merchant-mobile' })
export const fetchMe = () => api.get<{ user: MerchantUser; stores: MerchantStore[] }>('/api/merchant/v1/auth/me')
export const logoutRequest = () => api.post('/api/merchant/v1/auth/logout')
