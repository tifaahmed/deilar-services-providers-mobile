import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { deleteProduct, fetchProducts } from '@/modules/products/api'
import { formatMoney } from '@/lib/utils'
import type { ProductSummary } from '@/lib/types'
import { Badge, Button, Card, Confirm, Empty, ErrorBox, IconButton, Loading, Notice, Pills, Row, Screen, SearchBox, T, Thumb, statusLabel, statusTone } from '@/components/ui'

export default function Products() {
  const { t, tr, lang, locale } = useI18n()
  const { currentStoreId, can } = useAuth()
  const qc = useQueryClient()
  const [typed, setTyped] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [removing, setRemoving] = useState<ProductSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { const id = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(id) }, [typed])

  const list = useInfiniteQuery({
    queryKey: ['products', currentStoreId, q, status],
    queryFn: ({ pageParam }) => fetchProducts(currentStoreId as number, { q, status, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.currentPage < last.meta.lastPage ? last.meta.currentPage + 1 : undefined),
    enabled: !!currentStoreId,
  })
  const items = list.data?.pages.flatMap((p) => p.data) ?? []
  const total = list.data?.pages[0]?.meta.total ?? items.length
  const del = useMutation({
    mutationFn: (p: ProductSummary) => deleteProduct(currentStoreId as number, p.id),
    onSuccess: () => { setRemoving(null); setError(null); qc.invalidateQueries({ queryKey: ['products', currentStoreId] }); qc.invalidateQueries({ queryKey: ['overview', currentStoreId] }) },
    onError: (e) => { setRemoving(null); setError((e as { message?: string }).message || t('error')) },
  })

  return (
    <Screen title={t('products')} subtitle={`${total} ${tr('منتج', 'products')}`} onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}
      action={can('products.manage') ? <IconButton icon="add" tone="brand" label={t('addProduct')} onPress={() => router.push('/products/new')} /> : undefined}>
      <SearchBox value={typed} onChangeText={setTyped} placeholder={t('searchProducts')} />
      <Pills value={status} onChange={setStatus} options={[{ value: 'all', label: t('all') }, { value: 'active', label: statusLabel('active', lang) }, { value: 'inactive', label: statusLabel('inactive', lang) }, { value: 'draft', label: statusLabel('draft', lang) }]} />
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {list.isLoading ? <Loading /> : list.isError ? <ErrorBox message={tr('مقدرناش نحمّل المنتجات.', 'Could not load the products.')} onRetry={() => list.refetch()} /> : items.length === 0 ? (
        <Card><Empty text={t('emptyProducts')} icon="cube-outline" />{can('products.manage') ? <Button label={t('addProduct')} icon="add" onPress={() => router.push('/products/new')} /> : null}</Card>
      ) : (
        <>
          {items.map((p) => (
            <Card key={p.id} onPress={() => router.push(`/products/${p.id}`)} style={{ flexDirection: 'row', gap: 0, padding: 12 }}>
              <Row gap={12} style={{ flex: 1 }}>
                <Thumb uri={p.image} size={62} />
                <View style={{ flex: 1, gap: 4 }}>
                  <T size={16} weight="700" numberOfLines={2}>{p.name}</T>
                  <T size={15} weight="700" color={colors.brand}>{formatMoney(p.price, 'EGP', locale)}</T>
                  <Row gap={6}>
                    <Badge label={statusLabel(p.status, lang)} tone={statusTone(p.status)} />
                    {p.stock != null ? <Badge label={`${t('stock')}: ${p.stock}`} tone={p.stock <= 0 ? 'danger' : p.stock <= 5 ? 'warn' : 'muted'} /> : null}
                  </Row>
                </View>
                {can('products.manage') ? <IconButton icon="trash-outline" tone="danger" label={t('delete')} onPress={() => setRemoving(p)} /> : null}
              </Row>
            </Card>
          ))}
          {list.hasNextPage ? <Button variant="ghost" label={tr('عرض المزيد', 'Show more')} loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} /> : null}
        </>
      )}
      <Confirm visible={!!removing} danger title={tr('حذف المنتج', 'Delete product')} message={removing ? tr(`هتحذف «${removing.name}». مش هيظهر للعملاء تاني.`, `You are about to delete “${removing.name}”. Customers will no longer see it.`) : ''}
        confirmLabel={t('delete')} loading={del.isPending} onClose={() => setRemoving(null)} onConfirm={() => removing && del.mutate(removing)} />
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
