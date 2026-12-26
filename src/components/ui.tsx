import { useState } from 'react'
import { ActivityIndicator, Image, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { colors, radius } from '@/lib/theme'
import { useI18n } from '@/lib/i18n-context'
import { KeyboardLift, KeyboardScroll, KeyboardSheet, useReveal } from '@/components/keyboard'
import type { Lang } from '@/lib/i18n'

type IconName = keyof typeof Ionicons.glyphMap

/* ---------- text ---------- */
export function T({ children, size = 15, weight = '400', color = colors.ink, style, numberOfLines, onPress }: { children: React.ReactNode; size?: number; weight?: '400' | '500' | '600' | '700' | '800'; color?: string; style?: StyleProp<object>; numberOfLines?: number; onPress?: () => void }) {
  const { align } = useI18n()
  return <Text onPress={onPress} numberOfLines={numberOfLines} style={[{ fontSize: size, fontWeight: weight, color, textAlign: align }, style]}>{children}</Text>
}

/* ---------- layout ---------- */
export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const base = [s.card, style]
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { opacity: 0.85 }]}>{children}</Pressable> : <View style={base}>{children}</View>
}

export function Row({ children, style, gap = 10, center = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; center?: boolean }) {
  const { row } = useI18n()
  return <View style={[{ flexDirection: row, gap, alignItems: center ? 'center' : 'flex-start' }, style]}>{children}</View>
}

/** A screen with a title bar, pull-to-refresh and safe areas. `tabs` = it sits above the bottom tab bar. */
export function Screen({ title, subtitle, back, action, children, onRefresh, refreshing, scroll = true, footer }: {
  title?: string; subtitle?: string; back?: boolean; action?: React.ReactNode; children: React.ReactNode
  onRefresh?: () => void; refreshing?: boolean; scroll?: boolean; footer?: React.ReactNode
}) {
  const { row, back: backIcon } = useI18n()
  const insets = useSafeAreaInsets()
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      {title ? (
        <View style={[s.header, { flexDirection: row }]}>
          {back ? <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} style={s.backBtn} accessibilityRole="button"><Ionicons name={backIcon} size={22} color={colors.ink} /></Pressable> : null}
          <View style={{ flex: 1 }}>
            <T size={22} weight="700" numberOfLines={1}>{title}</T>
            {subtitle ? <T size={13} color={colors.muted} numberOfLines={1}>{subtitle}</T> : null}
          </View>
          {action}
        </View>
      ) : null}
      <KeyboardLift>
      {scroll ? (
        <KeyboardScroll contentContainerStyle={{ padding: 16, paddingBottom: footer ? 24 : insets.bottom + 24, gap: 14 }} keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} /> : undefined}>
          {children}
        </KeyboardScroll>
      ) : <View style={{ flex: 1 }}>{children}</View>}
      {footer ? <View style={[s.footer, { paddingBottom: insets.bottom + 10 }]}>{footer}</View> : null}
      </KeyboardLift>
    </SafeAreaView>
  )
}

/* ---------- controls ---------- */
export function Button({ label, onPress, icon, variant = 'primary', loading, disabled, style, small }: {
  label: string; onPress?: () => void; icon?: IconName; variant?: 'primary' | 'soft' | 'ghost' | 'danger'; loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean
}) {
  const { row } = useI18n()
  const v = {
    primary: { bg: colors.brand, fg: '#fff', border: colors.brand },
    soft: { bg: colors.brandSoft, fg: colors.brandDark, border: colors.brandSoft },
    ghost: { bg: '#fff', fg: colors.ink, border: colors.line },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: '#fecaca' },
  }[variant]
  const off = disabled || loading
  return (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.btn, small && { paddingVertical: 9, minHeight: 40 }, { flexDirection: row, backgroundColor: v.bg, borderColor: v.border, opacity: off ? 0.55 : pressed ? 0.85 : 1 }, style]}>
      {loading ? <ActivityIndicator color={v.fg} size="small" /> : icon ? <Ionicons name={icon} size={small ? 16 : 19} color={v.fg} /> : null}
      <Text style={{ color: v.fg, fontWeight: '700', fontSize: small ? 14 : 16 }}>{label}</Text>
    </Pressable>
  )
}

export function IconButton({ icon, onPress, label, tone = 'default', badge }: { icon: IconName; onPress: () => void; label: string; tone?: 'default' | 'danger' | 'brand'; badge?: number }) {
  const fg = tone === 'danger' ? colors.danger : tone === 'brand' ? colors.brand : colors.ink
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => [s.iconBtn, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={20} color={fg} />
      {badge ? <View style={s.badgeDot}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{badge > 9 ? '9+' : badge}</Text></View> : null}
    </Pressable>
  )
}

