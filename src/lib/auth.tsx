import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { MerchantStore, MerchantUser } from './types'
import { setUnauthorizedHandler, TOKEN_KEY } from '@/core/http'
import { fetchMe, loginRequest, logoutRequest } from '@/modules/auth/api'
import { storage } from './storage'

const STORE_KEY = 'merchant_current_store'

type AuthCtx = {
  user: MerchantUser | null
  stores: MerchantStore[]
  store: MerchantStore | undefined
  currentStoreId: number | null
  loading: boolean
  login: (login: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setCurrentStoreId: (id: number) => void
  /** Does the signed-in person hold this permission in the current store? (The server decides for real; this only hides buttons.) */
  can: (perm: string) => boolean
}
const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<MerchantUser | null>(null)
  const [stores, setStores] = useState<MerchantStore[]>([])
  const [currentStoreId, setStoreIdState] = useState<number | null>(null)

  const pickStore = useCallback(async (list: MerchantStore[]) => {
    const saved = Number((await storage.get(STORE_KEY)) || '')
    const id = list.find((s) => s.id === saved)?.id ?? list[0]?.id ?? null
    setStoreIdState(id)
    if (id) void storage.set(STORE_KEY, String(id))
  }, [])

  const clear = useCallback(async () => {
    await storage.remove(TOKEN_KEY); await storage.remove(STORE_KEY)
    setUser(null); setStores([]); setStoreIdState(null); qc.clear()
  }, [qc])

  useEffect(() => {
    setUnauthorizedHandler(() => { void clear() })
    let cancelled = false
    ;(async () => {
      try {
        if (await storage.get(TOKEN_KEY)) {
          const me = await fetchMe()
          if (!cancelled) { setUser(me.user); setStores(me.stores || []); await pickStore(me.stores || []) }
        }
      } catch (e) {
        // A bad token is dropped by the 401 handler; a network failure keeps the token so the person can retry.
        if (!cancelled && (e as { status?: number }).status === 401) await clear()
      } finally { if (!cancelled) setLoading(false) }
    })()
    return () => { cancelled = true; setUnauthorizedHandler(null) }
  }, [clear, pickStore])

  const login = useCallback(async (loginName: string, password: string) => {
    const res = await loginRequest(loginName, password)
    if (res.token) await storage.set(TOKEN_KEY, res.token)
    qc.clear()
    setUser(res.user); setStores(res.stores || []); await pickStore(res.stores || [])
  }, [pickStore, qc])

  const logout = useCallback(async () => {
    try { await logoutRequest() } catch { /* the token is dropped locally anyway */ }
    await clear()
  }, [clear])

  const setCurrentStoreId = useCallback((id: number) => { setStoreIdState(id); void storage.set(STORE_KEY, String(id)); qc.removeQueries() }, [qc])

  const value = useMemo<AuthCtx>(() => {
    const store = stores.find((s) => s.id === currentStoreId) ?? stores[0]
    return { user, stores, store, currentStoreId, loading, login, logout, setCurrentStoreId, can: (p) => !store?.permissions || store.permissions.includes(p) }
  }, [user, stores, currentStoreId, loading, login, logout, setCurrentStoreId])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export function useAuth() { const v = useContext(Ctx); if (!v) throw new Error('useAuth outside provider'); return v }
