import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { couponAction, fetchCoupons } from '@/modules/coupons/api'
import { STATE, discountText, scopeText } from '@/modules/coupons/labels'
import type { Coupon } from '@/lib/types'
import { Badge, Button, Card, Confirm, Empty, ErrorBox, IconButton, Loading, Notice, Pills, Row, Screen, SearchBox, T } from '@/components/ui'

export default function Coupons() {
  const { t, tr, ar } = useI18n()
  const { currentStoreId } = useAuth()
  const qc = useQueryClient()
  const [typed, setTyped] = useState('')
  const [q, setQ] = useState('')
  const [state, setState] = useState('')
  const [trash, setTrash] = useState(false)
  const [removing, setRemoving] = useState<Coupon | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { const id = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(id) }, [typed])

  const list = useInfiniteQuery({
    queryKey: ['coupons', currentStoreId, { trash, state, q }],
    queryFn: ({ pageParam }) => fetchCoupons(currentStoreId as number, { q, state, page: pageParam, trash }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.currentPage < last.meta.lastPage ? last.meta.currentPage + 1 : undefined),
    enabled: !!currentStoreId,
  })
  const items = list.data?.pages.flatMap((p) => p.data) ?? []
  const meta = list.data?.pages[0]?.meta
  const act = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'toggle' | 'delete' | 'restore' }) => couponAction(currentStoreId as number, id, action),
    onSuccess: () => { setRemoving(null); setError(null); qc.invalidateQueries({ queryKey: ['coupons', currentStoreId] }) },
    onError: (e) => { setRemoving(null); setError((e as { message?: string }).message || t('error')) },
  })

  return (
    <Screen title={t('coupons')} subtitle={tr('بتخصم من منتجاتك بس', 'They discount your products only')} back onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}
      action={<IconButton icon="add" tone="brand" label={tr('كوبون جديد', 'New coupon')} onPress={() => router.push('/coupons/edit/new')} />}>
      {meta && meta.enabled === false ? <Notice tone="warn">{tr('إدارة المنصة قافلة أكواد الخصم كلها حالياً، مفيش كود بيتقبل.', 'The platform has switched all promo codes off, none is accepted right now.')}</Notice> : null}
      <Pills scroll={false} value={trash ? 'trash' : 'live'} onChange={(v) => setTrash(v === 'trash')} options={[{ value: 'live', label: tr('الكوبونات', 'Coupons') }, { value: 'trash', label: tr('السلة', 'Trash') }]} />
      <SearchBox value={typed} onChangeText={setTyped} placeholder={tr('دوّر بالكود أو الاسم', 'Search by code or name')} />
      {!trash ? <Pills value={state} onChange={setState} options={[{ value: '', label: t('all') }, ...(['running', 'off', 'scheduled', 'expired'] as const).map((k) => ({ value: k, label: ar ? STATE[k].ar : STATE[k].en }))]} /> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {list.isLoading ? <Loading /> : list.isError ? <ErrorBox message={tr('مقدرناش نحمّل الكوبونات.', 'Could not load the coupons.')} onRetry={() => list.refetch()} /> : items.length === 0 ? <Card><Empty text={trash ? tr('السلة فاضية.', 'The trash is empty.') : tr('مفيش كوبونات لسه.', 'No coupons yet.')} icon="pricetag-outline" />{!trash ? <Button label={tr('كوبون جديد', 'New coupon')} icon="add" onPress={() => router.push('/coupons/edit/new')} /> : null}</Card> : (
        <>
          {items.map((c) => (
            <Card key={c.id} onPress={() => router.push(`/coupons/${c.id}`)} style={{ gap: 10 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T size={18} weight="800" color={colors.brand} style={{ flexShrink: 1 }}>{c.code}</T>
                <Badge label={ar ? STATE[c.state].ar : STATE[c.state].en} tone={STATE[c.state].tone} />
              </Row>
              {c.title ? <T size={14} color={colors.muted}>{c.title}</T> : null}
              <Row gap={8}>
                <Badge label={discountText(c, ar)} tone="brand" />
                <T size={13} color={colors.muted} style={{ flex: 1 }}>{scopeText(c, ar)}</T>
                {c.locked ? <Row gap={4}><Ionicons name="lock-closed" size={14} color={colors.danger} /><T size={12} color={colors.danger}>{tr('مقفول من الإدارة', 'Locked')}</T></Row> : null}
              </Row>
              <Row gap={8}>
                {trash ? <Button small variant="soft" icon="refresh" label={tr('استرجاع', 'Restore')} style={{ flex: 1 }} loading={act.isPending && act.variables?.id === c.id} onPress={() => act.mutate({ id: c.id, action: 'restore' })} /> : (
                  <>
                    {!c.locked ? <Button small variant="soft" icon="power" label={c.is_active ? tr('إيقاف', 'Switch off') : tr('تشغيل', 'Switch on')} style={{ flex: 1 }} loading={act.isPending && act.variables?.id === c.id} onPress={() => act.mutate({ id: c.id, action: 'toggle' })} /> : null}
                    {!c.locked ? <Button small variant="ghost" icon="create-outline" label={t('edit')} style={{ flex: 1 }} onPress={() => router.push(`/coupons/edit/${c.id}`)} /> : null}
                    {!c.locked ? <Pressable onPress={() => setRemoving(c)} hitSlop={8} accessibilityLabel={t('delete')} style={{ padding: 8 }}><Ionicons name="trash-outline" size={21} color={colors.danger} /></Pressable> : null}
                  </>
                )}
              </Row>
            </Card>
          ))}
          {list.hasNextPage ? <Button variant="ghost" label={tr('عرض المزيد', 'Show more')} loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} /> : null}
        </>
      )}
      <Confirm visible={!!removing} danger title={tr('نقل الكوبون للسلة', 'Move coupon to trash')} message={removing ? tr(`الكوبون ${removing.code} هيقف فوراً، وتقدر ترجّعه من السلة.`, `Coupon ${removing.code} stops right away; you can restore it from the trash.`) : ''}
        confirmLabel={t('delete')} loading={act.isPending} onClose={() => setRemoving(null)} onConfirm={() => removing && act.mutate({ id: removing.id, action: 'delete' })} />
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
