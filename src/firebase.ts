import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  BottleColor,
  BottleSize,
  CouponDiscountType,
  CouponRecord,
  CustomerReviewRecord,
  EmailSubscriberRecord,
  MarketingPixelsConfig,
  OrderRecord,
  OrderStatus,
  OrderTrackingRecord,
} from './types/store';
import {
  DEFAULT_MARKETING_PIXELS,
  sanitizeMarketingPixels,
} from './utils/adPixels';

export const OWNER_ADMIN_EMAIL = 'harmanedotcom@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function isVerifiedOwnerUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === OWNER_ADMIN_EMAIL
  );
}

export function subscribeAuthState(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInOwnerWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutOwner(): Promise<void> {
  await signOut(auth);
}

function formatFirestoreDate(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString().slice(0, 16).replace('T', ' ');
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date })
      .toDate()
      .toISOString()
      .slice(0, 16)
      .replace('T', ' ');
  }
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function parseOrderStatus(raw: unknown): OrderStatus {
  if (raw === 'تم التأكيد' || raw === 'قيد التوصيل' || raw === 'تم التسليم') {
    return raw;
  }
  return 'جديد';
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function normalizeCouponCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export function calculateCouponDiscount(
  coupon: CouponRecord,
  subtotal: number
): number {
  if (!coupon.active || subtotal < coupon.minSubtotal) return 0;
  if (coupon.discountType === 'percent') {
    return Math.min(subtotal, Math.max(0, Math.round((subtotal * coupon.value) / 100)));
  }
  return Math.min(subtotal, Math.max(0, Math.round(coupon.value)));
}

// ============================================================================
// ORDERS + ZERO-PII ORDER TRACKING
// ============================================================================
export async function createOrderInFirestore(order: OrderRecord): Promise<void> {
  const orderCode = clampString(order.id, 40);
  const path = `orders/${orderCode}`;

  const customerName = clampString(order.customer.name, 120);
  const customerPhone = clampString(order.customer.phone, 25);
  const customerCity = clampString(order.customer.city, 80);
  const customerAddress = clampString(order.customer.address, 300);
  const giftNoteTrimmed = order.customer.giftNote
    ? clampString(order.customer.giftNote, 300)
    : '';

  const sanitizedItems = order.items.slice(0, 20).map((item) => {
    const base: Record<string, string | number> = {
      name: clampString(item.name, 140),
      displaySku: clampString(item.displaySku, 40),
      size: item.size,
      bottleColor: item.bottleColor,
      qty: Math.max(1, Math.min(99, Math.round(item.qty))),
      unitPrice: Math.max(0, Math.round(item.unitPrice)),
    };
    if (item.packSummary && item.packSummary.trim().length > 0) {
      base.packSummary = clampString(item.packSummary, 240);
    }
    return base;
  });

  const subtotal = Math.max(50, Math.min(50000, Math.round(order.subtotal)));
  const shipping = Math.max(0, Math.min(200, Math.round(order.shipping)));
  const normalizedCode = order.couponCode
    ? normalizeCouponCode(order.couponCode)
    : '';
  const hasCoupon =
    normalizedCode.length >= 2 &&
    typeof order.discount === 'number' &&
    order.discount > 0;
  const discount = hasCoupon
    ? Math.max(0, Math.min(subtotal, Math.round(order.discount || 0)))
    : 0;
  const total = hasCoupon ? subtotal - discount + shipping : subtotal + shipping;

  const payload: Record<string, unknown> = {
    orderCode,
    status: 'جديد',
    customerName,
    customerPhone,
    customerCity,
    customerAddress,
    items: sanitizedItems,
    subtotal,
    shipping,
    total,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (giftNoteTrimmed.length > 0) {
    payload.giftNote = giftNoteTrimmed;
  }
  if (hasCoupon) {
    payload.couponCode = normalizedCode;
    payload.discount = discount;
  }

  const totalItemCount = Math.max(
    1,
    Math.min(
      200,
      sanitizedItems.reduce((sum, item) => sum + Number(item.qty || 1), 0)
    )
  );

  const trackingPayload = {
    orderCode,
    status: 'جديد',
    itemCount: totalItemCount,
    total,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderCode), payload);
    batch.set(doc(db, 'orderTracking', orderCode), trackingPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToCloudOrders(
  onOrders: (orders: OrderRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: OrderRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawItems = Array.isArray(data.items) ? data.items : [];
        const items: OrderRecord['items'] = rawItems.map((raw) => {
          const item = (raw && typeof raw === 'object' ? raw : {}) as Record<
            string,
            unknown
          >;
          return {
            name: typeof item.name === 'string' ? item.name : '',
            displaySku: typeof item.displaySku === 'string' ? item.displaySku : '',
            size: (item.size === '30ml' || item.size === '50ml' || item.size === '100ml'
              ? item.size
              : '50ml') as BottleSize,
            bottleColor: (item.bottleColor === 'beige' ? 'beige' : 'black') as BottleColor,
            qty: typeof item.qty === 'number' ? item.qty : 1,
            unitPrice: typeof item.unitPrice === 'number' ? item.unitPrice : 0,
            packSummary:
              typeof item.packSummary === 'string' ? item.packSummary : undefined,
          };
        });

        return {
          id: typeof data.orderCode === 'string' ? data.orderCode : docSnap.id,
          date: formatFirestoreDate(data.createdAt),
          customer: {
            name: typeof data.customerName === 'string' ? data.customerName : '',
            phone: typeof data.customerPhone === 'string' ? data.customerPhone : '',
            city: typeof data.customerCity === 'string' ? data.customerCity : '',
            address: typeof data.customerAddress === 'string' ? data.customerAddress : '',
            giftNote: typeof data.giftNote === 'string' ? data.giftNote : undefined,
          },
          items,
          subtotal: typeof data.subtotal === 'number' ? data.subtotal : 0,
          couponCode:
            typeof data.couponCode === 'string' ? data.couponCode : undefined,
          discount: typeof data.discount === 'number' ? data.discount : undefined,
          shipping: typeof data.shipping === 'number' ? data.shipping : 0,
          total: typeof data.total === 'number' ? data.total : 0,
          status: parseOrderStatus(data.status),
        };
      });
      onOrders(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
    // Mirror status update to public zero-PII orderTracking record if present
    try {
      await updateDoc(doc(db, 'orderTracking', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Legacy orders created before tracking mirror may not have a tracking doc
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderInFirestore(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
    try {
      await deleteDoc(doc(db, 'orderTracking', orderId));
    } catch {
      // Ignore if tracking doc does not exist
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllOrdersInFirestore(orderIds: string[]): Promise<void> {
  try {
    await Promise.all(
      orderIds.map(async (id) => {
        await deleteDoc(doc(db, 'orders', id));
        try {
          await deleteDoc(doc(db, 'orderTracking', id));
        } catch {
          // Ignore if tracking doc does not exist
        }
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'orders');
  }
}

export async function lookupOrderTracking(
  rawCode: string
): Promise<OrderTrackingRecord | null> {
  const cleaned = rawCode
    .trim()
    .replace(/^#/, '')
    .toUpperCase();
  if (!/^MH-[A-Z0-9-]+$/.test(cleaned) || cleaned.length > 40) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, 'orderTracking', cleaned));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      orderCode: typeof data.orderCode === 'string' ? data.orderCode : cleaned,
      status: parseOrderStatus(data.status),
      itemCount: typeof data.itemCount === 'number' ? data.itemCount : 1,
      total: typeof data.total === 'number' ? data.total : 0,
      createdAt: formatFirestoreDate(data.createdAt),
      updatedAt: formatFirestoreDate(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export function subscribeToOrderTracking(
  rawCode: string,
  onUpdate: (record: OrderTrackingRecord | null) => void,
  onError?: () => void
): Unsubscribe | null {
  const cleaned = rawCode
    .trim()
    .replace(/^#/, '')
    .toUpperCase();
  if (!/^MH-[A-Z0-9-]+$/.test(cleaned) || cleaned.length > 40) {
    onUpdate(null);
    return null;
  }
  return onSnapshot(
    doc(db, 'orderTracking', cleaned),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      const data = snap.data();
      onUpdate({
        orderCode: typeof data.orderCode === 'string' ? data.orderCode : cleaned,
        status: parseOrderStatus(data.status),
        itemCount: typeof data.itemCount === 'number' ? data.itemCount : 1,
        total: typeof data.total === 'number' ? data.total : 0,
        createdAt: formatFirestoreDate(data.createdAt),
        updatedAt: formatFirestoreDate(data.updatedAt),
      });
    },
    () => {
      if (onError) onError();
      else onUpdate(null);
    }
  );
}

// ============================================================================
// COUPONS (VIP WHATSAPP CLUB PROMO CODES)
// ============================================================================
export type CouponValidationResult =
  | { status: 'valid'; coupon: CouponRecord; discountAmount: number }
  | { status: 'not_found' }
  | { status: 'inactive' }
  | { status: 'min_not_met'; minSubtotal: number };

export async function validateCouponInFirestore(
  rawCode: string,
  subtotal: number
): Promise<CouponValidationResult> {
  const code = normalizeCouponCode(rawCode);
  if (code.length < 2) return { status: 'not_found' };

  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (!snap.exists()) {
      return { status: 'not_found' };
    }
    const data = snap.data();
    const coupon: CouponRecord = {
      code: typeof data.code === 'string' ? data.code : code,
      discountType: data.discountType === 'fixed' ? 'fixed' : 'percent',
      value: typeof data.value === 'number' ? data.value : 0,
      minSubtotal: typeof data.minSubtotal === 'number' ? data.minSubtotal : 0,
      active: Boolean(data.active),
      label: typeof data.label === 'string' ? data.label : undefined,
      createdAt: formatFirestoreDate(data.createdAt),
    };
    if (!coupon.active) {
      return { status: 'inactive' };
    }
    if (subtotal < coupon.minSubtotal) {
      return { status: 'min_not_met', minSubtotal: coupon.minSubtotal };
    }
    const discountAmount = calculateCouponDiscount(coupon, subtotal);
    return { status: 'valid', coupon, discountAmount };
  } catch {
    return { status: 'not_found' };
  }
}

export function subscribeToAdminCoupons(
  onCoupons: (coupons: CouponRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'coupons'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: CouponRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          code: typeof data.code === 'string' ? data.code : docSnap.id,
          discountType: data.discountType === 'fixed' ? 'fixed' : 'percent',
          value: typeof data.value === 'number' ? data.value : 0,
          minSubtotal: typeof data.minSubtotal === 'number' ? data.minSubtotal : 0,
          active: Boolean(data.active),
          label: typeof data.label === 'string' ? data.label : undefined,
          createdAt: formatFirestoreDate(data.createdAt),
        };
      });
      onCoupons(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'coupons');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function saveCouponInFirestore(params: {
  code: string;
  discountType: CouponDiscountType;
  value: number;
  minSubtotal: number;
  active: boolean;
  label?: string;
}): Promise<void> {
  const code = normalizeCouponCode(params.code);
  if (code.length < 2) {
    throw new Error('Invalid coupon code');
  }
  const path = `coupons/${code}`;
  const value =
    params.discountType === 'percent'
      ? Math.max(1, Math.min(80, Math.round(params.value)))
      : Math.max(1, Math.min(500, Math.round(params.value)));
  const minSubtotal = Math.max(0, Math.min(5000, Math.round(params.minSubtotal)));
  const trimmedLabel = params.label ? clampString(params.label, 80) : '';

  try {
    const ref = doc(db, 'coupons', code);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const updatePayload: Record<string, unknown> = {
        discountType: params.discountType,
        value,
        minSubtotal,
        active: params.active,
        updatedAt: serverTimestamp(),
      };
      if (trimmedLabel.length > 0) {
        updatePayload.label = trimmedLabel;
      }
      await updateDoc(ref, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        code,
        discountType: params.discountType,
        value,
        minSubtotal,
        active: params.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (trimmedLabel.length > 0) {
        createPayload.label = trimmedLabel;
      }
      await setDoc(ref, createPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleCouponActiveInFirestore(
  code: string,
  active: boolean
): Promise<void> {
  const normalized = normalizeCouponCode(code);
  const path = `coupons/${normalized}`;
  try {
    await updateDoc(doc(db, 'coupons', normalized), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCouponInFirestore(code: string): Promise<void> {
  const normalized = normalizeCouponCode(code);
  const path = `coupons/${normalized}`;
  try {
    await deleteDoc(doc(db, 'coupons', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// CUSTOMER REVIEWS + ADMIN MODERATION
// ============================================================================
export async function submitCustomerReviewInFirestore(params: {
  authorName: string;
  city: string;
  perfumeName: string;
  rating: number;
  comment: string;
}): Promise<string> {
  const reviewId = `REV_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `reviews/${reviewId}`;
  const payload = {
    authorName: clampString(params.authorName, 80),
    city: clampString(params.city, 80),
    perfumeName: clampString(params.perfumeName, 120),
    rating: Math.max(1, Math.min(5, Math.round(params.rating))),
    comment: clampString(params.comment, 400),
    approved: false,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', reviewId), payload);
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

export async function fetchApprovedReviews(): Promise<CustomerReviewRecord[]> {
  try {
    const q = query(collection(db, 'reviews'), where('approved', '==', true));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          authorName: typeof data.authorName === 'string' ? data.authorName : '',
          city: typeof data.city === 'string' ? data.city : '',
          perfumeName: typeof data.perfumeName === 'string' ? data.perfumeName : '',
          rating: typeof data.rating === 'number' ? data.rating : 5,
          comment: typeof data.comment === 'string' ? data.comment : '',
          approved: Boolean(data.approved),
          createdAt: formatFirestoreDate(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function subscribeToAdminReviews(
  onReviews: (reviews: CustomerReviewRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: CustomerReviewRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          authorName: typeof data.authorName === 'string' ? data.authorName : '',
          city: typeof data.city === 'string' ? data.city : '',
          perfumeName: typeof data.perfumeName === 'string' ? data.perfumeName : '',
          rating: typeof data.rating === 'number' ? data.rating : 5,
          comment: typeof data.comment === 'string' ? data.comment : '',
          approved: Boolean(data.approved),
          createdAt: formatFirestoreDate(data.createdAt),
        };
      });
      onReviews(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function setReviewApprovalInFirestore(
  reviewId: string,
  approved: boolean
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      approved,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewInFirestore(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// STORE SETTINGS (SHIPPING FEE + MARKETING PIXELS)
// ============================================================================
export interface StoreSettingsRecord {
  shippingFee: number | null;
  marketingPixels: MarketingPixelsConfig;
}

export async function fetchStoreSettings(): Promise<StoreSettingsRecord> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (snap.exists()) {
      const data = snap.data();
      const fee =
        typeof data.shippingFee === 'number' &&
        Number.isFinite(data.shippingFee) &&
        data.shippingFee >= 0 &&
        data.shippingFee <= 200
          ? data.shippingFee
          : null;
      const marketingPixels = sanitizeMarketingPixels({
        metaPixelId: typeof data.metaPixelId === 'string' ? data.metaPixelId : '',
        tiktokPixelId: typeof data.tiktokPixelId === 'string' ? data.tiktokPixelId : '',
        ga4MeasurementId:
          typeof data.ga4MeasurementId === 'string' ? data.ga4MeasurementId : '',
        pixelsEnabled:
          typeof data.pixelsEnabled === 'boolean' ? data.pixelsEnabled : true,
      });
      return { shippingFee: fee, marketingPixels };
    }
    return { shippingFee: null, marketingPixels: { ...DEFAULT_MARKETING_PIXELS } };
  } catch {
    return { shippingFee: null, marketingPixels: { ...DEFAULT_MARKETING_PIXELS } };
  }
}

export async function fetchStoreShippingFee(): Promise<number | null> {
  const settings = await fetchStoreSettings();
  return settings.shippingFee;
}

export async function saveStoreShippingFee(fee: number): Promise<void> {
  const clamped = Math.max(0, Math.min(200, Math.round(fee)));
  try {
    const ref = doc(db, 'settings', 'store');
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        shippingFee: clamped,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        shippingFee: clamped,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/store');
  }
}

export async function saveMarketingPixelsConfig(
  config: MarketingPixelsConfig,
  currentShippingFee: number
): Promise<MarketingPixelsConfig> {
  const sanitized = sanitizeMarketingPixels(config);
  const clampedFee = Math.max(0, Math.min(200, Math.round(currentShippingFee)));
  try {
    const ref = doc(db, 'settings', 'store');
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        metaPixelId: sanitized.metaPixelId,
        tiktokPixelId: sanitized.tiktokPixelId,
        ga4MeasurementId: sanitized.ga4MeasurementId,
        pixelsEnabled: sanitized.pixelsEnabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        shippingFee: clampedFee,
        metaPixelId: sanitized.metaPixelId,
        tiktokPixelId: sanitized.tiktokPixelId,
        ga4MeasurementId: sanitized.ga4MeasurementId,
        pixelsEnabled: sanitized.pixelsEnabled,
        updatedAt: serverTimestamp(),
      });
    }
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/store');
  }
}

// ============================================================================
// VIP GMAIL / EMAIL SUBSCRIBERS
// ============================================================================
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailAddress(raw: string): boolean {
  const cleaned = raw.trim().toLowerCase();
  return cleaned.length >= 5 && cleaned.length <= 160 && EMAIL_REGEX.test(cleaned);
}

export async function subscribeEmailInFirestore(params: {
  email: string;
  name?: string;
  city?: string;
  orderCode?: string;
  source?: 'thank_you' | 'storefront';
}): Promise<void> {
  const email = params.email.trim().toLowerCase().slice(0, 160);
  if (!isValidEmailAddress(email)) {
    throw new Error('Invalid email address');
  }
  const subscriberId = `SUB_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `subscribers/${subscriberId}`;

  const payload: Record<string, unknown> = {
    email,
    source: params.source === 'storefront' ? 'storefront' : 'thank_you',
    createdAt: serverTimestamp(),
  };

  if (params.name && params.name.trim().length > 0) {
    payload.name = clampString(params.name, 120);
  }
  if (params.city && params.city.trim().length > 0) {
    payload.city = clampString(params.city, 80);
  }
  if (params.orderCode) {
    const cleanedOrderCode = clampString(params.orderCode.toUpperCase(), 40);
    if (/^MH-[A-Z0-9-]+$/.test(cleanedOrderCode) && cleanedOrderCode.length >= 4) {
      payload.orderCode = cleanedOrderCode;
    }
  }

  try {
    await setDoc(doc(db, 'subscribers', subscriberId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToAdminSubscribers(
  onSubscribers: (subscribers: EmailSubscriberRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'subscribers'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: EmailSubscriberRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          email: typeof data.email === 'string' ? data.email : '',
          name: typeof data.name === 'string' ? data.name : undefined,
          city: typeof data.city === 'string' ? data.city : undefined,
          orderCode: typeof data.orderCode === 'string' ? data.orderCode : undefined,
          source: data.source === 'storefront' ? 'storefront' : 'thank_you',
          createdAt: formatFirestoreDate(data.createdAt),
        };
      });
      onSubscribers(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'subscribers');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function deleteSubscriberInFirestore(subscriberId: string): Promise<void> {
  const path = `subscribers/${subscriberId}`;
  try {
    await deleteDoc(doc(db, 'subscribers', subscriberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
