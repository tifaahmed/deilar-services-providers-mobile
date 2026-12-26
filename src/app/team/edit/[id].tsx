import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchTeam, saveTeamMember } from '@/modules/team/api'
import { ROLE_LABEL } from '@/modules/team/labels'
import type { TeamForm } from '@/lib/types'
import { Button, Card, Check, ErrorBox, Field, Input, Loading, Notice, PasswordInput, Pills, Row, Screen, T } from '@/components/ui'

const EMPTY: TeamForm = { email: '', name: '', phone: '', password: '', role: 'staff', status: 'active', permissions: ['products.view', 'orders.view'] }

export default function TeamEdit() {
  const { id: raw } = useLocalSearchParams<{ id: string }>()
  const editingId = raw && raw !== 'new' ? Number(raw) : undefined
  const { tr, ar } = useI18n()
  const qc = useQueryClient()
  const { currentStoreId, store } = useAuth()
  const mine = store?.permissions
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['team', currentStoreId], queryFn: () => fetchTeam(currentStoreId as number), enabled: !!currentStoreId })
  const [form, setForm] = useState<TeamForm>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [show, setShow] = useState(false)
  const member = data?.members.find((m) => m.user_id === editingId)
  useEffect(() => { if (member) setForm({ ...EMPTY, email: member.email, name: member.name, phone: member.phone ?? '', role: member.role, status: member.status, permissions: member.permissions }) }, [member])
  const mut = useMutation({ mutationFn: () => saveTeamMember(currentStoreId as number, form, editingId), onSuccess: () => qc.invalidateQueries({ queryKey: ['team', currentStoreId] }) })

  if (isLoading) return <Screen title={tr('الفريق', 'Team')} back><Loading /></Screen>
  if (isError) return <Screen title={tr('الفريق', 'Team')} back><ErrorBox message={tr('مقدرناش نحمّل الفريق.', 'Could not load the team.')} onRetry={() => refetch()} /></Screen>
  if (editingId && (!member || member.role === 'super_admin')) return <Redirect href="/team" />

  const set = <K extends keyof TeamForm>(k: K, v: TeamForm[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => { const n = { ...e }; delete n[k as string]; delete n.form; return n }); setNotice(null) }
  const toggle = (k: string) => set('permissions', form.permissions.includes(k) ? form.permissions.filter((x) => x !== k) : [...form.permissions, k])

  function validate() {
    const e: Record<string, string> = {}
    if (!editingId) {
      if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = tr('اكتب إيميل صحيح', 'Enter a valid email')
      if (form.phone && !/^01[0-9]{9}$/.test(form.phone)) e.phone = tr('الرقم 11 رقم ويبدأ بـ 01', '11 digits starting with 01')
      if (form.password && form.password.length < 6) e.password = tr('كلمة السر 6 أحرف أو أكتر', 'At least 6 characters')
    }
    if (form.permissions.length === 0) e.permissions = tr('اختار صلاحية واحدة على الأقل', 'Pick at least one permission')
    return e
  }
  function save(stay: boolean) {
    const e = validate(); setErrors(e); setNotice(null)
    if (Object.keys(e).length) return
    mut.mutate(undefined, {
      onSuccess: (members) => {
        if (!stay) { router.back(); return }
        setNotice(tr('تم الحفظ ✓', 'Saved ✓'))
        if (!editingId) { const created = members.find((m) => m.email.toLowerCase() === form.email.trim().toLowerCase()); if (created) router.replace(`/team/edit/${created.user_id}`) }
      },
      onError: (err) => {
        const b = err as { errors?: Record<string, string[]>; message?: string }
        const next: Record<string, string> = {}
        Object.entries(b.errors ?? {}).forEach(([k, v]) => { next[k] = v[0] })
        setErrors(Object.keys(next).length ? next : { form: b.message || tr('تعذّر الحفظ', 'Could not save') })
      },
    })
  }

  return (
    <Screen title={editingId ? tr('تعديل شخص في الفريق', 'Edit team member') : tr('إضافة شخص للفريق', 'Add a team member')} subtitle={member?.name} back
      footer={<View style={{ gap: 8 }}>{notice ? <Notice tone="ok" small>{notice}</Notice> : null}<Row gap={10}><Button style={{ flex: 1 }} variant="ghost" label={tr('حفظ والبقاء', 'Save & stay')} loading={mut.isPending} onPress={() => save(true)} /><Button style={{ flex: 1 }} icon="checkmark" label={tr('حفظ', 'Save')} loading={mut.isPending} onPress={() => save(false)} /></Row></View>}>
      {errors.form || errors.user ? <Notice tone="danger">{errors.form || errors.user}</Notice> : null}
      {!editingId ? (
        <Card style={{ gap: 16 }}>
          <Notice tone="warn" small>{tr('لو الإيميل ده ليه حساب بالفعل هيتربط بمتجرك بنفس كلمة سره. لو جديد اكتب الاسم وكلمة السر.', 'If this email already has an account it is linked to your store with its own password. For a new person enter a name and a password.')}</Notice>
          <Field label={tr('الإيميل', 'Email')} required error={errors.email}><Input ltr autoCapitalize="none" keyboardType="email-address" value={form.email} onChangeText={(v) => set('email', v)} testID="team-email" /></Field>
          <Field label={tr('الاسم (لحساب جديد)', 'Name (new account)')} error={errors.name}><Input value={form.name} onChangeText={(v) => set('name', v)} /></Field>
          <Field label={tr('كلمة السر (لحساب جديد)', 'Password (new account)')} error={errors.password}>
            <PasswordInput value={form.password} onChangeText={(v) => set('password', v)} show={show} onToggle={() => setShow(!show)} autoComplete="off" />
          </Field>
          <Field label={tr('التليفون', 'Phone')} error={errors.phone}><Input ltr keyboardType="phone-pad" placeholder="01xxxxxxxxx" value={form.phone} onChangeText={(v) => set('phone', v)} /></Field>
        </Card>
      ) : <Card><T size={16} weight="700">{member?.name}</T><T size={13} color={colors.muted}>{member?.email}</T></Card>}
      <Card style={{ gap: 14 }}>
        <Field label={tr('الدور', 'Role')} error={errors.role}>
          <Pills scroll={false} value={form.role} onChange={(v) => set('role', v)} options={(data?.roles ?? ['owner', 'manager', 'staff']).map((r) => ({ value: r, label: ar ? ROLE_LABEL[r]?.ar ?? r : ROLE_LABEL[r]?.en ?? r }))} />
        </Field>
        {editingId ? <Field label={tr('الحالة', 'Status')}><Pills scroll={false} value={form.status} onChange={(v) => set('status', v)} options={[{ value: 'active', label: tr('نشط', 'Active') }, { value: 'suspended', label: tr('موقوف', 'Suspended') }]} /></Field> : null}
      </Card>
      <Card style={{ gap: 4 }}>
        <T size={15} weight="700">{tr('الصلاحيات', 'Permissions')}</T>
        {(data?.permissions ?? []).map((p) => <Check key={p.key} checked={form.permissions.includes(p.key)} disabled={!!mine && !mine.includes(p.key)} label={ar ? p.ar : p.en} onChange={() => toggle(p.key)} />)}
        {errors.permissions ? <Notice tone="danger" small>{errors.permissions}</Notice> : null}
        <T size={12} color={colors.muted}>{tr('ما تقدرش تدّي صلاحية ما معاكش.', 'You cannot give a permission you do not have yourself.')}</T>
      </Card>
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
