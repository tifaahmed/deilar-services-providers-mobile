import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchOrders } from '@/modules/orders/api'
import { fetchProducts } from '@/modules/products/api'
import { formatMoney } from '@/lib/utils'
import { Card, Empty, Loading, Row, Screen, SearchBox, SectionTitle, T, Thumb } from '@/components/ui'

type Place = { label: string; hint: string; go: string; words: string; show: boolean; icon: keyof typeof Ionicons.glyphMap }
// Words people really type, in both languages, so a sentence like «عايز اضيف منتج» finds the right page.
const FILLER = /\b(i want to|show me|open|go to|take me to|عايز|عاوز|افتح|وديني|روح|ورّيني|ورني|ل|الى|إلى)\b/g

export default function Search() {
  const { t, tr, locale, chevron } = useI18n()
  const { currentStoreId, can } = useAuth()
  const [typed, setTyped] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => { const id = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(id) }, [typed])

  const places: Place[] = useMemo(() => ([
    { label: t('dashboard'), hint: tr('نظرة عامة وإحصائيات', 'Overview and stats'), go: '/', words: 'home dashboard الرئيسية نظرة احصائيات', show: true, icon: 'home' },
    { label: t('orders'), hint: tr('طلبات المتجر', 'Store orders'), go: '/orders', words: 'orders order طلبات طلب', show: true, icon: 'receipt' },
    { label: t('products'), hint: tr('إدارة المنتجات', 'Manage products'), go: '/products', words: 'products product منتجات منتج', show: true, icon: 'cube' },
    { label: t('addProduct'), hint: tr('إنشاء منتج جديد', 'Create a product'), go: '/products/new', words: 'new add create اضافة اضيف جديد منتج', show: can('products.manage'), icon: 'add-circle' },
    { label: t('inventory'), hint: tr('المخزون والتنبيهات', 'Stock and alerts'), go: '/inventory', words: 'inventory stock مخزون كمية', show: true, icon: 'layers' },
    { label: t('shipping'), hint: tr('الشحن والتتبع', 'Shipping and tracking'), go: '/shipping', words: 'shipping ship tracking courier شحن تتبع مندوب', show: true, icon: 'bus' },
    { label: t('coupons'), hint: tr('خصومات منتجاتك', 'Discounts on your products'), go: '/coupons', words: 'coupons coupon discount promo كوبون كوبونات خصم كود', show: can('coupons.manage'), icon: 'pricetag' },
    { label: tr('كوبون جديد', 'New coupon'), hint: tr('إنشاء كود خصم', 'Create a discount code'), go: '/coupons/edit/new', words: 'new add create coupon اضافة اضيف جديد كوبون خصم', show: can('coupons.manage'), icon: 'add-circle' },
    { label: t('team'), hint: tr('الأشخاص وصلاحياتهم', 'People and permissions'), go: '/team', words: 'team staff users فريق موظفين صلاحيات', show: can('staff.manage'), icon: 'people' },
    { label: t('notifications'), hint: tr('اللي محتاج انتباهك', 'What needs attention'), go: '/notifications', words: 'notifications alerts اشعارات تنبيهات', show: true, icon: 'notifications' },
    { label: t('settings'), hint: tr('بيانات المتجر والحساب', 'Store and account'), go: '/settings', words: 'settings account store اعدادات حساب متجر لغة language', show: true, icon: 'settings' },
  ] as Place[]).filter((p) => p.show), [t, tr, can])

  const found = useMemo(() => {
    const s = q.toLowerCase().replace(FILLER, ' ').replace(/\s+/g, ' ').trim()
    if (s.length < 2) return places.slice(0, 6)
    const parts = s.split(' ').filter((w) => w.length > 1)
    return places.filter((p) => parts.some((w) => `${p.label} ${p.hint} ${p.words}`.toLowerCase().includes(w))).slice(0, 6)
  }, [q, places])

  const enabled = !!currentStoreId && q.length >= 2
  const prods = useQuery({ queryKey: ['search-products', currentStoreId, q], queryFn: () => fetchProducts(currentStoreId as number, { q, perPage: 5 }), enabled })
  const ords = useQuery({ queryKey: ['search-orders', currentStoreId, q], queryFn: () => fetchOrders(currentStoreId as number, { q }), enabled })
  const nothing = enabled && !prods.isFetching && !ords.isFetching && !prods.data?.data.length && !ords.data?.data.length && found.length === 0

  return (
    <Screen title={t('search')} back>
      <SearchBox value={typed} onChangeText={setTyped} placeholder={tr('دوّر على منتج أو طلب أو صفحة…', 'Search a product, order or page…')} />
      <SectionTitle title={tr('عايز تروح فين؟', 'Where do you want to go?')} />
      {found.map((p) => (
        <Card key={p.go} onPress={() => router.push(p.go as never)} style={{ padding: 12 }}>
          <Row gap={12}>
            <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={p.icon} size={20} color={colors.brand} /></View>
            <View style={{ flex: 1 }}><T size={15.5} weight="700">{p.label}</T><T size={12.5} color={colors.muted}>{p.hint}</T></View>
            <Ionicons name={chevron} size={18} color={colors.muted} />
          </Row>
        </Card>
      ))}
      {enabled ? (
        <>
          <SectionTitle title={t('products')} />
          {prods.isFetching && !prods.data ? <Loading /> : (prods.data?.data ?? []).map((p) => (
            <Card key={p.id} onPress={() => router.push(`/products/${p.id}`)} style={{ padding: 12 }}>
              <Row gap={12}><Thumb uri={p.image} size={44} /><View style={{ flex: 1 }}><T size={15} weight="600" numberOfLines={1}>{p.name}</T><T size={12.5} color={colors.muted}>{formatMoney(p.price, 'EGP', locale)}</T></View></Row>
            </Card>
          ))}
          <SectionTitle title={t('orders')} />
          {ords.isFetching && !ords.data ? <Loading /> : (ords.data?.data ?? []).slice(0, 8).map((o) => (
            <Card key={o.id} onPress={() => router.push(`/orders/${o.id}`)} style={{ padding: 12 }}>
              <Row gap={12}><View style={{ flex: 1 }}><T size={15} weight="700" color={colors.brand}>{o.code}</T><T size={12.5} color={colors.muted}>{o.customerName} {o.customerPhone || ''}</T></View><T size={14} weight="700">{formatMoney(o.netTotal ?? o.total, 'EGP', locale)}</T></Row>
            </Card>
          ))}
          {nothing ? <Card><Empty text={t('noResults')} icon="search-outline" /></Card> : null}
        </>
      ) : null}
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
