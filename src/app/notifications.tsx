import { View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchOverview } from '@/modules/overview/api'
import { formatDate } from '@/lib/utils'
import { Card, Empty, ErrorBox, Loading, Row, Screen, T } from '@/components/ui'

/** The backend has no notifications feed yet, so this lists what needs attention right now, from live store data. */
export default function Notifications() {
  const { t, tr, locale, chevron } = useI18n()
  const { currentStoreId } = useAuth()
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['overview', currentStoreId], queryFn: () => fetchOverview(currentStoreId as number), enabled: !!currentStoreId })
  const items = [
    ...(data?.recentOrders ?? []).filter((o) => o.status === 'pending').map((o) => ({ key: `o${o.id}`, icon: 'receipt' as const, title: tr(`طلب جديد ${o.code}`, `New order ${o.code}`), body: `${o.customerName}`, at: o.createdAt, go: `/orders/${o.id}` })),
    ...(data?.lowStockProducts ?? []).map((p) => ({ key: `p${p.id}`, icon: 'cube' as const, title: (p.stock ?? 0) <= 0 ? tr(`نفد المخزون: ${p.name}`, `Out of stock: ${p.name}`) : tr(`مخزون منخفض: ${p.name}`, `Low stock: ${p.name}`), body: `${t('currentStock')}: ${p.stock ?? 0}`, at: '', go: '/inventory' })),
  ]
  return (
    <Screen title={t('notifications')} subtitle={tr('اللي محتاج انتباهك دلوقتي', 'What needs your attention now')} back onRefresh={() => refetch()} refreshing={isRefetching}>
      {isLoading ? <Loading /> : isError ? <ErrorBox message={tr('مقدرناش نحمّل التنبيهات.', 'Could not load alerts.')} onRetry={() => refetch()} /> : items.length === 0 ? <Card><Empty text={t('emptyNotifications')} icon="notifications-off-outline" /></Card> : items.map((n) => (
        <Card key={n.key} onPress={() => router.push(n.go as never)}>
          <Row gap={12}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={n.icon} size={20} color={colors.brand} /></View>
            <View style={{ flex: 1 }}><T size={15} weight="700">{n.title}</T><T size={13} color={colors.muted}>{n.body}{n.at ? ` · ${formatDate(n.at, locale)}` : ''}</T></View>
            <Ionicons name={chevron} size={18} color={colors.muted} />
          </Row>
        </Card>
      ))}
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
