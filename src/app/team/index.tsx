import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchTeam, removeTeamMember } from '@/modules/team/api'
import { ROLE_LABEL } from '@/modules/team/labels'
import { initials } from '@/lib/utils'
import type { TeamMember } from '@/lib/types'
import { Badge, Button, Card, Confirm, Empty, ErrorBox, IconButton, Loading, Notice, Row, Screen, T } from '@/components/ui'

export default function Team() {
  const { tr, ar } = useI18n()
  const { currentStoreId, user } = useAuth()
  const qc = useQueryClient()
  const [removing, setRemoving] = useState<TeamMember | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['team', currentStoreId], queryFn: () => fetchTeam(currentStoreId as number), enabled: !!currentStoreId })
  const del = useMutation({
    mutationFn: (m: TeamMember) => removeTeamMember(currentStoreId as number, m.user_id),
    onSuccess: () => { setRemoving(null); setError(null); qc.invalidateQueries({ queryKey: ['team', currentStoreId] }) },
    onError: (e) => { setRemoving(null); setError((e as Error).message) },
  })
  const label = (key: string) => { const p = data?.permissions.find((x) => x.key === key); return p ? (ar ? p.ar : p.en) : key }
  const members = data?.members ?? []

  return (
    <Screen title={tr('فريق المتجر', 'Store team')} subtitle={tr('ضيف أشخاص وحدد اللي يقدروا يعملوه', 'Add people and choose what they may do')} back onRefresh={() => refetch()} refreshing={isRefetching}
      action={<IconButton icon="person-add" tone="brand" label={tr('إضافة شخص', 'Add a person')} onPress={() => router.push('/team/edit/new')} />}>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {isLoading ? <Loading /> : isError ? <ErrorBox message={tr('مقدرناش نحمّل الفريق (محتاج صلاحية إدارة الفريق).', 'Could not load the team (needs the team permission).')} onRetry={() => refetch()} /> : members.length === 0 ? <Card><Empty text={tr('مفيش أشخاص لسه.', 'No people yet.')} icon="people-outline" /></Card> : members.map((m) => {
        const isMe = m.email === user?.email
        const locked = m.role === 'super_admin' || isMe
        return (
          <Card key={m.user_id} style={{ gap: 10 }}>
            <Row gap={12}>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}><T size={16} weight="700" color={colors.brand}>{initials(m.name)}</T></View>
              <View style={{ flex: 1 }}>
                <T size={16} weight="700" numberOfLines={1}>{m.name}{isMe ? ` (${tr('أنت', 'you')})` : ''}</T>
                <T size={12.5} color={colors.muted} numberOfLines={1}>{m.email}{m.phone ? ` · ${m.phone}` : ''}</T>
              </View>
            </Row>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              <Badge label={ar ? ROLE_LABEL[m.role].ar : ROLE_LABEL[m.role].en} tone={m.role === 'super_admin' ? 'brand' : 'muted'} />
              <Badge label={m.status === 'active' ? tr('نشط', 'Active') : tr('موقوف', 'Suspended')} tone={m.status === 'active' ? 'ok' : 'warn'} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {m.permissions.map((k) => <View key={k} style={{ backgroundColor: colors.stone, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}><T size={11.5} color="#57534e">{label(k)}</T></View>)}
            </View>
            {locked ? (m.role === 'super_admin' ? <T size={12} color={colors.muted}>{tr('بتغيّره إدارة المنصة', 'Changed by the platform')}</T> : null) : (
              <Row gap={10}>
                <Button small variant="soft" icon="create-outline" label={tr('تعديل', 'Edit')} style={{ flex: 1 }} onPress={() => router.push(`/team/edit/${m.user_id}`)} />
                <Pressable onPress={() => setRemoving(m)} hitSlop={8} accessibilityLabel={tr('إزالة', 'Remove')} style={{ padding: 8 }}><Ionicons name="person-remove-outline" size={22} color={colors.danger} /></Pressable>
              </Row>
            )}
          </Card>
        )
      })}
      <Confirm visible={!!removing} danger title={tr('إزالة من المتجر', 'Remove from store')} message={removing ? tr(`هتشيل ${removing.name} (${removing.email}) من فريق المتجر. حسابه نفسه مش هيتمسح.`, `${removing.name} (${removing.email}) will be removed from the team. Their account is kept.`) : ''}
        confirmLabel={tr('إزالة', 'Remove')} loading={del.isPending} onClose={() => setRemoving(null)} onConfirm={() => removing && del.mutate(removing)} />
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