export function Field({ label, error, hint, required, children }: { label: string; error?: string | null; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <T size={14} weight="600">{label}{required ? <Text style={{ color: colors.danger }}> *</Text> : null}</T>
      {children}
      {hint && !error ? <T size={12} color={colors.muted}>{hint}</T> : null}
      {error ? <Notice tone="danger" small>{error}</Notice> : null}
    </View>
  )
}

export function Input({ style, multiline, ltr, ...rest }: TextInputProps & { ltr?: boolean }) {
  const { align, ar } = useI18n()
  const [focus, setFocus] = useState(false)
  const { ref, onReveal } = useReveal()
  return (
    <TextInput {...rest} ref={ref} multiline={multiline} placeholderTextColor="#a8a29e" onFocus={(e) => { setFocus(true); onReveal(); rest.onFocus?.(e) }} onBlur={(e) => { setFocus(false); rest.onBlur?.(e) }}
      style={[s.input, { textAlign: ltr ? 'left' : align, writingDirection: ltr ? 'ltr' : ar ? 'rtl' : 'ltr', borderColor: focus ? colors.brand : colors.line }, multiline && { minHeight: 110, textAlignVertical: 'top' }, style]} />
  )
}

/** Password box: typed left-to-right with the eye on the right, away from where typing starts — in Arabic and English layouts alike. */
export function PasswordInput({ show, onToggle, style, ...rest }: TextInputProps & { show: boolean; onToggle: () => void }) {
  const { tr } = useI18n()
  const [focus, setFocus] = useState(false)
  const { ref, onReveal } = useReveal()
  return (
    <View style={[s.input, { direction: 'ltr', flexDirection: 'row', alignItems: 'center', paddingVertical: 0, paddingHorizontal: 0, borderColor: focus ? colors.brand : colors.line }]}>
      <TextInput {...rest} ref={ref} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} placeholderTextColor="#a8a29e" onFocus={(e) => { setFocus(true); onReveal(); rest.onFocus?.(e) }} onBlur={(e) => { setFocus(false); rest.onBlur?.(e) }}
        style={[{ flex: 1, minHeight: 47, paddingHorizontal: 14, fontSize: 16, color: colors.ink, textAlign: 'left', writingDirection: 'ltr' }, style]} />
      <Pressable onPress={onToggle} hitSlop={8} accessibilityRole="button" accessibilityLabel={show ? tr('إخفاء', 'Hide') : tr('إظهار', 'Show')} style={{ paddingHorizontal: 14, height: 47, justifyContent: 'center' }}>
        <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.muted} />
      </Pressable>
    </View>
  )
}

export function SearchBox({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }) {
  const { row, align, ar } = useI18n()
  const { ref, onReveal } = useReveal()
  return (
    <View style={[s.search, { flexDirection: row }]}>
      <Ionicons name="search" size={19} color={colors.muted} />
      <TextInput ref={ref} onFocus={onReveal} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#a8a29e" returnKeyType="search" autoCorrect={false}
        style={{ flex: 1, fontSize: 16, color: colors.ink, textAlign: align, writingDirection: ar ? 'rtl' : 'ltr', paddingVertical: 11 }} />
      {value ? <Pressable onPress={() => onChangeText('')} hitSlop={10}><Ionicons name="close-circle" size={19} color={colors.muted} /></Pressable> : null}
    </View>
  )
}

/** A row of tappable pills: the easy way to choose among a few options (status, type, role …). */
export function Pills<V extends string>({ value, options, onChange, scroll = true }: { value: V; options: { value: V; label: string }[]; onChange: (v: V) => void; scroll?: boolean }) {
  const { row } = useI18n()
  const items = options.map((o) => {
    const on = o.value === value
    return (
      <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button" accessibilityState={{ selected: on }}
        style={[s.pill, on && { backgroundColor: colors.brand, borderColor: colors.brand }]}>
        <Text style={{ color: on ? '#fff' : colors.ink, fontWeight: on ? '700' : '500', fontSize: 14 }}>{o.label}</Text>
      </Pressable>
    )
  })
  return scroll
    ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, flexDirection: row }} style={{ flexGrow: 0 }}>{items}</ScrollView>
    : <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 8 }}>{items}</View>
}

