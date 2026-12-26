import { useEffect, useMemo, useState } from 'react'
import { Modal, Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchProducts, setProductStock } from '@/modules/products/api'
import type { ProductSummary } from '@/lib/types'
import { Badge, Button, Card, Check, Empty, ErrorBox, Input, Loading, Notice, Pills, Row, Screen, SearchBox, T, Thumb } from '@/components/ui'
import { KeyboardSheet } from '@/components/keyboard'

const LOW = 5

export default function Inventory() {
  const { t, tr } = useI18n()
  const { currentStoreId, can } = useAuth()
  const qc = useQueryClient()
  const [typed, setTyped] = useState('')
  const [q, setQ] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [editing, setEditing] = useState<ProductSummary | null>(null)
  const [value, setValue] = useState('')
  const [tracked, setTracked] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { const id = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(id) }, [typed])

  const list = useInfiniteQuery({
    queryKey: ['inventory', currentStoreId, q],
    queryFn: ({ pageParam }) => fetchProducts(currentStoreId as number, { q, page: pageParam, perPage: 50 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.currentPage < last.meta.lastPage ? last.meta.currentPage + 1 : undefined),
    enabled: !!currentStoreId,
  })
  const all = list.data?.pages.flatMap((p) => p.data) ?? []
  const items = useMemo(() => all.filter((p) => !lowOnly || (p.stock != null && p.stock <= LOW)), [all, lowOnly])

  const save = useMutation({
    mutationFn: () => setProductStock(currentStoreId as number, editing!.id, tracked ? Math.max(0, Math.floor(Number(value) || 0)) : null),
    onSuccess: () => { setEditing(null); setError(null); qc.invalidateQueries({ queryKey: ['inventory', currentStoreId] }); qc.invalidateQueries({ queryKey: ['products', currentStoreId] }); qc.invalidateQueries({ queryKey: ['overview', currentStoreId] }) },
    onError: (e) => setError((e as { message?: string }).message || t('error')),
  })
  const open = (p: ProductSummary) => { setEditing(p); setTracked(p.stock != null); setValue(p.stock != null ? String(p.stock) : '0'); setError(null) }
  const step = (d: number) => setValue(String(Math.max(0, (Number(value) || 0) + d)))

  return (
    <Screen title={t('inventory')} subtitle={t('lowStock')} back onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}>
      <SearchBox value={typed} onChangeText={setTyped} placeholder={t('searchProducts')} />
      <Pills scroll={false} value={lowOnly ? 'low' : 'all'} onChange={(v) => setLowOnly(v === 'low')} options={[{ value: 'all', label: t('all') }, { value: 'low', label: t('lowStockOnly') }]} />
      {list.isLoading ? <Loading /> : list.isError ? <ErrorBox message={tr('مقدرناش نحمّل المخزون.', 'Could not load the stock.')} onRetry={() => list.refetch()} /> : items.length === 0 ? <Card><Empty text={t('noData')} icon="cube-outline" /></Card> : (
        <>
          {items.map((p) => {
            const stock = p.stock
            const tone = stock == null ? 'muted' : stock <= 0 ? 'danger' : stock <= LOW ? 'warn' : 'ok'
            const word = stock == null ? tr('غير متتبّع', 'Not tracked') : stock <= 0 ? tr('نفد', 'Out of stock') : stock <= LOW ? tr('منخفض', 'Low') : tr('متوفر', 'OK')
            return (
              <Card key={p.id} onPress={() => (can('products.manage') ? open(p) : router.push(`/products/${p.id}`))} style={{ padding: 12 }}>
                <Row gap={12}>
                  <Thumb uri={p.image} size={54} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T size={15.5} weight="700" numberOfLines={2}>{p.name}</T>
                    <Row gap={6}><Badge label={word} tone={tone} />{stock != null ? <T size={15} weight="700">{stock}</T> : null}</Row>
                  </View>
                  <T size={13} weight="600" color={colors.brand}>{t('adjustStock')}</T>
                </Row>
              </Card>
            )
          })}
          {list.hasNextPage ? <Button variant="ghost" label={tr('عرض المزيد', 'Show more')} loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} /> : null}
        </>
      )}

      <Modal visible={!!editing} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <KeyboardSheet>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(32,26,20,.45)', justifyContent: 'flex-end' }} onPress={() => setEditing(null)}>
          <Pressable style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 }} onPress={() => undefined}>
            <T size={18} weight="700" numberOfLines={2}>{editing?.name}</T>
            <Check checked={tracked} label={tr('تتبّع الكمية', 'Track the quantity')} hint={tr('لو اتقفل المنتج مش هيتحسب له مخزون', 'When off, the product has no stock count')} onChange={setTracked} />
            {tracked ? (
              <View style={{ gap: 8 }}>
                <T size={14} weight="600">{t('newStock')}</T>
                <Row gap={10}>
                  <Button variant="ghost" icon="remove" label="" style={{ width: 56, paddingHorizontal: 0 }} onPress={() => step(-1)} />
                  <Input style={{ flex: 1, textAlign: 'center', fontSize: 22, fontWeight: '700' }} ltr keyboardType="number-pad" value={value} onChangeText={(v) => setValue(v.replace(/\D/g, ''))} testID="stock-input" />
                  <Button variant="ghost" icon="add" label="" style={{ width: 56, paddingHorizontal: 0 }} onPress={() => step(1)} />
                </Row>
                <Row gap={8}>{[5, 10, 50].map((n) => <Button key={n} small variant="soft" label={`+${n}`} style={{ flex: 1 }} onPress={() => step(n)} />)}</Row>
              </View>
            ) : null}
            {error ? <Notice tone="danger">{error}</Notice> : null}
            <Button label={t('save')} icon="checkmark" loading={save.isPending} onPress={() => save.mutate()} />
            <Button variant="ghost" label={tr('افتح المنتج', 'Open product')} onPress={() => { const id = editing?.id; setEditing(null); if (id) router.push(`/products/${id}`) }} />
          </Pressable>
        </Pressable>
        </KeyboardSheet>
      </Modal>
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
