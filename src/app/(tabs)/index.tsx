import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchOverview } from '@/modules/overview/api'
import { formatDate, formatMoney } from '@/lib/utils'
import { Badge, Button, Card, Empty, ErrorBox, IconButton, Loading, PickerSheet, Row, Screen, SectionTitle, StatTile, T, Thumb, statusLabel, statusTone } from '@/components/ui'

export default function Home() {
  const { tr, t, lang, locale, row, chevron } = useI18n()
  const { user, store, stores, currentStoreId, setCurrentStoreId, can } = useAuth()
  const [picking, setPicking] = useState(false)
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['overview', currentStoreId], queryFn: () => fetchOverview(currentStoreId as number), enabled: !!currentStoreId })
  const unread = (data?.orders?.new || 0) + (data?.lowStockProducts?.length || 0)

  const quick: { icon: keyof typeof Ionicons.glyphMap; label: string; go: string; show: boolean }[] = [
    { icon: 'add-circle', label: tr('منتج جديد', 'New product'), go: '/products/new', show: can('products.manage') },
    { icon: 'receipt', label: tr('الطلبات', 'Orders'), go: '/orders', show: true },
    { icon: 'cube', label: tr('المخزون', 'Stock'), go: '/inventory', show: true },
    { icon: 'bus', label: tr('الشحن', 'Shipping'), go: '/shipping', show: true },
    { icon: 'pricetag', label: tr('كوبون', 'Coupon'), go: '/coupons', show: can('coupons.manage') },
    { icon: 'people', label: tr('الفريق', 'Team'), go: '/team', show: can('staff.manage') },
  ]

  return (
    <Screen onRefresh={() => refetch()} refreshing={isRefetching}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable onPress={() => stores.length > 1 && setPicking(true)} style={{ flex: 1 }} accessibilityRole="button">
          <T size={13} color={colors.muted}>{tr('أهلاً', 'Hello')} {user?.name?.split(' ')[0]}</T>
          <Row gap={6}>
            <T size={22} weight="700" numberOfLines={1} style={{ flexShrink: 1 }}>{store?.name || t('store')}</T>
            {stores.length > 1 ? <Ionicons name="chevron-down" size={20} color={colors.brand} /> : null}
          </Row>
        </Pressable>
        <IconButton icon="notifications-outline" label={t('notifications')} badge={unread} onPress={() => router.push('/notifications')} />
      </Row>

      <Pressable onPress={() => router.push('/search')} accessibilityRole="search">
        <View pointerEvents="none">
          <Card style={{ paddingVertical: 14 }}>
            <Row><Ionicons name="search" size={19} color={colors.muted} /><T size={15} color="#a8a29e">{tr('دوّر على منتج أو طلب أو صفحة…', 'Search a product, order or page…')}</T></Row>
          </Card>
        </View>
      </Pressable>

      {isLoading ? <Loading /> : isError ? <ErrorBox message={tr('مقدرناش نحمّل البيانات.', 'Could not load the data.')} onRetry={() => refetch()} /> : data ? (
        <>
          <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 12 }}>
            <StatTile label={t('totalSales')} value={formatMoney(data.sales.total, data.sales.currency, locale)} icon="cash" tone="ok" />
            <StatTile label={t('newOrders')} value={data.orders.new} icon="bag-handle" tone="warn" onPress={() => router.push('/orders')} />
            <StatTile label={t('totalOrders')} value={data.orders.total} icon="receipt" tone="brand" onPress={() => router.push('/orders')} />
            <StatTile label={t('lowStock')} value={data.lowStockProducts.length} icon="cube" tone={data.lowStockProducts.length ? 'danger' : 'ok'} onPress={() => router.push('/inventory')} />
          </View>

          <Card style={{ gap: 12 }}>
            <T size={15} weight="700">{tr('حالة الطلبات', 'Order status')}</T>
            <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 8 }}>
              {([['pending', data.orders.pending], ['processing', data.orders.processing], ['shipped', data.orders.shipped], ['completed', data.orders.completed], ['cancelled', data.orders.cancelled]] as const).map(([k, n]) => (
                <View key={k} style={{ flexDirection: row, gap: 6, alignItems: 'center', backgroundColor: colors.stone, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}>
                  <T size={15} weight="700">{n}</T><T size={13} color={colors.muted}>{statusLabel(k, lang)}</T>
                </View>
              ))}
            </View>
          </Card>

          <SectionTitle title={tr('اختصارات', 'Shortcuts')} />
          <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 10 }}>
            {quick.filter((q) => q.show).map((q) => (
              <Pressable key={q.go} onPress={() => router.push(q.go as never)} accessibilityRole="button" style={{ width: '31%', flexGrow: 1 }}>
                <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 16 }}>
                  <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={q.icon} size={24} color={colors.brand} /></View>
                  <T size={13} weight="600" style={{ textAlign: 'center' }}>{q.label}</T>
                </Card>
              </Pressable>
            ))}
          </View>

          <SectionTitle title={t('recentOrders')} action={{ label: t('viewAll'), onPress: () => router.push('/orders') }} />
          {data.recentOrders.length === 0 ? <Card><Empty text={t('emptyOrders')} icon="receipt-outline" /></Card> : data.recentOrders.map((o) => (
            <Card key={o.id} onPress={() => router.push(`/orders/${o.id}`)} style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T size={16} weight="700" color={colors.brand}>{o.code}</T>
                <Badge label={statusLabel(o.status, lang)} tone={statusTone(o.status)} />
              </Row>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}><T size={15} weight="500" numberOfLines={1}>{o.customerName}</T><T size={12} color={colors.muted}>{formatDate(o.createdAt, locale)}</T></View>
                <Row gap={4}><T size={16} weight="700">{formatMoney(o.netTotal ?? o.total, data.sales.currency, locale)}</T><Ionicons name={chevron} size={16} color={colors.muted} /></Row>
              </Row>
            </Card>
          ))}

          {data.lowStockProducts.length ? (
            <>
              <SectionTitle title={t('lowStock')} action={{ label: t('viewAll'), onPress: () => router.push('/inventory') }} />
              {data.lowStockProducts.map((p) => (
                <Card key={p.id} onPress={() => router.push(`/inventory`)} style={{ flexDirection: row, alignItems: 'center', gap: 12 }}>
                  <Thumb uri={p.image} size={46} />
                  <View style={{ flex: 1 }}><T size={15} weight="600" numberOfLines={1}>{p.name}</T>{p.sku ? <T size={12} color={colors.muted}>{p.sku}</T> : null}</View>
                  <Badge label={String(p.stock ?? 0)} tone={(p.stock ?? 0) <= 0 ? 'danger' : 'warn'} />
                </Card>
              ))}
            </>
          ) : null}
        </>
      ) : null}

      <PickerSheet visible={picking} title={tr('اختار المتجر', 'Choose a store')} value={currentStoreId} options={stores.map((s) => ({ value: s.id, label: s.name }))} onPick={(id) => setCurrentStoreId(id)} onClose={() => setPicking(false)} />
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
