import { Platform } from 'react-native'
import { api, requestRaw } from '@/core/http'
import { qs } from '@/core/query'
import type { ImageFile, Paginated, ProductFormValues, ProductOptions, ProductSummary } from '@/lib/types'

type ListParams = { q?: string; status?: string; page?: number; perPage?: number; hidden?: boolean; color?: string }
const S = (st: number) => `/api/merchant/v1/stores/${st}`

export const fetchProducts = (st: number, p: ListParams = {}) =>
  requestRaw<Paginated<ProductSummary>>(`${`${S(st)}/products`}${qs({ q: p.q, status: p.status && p.status !== 'all' ? p.status : '', page: p.page, per_page: p.perPage })}`)
export const fetchProduct = (st: number, id: number) => api.get<ProductSummary>(`${S(st)}/products/${id}`)
export const fetchProductOptions = (st: number) => api.get<ProductOptions>(`${S(st)}/product-options`)
export const deleteProduct = async (st: number, id: number) => { await api.del(`${S(st)}/products/${id}`) }
/** Sets the stock on hand of one product (null = stop tracking it). */
export const setProductStock = (st: number, id: number, stock: number | null) => api.put<ProductSummary>(`${S(st)}/products/${id}/stock`, { stock })

async function appendFile(fd: FormData, field: string, f: ImageFile) {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(f.uri)).blob()
    fd.append(field, blob, f.name)
  } else {
    fd.append(field, { uri: f.uri, name: f.name, type: f.type } as unknown as Blob)
  }
}

/** Multipart body, same field names the backend (and the web portal) use. Update goes as POST + _method=PUT so files survive. */
async function productBody(v: ProductFormValues, isUpdate: boolean): Promise<FormData> {
  const fd = new FormData()
  if (isUpdate) fd.append('_method', 'PUT')
  const text: (keyof ProductFormValues)[] = ['name', 'name_en', 'short_subject', 'short_subject_en', 'description', 'description_en', 'price', 'old_price', 'cost_price', 'status', 'product_type_id', 'meta_title', 'meta_title_en', 'meta_description', 'meta_description_en', 'meta_keywords', 'meta_keywords_en', 'canonical_url']
  for (const k of text) { const val = v[k] as string | number | undefined; if (val !== undefined && val !== null) fd.append(k, String(val)) }
  fd.append('is_purchasable', v.is_purchasable ? '1' : '0')
  fd.append('sync_tags', '1')
  v.tag_ids.forEach((id) => fd.append('tag_ids[]', String(id)))
  if (v.large_image) await appendFile(fd, 'large_image', v.large_image)
  if (v.small_image) await appendFile(fd, 'small_image', v.small_image)
  if (v.remove_large_image) fd.append('remove_large_image', '1')
  if (v.remove_small_image) fd.append('remove_small_image', '1')
  for (const g of v.gallery || []) await appendFile(fd, 'gallery[]', g)
  ;(v.removed_gallery_ids || []).forEach((id) => fd.append('removed_gallery_ids[]', String(id)))
  return fd
}
export async function saveProduct(st: number, payload: ProductFormValues, id?: number) {
  return id ? api.post<ProductSummary>(`${S(st)}/products/${id}`, await productBody(payload, true)) : api.post<ProductSummary>(`${S(st)}/products`, await productBody(payload, false))
}

