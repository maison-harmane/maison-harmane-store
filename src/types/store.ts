export type Language = 'ar' | 'fr' | 'en';
export type Theme = 'dark' | 'light';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type CategoryId = 'all' | 'men' | 'women' | 'unisex';
export type ScentFamilyId = 'all' | 'oud' | 'vanilla' | 'fresh' | 'woody';
export type BottleColor = 'black' | 'beige';
export type BottleSize = '30ml' | '50ml' | '100ml';
export type AdminTab = 'orders' | 'coupons' | 'reviews' | 'subscribers' | 'marketing' | 'assets';
export type AdminStudioTab =
  | 'dashboard'
  | 'orders'
  | 'abandoned'
  | 'crm'
  | 'leaderboard'
  | 'fulfillment'
  | 'perfumes'
  | 'articles'
  | 'inventory'
  | 'calculator'
  | 'finance'
  | 'team'
  | 'audit'
  | 'coupons'
  | 'reviews'
  | 'subscribers'
  | 'marketing'
  | 'assets';

export type StaffRole = 'owner' | 'manager' | 'confirmer';

export type PolicyKey =
  | 'privacy'
  | 'security'
  | 'purchasing'
  | 'payment'
  | 'shipping'
  | 'returns'
  | 'terms'
  | 'contact';

export type AssetSlotKey =
  | 'heroDark'
  | 'heroLight'
  | 'heroVideo'
  | 'bottleBlackDark'
  | 'bottleBeigeDark'
  | 'bottleBlackLight'
  | 'bottleBeigeLight'
  | 'logoFullDark'
  | 'logoFullLight'
  | 'monogramDark'
  | 'monogramLight'
  | 'wordmarkDark'
  | 'proofPackaging'
  | 'proofBottle'
  | 'proofCraft'
  | 'proofDelivery';

export type CustomAssetsMap = Partial<Record<AssetSlotKey, string>>;

export interface BrandLiveConfig {
  brandNameTop: string;
  brandNameMain: string;
  brandNameAr: string;
  tagline: string;
  heroHeadlineAr: string;
  heroHeadlineFr: string;
  heroHeadlineEn: string;
  heroSubheadlineAr: string;
  heroSubheadlineFr: string;
  heroSubheadlineEn: string;
  announcementAr: string;
  announcementFr: string;
  announcementEn: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  phoneDisplay: string;
  blendLogos: boolean;
  assets: CustomAssetsMap;
  updatedAt?: string;
}

export interface TrilingualText {
  ar: string;
  fr: string;
  en: string;
}

export type PerfumeScentDirection =
  | 'oriental'
  | 'woody'
  | 'gourmand'
  | 'fresh'
  | 'floral'
  | 'leather';

export type PerfumeSeason = 'all' | 'winter' | 'summer' | 'night';

export interface StoreSizeAvailability {
  size30Available: boolean;
  size50Available: boolean;
  size100Available: boolean;
}

export interface Perfume {
  sku: string;
  displaySku?: string;
  name: string;
  localizedName?: TrilingualText;
  category: Exclude<CategoryId, 'all'>;
  defaultBottle: BottleColor;
  top: TrilingualText;
  heart: TrilingualText;
  base: TrilingualText;
  customImageUrl?: string;
  customImageUrlDark?: string;
  customImageUrlLight?: string;
  size30Available?: boolean;
  size50Available?: boolean;
  size100Available?: boolean;
  inStock?: boolean;
  hidden?: boolean;
  isCustom?: boolean;
  costPriceMad?: number;
  price30Mad?: number;
  price50Mad?: number;
  price100Mad?: number;
  compareAt50Mad?: number;
  inspiredBy?: string;
  scentFamily?: PerfumeScentDirection;
  season?: PerfumeSeason;
  longevityScore?: number;
  sillageScore?: number;
  displayOrder?: number;
  marketingHook?: TrilingualText;
  imageAlt?: TrilingualText;
  imageTitle?: TrilingualText;
  imageCaption?: TrilingualText;
  seoTitle?: TrilingualText;
  seoDescription?: TrilingualText;
  seoImageFilename?: string;
  seoKeywords?: string[];
}

