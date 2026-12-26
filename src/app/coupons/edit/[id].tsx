import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchCoupon, fetchCouponProducts, saveCoupon } from '@/modules/coupons/api'
import { EMPTY_COUPON, inDays, parseWhen, toForm } from '@/modules/coupons/labels'
import { formatMoney } from '@/lib/utils'
import type { CouponForm } from '@/lib/types'
import { Button, Card, Check, ErrorBox, Field, Input, Loading, Notice, Pills, Row, Screen, T, Thumb } from '@/components/ui'

type Key = keyof CouponForm
type Errors = Partial<Record<Key | 'form', string>>

export default function CouponEdit() {
  const { id: raw } = useLocalSearchParams<{ id: string }>()
  const id = raw && raw !== 'new' ? Number(raw) : undefined
  const { tr, ar, locale } = useI18n()
  const { currentStoreId } = useAuth()
  const qc = useQueryClient()
  const { data: coupon, isLoading, isError, refetch } = useQuery({ queryKey: ['coupons', currentStoreId, id], queryFn: () => fetchCoupon(currentStoreId as number, id as number), enabled: !!currentStoreId && !!id })
  const { data: products = [] } = useQuery({ queryKey: ['coupon-products', currentStoreId], queryFn: () => fetchCouponProducts(currentStoreId as number), enabled: !!currentStoreId })
  const [form, setForm] = useState<CouponForm>(EMPTY_COUPON)
  const [original, setOriginal] = useState<CouponForm>(EMPTY_COUPON)
  const [errors, setErrors] = useState<Errors>({})
  const [notice, setNotice] = useState<string | null>(null)
  useEffect(() => { if (coupon) { setForm(toForm(coupon)); setOriginal(toForm(coupon)) } }, [coupon])

  const mut = useMutation({ mutationFn: () => saveCoupon(currentStoreId as number, { ...form, starts_at: parseWhen(form.starts_at) ?? '', ends_at: parseWhen(form.ends_at) ?? '' }, id), onSuccess: () => qc.invalidateQueries({ queryKey: ['coupons', currentStoreId] }) })
  if (coupon && (coupon.locked || coupon.trashed)) return <Redirect href={`/coupons/${coupon.id}`} />
  if (id && isLoading) return <Screen title={tr('تعديل كوبون', 'Edit coupon')} back><Loading /></Screen>
  if (id && (isError || !coupon)) return <Screen title={tr('تعديل كوبون', 'Edit coupon')} back><ErrorBox message={tr('الكوبون مش موجود.', 'Coupon not found.')} onRetry={() => refetch()} /></Screen>

  const set = <K extends Key>(k: K, v: CouponForm[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined, form: undefined })); setNotice(null) }
  const num = (k: 'value' | 'max_discount' | 'min_amount' | 'usage_limit' | 'per_user_limit') => <Input ltr keyboardType="decimal-pad" value={form[k]} onChangeText={(v) => set(k, v.replace(',', '.'))} testID={`coupon-${k}`} />
  const was = (k: Key) => id && JSON.stringify(form[k]) !== JSON.stringify(original[k]) ? (
    <Row gap={8}><T size={12} color={colors.muted} style={{ flex: 1 }}>{tr('القديم', 'Was')}: {String(original[k] === '' ? '—' : original[k])}</T><T size={12} weight="700" color={colors.brand} onPress={() => set(k, original[k] as never)}>{tr('رجّعه', 'Reset')}</T></Row>
  ) : null

  function validate(): Errors {
    const e: Errors = {}
    if (!/^[\p{L}\p{N}_-]{3,40}$/u.test(form.code.trim())) e.code = tr('من 3 لـ 40 حرف أو رقم أو - أو _ من غير مسافات', '3–40 letters, digits, - or _, no spaces')
    const value = Number(form.value)
    if (!(value > 0)) e.value = tr('اكتب قيمة أكبر من صفر', 'Enter a value above zero')
    else if (form.discount_type === 'percent' && value > 100) e.value = tr('النسبة مينفعش تزيد عن 100', 'A percent cannot exceed 100')
    if (form.starts_at && !parseWhen(form.starts_at)) e.starts_at = tr('اكتب التاريخ كده: 2026-12-31 23:59', 'Write the date like 2026-12-31 23:59')
    if (form.ends_at && !parseWhen(form.ends_at)) e.ends_at = tr('اكتب التاريخ كده: 2026-12-31 23:59', 'Write the date like 2026-12-31 23:59')
    const a = parseWhen(form.starts_at), b = parseWhen(form.ends_at)
    if (a && b && b <= a) e.ends_at = tr('لازم يكون بعد البداية', 'Must be after the start')
    if (form.scope === 'selected' && form.product_ids.length === 0) e.product_ids = tr('اختار منتج واحد على الأقل أو اختار «كل منتجاتي»', 'Pick at least one product, or choose “All my products”')
    return e
  }
  function save(stay: boolean) {
    const e = validate(); setErrors(e); setNotice(null)
    if (Object.keys(e).length) return
    mut.mutate(undefined, {
      onSuccess: (saved) => {
        if (!stay) { router.back(); return }
        setForm(toForm(saved)); setOriginal(toForm(saved)); setNotice(tr('تم الحفظ ✓', 'Saved ✓'))
        if (!id) router.replace(`/coupons/edit/${saved.id}`)
      },
      onError: (err) => {
        const b = err as { errors?: Record<string, string[]>; message?: string }
        const next: Errors = {}
        Object.entries(b.errors ?? {}).forEach(([k, v]) => { next[(k.startsWith('product_ids') ? 'product_ids' : k) as Key] = v[0] })
        setErrors(Object.keys(next).length ? next : { form: b.message || tr('تعذّر الحفظ', 'Could not save') })
      },
    })
  }

  return (
    <Screen title={id ? tr('تعديل كوبون', 'Edit coupon') : tr('كوبون جديد', 'New coupon')} subtitle={tr('بيخصم من منتجات متجرك بس', 'Discounts your store’s products only')} back
      footer={<View style={{ gap: 8 }}>{notice ? <Notice tone="ok" small>{notice}</Notice> : null}<Row gap={10}><Button style={{ flex: 1 }} variant="ghost" label={tr('حفظ والبقاء', 'Save & stay')} loading={mut.isPending} onPress={() => save(true)} /><Button style={{ flex: 1 }} icon="checkmark" label={tr('حفظ', 'Save')} loading={mut.isPending} onPress={() => save(false)} /></Row></View>}>
      {errors.form ? <Notice tone="danger">{errors.form}</Notice> : null}
      <Card style={{ gap: 16 }}>
        <Field label={tr('الكود', 'Code')} required error={errors.code}><Input ltr autoCapitalize="characters" maxLength={40} value={form.code} onChangeText={(v) => set('code', v.toUpperCase().replace(/\s/g, ''))} testID="coupon-code" />{was('code')}</Field>
        <Field label={tr('اسم الكوبون', 'Coupon title')} hint={tr('بيظهر للعميل (اختياري)', 'Shown to the buyer (optional)')} error={errors.title}><Input value={form.title} maxLength={190} onChangeText={(v) => set('title', v)} /></Field>
        <Check checked={form.is_active} label={tr('شغال', 'Switched on')} onChange={(v) => set('is_active', v)} />
        <Field label={tr('نوع الخصم', 'Discount type')} required>
          <Pills scroll={false} value={form.discount_type} onChange={(v) => set('discount_type', v)} options={[{ value: 'percent', label: tr('نسبة مئوية %', 'Percent %') }, { value: 'fixed', label: tr('مبلغ ثابت (ج.م)', 'Fixed sum (EGP)') }]} />{was('discount_type')}
        </Field>
        <Field label={tr('قيمة الخصم', 'Discount value')} required error={errors.value}>{num('value')}{was('value')}</Field>
        {form.discount_type === 'percent' ? <Field label={tr('أقصى خصم (ج.م)', 'Largest discount (EGP)')} error={errors.max_discount}>{num('max_discount')}</Field> : null}
        <Field label={tr('أقل مبلغ من منتجاتك (ج.م)', 'Smallest purchase of your products (EGP)')} error={errors.min_amount}>{num('min_amount')}</Field>
      </Card>
      <Card style={{ gap: 16 }}>
        <Field label={tr('بيبدأ', 'Starts')} hint="2026-12-31 23:59" error={errors.starts_at}><Input ltr value={form.starts_at.replace('T', ' ')} onChangeText={(v) => set('starts_at', v)} placeholder="YYYY-MM-DD HH:mm" />{was('starts_at')}</Field>
        <Field label={tr('بينتهي', 'Ends')} hint="2026-12-31 23:59" error={errors.ends_at}>
          <Input ltr value={form.ends_at.replace('T', ' ')} onChangeText={(v) => set('ends_at', v)} placeholder="YYYY-MM-DD HH:mm" />
          <Row gap={8}>{[7, 30, 90].map((n) => <Button key={n} small variant="soft" label={tr(`بعد ${n} يوم`, `In ${n} days`)} style={{ flex: 1 }} onPress={() => set('ends_at', inDays(n))} />)}</Row>
          {was('ends_at')}
        </Field>
        <Field label={tr('إجمالي مرات الاستخدام', 'Total uses')} hint={tr('فاضي = من غير حد', 'Empty = no limit')} error={errors.usage_limit}>{num('usage_limit')}</Field>
        <Field label={tr('مرات لكل عميل', 'Uses per customer')} error={errors.per_user_limit}>{num('per_user_limit')}</Field>
      </Card>
      <Card style={{ gap: 12 }}>
        <Field label={tr('المنتجات', 'Products')} required>
          <Pills scroll={false} value={form.scope} onChange={(v) => set('scope', v)} options={[{ value: 'all', label: tr('كل منتجاتي', 'All my products') }, { value: 'selected', label: tr('منتجات مختارة', 'Chosen products') }]} />
        </Field>
        {form.scope === 'selected' ? (
          <View style={{ gap: 2 }}>
            {errors.product_ids ? <Notice tone="danger" small>{errors.product_ids}</Notice> : null}
            {products.map((p) => (
              <Row key={p.id} gap={10}>
                <View style={{ flex: 1 }}><Check checked={form.product_ids.includes(p.id)} label={p.name} hint={formatMoney(p.price, 'EGP', locale)} onChange={(on) => set('product_ids', on ? [...form.product_ids, p.id] : form.product_ids.filter((x) => x !== p.id))} /></View>
                <Thumb uri={p.image} size={38} />
              </Row>
            ))}
            {products.length === 0 ? <T size={13} color={colors.muted}>{tr('مفيش منتجات.', 'No products.')}</T> : null}
          </View>
        ) : null}
      </Card>
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
