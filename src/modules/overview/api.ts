import { api, requestRaw } from '@/core/http'
import type { DashboardOverview } from '@/lib/types'

const S = (st: number) => `/api/merchant/v1/stores/${st}`

export const fetchOverview = (st: number) => api.get<DashboardOverview>(`${S(st)}/overview`)