export function Check({ checked, label, onChange, disabled, hint }: { checked: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean; hint?: string }) {
  const { row } = useI18n()
  return (
    <Pressable onPress={() => !disabled && onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked, disabled }} style={[s.check, { flexDirection: row, opacity: disabled ? 0.5 : 1 }]}>
      <View style={[s.box, checked && { backgroundColor: colors.brand, borderColor: colors.brand }]}>{checked ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}</View>
      <View style={{ flex: 1 }}><T size={15} weight="500">{label}</T>{hint ? <T size={12} color={colors.muted}>{hint}</T> : null}</View>
    </Pressable>
  )
}

/* ---------- feedback ---------- */
export type Tone = 'ok' | 'warn' | 'danger' | 'muted' | 'brand'
const toneStyle: Record<Tone, { bg: string; fg: string; border: string }> = {
  ok: { bg: colors.successSoft, fg: colors.success, border: '#bbf7d0' },
  warn: { bg: colors.warnSoft, fg: '#92400e', border: '#fde68a' },
  danger: { bg: colors.dangerSoft, fg: colors.danger, border: '#fecaca' },
  muted: { bg: colors.stone, fg: '#57534e', border: colors.line },
  brand: { bg: colors.brandSoft, fg: colors.brandDark, border: '#fed7aa' },
}
export function Notice({ tone = 'warn', children, small }: { tone?: Tone; children: React.ReactNode; small?: boolean }) {
  const c = toneStyle[tone]
  return (
    <View accessibilityRole={tone === 'danger' ? 'alert' : undefined} style={{ backgroundColor: c.bg, borderColor: c.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: small ? 6 : 11 }}>
      <T size={small ? 12.5 : 14} color={c.fg}>{children}</T>
    </View>
  )
}
export function Badge({ label, tone = 'muted' }: { label: string; tone?: Tone }) {
  const c = toneStyle[tone]
  return <View style={{ backgroundColor: c.bg, borderRadius: radius.chip, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}><Text style={{ color: c.fg, fontSize: 12.5, fontWeight: '700' }}>{label}</Text></View>
}
export function Empty({ text, icon = 'file-tray-outline' }: { text: string; icon?: IconName }) {
  return (
    <View style={{ alignItems: 'center', gap: 10, padding: 36 }}>
      <Ionicons name={icon} size={42} color="#d6cbbd" />
      <T size={14} color={colors.muted} style={{ textAlign: 'center' }}>{text}</T>
    </View>
  )
}
export function Loading() { return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={colors.brand} size="large" /></View> }
export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { tr } = useI18n()
  return <View style={{ gap: 10 }}><Notice tone="danger">{message}</Notice>{onRetry ? <Button variant="ghost" label={tr('حاول تاني', 'Try again')} icon="refresh" onPress={onRetry} /> : null}</View>
}

/** Bottom-sheet style confirmation: used for every delete / reject so nothing destructive happens by a stray tap. */
export function Confirm({ visible, title, message, confirmLabel, danger, onConfirm, onClose, loading, children }: {
  visible: boolean; title: string; message?: string; confirmLabel: string; danger?: boolean; onConfirm: () => void; onClose: () => void; loading?: boolean; children?: React.ReactNode
}) {
  const { tr } = useI18n()
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardSheet>
      <Pressable style={s.backdrop} onPress={onClose}>
        <Pressable style={s.sheet} onPress={() => undefined}>
          <T size={18} weight="700">{title}</T>
          {message ? <T size={14} color={colors.muted}>{message}</T> : null}
          {children}
          <View style={{ gap: 8, marginTop: 6 }}>
            <Button label={confirmLabel} variant={danger ? 'danger' : 'primary'} loading={loading} onPress={onConfirm} />
            <Button label={tr('إلغاء', 'Cancel')} variant="ghost" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
      </KeyboardSheet>
    </Modal>
  )
}

