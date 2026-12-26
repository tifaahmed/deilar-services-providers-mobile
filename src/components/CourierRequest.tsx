import { View } from 'react-native'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { requestCourier } from '@/modules/orders/api'
import type { OrderSummary } from '@/lib/types'
import { Badge, Button, Notice, T } from '@/components/ui'

/**
 * «اطلب مندوب»: the store asks for a courier to collect ITS OWN parcel from its warehouse.
 * It books nothing by itself: the administration confirms the ABS shipment; the waybill then shows here.
 */
export function CourierRequest({ order, canRequest, onError }: { order: Pick<OrderSummary, 'id' | 'courierRequestedAt' | 'absAwb'>; canRequest: boolean; onError?: (m: string) => void }) {
  const { t, tr } = useI18n()
  const { currentStoreId, store, can } = useAuth()
  const qc = useQueryClient()
  const ask = useMutation({
    mutationFn: () => requestCourier(currentStoreId as number, order.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['order', currentStoreId, order.id] }); qc.invalidateQueries({ queryKey: ['orders', currentStoreId] }) },
    onError: (e) => onError?.((e as { message?: string })?.message || t('error')),
  })
  if (order.absAwb) return <View style={{ gap: 4 }}><Badge label={t('courierBooked')} tone="ok" /><T size={13} color={colors.muted}>{t('waybillNo')}: {order.absAwb}</T></View>
  if (order.courierRequestedAt) return <Notice tone="warn">{t('courierRequested')}</Notice>
  if (!canRequest || !can('orders.manage')) return null
  if (!store?.warehouse?.configured) return <T size={13} color={colors.muted}>{t('warehouseNotSet')}</T>
  return (
    <View style={{ gap: 8 }}>
      <T size={12.5} color={colors.muted}>{t('courierHint')}</T>
      <Button label={t('requestCourier')} icon="bus" variant="soft" loading={ask.isPending} onPress={() => ask.mutate()} />
    </View>
  )
}
