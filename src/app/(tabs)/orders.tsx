import { useEffect, useState } from 'react'
import { Modal, Pressable, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors, ROW_COLORS, rowColorKey, type RowColor } from '@/lib/theme'
import { fetchOrders, markOrder } from '@/modules/orders/api'
import { formatDate, formatMoney } from '@/lib/utils'
import type { OrderDetail } from '@/lib/types'
import { Badge, Button, Card, Empty, ErrorBox, IconButton, Loading, Pills, Row, Screen, SearchBox, T, statusLabel, statusTone } from '@/components/ui'

export default function Orders() {
  const { t, tr, lang, locale, row, chevron } = useI18n()
  const { currentStoreId } = useAuth()
  const qc = useQueryClient()
  const params = useLocalSearchParams<{ status?: string }>()
  const [q, setQ] = useState('')
  const [typed, setTyped] = useState('')
  const [status, setStatus] = useState(params.status || 'all')
  const [hidden, setHidden] = useState(false)
  const [color, setColor] = useState('')
  const [marking, setMarking] = useState<OrderDetail | null>(null)
  const [more, setMore] = useState(false)
  useEffect(() => { const id = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(id) }, [typed])

  const list = useInfiniteQuery({
    queryKey: ['orders', currentStoreId, q, status, hidden, color],
    queryFn: ({ pageParam }) => fetchOrders(currentStoreId as number, { q, status, hidden, color, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.currentPage < last.meta.lastPage ? last.meta.currentPage + 1 : undefined),
    enabled: !!currentStoreId,
  })
  const items = list.data?.pages.flatMap((p) => p.data) ?? []
  const total = list.data?.pages[0]?.meta.total ?? items.length

  const mark = useMutation({
    mutationFn: (p: { id: number; hidden?: boolean; color?: string | null }) => markOrder(currentStoreId as number, p.id, { hidden: p.hidden, color: p.color }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orders', currentStoreId] }); setMarking(null) },
  })

  return (
    <Screen title={t('orders')} subtitle={`${total} ${tr('طلب', 'orders')}`} onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}>
      <SearchBox value={typed} onChangeText={setTyped} placeholder={t('searchOrders')} />
      <Pills value={status} onChange={setStatus} options={[{ value: 'all', label: t('all') }, { value: 'pending', label: statusLabel('pending', lang) }, { value: 'success', label: statusLabel('success', lang) }, { value: 'failed', label: statusLabel('failed', lang) }]} />
      <Pressable onPress={() => setMore(!more)} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
        <Row gap={6}><Ionicons name="options-outline" size={18} color={colors.brand} /><T size={14} weight="600" color={colors.brand}>{t('filters')}{hidden || color ? ' •' : ''}</T><Ionicons name={more ? 'chevron-up' : 'chevron-down'} size={16} color={colors.brand} /></Row>
      </Pressable>
      {more ? <Pills scroll={false} value={hidden ? 'h' : 'v'} onChange={(v) => setHidden(v === 'h')} options={[{ value: 'v', label: t('visibleOrders') }, { value: 'h', label: t('hiddenOrders') }]} /> : null}
      {more ? <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Pressable onPress={() => setColor('')} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: color === '' ? colors.brand : colors.line, backgroundColor: '#fff' }}><T size={13} weight={color === '' ? '700' : '500'}>{t('allColors')}</T></Pressable>
        {(Object.keys(ROW_COLORS) as RowColor[]).map((c) => (
          <Pressable key={c} onPress={() => setColor(color === c ? '' : c)} accessibilityLabel={t(rowColorKey(c))} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: ROW_COLORS[c], borderWidth: color === c ? 3 : 1, borderColor: color === c ? colors.brand : 'rgba(0,0,0,.12)' }} />
        ))}
      </View> : null}

      {list.isLoading ? <Loading /> : list.isError ? <ErrorBox message={tr('مقدرناش نحمّل الطلبات.', 'Could not load the orders.')} onRetry={() => list.refetch()} /> : items.length === 0 ? <Card><Empty text={t('emptyOrders')} icon="receipt-outline" /></Card> : (
        <>
          {items.map((o) => (
            <Card key={o.id} onPress={() => router.push(`/orders/${o.id}`)} style={[{ gap: 10 }, o.color && o.color in ROW_COLORS ? { backgroundColor: ROW_COLORS[o.color as RowColor] } : null]}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <T size={17} weight="700" color={colors.brand}>{o.code}</T>
                  {o.sharedWithOthers ? <Badge label={tr('مقسوم على متاجر', 'Split order')} tone="brand" /> : null}
                </View>
                <T size={17} weight="700">{formatMoney(o.netTotal ?? o.total, 'EGP', locale)}</T>
              </Row>
              <View>
                <T size={15} weight="500">{o.customerName}</T>
                {o.customerPhone ? <T size={13} color={colors.muted}>{o.customerPhone}</T> : null}
                {o.couponDiscount ? <T size={12} color={colors.muted}>{tr('بعد كوبون', 'After coupon')} {o.couponCode}</T> : null}
              </View>
              <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 6 }}>
                <Badge label={statusLabel(o.status, lang)} tone={statusTone(o.status)} />
                <Badge label={`${tr('دفع', 'Pay')}: ${statusLabel(o.paymentStatus, lang)}`} tone={statusTone(o.paymentStatus)} />
                <Badge label={`${tr('توصيل', 'Delivery')}: ${statusLabel(o.deliveryStatus, lang)}`} tone={statusTone(o.deliveryStatus)} />
              </View>
              <Row style={{ justifyContent: 'space-between' }}>
                <T size={12} color={colors.muted}>{formatDate(o.createdAt, locale)}</T>
                <Row gap={8}>
                  <IconButton icon="color-palette-outline" label={t('rowColor')} onPress={() => setMarking(o)} />
                  <Ionicons name={chevron} size={18} color={colors.muted} />
                </Row>
              </Row>
            </Card>
          ))}
          {list.hasNextPage ? <Button variant="ghost" label={tr('عرض المزيد', 'Show more')} loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} /> : null}
        </>
      )}

      <Modal visible={!!marking} transparent animationType="slide" onRequestClose={() => setMarking(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(32,26,20,.45)', justifyContent: 'flex-end' }} onPress={() => setMarking(null)}>
          <Pressable style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 }} onPress={() => undefined}>
            <T size={18} weight="700">{marking?.code}</T>
            <T size={13} color={colors.muted}>{t('rowColor')}</T>
            <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 12 }}>
              <Pressable onPress={() => marking && mark.mutate({ id: marking.id, color: null })} style={{ paddingHorizontal: 14, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}><T size={13}>{t('noColor')}</T></Pressable>
              {(Object.keys(ROW_COLORS) as RowColor[]).map((c) => (
                <Pressable key={c} onPress={() => marking && mark.mutate({ id: marking.id, color: marking.color === c ? null : c })} accessibilityLabel={t(rowColorKey(c))}
                  style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: ROW_COLORS[c], borderWidth: marking?.color === c ? 3 : 1, borderColor: marking?.color === c ? colors.brand : 'rgba(0,0,0,.12)' }} />
              ))}
            </View>
            <Button variant="ghost" icon={marking?.hidden ? 'eye-outline' : 'eye-off-outline'} label={marking?.hidden ? t('unhideOrder') : t('hideOrder')} loading={mark.isPending} onPress={() => marking && mark.mutate({ id: marking.id, hidden: !marking.hidden })} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