/** A single option picker in a sheet (store switcher, product type, …). */
export function PickerSheet<V extends string | number>({ visible, title, options, value, onPick, onClose }: { visible: boolean; title: string; options: { value: V; label: string; sub?: string }[]; value: V | null; onPick: (v: V) => void; onClose: () => void }) {
  const { row } = useI18n()
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose}>
        <Pressable style={[s.sheet, { maxHeight: '75%' }]} onPress={() => undefined}>
          <T size={18} weight="700">{title}</T>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
            {options.map((o) => (
              <Pressable key={String(o.value)} onPress={() => { onPick(o.value); onClose() }} style={[s.opt, { flexDirection: row }, o.value === value && { backgroundColor: colors.brandSoft }]}>
                <View style={{ flex: 1 }}><T size={16} weight={o.value === value ? '700' : '500'}>{o.label}</T>{o.sub ? <T size={12} color={colors.muted}>{o.sub}</T> : null}</View>
                {o.value === value ? <Ionicons name="checkmark-circle" size={22} color={colors.brand} /> : null}
              </Pressable>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

export function Thumb({ uri, size = 52 }: { uri?: string | null; size?: number }) {
  return uri
    ? <Image source={{ uri }} style={{ width: size, height: size, borderRadius: 12, backgroundColor: colors.stone }} />
    : <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: colors.stone, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="image-outline" size={size * 0.42} color="#c9bfb2" /></View>
}

export function StatTile({ label, value, icon, tone = 'brand', onPress }: { label: string; value: string | number; icon: IconName; tone?: Tone; onPress?: () => void }) {
  const c = toneStyle[tone]
  const { row, align } = useI18n()
  return (
    <Card onPress={onPress} style={{ flex: 1, minWidth: 140, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: row, justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={20} color={c.fg} /></View>
      </View>
      <View><Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 24, fontWeight: '700', color: colors.ink, textAlign: align }}>{value}</Text><T size={13} color={colors.muted} numberOfLines={1}>{label}</T></View>
    </Card>
  )
}

export function SectionTitle({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  const { row } = useI18n()
  return (
    <View style={{ flexDirection: row, justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
      <T size={17} weight="700">{title}</T>
      {action ? <Pressable onPress={action.onPress} hitSlop={8}><T size={14} weight="600" color={colors.brand}>{action.label}</T></Pressable> : null}
    </View>
  )
}

/* ---------- statuses (same words as the web dashboard) ---------- */
export function statusTone(status: string): Tone {
  const x = (status || '').toLowerCase()
  if (['completed', 'paid', 'active', 'delivered', 'shipped', 'accepted', 'success', 'running'].includes(x)) return 'ok'
  if (['pending', 'new', 'processing', 'draft', 'on-delivery', 'scheduled'].includes(x)) return 'warn'
  if (['cancelled', 'canceled', 'rejected', 'failed', 'inactive', 'refunded', 'expired', 'off'].includes(x)) return 'danger'
  return 'brand'
}
export function statusLabel(status: string, lang: Lang) {
  const map: Record<string, { ar: string; en: string }> = {
    new: { ar: 'جديد', en: 'New' }, success: { ar: 'مقبول', en: 'Accepted' }, failed: { ar: 'مرفوض', en: 'Rejected' },
    accepted: { ar: 'مدفوع', en: 'Paid' }, rejected: { ar: 'مرفوض', en: 'Rejected' }, canceled: { ar: 'ملغي', en: 'Canceled' },
    'on-delivery': { ar: 'في الطريق', en: 'Out for delivery' }, pending: { ar: 'قيد الانتظار', en: 'Pending' }, processing: { ar: 'قيد التجهيز', en: 'Processing' },
    shipped: { ar: 'تم الشحن', en: 'Shipped' }, completed: { ar: 'مكتمل', en: 'Completed' }, cancelled: { ar: 'ملغي', en: 'Cancelled' },
    paid: { ar: 'مدفوع', en: 'Paid' }, refunded: { ar: 'مسترجع', en: 'Refunded' }, active: { ar: 'نشط', en: 'Active' }, inactive: { ar: 'غير نشط', en: 'Inactive' }, draft: { ar: 'مسودة', en: 'Draft' },
    running: { ar: 'شغال', en: 'Running' }, off: { ar: 'موقوف', en: 'Off' }, scheduled: { ar: 'مجدول', en: 'Scheduled' }, expired: { ar: 'منتهي', en: 'Expired' },
  }
  const v = map[(status || '').toLowerCase()]
  return v ? v[lang] : status
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, padding: 14 },
  header: { alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.line },
  btn: { minHeight: 52, borderRadius: radius.btn, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 13, alignItems: 'center', justifyContent: 'center', gap: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  input: { minHeight: 50, borderWidth: 1.5, borderRadius: radius.btn, backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 11, fontSize: 16, color: colors.ink },
  search: { alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: radius.btn, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: 14 },
  pill: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.chip, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff' },
  check: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: '#d6cbbd', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  backdrop: { flex: 1, backgroundColor: 'rgba(32,26,20,.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  opt: { alignItems: 'center', gap: 10, padding: 14, borderRadius: 14 },
})
