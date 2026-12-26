import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { initials } from '@/lib/utils'
import { Card, Confirm, PickerSheet, Row, Screen, T } from '@/components/ui'

export default function More() {
  const { t, tr, chevron } = useI18n()
  const { user, store, stores, currentStoreId, setCurrentStoreId, logout, can } = useAuth()
  const [picking, setPicking] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const items: { icon: keyof typeof Ionicons.glyphMap; label: string; go: string; show: boolean }[] = [
    { icon: 'cube', label: t('inventory'), go: '/inventory', show: true },
    { icon: 'bus', label: t('shipping'), go: '/shipping', show: true },
    { icon: 'pricetag', label: t('coupons'), go: '/coupons', show: can('coupons.manage') },
    { icon: 'people', label: t('team'), go: '/team', show: can('staff.manage') },
    { icon: 'notifications', label: t('notifications'), go: '/notifications', show: true },
    { icon: 'search', label: tr('بحث', 'Search'), go: '/search', show: true },
    { icon: 'settings', label: t('settings'), go: '/settings', show: true },
  ]
  return (
    <Screen title={t('menu')}>
      <Card style={{ gap: 12 }}>
        <Row gap={12}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}><T size={18} weight="700" color={colors.brand}>{initials(user?.name || 'M')}</T></View>
          <View style={{ flex: 1 }}><T size={17} weight="700" numberOfLines={1}>{user?.name}</T><T size={13} color={colors.muted} numberOfLines={1}>{user?.email || user?.phone}</T></View>
        </Row>
        <Pressable onPress={() => stores.length > 1 && setPicking(true)} accessibilityRole="button">
          <Row gap={8} style={{ backgroundColor: colors.stone, borderRadius: 14, padding: 12 }}>
            <Ionicons name="storefront" size={20} color={colors.brand} />
            <View style={{ flex: 1 }}><T size={12} color={colors.muted}>{t('store')}</T><T size={15} weight="700" numberOfLines={1}>{store?.name}</T></View>
            {stores.length > 1 ? <Ionicons name="swap-horizontal" size={20} color={colors.brand} /> : null}
          </Row>
        </Pressable>
      </Card>
      <Card style={{ padding: 4 }}>
        {items.filter((i) => i.show).map((i, idx, arr) => (
          <Pressable key={i.go} onPress={() => router.push(i.go as never)} accessibilityRole="button" style={{ borderBottomWidth: idx === arr.length - 1 ? 0 : 1, borderBottomColor: colors.line }}>
            <Row gap={14} style={{ padding: 14 }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={i.icon} size={20} color={colors.brand} /></View>
              <T size={16} weight="600" style={{ flex: 1 }}>{i.label}</T>
              <Ionicons name={chevron} size={18} color={colors.muted} />
            </Row>
          </Pressable>
        ))}
      </Card>
      <Pressable onPress={() => setLeaving(true)} accessibilityRole="button">
        <Card><Row gap={14}><Ionicons name="log-out-outline" size={22} color={colors.danger} /><T size={16} weight="700" color={colors.danger}>{t('logout')}</T></Row></Card>
      </Pressable>
      <PickerSheet visible={picking} title={tr('اختار المتجر', 'Choose a store')} value={currentStoreId} options={stores.map((s) => ({ value: s.id, label: s.name }))} onPick={(id) => setCurrentStoreId(id)} onClose={() => setPicking(false)} />
      <Confirm visible={leaving} title={t('logout')} message={tr('متأكد إنك عايز تخرج؟', 'Sign out of the app?')} confirmLabel={t('logout')} danger onClose={() => setLeaving(false)} onConfirm={() => { setLeaving(false); void logout() }} />
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
