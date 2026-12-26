import { View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchCoupon } from '@/modules/coupons/api'
import { STATE, discountText, scopeText } from '@/modules/coupons/labels'
import { formatDate, formatMoney } from '@/lib/utils'
import { Badge, Button, Card, ErrorBox, Loading, Notice, Row, Screen, SectionTitle, T, Thumb, statusLabel, statusTone } from '@/components/ui'

export default function CouponView() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, tr, ar, lang, locale } = useI18n()
  const { currentStoreId } = useAuth()
  const { data: c, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['coupons', currentStoreId, Number(id)], queryFn: () => fetchCoupon(currentStoreId as number, Number(id)), enabled: !!currentStoreId })
  if (isLoading) return <Screen title={t('coupons')} back><Loading /></Screen>
  if (isError || !c) return <Screen title={t('coupons')} back><ErrorBox message={tr('الكوبون مش موجود.', 'Coupon not found.')} onRetry={() => refetch()} /></Screen>
  const rows: [string, string][] = [
    [tr('الخصم', 'Discount'), discountText(c, ar)], [tr('المنتجات', 'Products'), scopeText(c, ar)],
    ...(c.max_discount != null ? [[tr('أقصى خصم', 'Largest discount'), formatMoney(c.max_discount, 'EGP', locale)] as [string, string]] : []),
    ...(c.min_amount != null ? [[tr('أقل مبلغ', 'Smallest purchase'), formatMoney(c.min_amount, 'EGP', locale)] as [string, string]] : []),
    ...(c.starts_at ? [[tr('بيبدأ', 'Starts'), formatDate(c.starts_at, locale)] as [string, string]] : []),
    ...(c.ends_at ? [[tr('بينتهي', 'Ends'), formatDate(c.ends_at, locale)] as [string, string]] : []),
    ...(c.usage_limit != null ? [[tr('إجمالي الاستخدام', 'Total uses'), String(c.usage_limit)] as [string, string]] : []),
    ...(c.per_user_limit != null ? [[tr('لكل عميل', 'Per customer'), String(c.per_user_limit)] as [string, string]] : []),
    [tr('استُخدم', 'Used'), String(c.used ?? 0)], [tr('إجمالي الخصم', 'Discount given'), formatMoney(c.discountGiven ?? 0, 'EGP', locale)],
  ]
  return (
    <Screen title={c.code} subtitle={c.title ?? undefined} back onRefresh={() => refetch()} refreshing={isRefetching}>
      <Row gap={8}><Badge label={ar ? STATE[c.state].ar : STATE[c.state].en} tone={STATE[c.state].tone} />{c.trashed ? <Badge label={tr('في السلة', 'In trash')} tone="danger" /> : null}</Row>
      {c.locked ? <Notice tone="warn">{tr('إدارة المنصة وقفت الكوبون ده، تقدر تشوفه بس.', 'The platform administration stopped this coupon; you can only look at it.')}</Notice> : null}
      <Card style={{ gap: 12 }}>
        {rows.map(([k, v]) => <Row key={k} style={{ justifyContent: 'space-between' }}><T size={14} color={colors.muted}>{k}</T><T size={14} weight="700">{v}</T></Row>)}
      </Card>
      {c.scope === 'selected' && c.products.length ? (
        <Card style={{ gap: 10 }}>
          <SectionTitle title={tr('المنتجات المختارة', 'Chosen products')} />
          {c.products.map((p) => <Row key={p.id} gap={10}><Thumb uri={p.image} size={40} /><T size={14} style={{ flex: 1 }} numberOfLines={1}>{p.name}</T><T size={13} color={colors.muted}>{formatMoney(p.price, 'EGP', locale)}</T></Row>)}
        </Card>
      ) : null}
      {c.uses?.length ? (
        <Card style={{ gap: 10 }}>
          <SectionTitle title={tr('آخر استخدام', 'Recent uses')} />
          {c.uses.map((u) => (
            <Row key={u.id} style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}><T size={14} weight="600">{u.orderCode || '—'}</T><T size={12} color={colors.muted}>{u.createdAt ? formatDate(u.createdAt, locale) : ''}</T></View>
              <Badge label={statusLabel(u.status, lang)} tone={statusTone(u.status)} />
              <T size={13} weight="700">− {formatMoney(u.discount, 'EGP', locale)}</T>
            </Row>
          ))}
        </Card>
      ) : null}
      {!c.locked && !c.trashed ? <Button icon="create-outline" label={t('edit')} onPress={() => router.push(`/coupons/edit/${c.id}`)} /> : null}
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
