import { useEffect, useMemo, useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { deleteProduct, fetchProduct, fetchProductOptions, saveProduct } from '@/modules/products/api'
import { htmlToText, textToHtml } from '@/lib/utils'
import type { ImageFile, ProductFormValues, ProductSummary } from '@/lib/types'
import { Button, Card, Check, Confirm, ErrorBox, Field, Input, Loading, Notice, Pills, Row, Screen, SectionTitle, T, statusLabel } from '@/components/ui'

type Key = keyof ProductFormValues
type Section = 'main' | 'prices' | 'images' | 'seo'
const pick = (v: unknown, l: 'ar' | 'en') => (v && typeof v === 'object' ? ((v as Record<string, string>)[l] ?? '') : l === 'ar' && typeof v === 'string' ? v : '')

function toValues(p: Partial<ProductSummary>): ProductFormValues {
  return {
    name: pick(p.name_translations, 'ar') || p.name || '', name_en: pick(p.name_translations, 'en'),
    short_subject: pick(p.short_subject, 'ar'), short_subject_en: pick(p.short_subject, 'en'),
    description: htmlToText(pick(p.description, 'ar')), description_en: htmlToText(pick(p.description, 'en')),
    price: p.price ?? '', old_price: p.old_price ?? '', cost_price: p.cost_price ?? '',
    status: p.status || 'draft', is_purchasable: p.is_purchasable ?? true,
    product_type_id: p.product_type_id ?? '', tag_ids: p.tag_ids ?? [],
    meta_title: pick(p.meta_title, 'ar'), meta_title_en: pick(p.meta_title, 'en'),
    meta_description: pick(p.meta_description, 'ar'), meta_description_en: pick(p.meta_description, 'en'),
    meta_keywords: pick(p.meta_keywords, 'ar'), meta_keywords_en: pick(p.meta_keywords, 'en'),
    canonical_url: p.canonical_url ?? '', gallery: [], removed_gallery_ids: [],
  }
}

async function choose(multiple: boolean): Promise<ImageFile[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!perm.granted && perm.canAskAgain === false) return []
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: multiple, quality: 0.8 })
  if (res.canceled) return []
  return res.assets.map((a, i) => ({ uri: a.uri, name: a.fileName || `photo-${Date.now()}-${i}.jpg`, type: a.mimeType || 'image/jpeg' }))
}

