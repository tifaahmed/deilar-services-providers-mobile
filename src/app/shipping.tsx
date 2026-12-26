import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchOrders, orderAction } from '@/modules/orders/api'
import { formatDate } from '@/lib/utils'
import { Badge, Button, Card, Empty, ErrorBox, Field, Input, Loading, Notice, Row, Screen, T, statusLabel, statusTone } from '@/components/ui'
import { CourierRequest } from '@/components/CourierRequest'

export default function Shipping() {
  const { t, tr, lang, locale } = useI18n()
  const { currentStoreId, can } = useAuth()
  const qc = useQueryClient()
  const [draft, setDraft] = useState<Record<number, { carrier: string; tracking: string }>>({})
  const [error, setError] = useState<string | null>(null)
  const list = useInfiniteQuery({
    queryKey: ['orders', currentStoreId, 'shipping'],
    queryFn: ({ pageParam }) => fetchOrders(currentStoreId as number, { status: 'success', page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.currentPage < last.meta.lastPage ? last.meta.currentPage + 1 : undefined),
    enabled: !!currentStoreId,
  })
  // Only parts this store accepted and has not yet handed over (pending/processing), plus what is on its way.
  const ready = (list.data?.pages.flatMap((p) => p.data) ?? []).filter((o) => o.status === 'success' && ['pending', 'processing', 'on-delivery'].includes(o.deliveryStatus))
  const setField = (id: number, key: 'carrier' | 'tracking', v: string) => setDraft((d) => ({ ...d, [id]: { carrier: d[id]?.carrier ?? 'Bosta', tracking: d[id]?.tracking ?? '', [key]: v } }))
  const ship = useMutation({
    mutationFn: ({ id, carrier, tracking }: { id: number; carrier: string; tracking: string }) => orderAction(currentStoreId as number, id, 'ship', { carrier, tracking_number: tracking }),
    onSuccess: () => { setError(null); qc.invalidateQueries({ queryKey: ['orders', currentStoreId] }); qc.invalidateQueries({ queryKey: ['overview', currentStoreId] }) },
    onError: (e) => setError((e as { message?: string }).message || t('error')),
  })

  return (
    <Screen title={t('shipping')} subtitle={`${ready.length} ${tr('طلب جاهز/في الطريق', 'ready / on the way')}`} back onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {list.isLoading ? <Loading /> : list.isError ? <ErrorBox message={tr('مقدرناش نحمّل الشحنات.', 'Could not load shipments.')} onRetry={() => list.refetch()} /> : ready.length === 0 ? <Card><Empty text={t('noData')} icon="bus-outline" /></Card> : ready.map((o) => (
        <Card key={o.id} style={{ gap: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Pressable onPress={() => router.push(`/orders/${o.id}`)} hitSlop={8}><T size={17} weight="700" color={colors.brand}>{o.code}</T></Pressable>
            <Badge label={statusLabel(o.deliveryStatus, lang)} tone={statusTone(o.deliveryStatus)} />
          </Row>
          <View><T size={15} weight="500">{o.customerName}</T><T size={12} color={colors.muted}>{formatDate(o.createdAt, locale)}</T></View>
          <CourierRequest order={o} canRequest={o.deliveryStatus === 'pending' || o.deliveryStatus === 'processing'} onError={setError} />
          {o.deliveryStatus !== 'on-delivery' && can('orders.manage') ? (
            <View style={{ gap: 10 }}>
              <Field label={t('carrier')}><Input value={draft[o.id]?.carrier ?? 'Bosta'} onChangeText={(v) => setField(o.id, 'carrier', v)} /></Field>
              <Field label={t('trackingNumber')}><Input ltr autoCapitalize="characters" placeholder="TRK-..." value={draft[o.id]?.tracking ?? ''} onChangeText={(v) => setField(o.id, 'tracking', v)} /></Field>
              <Button icon="send" label={t('ship')} disabled={!draft[o.id]?.tracking} loading={ship.isPending && ship.variables?.id === o.id} onPress={() => ship.mutate({ id: o.id, carrier: draft[o.id]?.carrier || 'Bosta', tracking: draft[o.id]!.tracking })} />
            </View>
          ) : o.trackingNumber ? <T size={13} color={colors.muted}>{o.courier} {o.trackingNumber}</T> : null}
        </Card>
      ))}
      {list.hasNextPage ? <Button variant="ghost" label={tr('عرض المزيد', 'Show more')} loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} /> : null}
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
