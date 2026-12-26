import { useEffect, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { I18nProvider, loadLang } from '@/lib/i18n-context'
import { AuthProvider, useAuth } from '@/lib/auth'
import { colors } from '@/lib/theme'
import type { Lang } from '@/lib/i18n'

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 20_000, refetchOnWindowFocus: false } } })

function Routes() {
  const { user, loading } = useAuth()
  if (loading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}><ActivityIndicator size="large" color={colors.brand} /></View>
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="orders/[id]" />
        <Stack.Screen name="products/[id]" />
        <Stack.Screen name="inventory" />
        <Stack.Screen name="shipping" />
        <Stack.Screen name="coupons/index" />
        <Stack.Screen name="coupons/[id]" />
        <Stack.Screen name="coupons/edit/[id]" />
        <Stack.Screen name="team/index" />
        <Stack.Screen name="team/edit/[id]" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="search" />
      </Stack.Protected>
    </Stack>
  )
}

export default function Root() {
  const [lang, setLang] = useState<Lang | null>(null)
  useEffect(() => { void loadLang().then(setLang) }, [])
  if (!lang) return null
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <I18nProvider initial={lang}>
          <AuthProvider>
            <StatusBar style="dark" />
            <Routes />
          </AuthProvider>
        </I18nProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