export default function ProductForm() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const editingId = id && id !== 'new' ? Number(id) : undefined
  const { t, tr, lang } = useI18n()
  const { currentStoreId, can } = useAuth()
  const qc = useQueryClient()
  const manage = can('products.manage')
  const { data: product, isLoading, isError, refetch } = useQuery({ queryKey: ['product', currentStoreId, editingId], queryFn: () => fetchProduct(currentStoreId as number, editingId as number), enabled: !!currentStoreId && !!editingId })
  const { data: options } = useQuery({ queryKey: ['product-options', currentStoreId], queryFn: () => fetchProductOptions(currentStoreId as number), enabled: !!currentStoreId })
  const [form, setForm] = useState<ProductFormValues>(() => toValues({}))
  const [original, setOriginal] = useState<ProductFormValues>(() => toValues({}))
  const [section, setSection] = useState<Section>('main')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)
  const [existing, setExisting] = useState<{ large?: string | null; small?: string | null; gallery: { id: number; url: string }[] }>({ gallery: [] })

  useEffect(() => {
    if (product) {
      const v = toValues(product); setForm(v); setOriginal(v)
      setExisting({ large: product.large_image, small: product.small_image, gallery: product.gallery ?? [] })
    }
  }, [product])

  const set = <K extends Key>(k: K, v: ProductFormValues[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => { const n = { ...e }; delete n[k as string]; delete n.form; return n }); setNotice(null) }
  const changed = useMemo(() => !editingId || JSON.stringify({ ...form, gallery: undefined }) !== JSON.stringify({ ...original, gallery: undefined }) || (form.gallery?.length ?? 0) > 0 || !!form.large_image || !!form.small_image || !!form.remove_large_image || !!form.remove_small_image || (form.removed_gallery_ids?.length ?? 0) > 0, [form, original, editingId])

  const mut = useMutation({
    mutationFn: () => {
      // The description is edited as plain text on the phone; it is only sent when changed so formatting made on the web is never flattened by accident.
      const body: ProductFormValues = {
        ...form,
        description: form.description === original.description && editingId ? '' : textToHtml(form.description),
        description_en: form.description_en === original.description_en && editingId ? '' : textToHtml(form.description_en),
      }
      if (editingId) {
        if (form.description === original.description) delete (body as Partial<ProductFormValues>).description
        if (form.description_en === original.description_en) delete (body as Partial<ProductFormValues>).description_en
      }
      return saveProduct(currentStoreId as number, body, editingId)
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['products', currentStoreId] }); qc.invalidateQueries({ queryKey: ['product', currentStoreId, editingId] }); qc.invalidateQueries({ queryKey: ['overview', currentStoreId] }) },
  })
  const del = useMutation({ mutationFn: () => deleteProduct(currentStoreId as number, editingId as number), onSuccess: () => { qc.invalidateQueries({ queryKey: ['products', currentStoreId] }); router.back() }, onError: (e) => { setRemoving(false); setErrors({ form: (e as { message?: string }).message || t('error') }) } })

  function validate() {
    const e: Record<string, string> = {}
    if (!form.name.trim()) { e.name = tr('اكتب اسم المنتج', 'Enter the product name'); }
    if (form.price === '' || Number(form.price) < 0 || Number.isNaN(Number(form.price))) e.price = tr('اكتب سعر صحيح', 'Enter a valid price')
    return e
  }
  function save(stay: boolean) {
    const e = validate(); setErrors(e); setNotice(null)
    if (Object.keys(e).length) { setSection(e.name ? 'main' : 'prices'); return }
    mut.mutate(undefined, {
      onSuccess: (saved) => {
        if (!stay) { router.back(); return }
        setNotice(tr('تم الحفظ ✓', 'Saved ✓'))
        if (!editingId && saved?.id) router.replace(`/products/${saved.id}`)
      },
      onError: (err) => {
        const b = err as { errors?: Record<string, string[]>; message?: string }
        const next: Record<string, string> = {}
        Object.entries(b.errors ?? {}).forEach(([k, v]) => { next[k.replace(/\..*/, '')] = v[0] })
        setErrors(Object.keys(next).length ? next : { form: b.message || tr('تعذّر الحفظ', 'Could not save') })
      },
    })
  }

  if (editingId && isLoading) return <Screen title={t('products')} back><Loading /></Screen>
  if (editingId && (isError || !product)) return <Screen title={t('products')} back><ErrorBox message={tr('مقدرناش نحمّل المنتج.', 'Could not load the product.')} onRetry={() => refetch()} /></Screen>

  const err = (k: string) => errors[k] || null
  const sections: { value: Section; label: string }[] = [{ value: 'main', label: tr('الأساسي', 'Basics') }, { value: 'prices', label: tr('السعر', 'Price') }, { value: 'images', label: tr('الصور', 'Images') }, { value: 'seo', label: 'SEO' }]
  const types = options?.product_types ?? []
  const tags = options?.tags ?? []
  const nm = (n: Record<string, string>) => n?.[lang] || n?.ar || n?.en || ''
  const oldLine = (k: Key, text?: boolean) => editingId && JSON.stringify(form[k]) !== JSON.stringify(original[k]) ? (
    <Row gap={8}><T size={12} color={colors.muted} style={{ flex: 1 }} numberOfLines={2}>{tr('القديم', 'Was')}: {String(original[k] === '' ? '—' : original[k]).slice(0, 80)}</T>
      <Pressable onPress={() => set(k, original[k] as never)} hitSlop={8}><T size={12} weight="700" color={colors.brand}>{tr('رجّعه', 'Reset')}</T></Pressable></Row>
  ) : null

  const thumb = (uri: string, onRemove: () => void) => (
    <View key={uri} style={{ width: 96, height: 96 }}>
      <Image source={{ uri }} style={{ width: 96, height: 96, borderRadius: 14, backgroundColor: colors.stone }} />
      <Pressable onPress={onRemove} hitSlop={6} accessibilityLabel={t('delete')} style={{ position: 'absolute', top: 4, right: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,.65)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={15} color="#fff" /></Pressable>
    </View>
  )
  const adder = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ width: 96, height: 96, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#d6cbbd', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: '#fff' }}>
      <Ionicons name="image-outline" size={24} color={colors.brand} /><T size={11} color={colors.muted} style={{ textAlign: 'center' }}>{label}</T>
    </Pressable>
  )

  return (
    <Screen title={editingId ? tr('تعديل المنتج', 'Edit product') : t('addProduct')} subtitle={editingId ? form.name : undefined} back
      footer={manage ? (
        <View style={{ gap: 8 }}>
          {notice ? <Notice tone="ok" small>{notice}</Notice> : null}
          <Row gap={10}>
            <Button style={{ flex: 1 }} variant="ghost" label={tr('حفظ والبقاء', 'Save & stay')} loading={mut.isPending} disabled={!changed} onPress={() => save(true)} />
            <Button style={{ flex: 1 }} label={t('save')} icon="checkmark" loading={mut.isPending} disabled={!changed} onPress={() => save(false)} />
          </Row>
        </View>
      ) : undefined}>
      {!manage ? <Notice tone="warn">{tr('معندكش صلاحية تعديل المنتجات.', 'You are not allowed to edit products.')}</Notice> : null}
      {errors.form ? <Notice tone="danger">{errors.form}</Notice> : null}
      <Pills value={section} onChange={setSection} options={sections} />

      {section === 'main' ? (
        <Card style={{ gap: 16 }}>
          <Field label={tr('الاسم (عربي)', 'Name (Arabic)')} required error={err('name')}><Input value={form.name} onChangeText={(v) => set('name', v)} editable={manage} testID="product-name" />{oldLine('name')}</Field>
          <Field label={tr('الاسم (إنجليزي)', 'Name (English)')} error={err('name_en')}><Input value={form.name_en} onChangeText={(v) => set('name_en', v)} editable={manage} ltr />{oldLine('name_en')}</Field>
          <Field label={tr('وصف مختصر (عربي)', 'Short description (Arabic)')} error={err('short_subject')}><Input value={form.short_subject} onChangeText={(v) => set('short_subject', v)} editable={manage} /></Field>
          <Field label={tr('وصف مختصر (إنجليزي)', 'Short description (English)')}><Input value={form.short_subject_en} onChangeText={(v) => set('short_subject_en', v)} editable={manage} ltr /></Field>
          <Field label={tr('الوصف (عربي)', 'Description (Arabic)')} error={err('description')}><Input multiline value={form.description} onChangeText={(v) => set('description', v)} editable={manage} /></Field>
          <Field label={tr('الوصف (إنجليزي)', 'Description (English)')} error={err('description_en')}><Input multiline value={form.description_en} onChangeText={(v) => set('description_en', v)} editable={manage} ltr /></Field>
          <Field label={t('status')}>
            <Pills scroll={false} value={form.status} onChange={(v) => manage && set('status', v)} options={(['active', 'inactive', 'draft'] as const).map((s) => ({ value: s, label: statusLabel(s, lang) }))} />
            {oldLine('status')}
          </Field>
          <Check checked={form.is_purchasable} label={tr('متاح للشراء', 'Available to buy')} disabled={!manage} onChange={(v) => set('is_purchasable', v)} />
          {types.length ? (
            <Field label={tr('نوع المنتج', 'Product type')}>
              <Pills scroll={false} value={String(form.product_type_id)} onChange={(v) => manage && set('product_type_id', v === '' ? '' : Number(v))} options={[{ value: '', label: tr('بدون', 'None') }, ...types.map((x) => ({ value: String(x.id), label: nm(x.name) }))]} />
            </Field>
          ) : null}
          {tags.length ? (
            <Field label={tr('الوسوم', 'Tags')}>
              <View style={{ gap: 2 }}>{tags.map((x) => <Check key={x.id} checked={form.tag_ids.includes(x.id)} label={nm(x.name)} disabled={!manage} onChange={(on) => set('tag_ids', on ? [...form.tag_ids, x.id] : form.tag_ids.filter((i) => i !== x.id))} />)}</View>
            </Field>
          ) : null}
        </Card>
      ) : null}

      {section === 'prices' ? (
        <Card style={{ gap: 16 }}>
          <Field label={`${t('price')} (${tr('ج.م', 'EGP')})`} required error={err('price')}><Input keyboardType="decimal-pad" ltr value={String(form.price)} onChangeText={(v) => set('price', v === '' ? '' : (v.replace(',', '.') as unknown as number))} editable={manage} testID="product-price" />{oldLine('price')}</Field>
          <Field label={tr('السعر قبل الخصم', 'Old price')} error={err('old_price')}><Input keyboardType="decimal-pad" ltr value={String(form.old_price)} onChangeText={(v) => set('old_price', v === '' ? '' : (v.replace(',', '.') as unknown as number))} editable={manage} /></Field>
          <Field label={tr('سعر التكلفة', 'Cost price')} hint={tr('للمتابعة الداخلية بس، مش بيظهر للعميل', 'Internal only, never shown to buyers')} error={err('cost_price')}><Input keyboardType="decimal-pad" ltr value={String(form.cost_price)} onChangeText={(v) => set('cost_price', v === '' ? '' : (v.replace(',', '.') as unknown as number))} editable={manage} /></Field>
        </Card>
      ) : null}

      {section === 'images' ? (
        <Card style={{ gap: 18 }}>
          <View style={{ gap: 8 }}>
            <T size={14} weight="700">{tr('الصورة الكبيرة', 'Main image')}</T>
            <Row gap={10}>
              {form.large_image ? thumb(form.large_image.uri, () => set('large_image', null)) : existing.large && !form.remove_large_image ? thumb(existing.large, () => set('remove_large_image', true)) : manage ? adder(tr('إضافة', 'Add'), async () => { const f = await choose(false); if (f[0]) { set('large_image', f[0]); set('remove_large_image', false) } }) : null}
            </Row>
            {err('large_image') ? <Notice tone="danger" small>{err('large_image')}</Notice> : null}
          </View>
          <View style={{ gap: 8 }}>
            <T size={14} weight="700">{tr('الصورة الصغيرة', 'Small image')}</T>
            <Row gap={10}>
              {form.small_image ? thumb(form.small_image.uri, () => set('small_image', null)) : existing.small && !form.remove_small_image ? thumb(existing.small, () => set('remove_small_image', true)) : manage ? adder(tr('إضافة', 'Add'), async () => { const f = await choose(false); if (f[0]) { set('small_image', f[0]); set('remove_small_image', false) } }) : null}
            </Row>
          </View>
          <View style={{ gap: 8 }}>
            <T size={14} weight="700">{tr('معرض الصور', 'Gallery')}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {existing.gallery.filter((g) => !form.removed_gallery_ids?.includes(g.id)).map((g) => thumb(g.url, () => set('removed_gallery_ids', [...(form.removed_gallery_ids ?? []), g.id])))}
              {(form.gallery ?? []).map((g, i) => thumb(g.uri, () => set('gallery', (form.gallery ?? []).filter((_, j) => j !== i))))}
              {manage ? adder(tr('إضافة صور', 'Add photos'), async () => { const f = await choose(true); if (f.length) set('gallery', [...(form.gallery ?? []), ...f]) }) : null}
            </View>
          </View>
          <T size={12} color={colors.muted}>{tr('الصور بتتصغّر وتتظبط تلقائياً على السيرفر.', 'Pictures are resized and optimised on the server.')}</T>
        </Card>
      ) : null}

      {section === 'seo' ? (
        <Card style={{ gap: 16 }}>
          <Field label={tr('عنوان البحث (عربي)', 'Search title (Arabic)')} hint={tr('حتى 58 حرف', 'Up to 58 characters')} error={err('meta_title')}><Input value={form.meta_title} maxLength={70} onChangeText={(v) => set('meta_title', v)} editable={manage} /></Field>
          <Field label={tr('عنوان البحث (إنجليزي)', 'Search title (English)')} error={err('meta_title_en')}><Input value={form.meta_title_en} maxLength={70} onChangeText={(v) => set('meta_title_en', v)} editable={manage} ltr /></Field>
          <Field label={tr('وصف البحث (عربي)', 'Search description (Arabic)')} hint={tr('من 70 لـ 160 حرف', '70–160 characters')} error={err('meta_description')}><Input multiline style={{ minHeight: 80 }} value={form.meta_description} onChangeText={(v) => set('meta_description', v)} editable={manage} /></Field>
          <Field label={tr('وصف البحث (إنجليزي)', 'Search description (English)')} error={err('meta_description_en')}><Input multiline style={{ minHeight: 80 }} value={form.meta_description_en} onChangeText={(v) => set('meta_description_en', v)} editable={manage} ltr /></Field>
          <Field label={tr('كلمات مفتاحية (عربي)', 'Keywords (Arabic)')}><Input value={form.meta_keywords} onChangeText={(v) => set('meta_keywords', v)} editable={manage} /></Field>
          <Field label={tr('كلمات مفتاحية (إنجليزي)', 'Keywords (English)')}><Input value={form.meta_keywords_en} onChangeText={(v) => set('meta_keywords_en', v)} editable={manage} ltr /></Field>
          <Field label="Canonical URL"><Input value={form.canonical_url} onChangeText={(v) => set('canonical_url', v)} editable={manage} ltr autoCapitalize="none" keyboardType="url" /></Field>
        </Card>
      ) : null}

      {editingId && manage ? <Button variant="danger" icon="trash-outline" label={tr('حذف المنتج', 'Delete product')} onPress={() => setRemoving(true)} /> : null}
      <Confirm visible={removing} danger title={tr('حذف المنتج', 'Delete product')} message={tr(`هتحذف «${form.name}». مش هيظهر للعملاء تاني.`, `You are about to delete “${form.name}”. Customers will no longer see it.`)} confirmLabel={t('delete')} loading={del.isPending} onClose={() => setRemoving(false)} onConfirm={() => del.mutate()} />
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
