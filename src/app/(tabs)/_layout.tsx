import type { ColorValue } from 'react-native'
import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useI18n } from '@/lib/i18n-context'
import { useAuth } from '@/lib/auth'
import { colors } from '@/lib/theme'
import { fetchOverview } from '@/modules/overview/api'

export default function TabsLayout() {
  const { tr } = useI18n()
  const { currentStoreId } = useAuth()
  const insets = useSafeAreaInsets()
  const { data } = useQuery({ queryKey: ['overview', currentStoreId], queryFn: () => fetchOverview(currentStoreId as number), enabled: !!currentStoreId })
  const newOrders = data?.orders?.new || 0
  const icon = (name: keyof typeof Ionicons.glyphMap, focused: keyof typeof Ionicons.glyphMap) => ({ color, focused: f, size }: { color: ColorValue; focused: boolean; size: number }) => <Ionicons name={f ? focused : name} size={size + 2} color={color as string} />
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: colors.brand, tabBarInactiveTintColor: '#9a8f82',
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      tabBarStyle: { height: 68 + insets.bottom, paddingBottom: insets.bottom + 8, paddingTop: 8, borderTopColor: colors.line, backgroundColor: '#fff' },
    }}>
      <Tabs.Screen name="index" options={{ title: tr('الرئيسية', 'Home'), tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="orders" options={{ title: tr('الطلبات', 'Orders'), tabBarIcon: icon('receipt-outline', 'receipt'), tabBarBadge: newOrders > 0 ? newOrders : undefined, tabBarBadgeStyle: { backgroundColor: colors.brand } }} />
      <Tabs.Screen name="products" options={{ title: tr('المنتجات', 'Products'), tabBarIcon: icon('cube-outline', 'cube') }} />
      <Tabs.Screen name="more" options={{ title: tr('المزيد', 'More'), tabBarIcon: icon('grid-outline', 'grid') }} />
    </Tabs>
  )
}