export interface DynamicPerfumeRecord {
  sku: string;
  displaySku?: string;
  name: string;
  localizedName?: TrilingualText;
  category: Exclude<CategoryId, 'all'>;
  defaultBottle: BottleColor;
  top: TrilingualText;
  heart: TrilingualText;
  base: TrilingualText;
  customImageUrl?: string;
  customImageUrlDark?: string;
  customImageUrlLight?: string;
  size30Available?: boolean;
  size50Available?: boolean;
  size100Available?: boolean;
  inStock: boolean;
  hidden: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isCustom: boolean;
  costPriceMad?: number;
  price30Mad?: number;
  price50Mad?: number;
  price100Mad?: number;
  compareAt50Mad?: number;
  inspiredBy?: string;
  scentFamily?: PerfumeScentDirection;
  season?: PerfumeSeason;
  longevityScore?: number;
  sillageScore?: number;
  displayOrder?: number;
  marketingHook?: TrilingualText;
  imageAlt?: TrilingualText;
  imageTitle?: TrilingualText;
  imageCaption?: TrilingualText;
  seoTitle?: TrilingualText;
  seoDescription?: TrilingualText;
  seoImageFilename?: string;
  seoKeywords?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type SeoArticleCategory =
  | 'guide'
  | 'seasons'
  | 'longevity'
  | 'gifting'
  | 'niche';

export interface SeoArticleSection {
  heading: TrilingualText;
  body: TrilingualText;
}

export interface SeoArticleFaq {
  question: TrilingualText;
  answer: TrilingualText;
}

export interface SeoArticleRecord {
  slug: string;
  category: SeoArticleCategory;
  readTimeMin: number;
  eyebrow: TrilingualText;
  title: TrilingualText;
  excerpt: TrilingualText;
  seoTitle?: TrilingualText;
  seoDescription?: TrilingualText;
  coverImageUrl?: string;
  coverImageAlt?: TrilingualText;
  keywords?: string[];
  featuredSkus: string[];
  sections: SeoArticleSection[];
  faq?: SeoArticleFaq[];
  authorName?: string;
  published: boolean;
  isBuiltIn?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScentFamily {
  id: Exclude<ScentFamilyId, 'all'>;
  season: TrilingualText;
  title: TrilingualText;
  desc: TrilingualText;
  skus: string[];
}

export interface PackPreset {
  id: string;
  featured: boolean;
  size: BottleSize;
  price: number;
  regularPrice: number;
  bottlePreview: 'mixed' | 'couple' | 'royal';
  skus: string[];
  tag: TrilingualText;
  title: TrilingualText;
  desc: TrilingualText;
}

export type PackBoxStyle = 'men' | 'women';

export interface CartItem {
  id: string;
  type: 'single' | 'pack';
  sku: string;
  displaySku: string;
  name: string;
  size: BottleSize;
  bottleColor: BottleColor;
  unitPrice: number;
  qty: number;
  packSkus?: string[];
  packSummary?: string;
  packBoxStyle?: PackBoxStyle;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  city: string;
  address: string;
  giftNote?: string;
}

export type OrderStatus =
  | 'جديد'
  | 'قيد التأكيد'
  | 'لا يجيب 1'
  | 'لا يجيب 2'
  | 'لا يجيب 3'
  | 'مؤجّل'
  | 'تم التأكيد'
  | 'قيد التغليف'
  | 'قيد التوصيل'
  | 'تم التسليم'
  | 'ملغي'
  | 'روتور';

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'جديد',
  'قيد التأكيد',
  'لا يجيب 1',
  'لا يجيب 2',
  'لا يجيب 3',
  'مؤجّل',
  'تم التأكيد',
  'قيد التغليف',
  'قيد التوصيل',
  'تم التسليم',
  'ملغي',
  'روتور',
];

export interface OrderActivityEntry {
  at: string;
  byName: string;
  byEmail: string;
  status: OrderStatus;
  note?: string;
}

export type OrderSource = 'storefront' | 'whatsapp' | 'instagram' | 'tiktok' | 'phone';

export type MoroccanCourierPreset = 'standard' | 'ozons' | 'cathedis' | 'sendit' | 'ameex';

export interface OrderRecord {
  id: string;
  date: string;
  customer: CustomerInfo;
  items: Array<{
    name: string;
    displaySku: string;
    size: BottleSize;
    bottleColor: BottleColor;
    qty: number;
    unitPrice: number;
    packSummary?: string;
  }>;
  subtotal: number;
  couponCode?: string;
  discount?: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  confirmedByName?: string;
  confirmedByEmail?: string;
  confirmedAt?: string;
  agentNote?: string;
  stockDeducted?: boolean;
  activityLog?: OrderActivityEntry[];
  orderSource?: OrderSource;
  assignedToEmail?: string;
  assignedToName?: string;
  callbackAt?: string;
  courierSettled?: boolean;
  courierName?: string;
  settledAt?: string;
}

export type AbandonedCartStatus = 'open' | 'contacted' | 'recovered' | 'dismissed';

export interface AbandonedCartRecord {
  id: string;
  customerName: string;
  customerPhone: string;
  customerCity?: string;
  items: Array<{
    name: string;
    displaySku: string;
    size: BottleSize;
    bottleColor: BottleColor;
    qty: number;
    unitPrice: number;
    packSummary?: string;
  }>;
  subtotal: number;
  status: AbandonedCartStatus;
  agentNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlacklistEntry {
  phoneKey: string;
  displayPhone: string;
  customerName?: string;
  reason: string;
  addedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudioTargetsConfig {
  dailySalesTargetMad: number;
  monthlySalesTargetMad: number;
  defaultCommissionMad: number;
  autoDistributeEnabled: boolean;
  ownerInConfirmPool: boolean;
  autoStockEnabled: boolean;
  slaReassignMinutes: number;
}

export interface OrderTrackingRecord {
  orderCode: string;
  status: OrderStatus;
  itemCount: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface StaffMember {
  email: string;
  name: string;
  role: StaffRole;
  active: boolean;
  availableForAutoAssign?: boolean;
  phone?: string;
  commissionPerOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export interface StaffSession {
  authorized: boolean;
  role: StaffRole | null;
  name: string;
  email: string;
  isBootstrappedOwner: boolean;
}

export type InventoryCategory =
  | 'perfume'
  | 'bottle_30'
  | 'bottle_50'
  | 'bottle_100'
  | 'packaging'
  | 'oil'
  | 'other';

export interface InventoryItem {
  id: string;
  name: string;
  sku?: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  minThreshold: number;
  unitCostMad: number;
  notes?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type ExpenseCategory = 'ads' | 'inventory' | 'shipping' | 'team' | 'other';

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amountMad: number;
  dateStr: string;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type CouponDiscountType = 'percent' | 'fixed';

export interface CouponRecord {
  code: string;
  discountType: CouponDiscountType;
  value: number;
  minSubtotal: number;
  active: boolean;
  label?: string;
  createdAt: string;
}

export interface CustomerReviewRecord {
  id: string;
  authorName: string;
  city: string;
  perfumeName: string;
  rating: number;
  comment: string;
  orderCode?: string;
  verifiedPurchase?: boolean;
  approved: boolean;
  createdAt: string;
}

export interface EmailSubscriberRecord {
  id: string;
  email: string;
  name?: string;
  city?: string;
  orderCode?: string;
  source: 'thank_you' | 'storefront';
  createdAt: string;
}

export interface MarketingPixelsConfig {
  metaPixelId: string;
  tiktokPixelId: string;
  ga4MeasurementId: string;
  pixelsEnabled: boolean;
}

export interface AssetSlotMeta {
  key: AssetSlotKey;
  theme: Theme;
  label: TrilingualText;
  defaultPathLabel: string;
}

export type AuditActionType =
  | 'order_status'
  | 'order_confirm'
  | 'order_transfer'
  | 'order_distribute'
  | 'inventory_update'
  | 'perfume_update'
  | 'label_print'
  | 'blacklist_update'
  | 'finance_update'
  | 'article_update'
  | 'courier_settle'
  | 'abandoned_update';

export interface AuditLogRecord {
  id: string;
  actionType: AuditActionType;
  actorName: string;
  actorEmail: string;
  actorRole: StaffRole;
  targetId?: string;
  targetLabel: string;
  details: string;
  createdAt: string;
}

export type MoroccanTaxRegime =
  | 'auto_entrepreneur_trade'
  | 'auto_entrepreneur_service'
  | 'sarl_is'
  | 'custom';

export interface AccountingConfig {
  openingCashMad: number;
  initialCapitalMad: number;
  retourFeePerOrderMad: number;
  retourPackagingLossMad: number;
  retourConfirmLossMad: number;
  taxRegime: MoroccanTaxRegime;
  taxRatePercent: number;
  reinvestReservePct: number;
  emergencyReservePct: number;
  doubleCountGuard: boolean;
  updatedAt?: string;
}

export type SupplierBillCategory = 'oils' | 'bottles' | 'packaging' | 'labels' | 'other';

export interface SupplierBillRecord {
  id: string;
  supplierName: string;
  itemCategory: SupplierBillCategory;
  description: string;
  quantity: number;
  totalAmountMad: number;
  paidAmountMad: number;
  purchaseDate: string;
  dueDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type CapitalMovementKind =
  | 'owner_draw'
  | 'capital_injection'
  | 'courier_reconciliation'
  | 'tax_payment';

export interface CapitalMovementRecord {
  id: string;
  kind: CapitalMovementKind;
  title: string;
  amountMad: number;
  expectedAmountMad?: number;
  courierName?: string;
  orderCount?: number;
  dateStr: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

