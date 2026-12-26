export type Locale = 'ar' | 'en'

/** A picture chosen on the phone (from the gallery or camera), ready to upload. */
export type ImageFile = { uri: string; name: string; type: string }

export type MerchantUser = {
  id: number
  name: string
  email?: string | null
  phone?: string | null
  username?: string | null
}

export type MerchantStore = {
  id: number
  name: string
  slug?: string
  logo?: string | null
  role?: string
  /** What the signed-in person may do in this store (the server enforces it; this only decides what to show). */
  permissions?: string[]
  /** The store's pickup warehouse in ABS. Set by the administration only; the store can read it, never change it. */
  warehouse?: { configured: boolean; address: string | null }
}

export type TeamMember = {
  user_id: number
  name: string
  email: string
  phone: string | null
  role: 'super_admin' | 'owner' | 'manager' | 'staff'
  status: 'active' | 'suspended'
  permissions: string[]
  custom_permissions: boolean
  shared: boolean
}

export type TeamData = { members: TeamMember[]; permissions: { key: string; ar: string; en: string }[]; roles: string[] }

export type TeamForm = { email: string; name: string; phone: string; password: string; role: string; status: 'active' | 'suspended'; permissions: string[] }

export type AuthState = {
  user: MerchantUser | null
  stores: MerchantStore[]
  currentStoreId: number | null
  token?: string | null
}

export type DashboardOverview = {
  orders: {
    total: number
    new: number
    pending: number
    processing: number
    shipped: number
    completed: number
    cancelled: number
  }
  sales: { total: number; currency: string }
  recentOrders: OrderSummary[]
  lowStockProducts: ProductSummary[]
}

export type OrderSummary = {
  id: number
  couponCode?: string | null
  couponDiscount?: number
  netTotal?: number
  code: string
  customerName: string
  total: number
  paymentStatus: string
  deliveryStatus: string
  status: string
  createdAt: string
  /** This store's part only (never the order's grand total, which includes other stores). */
  itemsCount?: number
  paymentType?: string | null
  /** The order is split across several stores; the merchant sees and moves only their own part. */
  sharedWithOthers?: boolean
  /** The store's own tidy-up: hidden from the default list, and a row colour (never changes the order). */
  hidden?: boolean
  color?: string | null
  courierRequestedAt?: string | null
  absAwb?: string | null
}

export type OrderDetail = OrderSummary & {
  items: OrderItem[]
  customerPhone?: string | null
  address?: string | null
  notes?: string | null
  canAccept?: boolean
  canReject?: boolean
  canPrepare?: boolean
  canShip?: boolean
  courier?: string | null
  /** The store asked for a courier; the administration confirms the booking. */
  courierRequestedAt?: string | null
  /** The ABS waybill once the courier is booked. */
  absAwb?: string | null
  /** Where the courier collects this store's parcel (the store's warehouse). */
  pickupAddress?: string | null
  trackingNumber?: string | null
  shippedAt?: string | null
  cancelReason?: string | null
  /** false when the order is paid online through the platform. */
  canChangePayment?: boolean
}

export type OrderPrint = {
  couponCode?: string | null
  couponDiscount?: number
  netTotal?: number
  format: 'a4' | 'receipt'
  code: string
  createdAt: string
  storeName: string
  items: { name: string; quantity: number; price: number; total: number }[]
  total: number
  paymentType?: string | null
  paymentStatus: string
  currency: string
  // receipt only (limited data)
  customerFirstName?: string
  area?: string
  // a4 only
  customerName?: string
  customerPhone?: string | null
  address?: string | null
  notes?: string | null
  deliveryStatus?: string
  status?: string
  courier?: string | null
  trackingNumber?: string | null
  sharedWithOthers?: boolean
}

export type OrderItem = {
  id: number
  productId?: number | null
  name: string
  quantity: number
  price: number
  total: number
  image?: string | null
}

export type ProductSummary = {
  id: number
  name: string
  sku?: string | null
  price: number
  stock?: number | null
  status: 'active' | 'inactive' | 'draft' | string
  image?: string | null
  category?: string | null
  slug?: string
  old_price?: number | null
  cost_price?: number | null
  profit_price?: number | null
  is_purchasable?: boolean
  product_type_id?: number | null
  large_image?: string | null
  small_image?: string | null
  gallery?: { id: number; url: string }[]
  tag_ids?: number[]
  name_translations?: Record<string, string>
  short_subject?: Record<string, string>
  description?: Record<string, string> | string
  canonical_url?: string | null
  meta_keywords?: Record<string, string>
  meta_title?: Record<string, string> | string
  meta_description?: Record<string, string> | string
}

export type ProductOptions = {
  product_types: { id: number; name: Record<string, string> }[]
  tags: { id: number; name: Record<string, string> }[]
}

/** What the product form sends. Files are sent as multipart; empty ones are left out. */
export type ProductFormValues = {
  name: string; name_en: string
  short_subject: string; short_subject_en: string
  description: string; description_en: string
  price: number | ''; old_price: number | ''; cost_price: number | ''
  status: string; is_purchasable: boolean
  product_type_id: number | ''
  tag_ids: number[]
  meta_title: string; meta_title_en: string
  meta_description: string; meta_description_en: string
  meta_keywords: string; meta_keywords_en: string
  canonical_url: string
  large_image?: ImageFile | null; small_image?: ImageFile | null
  remove_large_image?: boolean; remove_small_image?: boolean
  gallery?: ImageFile[]; removed_gallery_ids?: number[]
}

export type NotificationItem = {
  id: string
  title: string
  body?: string
  type: 'order' | 'inventory' | 'shipping' | 'system' | string
  createdAt: string
  readAt?: string | null
  href?: string
}

export type Paginated<T> = {
  data: T[]
  meta: { currentPage: number; lastPage: number; perPage: number; total: number }
}

export type CouponProduct = { id: number; name: string; image: string | null; price: number }

/** A store's own coupon. `locked` = the administration stopped it: the store may only look. */
export type Coupon = {
  id: number
  code: string
  title: string | null
  is_active: boolean
  locked: boolean
  trashed: boolean
  state: 'running' | 'off' | 'scheduled' | 'expired'
  discount_type: 'percent' | 'fixed'
  value: number
  max_discount: number | null
  min_amount: number | null
  starts_at: string | null
  ends_at: string | null
  usage_limit: number | null
  per_user_limit: number | null
  scope: 'all' | 'selected'
  product_ids: number[]
  products: CouponProduct[]
  used?: number
  held?: number
  discountGiven?: number
  uses?: { id: number; status: string; orderId: number | null; orderCode: string | null; discount: number; createdAt: string | null }[]
}

export type CouponForm = {
  code: string
  title: string
  is_active: boolean
  discount_type: 'percent' | 'fixed'
  value: string
  max_discount: string
  min_amount: string
  starts_at: string
  ends_at: string
  usage_limit: string
  per_user_limit: string
  scope: 'all' | 'selected'
  product_ids: number[]
}

export type CouponList = { data: Coupon[]; meta: { currentPage: number; lastPage: number; perPage: number; total: number; enabled: boolean } }
