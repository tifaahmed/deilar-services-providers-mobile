import { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { Button, Field, Input, Notice, PasswordInput, T } from '@/components/ui'
import type { ApiError } from '@/core/http'

export default function Login() {
  const { login } = useAuth()
  const { tr, lang, setLang, ar } = useI18n()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errs, setErrs] = useState<{ name?: string; password?: string }>({})

  async function submit() {
    const e: typeof errs = {}
    if (name.trim().length < 3) e.name = tr('اكتب اسم المستخدم أو الإيميل أو رقم التليفون', 'Enter your username, email or phone')
    if (password.length < 4) e.password = tr('اكتب الرقم السري', 'Enter your password')
    setErrs(e); setError(null)
    if (Object.keys(e).length) return
    setBusy(true)
    try { await login(name, password) }
    catch (err) {
      const x = err as ApiError
      if (x.message === 'NETWORK') setError(tr('مفيش اتصال بالسيرفر. اتأكد من النت وحاول تاني.', 'Cannot reach the server. Check your connection and try again.'))
      else if (x.status === 422) setError(x.errors?.login?.[0]?.includes('store access') ? tr('الحساب ده مش مربوط بأي متجر.', 'This account is not linked to a store.') : tr('بيانات الدخول مش صحيحة.', 'Wrong login or password.'))
      else if (x.status === 429) setError(tr('محاولات كتير. استنى دقيقة وحاول تاني.', 'Too many attempts. Wait a minute and try again.'))
      else setError(tr('حصلت مشكلة، حاول تاني.', 'Something went wrong. Try again.'))
    } finally { setBusy(false) }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.brand }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', paddingTop: 36, paddingBottom: 44, gap: 10 }}>
            <View style={{ backgroundColor: 'rgba(255,255,255,.16)', borderRadius: 24, padding: 14 }}><Image source={require('../../assets/logo.png')} style={{ width: 76, height: 76 }} resizeMode="contain" /></View>
            <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>{tr('لوحة التاجر', 'Merchant')}</Text>
            <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 15 }}>{tr('ادخل وتابع متجرك من أي مكان', 'Run your store from anywhere')}</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: colors.bg, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 22, gap: 16, minHeight: 420 }}>
            <T size={21} weight="700">{tr('تسجيل الدخول', 'Sign in')}</T>
            <Field label={tr('اسم المستخدم أو الإيميل أو التليفون', 'Username, email or phone')} error={errs.name} required>
              <Input value={name} onChangeText={setName} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="username" ltr placeholder="name@example.com / 01xxxxxxxxx" testID="login-name" />
            </Field>
            <Field label={tr('الرقم السري', 'Password')} error={errs.password} required>
              <PasswordInput value={password} onChangeText={setPassword} show={show} onToggle={() => setShow(!show)} textContentType="password" autoComplete="password" onSubmitEditing={submit} returnKeyType="go" testID="login-password" />
            </Field>
            {error ? <Notice tone="danger">{error}</Notice> : null}
            <Button label={tr('دخول', 'Sign in')} icon="log-in-outline" onPress={submit} loading={busy} />
            <Pressable onPress={() => setLang(lang === 'ar' ? 'en' : 'ar')} hitSlop={10} style={{ alignSelf: 'center', padding: 8 }}>
              <T size={14} weight="600" color={colors.brand}>{ar ? 'English' : 'العربية'}</T>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
