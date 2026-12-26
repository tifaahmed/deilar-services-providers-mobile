import { storage } from '@/lib/storage'

export const API_BASE = (process.env.EXPO_PUBLIC_API_BASE_URL || (__DEV__ ? 'http://127.0.0.1:8000' : 'https://card.deilar.com')).replace(/\/$/, '')
export const SITE_BASE = (process.env.EXPO_PUBLIC_SITE_URL || '').replace(/\/$/, '')
export const TOKEN_KEY = 'merchant_token'

export type ApiError = { message: string; status?: number; errors?: Record<string, string[]> }

let onUnauthorized: (() => void) | null = null
/** The auth layer registers a callback that logs the person out when the server says the token is no longer valid. */
export function setUnauthorizedHandler(fn: (() => void) | null) { onUnauthorized = fn }

async function send(path: string, init: RequestInit & { raw?: boolean } = {}): Promise<unknown> {
  const token = await storage.get(TOKEN_KEY)
  const headers: Record<string, string> = { Accept: 'application/json', ...(init.headers as Record<string, string> | undefined) }
  const isForm = typeof FormData !== 'undefined' && init.body instanceof FormData
  if (init.body && !isForm && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch {
    throw { message: 'NETWORK', status: 0 } as ApiError
  }
  const isJson = res.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await res.json().catch(() => null) : null
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.()
    throw { message: data?.message || `HTTP ${res.status}`, status: res.status, errors: data?.errors } as ApiError
  }
  return data
}

/** Same as the portal's client: unwraps `{ data }` when the server wraps the answer. */
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const data = (await send(path, init)) as { data?: T } | null
  return ((data && 'data' in (data as object) ? data.data : data) ?? null) as T
}

export const requestRaw = <T,>(path: string, init: RequestInit = {}) => send(path, init) as Promise<T>

const body = (b: unknown) => (typeof FormData !== 'undefined' && b instanceof FormData ? b : JSON.stringify(b ?? {}))
export const api = {
  get: <T,>(path: string) => request<T>(path),
  post: <T,>(path: string, b?: unknown) => request<T>(path, { method: 'POST', body: body(b) }),
  put: <T,>(path: string, b?: unknown) => request<T>(path, { method: 'PUT', body: body(b) }),
  patch: <T,>(path: string, b?: unknown) => request<T>(path, { method: 'PATCH', body: body(b) }),
  del: <T,>(path: string) => request<T>(path, { method: 'DELETE' }),
}

