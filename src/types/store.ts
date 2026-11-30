export type Language = 'ar' | 'fr' | 'en';
export type Theme = 'dark' | 'light';
export type CategoryId = 'all' | 'men' | 'women' | 'unisex';
export type ScentFamilyId = 'all' | 'oud' | 'vanilla' | 'fresh' | 'woody';
export type BottleColor = 'black' | 'beige';
export type BottleSize = '30ml' | '50ml' | '100ml';
export type AdminTab = 'orders' | 'coupons' | 'reviews' | 'subscribers' | 'marketing' | 'assets';
export type PolicyKey =
  | 'privacy'
  | 'security'
  | 'purchasing'
  | 'payment'
  | 'shipping'
  | 'returns'
  | 'terms';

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
  | 'wordmarkDark';

export type CustomAssetsMap = Partial<Record<AssetSlotKey, string>>;

export interface TrilingualText {
  ar: string;
  fr: string;
  en: string;
}

export interface Perfume {
  sku: string;
  displaySku?: string;
  name: string;
  category: Exclude<CategoryId, 'all'>;
  defaultBottle: BottleColor;
  top: TrilingualText;
  heart: TrilingualText;
  base: TrilingualText;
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
}

export interface CustomerInfo {
  name: string;
  phone: string;
  city: string;
  address: string;
  giftNote?: string;
}

export type OrderStatus = 'جديد' | 'تم التأكيد' | 'قيد التوصيل' | 'تم التسليم';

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
}

export interface OrderTrackingRecord {
  orderCode: string;
  status: OrderStatus;
  itemCount: number;
  total: number;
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
