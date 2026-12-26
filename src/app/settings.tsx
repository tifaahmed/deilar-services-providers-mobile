import { Linking, View } from 'react-native'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { API_BASE, SITE_BASE } from '@/core/http'
import { Badge, Button, Card, Field, Input, Notice, Pills, Screen, SectionTitle, T } from '@/components/ui'

export default function Settings() {
  const { t, tr, lang, setLang } = useI18n()
  const { user, store, stores } = useAuth()
  const roleWord: Record<string, [string, string]> = { owner: ['مالك', 'Owner'], manager: ['مدير', 'Manager'], staff: ['موظف', 'Staff'], super_admin: ['إدارة المنصة', 'Platform admin'] }
  const role = store?.role ? (roleWord[store.role] ? tr(...roleWord[store.role]) : store.role) : '—'
  return (
    <Screen title={t('settings')} subtitle={t('secureNote')} back>
      <Card style={{ gap: 12 }}>
        <SectionTitle title={t('language')} />
        <Pills scroll={false} value={lang} onChange={setLang} options={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title={t('storeInfo')} />
        <Field label={t('name')}><Input value={store?.name || ''} editable={false} /></Field>
        {store?.slug ? <Field label="Slug"><Input value={store.slug} editable={false} ltr /></Field> : null}
        <Field label={tr('دورك في المتجر', 'Your role in the store')}><Badge label={role} tone="brand" /></Field>
        {stores.length > 1 ? <T size={12.5} color={colors.muted}>{tr(`عندك ${stores.length} متاجر، بدّل بينهم من «المزيد».`, `You have ${stores.length} stores; switch from “More”.`)}</T> : null}
        {SITE_BASE && store ? <Button variant="ghost" icon="open-outline" label={t('onSite')} onPress={() => Linking.openURL(`${SITE_BASE}/stores/${store.slug || store.id}`)} /> : null}
      </Card>
      <Card style={{ gap: 12 }}>
        <SectionTitle title={t('warehouse')} />
        <T size={13} color={colors.muted}>{t('warehouseReadOnly')}</T>
        <View style={{ backgroundColor: colors.stone, borderRadius: 14, padding: 12, gap: 8 }}>
          <Badge label={store?.warehouse?.configured ? t('shippingActive') : t('shippingInactive')} tone={store?.warehouse?.configured ? 'ok' : 'warn'} />
          <T size={14}>{store?.warehouse?.configured ? store.warehouse.address : t('warehouseNotSet')}</T>
        </View>
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title={t('merchantAccount')} />
        <Field label={t('name')}><Input value={user?.name || ''} editable={false} /></Field>
        {user?.email ? <Field label={t('email')}><Input value={user.email} editable={false} ltr /></Field> : null}
        {user?.phone ? <Field label={t('phone')}><Input value={user.phone} editable={false} ltr /></Field> : null}
        <Notice tone="muted" small>{tr('بيانات الحساب بتتغير من إدارة المنصة.', 'Account details are changed by the platform administration.')}</Notice>
      </Card>
      <T size={11.5} color="#a8a29e" style={{ textAlign: 'center' }}>{API_BASE}</T>
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
