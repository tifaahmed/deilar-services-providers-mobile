import { api, requestRaw } from '@/core/http'
import type { TeamData, TeamForm, TeamMember } from '@/lib/types'

const S = (st: number) => `/api/merchant/v1/stores/${st}`

export const fetchTeam = (st: number) => api.get<TeamData>(`${S(st)}/staff`)
export async function saveTeamMember(st: number, form: TeamForm, userId?: number): Promise<TeamMember[]> {
  const body = userId
    ? { role: form.role, status: form.status, permissions: form.permissions }
    : { email: form.email, name: form.name || undefined, phone: form.phone || undefined, password: form.password || undefined, role: form.role, permissions: form.permissions }
  const res = userId ? await api.put<{ members: TeamMember[] }>(`${S(st)}/staff/${userId}`, body) : await api.post<{ members: TeamMember[] }>(`${S(st)}/staff`, body)
  return res.members
}
export const removeTeamMember = async (st: number, userId: number) => { await api.del(`${S(st)}/staff/${userId}`) }

