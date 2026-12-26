export function formatMoney(amount: number, currency = 'EGP', locale = 'ar-EG') {
  try { return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: Number.isInteger(Number(amount)) ? 0 : 2, maximumFractionDigits: 2 }).format(amount) }
  catch { return `${Number(amount).toFixed(2)} ${currency}` }
}
export function formatDate(value: string | number | Date, locale = 'ar-EG') {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  try { return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(d) } catch { return d.toISOString().slice(0, 16).replace('T', ' ') }
}
export function initials(name: string) {
  return (name || 'M').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}
/** Rich text (HTML from the web editor) → plain text with line breaks, for editing on a phone. */
export function htmlToText(html: string): string {
  if (!html) return ''
  if (!/<[a-z][\s\S]*>/i.test(html)) return html
  return html.replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n').replace(/<li[^>]*>/gi, '• ').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim()
}
/** Plain text typed on the phone → simple safe HTML (the server sanitises again). */
export function textToHtml(text: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return text.trim().split(/\n{2,}/).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')
}
