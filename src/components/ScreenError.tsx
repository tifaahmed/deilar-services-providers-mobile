import { View } from 'react-native'
import { router } from 'expo-router'
import { colors } from '@/lib/theme'
import { Button, Notice, T } from '@/components/ui'

/**
 * Each screen is its own module: if one crashes, only that screen shows this card
 * (retry / go home) — the tabs and every other screen keep working.
 */
export function ScreenError({ error, retry }: { error: Error; retry: () => void }) {
  const ar = typeof document !== 'undefined' ? document.documentElement.dir === 'rtl' : true
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24, gap: 14 }}>
      <T size={20} weight="700" style={{ textAlign: 'center' }}>{ar ? 'الصفحة دي حصل فيها خطأ' : 'This page hit a problem'}</T>
      <Notice tone="danger" small>{error?.message || 'Error'}</Notice>
      <Button label={ar ? 'حاول تاني' : 'Try again'} icon="refresh" onPress={retry} />
      <Button label={ar ? 'الرئيسية' : 'Home'} variant="ghost" onPress={() => router.replace('/')} />
    </View>
  )
}
