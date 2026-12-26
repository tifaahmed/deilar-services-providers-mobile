import { api } from '@/core/http'
import type { NotificationItem } from '@/lib/types'

export async function fetchNotifications(): Promise<NotificationItem[]> {
  try { return (await api.get<NotificationItem[]>('/api/merchant/v1/notifications')) ?? [] } catch { return [] }
}

