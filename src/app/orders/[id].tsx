import { useState } from 'react'
import { Linking, Share, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { useI18n } from '@/lib/i18n-context'
import { colors } from '@/lib/theme'
import { fetchOrder, fetchOrderPrint, orderAction, setOrderStatus, type OrderPatch } from '@/modules/orders/api'
import { formatDate, formatMoney } from '@/lib/utils'
import { SITE_BASE } from '@/core/http'
import { Badge, Button, Card, Confirm, ErrorBox, Field, Input, Loading, Notice, Pills, Row, Screen, SectionTitle, T, Thumb, statusLabel, statusTone } from '@/components/ui'
import { CourierRequest } from '@/components/CourierRequest'

export default function OrderDetails() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const orderId = Number(id)
  const { t, tr, lang, locale } = useI18n()
  const { currentStoreId, can } = useAuth()
  const qc = useQueryClient()
  const [carrier, setCarrier] = useState('Bosta')
  const [tracking, setTracking] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonErr, setReasonErr] = useState<string | null>(null)
  const { data: order, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['order', currentStoreId, orderId], queryFn: () => fetchOrder(currentStoreId as number, orderId), enabled: !!currentStoreId && !!orderId })
  const done = () => { setError(null); setRejecting(false); qc.invalidateQueries({ queryKey: ['order', currentStoreId, orderId] }); qc.invalidateQueries({ queryKey: ['orders', currentStoreId] }); qc.invalidateQueries({ queryKey: ['overview', currentStoreId] }) }
  const fail = (e: unknown) => { setRejecting(false); setError((e as { message?: string })?.message || t('error')) }
  const act = useMutation({ mutationFn: (p: { action: 'accept' | 'reject' | 'prepare' | 'ship'; body?: unknown }) => orderAction(currentStoreId as number, orderId, p.action, p.body), onSuccess: done, onError: fail })
  const patch = useMutation({ mutationFn: (p: OrderPatch) => setOrderStatus(currentStoreId as number, orderId, p), onSuccess: done, onError: fail })
  const busy = act.isPending || patch.isPending
  const manage = can('orders.manage')

  async function shareInvoice(format: 'a4' | 'receipt') {
    try {
      const p = await fetchOrderPrint(currentStoreId as number, orderId, format)
      const lines = [`${p.storeName} — ${p.code}`, formatDate(p.createdAt, locale), '', ...(p.customerName ? [`${t('customer')}: ${p.customerName}`] : p.customerFirstName ? [`${t('customer')}: ${p.customerFirstName}`] : []),
        ...(p.customerPhone ? [`${t('phone')}: ${p.customerPhone}`] : []), ...(p.address ? [p.address] : p.area ? [p.area] : []), '',
        ...p.items.map((i) => `${i.name} × ${i.quantity} = ${formatMoney(i.total, p.currency, locale)}`), '',
        ...(p.couponDiscount ? [`${tr('خصم كوبون', 'Coupon')} ${p.couponCode}: − ${formatMoney(p.couponDiscount, p.currency, locale)}`] : []),
        `${t('total')}: ${formatMoney(p.netTotal ?? p.total, p.currency, locale)}`]
      await Share.share({ message: lines.join('\n') })
    } catch (e) { setError((e as { message?: string })?.message || t('error')) }
  }

  if (isLoading) return <Screen title={t('orderDetails')} back><Loading /></Screen>
  if (isError || !order) return <Screen title={t('orderDetails')} back><ErrorBox message={tr('مقدرناش نحمّل الطلب.', 'Could not load the order.')} onRetry={() => refetch()} /></Screen>

  const pending = order.status === 'pending'
  const accepted = order.status === 'success'
  const rejected = order.status === 'failed'
  const delivery = order.deliveryStatus
  const siteUrl = SITE_BASE ? `${SITE_BASE}/orders/${order.code || order.id}` : null

  return (
    <Screen title={`${t('orderDetails')} ${order.code}`} subtitle={formatDate(order.createdAt, locale)} back onRefresh={() => refetch()} refreshing={isRefetching}>
      {order.sharedWithOthers ? <Notice tone="warn">{t('sharedOrderNote')}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <Card style={{ gap: 12 }}>
        <SectionTitle title={t('orderStatus')} />
        <Row gap={8}><Badge label={statusLabel(order.status, lang)} tone={statusTone(order.status)} />{order.cancelReason ? <T size={12.5} color={colors.muted} style={{ flex: 1 }}>{order.cancelReason}</T> : null}</Row>
        {pending ? <T size={12.5} color={colors.muted}>{t('awaitingAdminNote')}</T> : null}
        {rejected ? <T size={12.5} color={colors.muted}>{t('rejectedByAdminNote')}</T> : null}
        {pending && manage ? (
          <Row gap={10}>
            <Button style={{ flex: 1 }} label={t('acceptOrder')} icon="checkmark-circle" loading={act.isPending && act.variables?.action === 'accept'} disabled={busy} onPress={() => act.mutate({ action: 'accept' })} />
            <Button style={{ flex: 1 }} variant="danger" label={t('rejectOrder')} icon="close-circle" disabled={busy} onPress={() => { setReason(''); setReasonErr(null); setRejecting(true) }} />
          </Row>
        ) : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title={t('items')} />
        {order.items.map((item) => (
          <Row key={item.id} gap={12}>
            <Thumb uri={item.image} size={46} />
            <View style={{ flex: 1 }}><T size={15} weight="600">{item.name}</T><T size={13} color={colors.muted}>{t('quantity')}: {item.quantity} × {formatMoney(item.price, 'EGP', locale)}</T></View>
            <T size={15} weight="700">{formatMoney(item.total, 'EGP', locale)}</T>
          </Row>
        ))}
        <View style={{ height: 1, backgroundColor: colors.line }} />
        <Row style={{ justifyContent: 'space-between' }}><T size={15} weight="700">{order.sharedWithOthers ? t('yourPartTotal') : t('total')}</T><T size={17} weight="700">{formatMoney(order.total, 'EGP', locale)}</T></Row>
        {order.couponDiscount ? (
          <View style={{ gap: 4 }} testID="order-coupon">
            <Row style={{ justifyContent: 'space-between' }}><T size={13}>{tr('خصم كوبون متجرك', 'Your coupon')} {order.couponCode}</T><T size={13}>− {formatMoney(order.couponDiscount, 'EGP', locale)}</T></Row>
            <Row style={{ justifyContent: 'space-between' }}><T size={14} weight="700">{tr('بعد الخصم', 'After the coupon')}</T><T size={14} weight="700">{formatMoney(order.netTotal ?? order.total, 'EGP', locale)}</T></Row>
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionTitle title={t('customer')} />
        <T size={16} weight="600">{order.customerName}</T>
        {order.address ? <T size={14} color={colors.muted}>{order.address}</T> : null}
        {order.notes ? <Notice tone="muted" small>{order.notes}</Notice> : null}
        {order.customerPhone ? (
          <Row gap={10}>
            <Button style={{ flex: 1 }} small variant="soft" icon="call" label={order.customerPhone} onPress={() => Linking.openURL(`tel:${order.customerPhone}`)} />
            <Button small variant="ghost" icon="logo-whatsapp" label="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${String(order.customerPhone).replace(/^0/, '20').replace(/\D/g, '')}`)} />
          </Row>
        ) : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title={t('deliveryStatusLabel')} />
        <Row gap={8}><Badge label={statusLabel(delivery, lang)} tone={statusTone(delivery)} />{order.trackingNumber ? <T size={12.5} color={colors.muted}>{order.courier} {order.trackingNumber}</T> : null}</Row>
        {accepted ? (
          <View style={{ gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12 }}>
            <T size={14} weight="700">{t('pickupAddress')}</T>
            <T size={13.5} color={colors.muted}>{order.pickupAddress || t('warehouseNotSet')}</T>
            <CourierRequest order={order} canRequest={delivery === 'pending' || delivery === 'processing'} onError={setError} />
          </View>
        ) : null}
        {accepted && manage ? (
          <View style={{ gap: 12 }}>
            {delivery === 'pending' ? <Button variant="soft" icon="cube" label={t('prepare')} loading={act.isPending && act.variables?.action === 'prepare'} disabled={busy} onPress={() => act.mutate({ action: 'prepare' })} /> : null}
            {delivery === 'pending' || delivery === 'processing' ? (
              <View style={{ gap: 12 }}>
                <Field label={t('carrier')}><Input value={carrier} onChangeText={setCarrier} /></Field>
                <Field label={t('trackingNumber')}><Input value={tracking} onChangeText={setTracking} placeholder="TRK-..." ltr autoCapitalize="characters" /></Field>
                <Button icon="send" label={t('createShipment')} disabled={busy} loading={act.isPending && act.variables?.action === 'ship'} onPress={() => act.mutate({ action: 'ship', body: { carrier, tracking_number: tracking } })} />
              </View>
            ) : null}
            {delivery === 'on-delivery' ? <Button icon="checkmark-done" label={t('markDelivered')} disabled={busy} loading={patch.isPending} onPress={() => patch.mutate({ delivery_status: 'completed' })} /> : null}
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title={t('paymentStatus')} />
        {order.canChangePayment !== false && accepted && manage ? (
          <Pills scroll={false} value={order.paymentStatus} onChange={(v) => !busy && patch.mutate({ payment_status: v as OrderPatch['payment_status'] })}
            options={(['pending', 'accepted', 'rejected', 'canceled'] as const).map((s) => ({ value: s, label: statusLabel(s, lang) }))} />
        ) : <Badge label={statusLabel(order.paymentStatus, lang)} tone={statusTone(order.paymentStatus)} />}
        {order.canChangePayment === false ? <T size={12.5} color={colors.muted}>{t('paidOnlineNote')}</T> : null}
      </Card>

      <Row gap={10}>
        <Button style={{ flex: 1 }} small variant="ghost" icon="document-text-outline" label={t('printA4')} onPress={() => shareInvoice('a4')} />
        <Button style={{ flex: 1 }} small variant="ghost" icon="receipt-outline" label={t('printReceipt')} onPress={() => shareInvoice('receipt')} />
      </Row>
      {siteUrl ? <Button small variant="ghost" icon="open-outline" label={t('onSite')} onPress={() => Linking.openURL(siteUrl)} /> : null}

      <Confirm visible={rejecting} danger title={t('rejectOrder')} message={t('rejectConfirm')} confirmLabel={t('rejectOrder')} loading={act.isPending} onClose={() => setRejecting(false)}
        onConfirm={() => { if (reason.trim().length >= 3) act.mutate({ action: 'reject', body: { reason: reason.trim() } }); else setReasonErr(t('rejectReasonLabel')) }}>
        <Field label={t('rejectReasonLabel')} required error={reasonErr}><Input value={reason} onChangeText={setReason} /></Field>
      </Confirm>
    </Screen>
  )
}

export { ScreenError as ErrorBoundary } from '@/components/ScreenError'
