import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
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
  initializeFirestore,
  limit,
  memoryLocalCache,
  onSnapshot,
  orderBy,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  ALL_ORDER_STATUSES,
  type AbandonedCartRecord,
  type AbandonedCartStatus,
  type AccountingConfig,
  type AssetSlotKey,
  type AuditActionType,
  type AuditLogRecord,
  type BlacklistEntry,
  type BottleColor,
  type BottleSize,
  type BrandLiveConfig,
  type CapitalMovementKind,
  type CapitalMovementRecord,
  type CategoryId,
  type CouponDiscountType,
  type CouponRecord,
  type CustomAssetsMap,
  type CustomerReviewRecord,
  type DynamicPerfumeRecord,
  type EmailSubscriberRecord,
  type ExpenseCategory,
  type ExpenseRecord,
  type InventoryCategory,
  type InventoryItem,
  type MarketingPixelsConfig,
  type MoroccanTaxRegime,
  type OrderActivityEntry,
  type OrderRecord,
  type OrderSource,
  type OrderStatus,
  type OrderTrackingRecord,
  type PerfumeScentDirection,
  type PerfumeSeason,
  type SeoArticleCategory,
  type SeoArticleFaq,
  type SeoArticleRecord,
  type SeoArticleSection,
  type StaffMember,
  type StaffRole,
  type StaffSession,
  type StoreSizeAvailability,
  type StudioTargetsConfig,
  type SupplierBillCategory,
  type SupplierBillRecord,
  type TrilingualText,
} from './types/store';
import {
  DEFAULT_MARKETING_PIXELS,
  sanitizeMarketingPixels,
} from './utils/adPixels';

export const OWNER_ADMIN_EMAIL = 'harmanedotcom@gmail.com';

const app = initializeApp(firebaseConfig);

function createResilientFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        localCache:
          typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined'
            ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
            : memoryLocalCache(),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    try {
      return initializeFirestore(
        app,
        {
          experimentalForceLongPolling: true,
          localCache: memoryLocalCache(),
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
}

export const db = createResilientFirestore();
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
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
  void testConnection();
}

export function isVerifiedOwnerUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === OWNER_ADMIN_EMAIL
  );
}

/**
 * Resolves the RBAC session for a signed-in Google user against OWNER_ADMIN_EMAIL
 * and the /staff/{email} collection.
 */
export async function resolveStaffSession(user: User | null): Promise<StaffSession> {
  if (!user || !user.emailVerified || !user.email) {
    return {
      authorized: false,
      role: null,
      name: '',
      email: '',
      isBootstrappedOwner: false,
    };
  }

  const emailLower = user.email.trim().toLowerCase();
  const fallbackName = user.displayName?.trim() || emailLower.split('@')[0] || 'Staff';

  if (emailLower === OWNER_ADMIN_EMAIL) {
    return {
      authorized: true,
      role: 'owner',
      name: user.displayName?.trim() || 'Maison Harmane Owner',
      email: emailLower,
      isBootstrappedOwner: true,
    };
  }

  try {
    const staffSnap = await getDoc(doc(db, 'staff', emailLower));
    if (staffSnap.exists()) {
      const data = staffSnap.data();
      const active = Boolean(data.active);
      const rawRole = data.role;
      const role: StaffRole | null =
        rawRole === 'owner' || rawRole === 'manager' || rawRole === 'confirmer'
          ? rawRole
          : null;
      if (active && role) {
        return {
          authorized: true,
          role,
          name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : fallbackName,
          email: emailLower,
          isBootstrappedOwner: false,
        };
      }
    }
  } catch {
    // Unauthorized or staff doc missing
  }

  return {
    authorized: false,
    role: null,
    name: fallbackName,
    email: emailLower,
    isBootstrappedOwner: false,
  };
}

export function subscribeAuthState(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInOwnerWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInOwnerWithRedirect(): Promise<void> {
  await signInWithRedirect(auth, googleProvider);
}

export async function consumeRedirectSignInResult(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch {
    return null;
  }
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
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function parseOrderStatus(raw: unknown): OrderStatus {
  if (typeof raw === 'string' && (ALL_ORDER_STATUSES as string[]).includes(raw)) {
    return raw as OrderStatus;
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

export function normalizeSku(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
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
// ORDERS + ZERO-PII ORDER TRACKING + COD CONFIRMATION ATTRIBUTION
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

export async function createManualOrderInFirestore(params: {
  order: OrderRecord;
  orderSource: OrderSource;
  initialStatus: 'جديد' | 'تم التأكيد';
  actorName: string;
  actorEmail: string;
  agentNote?: string;
}): Promise<void> {
  const { order, orderSource, initialStatus, actorName, actorEmail, agentNote } = params;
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
  const total = subtotal + shipping;
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const cleanActorName = clampString(actorName || 'Staff', 120);
  const cleanActorEmail = clampString(actorEmail.toLowerCase(), 160);

  const payload: Record<string, unknown> = {
    orderCode,
    status: initialStatus,
    orderSource,
    customerName,
    customerPhone,
    customerCity,
    customerAddress,
    items: sanitizedItems,
    subtotal,
    shipping,
    total,
    assignedToName: cleanActorName,
    assignedToEmail: cleanActorEmail,
    activityLog: [
      {
        at: nowStr,
        byName: cleanActorName,
        byEmail: cleanActorEmail,
        status: initialStatus,
        note: `طلب يدوي (${orderSource})${agentNote?.trim() ? ` — ${clampString(agentNote, 120)}` : ''}`,
      },
    ],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (initialStatus === 'تم التأكيد') {
    payload.confirmedByName = cleanActorName;
    payload.confirmedByEmail = cleanActorEmail;
    payload.confirmedAt = serverTimestamp();
  }
  if (giftNoteTrimmed.length > 0) {
    payload.giftNote = giftNoteTrimmed;
  }
  if (agentNote && agentNote.trim().length > 0) {
    payload.agentNote = clampString(agentNote, 400);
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
    status: initialStatus,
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

        const rawLog = Array.isArray(data.activityLog) ? data.activityLog : [];
        const activityLog: OrderActivityEntry[] = rawLog
          .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
          .map((entry) => ({
            at: typeof entry.at === 'string' ? entry.at : '',
            byName: typeof entry.byName === 'string' ? entry.byName : '',
            byEmail: typeof entry.byEmail === 'string' ? entry.byEmail : '',
            status: parseOrderStatus(entry.status),
            note: typeof entry.note === 'string' ? entry.note : undefined,
          }));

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
          confirmedByName:
            typeof data.confirmedByName === 'string' ? data.confirmedByName : undefined,
          confirmedByEmail:
            typeof data.confirmedByEmail === 'string' ? data.confirmedByEmail : undefined,
          confirmedAt: data.confirmedAt ? formatFirestoreDate(data.confirmedAt) : undefined,
          agentNote: typeof data.agentNote === 'string' ? data.agentNote : undefined,
          stockDeducted: Boolean(data.stockDeducted),
          activityLog: activityLog.length > 0 ? activityLog : undefined,
          orderSource:
            data.orderSource === 'whatsapp' ||
            data.orderSource === 'instagram' ||
            data.orderSource === 'tiktok' ||
            data.orderSource === 'phone' ||
            data.orderSource === 'storefront'
              ? data.orderSource
              : 'storefront',
          assignedToEmail:
            typeof data.assignedToEmail === 'string' && data.assignedToEmail.trim()
              ? data.assignedToEmail.trim()
              : undefined,
          assignedToName:
            typeof data.assignedToName === 'string' && data.assignedToName.trim()
              ? data.assignedToName.trim()
              : undefined,
          callbackAt:
            typeof data.callbackAt === 'string' && data.callbackAt.trim()
              ? data.callbackAt.trim()
              : undefined,
          courierSettled: Boolean(data.courierSettled),
          courierName:
            typeof data.courierName === 'string' && data.courierName.trim()
              ? data.courierName.trim()
              : undefined,
          settledAt: data.settledAt ? formatFirestoreDate(data.settledAt) : undefined,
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
  status: OrderStatus,
  meta?: {
    actorName?: string;
    actorEmail?: string;
    agentNote?: string;
    existingLog?: OrderActivityEntry[];
    stockDeducted?: boolean;
    assignedToEmail?: string;
    assignedToName?: string;
    callbackAt?: string;
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const actorName = clampString(
    meta?.actorName || auth.currentUser?.displayName || 'Staff',
    120
  );
  const actorEmail = clampString(
    (meta?.actorEmail || auth.currentUser?.email || '').toLowerCase(),
    160
  );

  const updatePayload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };

  if (actorName) {
    updatePayload.confirmedByName = actorName;
  }
  if (actorEmail) {
    updatePayload.confirmedByEmail = actorEmail;
  }
  if (status === 'تم التأكيد') {
    updatePayload.confirmedAt = serverTimestamp();
  }
  if (typeof meta?.agentNote === 'string') {
    updatePayload.agentNote = clampString(meta.agentNote, 400);
  }
  if (typeof meta?.stockDeducted === 'boolean') {
    updatePayload.stockDeducted = meta.stockDeducted;
  }
  if (typeof meta?.assignedToEmail === 'string') {
    updatePayload.assignedToEmail = clampString(meta.assignedToEmail.toLowerCase(), 160);
  }
  if (typeof meta?.assignedToName === 'string') {
    updatePayload.assignedToName = clampString(meta.assignedToName, 120);
  }
  if (typeof meta?.callbackAt === 'string') {
    updatePayload.callbackAt = clampString(meta.callbackAt, 32);
  }

  const prevLog = Array.isArray(meta?.existingLog) ? meta.existingLog : [];
  const nextEntry: Record<string, string> = {
    at: nowStr,
    byName: actorName,
    byEmail: actorEmail,
    status,
  };
  if (meta?.agentNote && meta.agentNote.trim()) {
    nextEntry.note = clampString(meta.agentNote, 200);
  }
  updatePayload.activityLog = [...prevLog.slice(-29), nextEntry];

  try {
    await updateDoc(doc(db, 'orders', orderId), updatePayload);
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

export async function assignOrderInFirestore(
  orderId: string,
  assignedToEmail: string,
  assignedToName: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      assignedToEmail: clampString(assignedToEmail.toLowerCase(), 160),
      assignedToName: clampString(assignedToName, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function editOrderDetailsInFirestore(params: {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  customerAddress: string;
  giftNote?: string;
  items: OrderRecord['items'];
  subtotal: number;
  shipping: number;
  discount?: number;
  couponCode?: string;
  currentStatus: OrderStatus;
  existingLog?: OrderActivityEntry[];
  actorName: string;
  actorEmail: string;
  changeSummary: string;
}): Promise<void> {
  const path = `orders/${params.orderId}`;
  const customerName = clampString(params.customerName, 120);
  const customerPhone = clampString(params.customerPhone, 25);
  const customerCity = clampString(params.customerCity, 80);
  const customerAddress = clampString(params.customerAddress, 300);
  const giftNote = params.giftNote ? clampString(params.giftNote, 300) : '';

  const sanitizedItems = params.items.slice(0, 20).map((item) => {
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

  const subtotal = Math.max(50, Math.min(50000, Math.round(params.subtotal)));
  const shipping = Math.max(0, Math.min(200, Math.round(params.shipping)));
  const hasCoupon = Boolean(params.couponCode && params.couponCode.trim().length >= 2);
  const discount = hasCoupon
    ? Math.max(0, Math.min(subtotal, Math.round(params.discount || 0)))
    : 0;
  const total = hasCoupon ? subtotal - discount + shipping : subtotal + shipping;

  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const actorName = clampString(params.actorName || 'Staff', 120);
  const actorEmail = clampString(params.actorEmail.toLowerCase(), 160);
  const prevLog = Array.isArray(params.existingLog) ? params.existingLog : [];
  const nextEntry: Record<string, string> = {
    at: nowStr,
    byName: actorName,
    byEmail: actorEmail,
    status: params.currentStatus,
    note: clampString(params.changeSummary || 'تعديل بيانات الطلب', 200),
  };

  const updatePayload: Record<string, unknown> = {
    customerName,
    customerPhone,
    customerCity,
    customerAddress,
    giftNote,
    items: sanitizedItems,
    subtotal,
    shipping,
    total,
    activityLog: [...prevLog.slice(-29), nextEntry],
    updatedAt: serverTimestamp(),
  };

  if (hasCoupon) {
    updatePayload.discount = discount;
  }

  const totalItemCount = Math.max(
    1,
    Math.min(
      200,
      sanitizedItems.reduce((sum, item) => sum + Number(item.qty || 1), 0)
    )
  );

  try {
    await updateDoc(doc(db, 'orders', params.orderId), updatePayload);
    try {
      await updateDoc(doc(db, 'orderTracking', params.orderId), {
        itemCount: totalItemCount,
        total,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore if legacy order has no tracking mirror
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// ANTI-RETOUR PHONE BLACKLIST (STAFF READ/CREATE/UPDATE, MANAGER/OWNER DELETE)
// ============================================================================
export function subscribeToBlacklist(
  onEntries: (entries: BlacklistEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'blacklist'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: BlacklistEntry[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          phoneKey: typeof data.phoneKey === 'string' ? data.phoneKey : docSnap.id,
          displayPhone: typeof data.displayPhone === 'string' ? data.displayPhone : docSnap.id,
          customerName:
            typeof data.customerName === 'string' && data.customerName.trim()
              ? data.customerName.trim()
              : undefined,
          reason: typeof data.reason === 'string' ? data.reason : '',
          addedBy: typeof data.addedBy === 'string' ? data.addedBy : '',
          createdAt: formatFirestoreDate(data.createdAt),
          updatedAt: formatFirestoreDate(data.updatedAt),
        };
      });
      onEntries(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'blacklist');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function addPhoneToBlacklistInFirestore(params: {
  phone: string;
  customerName?: string;
  reason: string;
  addedBy: string;
}): Promise<string> {
  const digits = params.phone.replace(/\D/g, '');
  const phoneKey = digits.length >= 9 ? digits.slice(-9) : digits;
  if (!/^[0-9]{8,15}$/.test(phoneKey)) {
    throw new Error('Invalid phone number for blacklist');
  }
  const path = `blacklist/${phoneKey}`;
  const displayPhone = clampString(params.phone, 25);
  const customerName = params.customerName ? clampString(params.customerName, 120) : '';
  const reason = clampString(params.reason.trim() || 'روتور متكرر / طلب وهمي', 240);
  const addedBy = clampString(params.addedBy.trim() || 'Staff', 120);

  try {
    const ref = doc(db, 'blacklist', phoneKey);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const updateData: Record<string, unknown> = {
        displayPhone,
        reason,
        addedBy,
        updatedAt: serverTimestamp(),
      };
      if (customerName) updateData.customerName = customerName;
      await updateDoc(ref, updateData);
    } else {
      const createData: Record<string, unknown> = {
        phoneKey,
        displayPhone,
        reason,
        addedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (customerName) createData.customerName = customerName;
      await setDoc(ref, createData);
    }
    return phoneKey;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removePhoneFromBlacklistInFirestore(phoneKey: string): Promise<void> {
  const cleaned = phoneKey.replace(/\D/g, '');
  const path = `blacklist/${cleaned}`;
  try {
    await deleteDoc(doc(db, 'blacklist', cleaned));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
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
// STAFF / TEAM RBAC MANAGEMENT (OWNER ONLY)
// ============================================================================
export function subscribeToStaffMembers(
  onStaff: (members: StaffMember[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'staff'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: StaffMember[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const role: StaffRole =
          data.role === 'owner' || data.role === 'manager' || data.role === 'confirmer'
            ? data.role
            : 'confirmer';
        return {
          email: typeof data.email === 'string' ? data.email : docSnap.id,
          name: typeof data.name === 'string' ? data.name : '',
          role,
          active: Boolean(data.active),
          availableForAutoAssign:
            typeof data.availableForAutoAssign === 'boolean'
              ? data.availableForAutoAssign
              : true,
          phone: typeof data.phone === 'string' ? data.phone : undefined,
          commissionPerOrder:
            typeof data.commissionPerOrder === 'number'
              ? data.commissionPerOrder
              : undefined,
          createdAt: formatFirestoreDate(data.createdAt),
          updatedAt: formatFirestoreDate(data.updatedAt),
        };
      });
      onStaff(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'staff');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export function subscribeToOwnStaffAvailability(
  email: string,
  onAvailability: (available: boolean) => void
): Unsubscribe {
  const cleaned = email.trim().toLowerCase();
  return onSnapshot(
    doc(db, 'staff', cleaned),
    (snap) => {
      if (!snap.exists()) {
        onAvailability(true);
        return;
      }
      const data = snap.data();
      onAvailability(
        typeof data.availableForAutoAssign === 'boolean'
          ? data.availableForAutoAssign
          : true
      );
    },
    () => {
      onAvailability(true);
    }
  );
}

export async function setStaffAvailabilityInFirestore(
  email: string,
  available: boolean
): Promise<void> {
  const cleaned = email.trim().toLowerCase();
  const path = `staff/${cleaned}`;
  try {
    await updateDoc(doc(db, 'staff', cleaned), {
      availableForAutoAssign: Boolean(available),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveStaffMemberInFirestore(params: {
  email: string;
  name: string;
  role: StaffRole;
  active: boolean;
  availableForAutoAssign?: boolean;
  phone?: string;
  commissionPerOrder?: number;
}): Promise<void> {
  const email = params.email.trim().toLowerCase().slice(0, 160);
  if (!isValidEmailAddress(email)) {
    throw new Error('Invalid staff email');
  }
  const path = `staff/${email}`;
  const name = clampString(params.name, 120);
  if (name.length < 2) {
    throw new Error('Staff name too short');
  }
  const phone = params.phone ? clampString(params.phone, 25) : '';
  const commission =
    typeof params.commissionPerOrder === 'number' && Number.isFinite(params.commissionPerOrder)
      ? Math.max(0, Math.min(500, Math.round(params.commissionPerOrder)))
      : 0;
  const available =
    typeof params.availableForAutoAssign === 'boolean'
      ? params.availableForAutoAssign
      : true;

  try {
    const ref = doc(db, 'staff', email);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const updateData: Record<string, unknown> = {
        name,
        role: params.role,
        active: params.active,
        availableForAutoAssign: available,
        commissionPerOrder: commission,
        updatedAt: serverTimestamp(),
      };
      if (phone) updateData.phone = phone;
      await updateDoc(ref, updateData);
    } else {
      const createData: Record<string, unknown> = {
        email,
        name,
        role: params.role,
        active: params.active,
        availableForAutoAssign: available,
        commissionPerOrder: commission,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (phone) createData.phone = phone;
      await setDoc(ref, createData);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffMemberInFirestore(email: string): Promise<void> {
  const cleaned = email.trim().toLowerCase();
  const path = `staff/${cleaned}`;
  try {
    await deleteDoc(doc(db, 'staff', cleaned));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// DYNAMIC PERFUMES STUDIO (PUBLIC STOREFRONT SYNC + MANAGER/OWNER WRITE)
// ============================================================================
function parseTrilingual(raw: unknown): TrilingualText {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ar = typeof obj.ar === 'string' && obj.ar.trim() ? obj.ar.trim() : 'نفحات فاخرة';
  const fr = typeof obj.fr === 'string' && obj.fr.trim() ? obj.fr.trim() : ar;
  const en = typeof obj.en === 'string' && obj.en.trim() ? obj.en.trim() : fr;
  return { ar, fr, en };
}

function parseOptionalTrilingual(raw: unknown): TrilingualText | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const ar = typeof obj.ar === 'string' ? obj.ar.trim() : '';
  const fr = typeof obj.fr === 'string' ? obj.fr.trim() : '';
  const en = typeof obj.en === 'string' ? obj.en.trim() : '';
  if (!ar && !fr && !en) return undefined;
  return {
    ar: ar || fr || en,
    fr: fr || ar || en,
    en: en || fr || ar,
  };
}

function sanitizeAllowedImageUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^https:\/\/.+/i.test(trimmed) && trimmed.length <= 4000) return trimmed;
  if (
    !trimmed.includes('..') &&
    /^\/uploads\/[a-z0-9/._-]+\.(webp|png|jpe?g|avif)(\?[a-z0-9=&._-]+)?$/i.test(trimmed)
  ) {
    return trimmed.slice(0, 500);
  }
  if (
    !trimmed.includes('..') &&
    /^\/assets\/[a-z0-9/._-]+\.(webp|png|jpe?g|avif|mp4)(\?[a-z0-9=&._-]+)?$/i.test(trimmed)
  ) {
    return trimmed.slice(0, 500);
  }
  if (
    /^data:image\/(webp|jpeg|jpg|png|avif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 980_000
  ) {
    return trimmed;
  }
  return '';
}

const VALID_SCENT_DIRECTIONS: PerfumeScentDirection[] = [
  'oriental',
  'woody',
  'gourmand',
  'fresh',
  'floral',
  'leather',
];

const VALID_SEASONS: PerfumeSeason[] = ['all', 'winter', 'summer', 'night'];

function parseDynamicPerfumeDoc(id: string, data: Record<string, unknown>): DynamicPerfumeRecord {
  const category: Exclude<CategoryId, 'all'> =
    data.category === 'men' || data.category === 'women' || data.category === 'unisex'
      ? data.category
      : 'unisex';
  const defaultBottle: BottleColor = data.defaultBottle === 'beige' ? 'beige' : 'black';
  const scentFamily = VALID_SCENT_DIRECTIONS.includes(data.scentFamily as PerfumeScentDirection)
    ? (data.scentFamily as PerfumeScentDirection)
    : undefined;
  const season = VALID_SEASONS.includes(data.season as PerfumeSeason)
    ? (data.season as PerfumeSeason)
    : undefined;
  const seoKeywords = Array.isArray(data.seoKeywords)
    ? data.seoKeywords
        .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
        .slice(0, 15)
    : undefined;

  const cleanLegacyImg =
    typeof data.customImageUrl === 'string' ? sanitizeAllowedImageUrl(data.customImageUrl) : '';
  const cleanDarkImg =
    typeof data.customImageUrlDark === 'string'
      ? sanitizeAllowedImageUrl(data.customImageUrlDark)
      : '';
  const cleanLightImg =
    typeof data.customImageUrlLight === 'string'
      ? sanitizeAllowedImageUrl(data.customImageUrlLight)
      : '';

  return {
    sku: typeof data.sku === 'string' ? data.sku : id,
    displaySku: typeof data.displaySku === 'string' ? data.displaySku : undefined,
    name: typeof data.name === 'string' ? data.name : id,
    localizedName: parseOptionalTrilingual(data.localizedName),
    category,
    defaultBottle,
    top: parseTrilingual(data.top),
    heart: parseTrilingual(data.heart),
    base: parseTrilingual(data.base),
    customImageUrl: cleanLegacyImg || undefined,
    customImageUrlDark: cleanDarkImg || undefined,
    customImageUrlLight: cleanLightImg || undefined,
    size30Available: typeof data.size30Available === 'boolean' ? data.size30Available : true,
    size50Available: typeof data.size50Available === 'boolean' ? data.size50Available : true,
    size100Available: typeof data.size100Available === 'boolean' ? data.size100Available : true,
    inStock: typeof data.inStock === 'boolean' ? data.inStock : true,
    hidden: Boolean(data.hidden),
    isBestSeller: Boolean(data.isBestSeller),
    isNewArrival: Boolean(data.isNewArrival),
    isCustom: Boolean(data.isCustom),
    costPriceMad: typeof data.costPriceMad === 'number' ? data.costPriceMad : undefined,
    price30Mad: typeof data.price30Mad === 'number' ? data.price30Mad : undefined,
    price50Mad: typeof data.price50Mad === 'number' ? data.price50Mad : undefined,
    price100Mad: typeof data.price100Mad === 'number' ? data.price100Mad : undefined,
    compareAt50Mad: typeof data.compareAt50Mad === 'number' ? data.compareAt50Mad : undefined,
    inspiredBy: typeof data.inspiredBy === 'string' && data.inspiredBy.trim() ? data.inspiredBy.trim() : undefined,
    scentFamily,
    season,
    longevityScore: typeof data.longevityScore === 'number' ? data.longevityScore : undefined,
    sillageScore: typeof data.sillageScore === 'number' ? data.sillageScore : undefined,
    displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : undefined,
    marketingHook: parseOptionalTrilingual(data.marketingHook),
    imageAlt: parseOptionalTrilingual(data.imageAlt),
    imageTitle: parseOptionalTrilingual(data.imageTitle),
    imageCaption: parseOptionalTrilingual(data.imageCaption),
    seoTitle: parseOptionalTrilingual(data.seoTitle),
    seoDescription: parseOptionalTrilingual(data.seoDescription),
    seoImageFilename:
      typeof data.seoImageFilename === 'string' && data.seoImageFilename.trim()
        ? data.seoImageFilename.trim()
        : undefined,
    seoKeywords,
    createdAt: formatFirestoreDate(data.createdAt),
    updatedAt: formatFirestoreDate(data.updatedAt),
  };
}

export function subscribeToDynamicPerfumes(
  onPerfumes: (records: DynamicPerfumeRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'perfumes'), limit(120));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed = snapshot.docs.map((d) =>
        parseDynamicPerfumeDoc(d.id, d.data() as Record<string, unknown>)
      );
      onPerfumes(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'perfumes');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function saveDynamicPerfumeInFirestore(
  record: Omit<DynamicPerfumeRecord, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const sku = normalizeSku(record.sku);
  if (sku.length < 3) {
    throw new Error('Invalid perfume SKU');
  }
  const path = `perfumes/${sku}`;
  const sanitizeNotes = (n: TrilingualText): TrilingualText => {
    const ar = clampString(n.ar || n.fr || n.en || 'نفحات فاخرة', 300);
    const fr = clampString(n.fr || ar, 300);
    const en = clampString(n.en || fr, 300);
    return { ar, fr, en };
  };
  const sanitizeOptTri = (n?: TrilingualText): TrilingualText | undefined => {
    if (!n) return undefined;
    const ar = clampString(n.ar || '', 400);
    const fr = clampString(n.fr || ar, 400);
    const en = clampString(n.en || fr, 400);
    if (!ar && !fr && !en) return undefined;
    return { ar, fr, en };
  };

  const cleanImage = sanitizeAllowedImageUrl(record.customImageUrl);
  const cleanImageDark = sanitizeAllowedImageUrl(record.customImageUrlDark);
  const cleanImageLight = sanitizeAllowedImageUrl(record.customImageUrlLight);
  const clampMad = (v?: number) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.min(5000, Math.round(v)))
      : 0;
  const costPriceMad = clampMad(record.costPriceMad);

  const sharedPayload: Record<string, unknown> = {
    displaySku: clampString(record.displaySku || sku, 40),
    name: clampString(record.name, 120),
    category: record.category,
    defaultBottle: record.defaultBottle,
    top: sanitizeNotes(record.top),
    heart: sanitizeNotes(record.heart),
    base: sanitizeNotes(record.base),
    customImageUrl: cleanImage,
    ...(cleanImageDark ? { customImageUrlDark: cleanImageDark } : {}),
    ...(cleanImageLight ? { customImageUrlLight: cleanImageLight } : {}),
    size30Available: record.size30Available !== false,
    size50Available: record.size50Available !== false,
    size100Available: record.size100Available !== false,
    inStock: Boolean(record.inStock),
    hidden: Boolean(record.hidden),
    isBestSeller: Boolean(record.isBestSeller),
    isNewArrival: Boolean(record.isNewArrival),
    costPriceMad,
    price30Mad: clampMad(record.price30Mad),
    price50Mad: clampMad(record.price50Mad),
    price100Mad: clampMad(record.price100Mad),
    compareAt50Mad: clampMad(record.compareAt50Mad),
    inspiredBy: clampString(record.inspiredBy || '', 140),
    displayOrder:
      typeof record.displayOrder === 'number' && Number.isFinite(record.displayOrder)
        ? Math.max(0, Math.min(999, Math.round(record.displayOrder)))
        : 500,
    seoImageFilename: clampString(record.seoImageFilename || '', 100),
    seoKeywords: Array.isArray(record.seoKeywords)
      ? record.seoKeywords
          .map((k) => clampString(String(k), 60))
          .filter(Boolean)
          .slice(0, 15)
      : [],
    updatedAt: serverTimestamp(),
  };

  if (record.scentFamily && VALID_SCENT_DIRECTIONS.includes(record.scentFamily)) {
    sharedPayload.scentFamily = record.scentFamily;
  }
  if (record.season && VALID_SEASONS.includes(record.season)) {
    sharedPayload.season = record.season;
  }
  if (typeof record.longevityScore === 'number' && Number.isFinite(record.longevityScore)) {
    sharedPayload.longevityScore = Math.max(1, Math.min(5, Math.round(record.longevityScore)));
  }
  if (typeof record.sillageScore === 'number' && Number.isFinite(record.sillageScore)) {
    sharedPayload.sillageScore = Math.max(1, Math.min(5, Math.round(record.sillageScore)));
  }

  const localizedName = sanitizeOptTri(record.localizedName);
  if (localizedName) sharedPayload.localizedName = localizedName;
  const marketingHook = sanitizeOptTri(record.marketingHook);
  if (marketingHook) sharedPayload.marketingHook = marketingHook;
  const imageAlt = sanitizeOptTri(record.imageAlt);
  if (imageAlt) sharedPayload.imageAlt = imageAlt;
  const imageTitle = sanitizeOptTri(record.imageTitle);
  if (imageTitle) sharedPayload.imageTitle = imageTitle;
  const imageCaption = sanitizeOptTri(record.imageCaption);
  if (imageCaption) sharedPayload.imageCaption = imageCaption;
  const seoTitle = sanitizeOptTri(record.seoTitle);
  if (seoTitle) sharedPayload.seoTitle = seoTitle;
  const seoDescription = sanitizeOptTri(record.seoDescription);
  if (seoDescription) sharedPayload.seoDescription = seoDescription;

  try {
    const ref = doc(db, 'perfumes', sku);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, sharedPayload);
    } else {
      await setDoc(ref, {
        ...sharedPayload,
        sku,
        isCustom: Boolean(record.isCustom),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDynamicPerfumeInFirestore(sku: string): Promise<void> {
  const cleaned = normalizeSku(sku);
  const path = `perfumes/${cleaned}`;
  try {
    await deleteDoc(doc(db, 'perfumes', cleaned));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// SMART STOCK & PERFUMERY INVENTORY (MANAGER / OWNER)
// ============================================================================
const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'perfume',
  'bottle_30',
  'bottle_50',
  'bottle_100',
  'packaging',
  'oil',
  'other',
];

export function subscribeToInventory(
  onItems: (items: InventoryItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'inventory'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: InventoryItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const cat = INVENTORY_CATEGORIES.includes(data.category as InventoryCategory)
          ? (data.category as InventoryCategory)
          : 'other';
        return {
          id: docSnap.id,
          name: typeof data.name === 'string' ? data.name : '',
          sku: typeof data.sku === 'string' ? data.sku : undefined,
          category: cat,
          quantity: typeof data.quantity === 'number' ? data.quantity : 0,
          unit: typeof data.unit === 'string' ? data.unit : 'قطعة',
          minThreshold: typeof data.minThreshold === 'number' ? data.minThreshold : 10,
          unitCostMad: typeof data.unitCostMad === 'number' ? data.unitCostMad : 0,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
          createdAt: formatFirestoreDate(data.createdAt),
          updatedAt: formatFirestoreDate(data.updatedAt),
        };
      });
      onItems(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'inventory');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function saveInventoryItemInFirestore(params: {
  id?: string;
  name: string;
  sku?: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  minThreshold: number;
  unitCostMad: number;
  notes?: string;
  updatedBy?: string;
}): Promise<string> {
  const itemId =
    params.id && /^[a-zA-Z0-9_-]+$/.test(params.id)
      ? params.id
      : `INV_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const path = `inventory/${itemId}`;
  const name = clampString(params.name, 140);
  const sku = params.sku ? clampString(params.sku.toUpperCase(), 40) : '';
  const unit = clampString(params.unit || 'قطعة', 24);
  const quantity = Math.max(0, Math.min(1000000, Number(params.quantity) || 0));
  const minThreshold = Math.max(0, Math.min(100000, Number(params.minThreshold) || 0));
  const unitCostMad = Math.max(0, Math.min(100000, Number(params.unitCostMad) || 0));
  const notes = params.notes ? clampString(params.notes, 300) : '';
  const updatedBy = clampString(
    params.updatedBy || auth.currentUser?.displayName || auth.currentUser?.email || 'Staff',
    120
  );

  try {
    const ref = doc(db, 'inventory', itemId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        name,
        sku,
        category: params.category,
        quantity,
        unit,
        minThreshold,
        unitCostMad,
        notes,
        updatedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        name,
        sku,
        category: params.category,
        quantity,
        unit,
        minThreshold,
        unitCostMad,
        notes,
        updatedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return itemId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adjustInventoryQuantityInFirestore(
  itemId: string,
  newQuantity: number,
  updatedBy?: string
): Promise<void> {
  const path = `inventory/${itemId}`;
  const clamped = Math.max(0, Math.min(1000000, Math.round(newQuantity * 100) / 100));
  try {
    await updateDoc(doc(db, 'inventory', itemId), {
      quantity: clamped,
      updatedBy: clampString(
        updatedBy || auth.currentUser?.displayName || auth.currentUser?.email || 'Staff',
        120
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInventoryItemInFirestore(itemId: string): Promise<void> {
  const path = `inventory/${itemId}`;
  try {
    await deleteDoc(doc(db, 'inventory', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// EXPENSES & REAL NET PROFIT ENGINE (STRICTLY OWNER ONLY)
// ============================================================================
const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'ads',
  'inventory',
  'shipping',
  'team',
  'other',
];

export function subscribeToExpenses(
  onExpenses: (records: ExpenseRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'expenses'), orderBy('dateStr', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: ExpenseRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const cat = EXPENSE_CATEGORIES.includes(data.category as ExpenseCategory)
          ? (data.category as ExpenseCategory)
          : 'other';
        return {
          id: docSnap.id,
          title: typeof data.title === 'string' ? data.title : '',
          category: cat,
          amountMad: typeof data.amountMad === 'number' ? data.amountMad : 0,
          dateStr:
            typeof data.dateStr === 'string'
              ? data.dateStr
              : new Date().toISOString().slice(0, 10),
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          createdBy: typeof data.createdBy === 'string' ? data.createdBy : undefined,
          createdAt: formatFirestoreDate(data.createdAt),
          updatedAt: formatFirestoreDate(data.updatedAt),
        };
      });
      onExpenses(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'expenses');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function saveExpenseInFirestore(params: {
  id?: string;
  title: string;
  category: ExpenseCategory;
  amountMad: number;
  dateStr: string;
  notes?: string;
  createdBy?: string;
}): Promise<string> {
  const expenseId =
    params.id && /^[a-zA-Z0-9_-]+$/.test(params.id)
      ? params.id
      : `EXP_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const path = `expenses/${expenseId}`;
  const title = clampString(params.title, 140);
  const amountMad = Math.max(1, Math.min(10000000, Math.round(params.amountMad)));
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(params.dateStr)
    ? params.dateStr
    : new Date().toISOString().slice(0, 10);
  const notes = params.notes ? clampString(params.notes, 300) : '';
  const createdBy = clampString(
    params.createdBy || auth.currentUser?.displayName || auth.currentUser?.email || 'Owner',
    120
  );

  try {
    const ref = doc(db, 'expenses', expenseId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        title,
        category: params.category,
        amountMad,
        dateStr,
        notes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        title,
        category: params.category,
        amountMad,
        dateStr,
        notes,
        createdBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return expenseId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteExpenseInFirestore(expenseId: string): Promise<void> {
  const path = `expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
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
  orderCode?: string;
}): Promise<{ reviewId: string; verifiedPurchase: boolean }> {
  const reviewId = `REV_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `reviews/${reviewId}`;

  const cleanedCode = (params.orderCode || '')
    .trim()
    .replace(/^#/, '')
    .toUpperCase()
    .slice(0, 40);

  let verifiedPurchase = false;
  let verifiedCode = '';
  if (cleanedCode && /^MH-[A-Z0-9-]+$/.test(cleanedCode)) {
    const trackingMatch = await lookupOrderTracking(cleanedCode);
    if (trackingMatch) {
      verifiedPurchase = true;
      verifiedCode = trackingMatch.orderCode;
    }
  }

  const payload: Record<string, unknown> = {
    authorName: clampString(params.authorName, 80),
    city: clampString(params.city, 80),
    perfumeName: clampString(params.perfumeName, 120),
    rating: Math.max(1, Math.min(5, Math.round(params.rating))),
    comment: clampString(params.comment, 400),
    approved: false,
    createdAt: serverTimestamp(),
  };

  if (verifiedPurchase && verifiedCode) {
    payload.orderCode = verifiedCode;
    payload.verifiedPurchase = true;
  }

  try {
    await setDoc(doc(db, 'reviews', reviewId), payload);
    return { reviewId, verifiedPurchase };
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
          orderCode: typeof data.orderCode === 'string' ? data.orderCode : undefined,
          verifiedPurchase: Boolean(data.verifiedPurchase),
          approved: Boolean(data.approved),
          createdAt: formatFirestoreDate(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function subscribeToApprovedReviews(
  onReviews: (reviews: CustomerReviewRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'reviews'), where('approved', '==', true), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: CustomerReviewRecord[] = snapshot.docs
        .map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            authorName: typeof data.authorName === 'string' ? data.authorName : '',
            city: typeof data.city === 'string' ? data.city : '',
            perfumeName: typeof data.perfumeName === 'string' ? data.perfumeName : '',
            rating: typeof data.rating === 'number' ? data.rating : 5,
            comment: typeof data.comment === 'string' ? data.comment : '',
            orderCode: typeof data.orderCode === 'string' ? data.orderCode : undefined,
            verifiedPurchase: Boolean(data.verifiedPurchase),
            approved: Boolean(data.approved),
            createdAt: formatFirestoreDate(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onReviews(parsed);
    },
    () => {
      // Keep current reviews on transient network failure
    }
  );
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
          orderCode: typeof data.orderCode === 'string' ? data.orderCode : undefined,
          verifiedPurchase: Boolean(data.verifiedPurchase),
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
// STORE SETTINGS (SHIPPING FEE + MARKETING PIXELS + LIVE SIZE AVAILABILITY)
// ============================================================================
export interface StoreSettingsRecord {
  shippingFee: number | null;
  marketingPixels: MarketingPixelsConfig;
  sizeAvailability: StoreSizeAvailability;
}

const DEFAULT_STORE_SIZES: StoreSizeAvailability = {
  size30Available: true,
  size50Available: true,
  size100Available: true,
};

function parseStoreSizeAvailability(data?: Record<string, unknown>): StoreSizeAvailability {
  if (!data) return { ...DEFAULT_STORE_SIZES };
  return {
    size30Available:
      typeof data.size30Available === 'boolean' ? data.size30Available : true,
    size50Available:
      typeof data.size50Available === 'boolean' ? data.size50Available : true,
    size100Available:
      typeof data.size100Available === 'boolean' ? data.size100Available : true,
  };
}

export async function fetchStoreSettings(): Promise<StoreSettingsRecord> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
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
      return {
        shippingFee: fee,
        marketingPixels,
        sizeAvailability: parseStoreSizeAvailability(data),
      };
    }
    return {
      shippingFee: null,
      marketingPixels: { ...DEFAULT_MARKETING_PIXELS },
      sizeAvailability: { ...DEFAULT_STORE_SIZES },
    };
  } catch {
    return {
      shippingFee: null,
      marketingPixels: { ...DEFAULT_MARKETING_PIXELS },
      sizeAvailability: { ...DEFAULT_STORE_SIZES },
    };
  }
}

export function subscribeToStoreSettings(
  onUpdate: (settings: StoreSettingsRecord) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'store'),
    (snap) => {
      if (!snap.exists()) {
        onUpdate({
          shippingFee: null,
          marketingPixels: { ...DEFAULT_MARKETING_PIXELS },
          sizeAvailability: { ...DEFAULT_STORE_SIZES },
        });
        return;
      }
      const data = snap.data() as Record<string, unknown>;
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
      onUpdate({
        shippingFee: fee,
        marketingPixels,
        sizeAvailability: parseStoreSizeAvailability(data),
      });
    },
    () => {
      // Keep current settings on transient error
    }
  );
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

export const DEFAULT_STUDIO_TARGETS: StudioTargetsConfig = {
  dailySalesTargetMad: 3000,
  monthlySalesTargetMad: 75000,
  defaultCommissionMad: 10,
  autoDistributeEnabled: true,
  ownerInConfirmPool: false,
  autoStockEnabled: true,
  slaReassignMinutes: 30,
};

function parseStudioTargetsData(data?: Record<string, unknown>): StudioTargetsConfig {
  if (!data) return { ...DEFAULT_STUDIO_TARGETS };
  return {
    dailySalesTargetMad:
      typeof data.dailySalesTargetMad === 'number' && data.dailySalesTargetMad >= 0
        ? data.dailySalesTargetMad
        : DEFAULT_STUDIO_TARGETS.dailySalesTargetMad,
    monthlySalesTargetMad:
      typeof data.monthlySalesTargetMad === 'number' && data.monthlySalesTargetMad >= 0
        ? data.monthlySalesTargetMad
        : DEFAULT_STUDIO_TARGETS.monthlySalesTargetMad,
    defaultCommissionMad:
      typeof data.defaultCommissionMad === 'number' && data.defaultCommissionMad >= 0
        ? data.defaultCommissionMad
        : DEFAULT_STUDIO_TARGETS.defaultCommissionMad,
    autoDistributeEnabled:
      typeof data.autoDistributeEnabled === 'boolean'
        ? data.autoDistributeEnabled
        : DEFAULT_STUDIO_TARGETS.autoDistributeEnabled,
    ownerInConfirmPool:
      typeof data.ownerInConfirmPool === 'boolean'
        ? data.ownerInConfirmPool
        : DEFAULT_STUDIO_TARGETS.ownerInConfirmPool,
    autoStockEnabled:
      typeof data.autoStockEnabled === 'boolean'
        ? data.autoStockEnabled
        : DEFAULT_STUDIO_TARGETS.autoStockEnabled,
    slaReassignMinutes:
      typeof data.slaReassignMinutes === 'number' &&
      data.slaReassignMinutes >= 0 &&
      data.slaReassignMinutes <= 240
        ? Math.round(data.slaReassignMinutes)
        : DEFAULT_STUDIO_TARGETS.slaReassignMinutes,
  };
}

export async function fetchStudioTargetsConfig(): Promise<StudioTargetsConfig> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return { ...DEFAULT_STUDIO_TARGETS };
    return parseStudioTargetsData(snap.data() as Record<string, unknown>);
  } catch {
    return { ...DEFAULT_STUDIO_TARGETS };
  }
}

export function subscribeToStudioTargetsConfig(
  onUpdate: (targets: StudioTargetsConfig) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'store'),
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ ...DEFAULT_STUDIO_TARGETS });
        return;
      }
      onUpdate(parseStudioTargetsData(snap.data() as Record<string, unknown>));
    },
    () => {
      // Keep current targets on transient snapshot error
    }
  );
}

export async function saveStudioTargetsConfig(
  targets: StudioTargetsConfig,
  currentShippingFee: number
): Promise<StudioTargetsConfig> {
  const clean: StudioTargetsConfig = {
    dailySalesTargetMad: Math.max(0, Math.min(1000000, Math.round(targets.dailySalesTargetMad || 0))),
    monthlySalesTargetMad: Math.max(0, Math.min(10000000, Math.round(targets.monthlySalesTargetMad || 0))),
    defaultCommissionMad: Math.max(0, Math.min(500, Math.round(targets.defaultCommissionMad || 0))),
    autoDistributeEnabled:
      typeof targets.autoDistributeEnabled === 'boolean'
        ? targets.autoDistributeEnabled
        : true,
    ownerInConfirmPool: Boolean(targets.ownerInConfirmPool),
    autoStockEnabled:
      typeof targets.autoStockEnabled === 'boolean'
        ? targets.autoStockEnabled
        : true,
    slaReassignMinutes: Math.max(
      0,
      Math.min(240, Math.round(Number(targets.slaReassignMinutes ?? 30)))
    ),
  };
  const clampedFee = Math.max(0, Math.min(200, Math.round(currentShippingFee)));
  try {
    const ref = doc(db, 'settings', 'store');
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        dailySalesTargetMad: clean.dailySalesTargetMad,
        monthlySalesTargetMad: clean.monthlySalesTargetMad,
        defaultCommissionMad: clean.defaultCommissionMad,
        autoDistributeEnabled: clean.autoDistributeEnabled,
        ownerInConfirmPool: clean.ownerInConfirmPool,
        autoStockEnabled: clean.autoStockEnabled,
        slaReassignMinutes: clean.slaReassignMinutes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        shippingFee: clampedFee,
        dailySalesTargetMad: clean.dailySalesTargetMad,
        monthlySalesTargetMad: clean.monthlySalesTargetMad,
        defaultCommissionMad: clean.defaultCommissionMad,
        autoDistributeEnabled: clean.autoDistributeEnabled,
        ownerInConfirmPool: clean.ownerInConfirmPool,
        autoStockEnabled: clean.autoStockEnabled,
        slaReassignMinutes: clean.slaReassignMinutes,
        updatedAt: serverTimestamp(),
      });
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/store');
  }
}

// ============================================================================
// LIVE BRAND IDENTITY, STORE NAMES & CLOUD VISUAL ASSETS (settings/brand)
// ============================================================================
const ALLOWED_BRAND_ASSET_KEYS: AssetSlotKey[] = [
  'heroDark',
  'heroLight',
  'heroVideo',
  'bottleBlackDark',
  'bottleBeigeDark',
  'bottleBlackLight',
  'bottleBeigeLight',
  'logoFullDark',
  'logoFullLight',
  'monogramDark',
  'monogramLight',
  'wordmarkDark',
  'proofPackaging',
  'proofBottle',
  'proofCraft',
  'proofDelivery',
];

export const DEFAULT_BRAND_LIVE_CONFIG: BrandLiveConfig = {
  brandNameTop: 'MAISON',
  brandNameMain: 'HARMANE',
  brandNameAr: 'دار حرمن',
  tagline: 'BORN IN MOROCCO · CRAFTED FOR THE WORLD',
  heroHeadlineAr: '',
  heroHeadlineFr: '',
  heroHeadlineEn: '',
  heroSubheadlineAr: '',
  heroSubheadlineFr: '',
  heroSubheadlineEn: '',
  announcementAr: '',
  announcementFr: '',
  announcementEn: '',
  whatsappNumber: '212750110111',
  whatsappDisplay: '+212 750 110 111',
  phoneDisplay: '+212 750 110 111',
  blendLogos: true,
  assets: {},
};

function sanitizeCloudAssetUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  if (/^https:\/\/.+/.test(trimmed) && trimmed.length <= 4000) return trimmed;
  if (/^\/uploads\/[a-z0-9/_-]+\.(webp|png|jpe?g|avif|mp4)$/i.test(trimmed)) {
    return trimmed.slice(0, 500);
  }
  if (/^\/assets\/[a-z0-9/_-]+\.(webp|png|jpe?g|avif|mp4)$/i.test(trimmed)) {
    return trimmed.slice(0, 500);
  }
  if (
    /^data:image\/(webp|jpeg|jpg|png|avif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 980_000
  ) {
    return trimmed;
  }
  return null;
}

const BRAND_ASSET_KEY_ALIASES: Partial<Record<AssetSlotKey, string[]>> = {
  heroDark: ['heroDark', 'hero_dark', 'heroDarkUrl', 'heroBannerDark', 'darkHero'],
  heroLight: ['heroLight', 'hero_light', 'heroLightUrl', 'heroBannerLight', 'lightHero'],
  heroVideo: ['heroVideo', 'hero_video', 'heroVideoUrl'],
  bottleBlackDark: ['bottleBlackDark', 'bottle_black_dark'],
  bottleBeigeDark: ['bottleBeigeDark', 'bottle_beige_dark'],
  bottleBlackLight: ['bottleBlackLight', 'bottle_black_light'],
  bottleBeigeLight: ['bottleBeigeLight', 'bottle_beige_light'],
  logoFullDark: ['logoFullDark', 'logo_full_dark'],
  logoFullLight: ['logoFullLight', 'logo_full_light'],
  monogramDark: ['monogramDark', 'monogram_dark'],
  monogramLight: ['monogramLight', 'monogram_light'],
  wordmarkDark: ['wordmarkDark', 'wordmark_dark'],
};

function parseBrandAssetsMap(
  raw: unknown,
  rootDoc?: Record<string, unknown>
): CustomAssetsMap {
  const out: CustomAssetsMap = {};
  const obj =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  for (const key of ALLOWED_BRAND_ASSET_KEYS) {
    const candidates = BRAND_ASSET_KEY_ALIASES[key] ?? [key];
    for (const candidateKey of candidates) {
      const val = obj[candidateKey] ?? rootDoc?.[candidateKey];
      const clean = sanitizeCloudAssetUrl(val);
      if (clean && clean.length > 0) {
        out[key] = clean;
        break;
      }
    }
  }
  return out;
}

function parseBrandLiveConfigData(data?: Record<string, unknown>): BrandLiveConfig {
  if (!data) return { ...DEFAULT_BRAND_LIVE_CONFIG, assets: {} };
  const cleanStr = (v: unknown, fallback = '', max = 280): string =>
    typeof v === 'string' ? v.trim().slice(0, max) : fallback;
  const brandNameMain = cleanStr(data.brandNameMain, DEFAULT_BRAND_LIVE_CONFIG.brandNameMain, 40);
  const brandNameAr = cleanStr(data.brandNameAr, DEFAULT_BRAND_LIVE_CONFIG.brandNameAr, 60);
  return {
    brandNameTop: cleanStr(data.brandNameTop, DEFAULT_BRAND_LIVE_CONFIG.brandNameTop, 40),
    brandNameMain: brandNameMain || DEFAULT_BRAND_LIVE_CONFIG.brandNameMain,
    brandNameAr: brandNameAr || DEFAULT_BRAND_LIVE_CONFIG.brandNameAr,
    tagline: cleanStr(data.tagline, DEFAULT_BRAND_LIVE_CONFIG.tagline, 120),
    heroHeadlineAr: cleanStr(data.heroHeadlineAr, '', 160),
    heroHeadlineFr: cleanStr(data.heroHeadlineFr, '', 160),
    heroHeadlineEn: cleanStr(data.heroHeadlineEn, '', 160),
    heroSubheadlineAr: cleanStr(data.heroSubheadlineAr, '', 280),
    heroSubheadlineFr: cleanStr(data.heroSubheadlineFr, '', 280),
    heroSubheadlineEn: cleanStr(data.heroSubheadlineEn, '', 280),
    announcementAr: cleanStr(data.announcementAr, '', 220),
    announcementFr: cleanStr(data.announcementFr, '', 220),
    announcementEn: cleanStr(data.announcementEn, '', 220),
    whatsappNumber: (() => {
      const cleaned = cleanStr(
        data.whatsappNumber,
        DEFAULT_BRAND_LIVE_CONFIG.whatsappNumber,
        20
      ).replace(/[^0-9]/g, '');
      if (cleaned.includes('660686876') || cleaned.includes('691776348')) {
        return DEFAULT_BRAND_LIVE_CONFIG.whatsappNumber;
      }
      return cleaned || DEFAULT_BRAND_LIVE_CONFIG.whatsappNumber;
    })(),
    whatsappDisplay: (() => {
      const val = cleanStr(
        data.whatsappDisplay,
        DEFAULT_BRAND_LIVE_CONFIG.whatsappDisplay,
        28
      );
      const digits = val.replace(/[^0-9]/g, '');
      if (digits.includes('660686876') || digits.includes('691776348')) {
        return DEFAULT_BRAND_LIVE_CONFIG.whatsappDisplay;
      }
      return val;
    })(),
    phoneDisplay: (() => {
      const val = cleanStr(data.phoneDisplay, DEFAULT_BRAND_LIVE_CONFIG.phoneDisplay, 28);
      const digits = val.replace(/[^0-9]/g, '');
      if (digits.includes('660686876') || digits.includes('691776348')) {
        return DEFAULT_BRAND_LIVE_CONFIG.phoneDisplay;
      }
      return val;
    })(),
    blendLogos: typeof data.blendLogos === 'boolean' ? data.blendLogos : true,
    assets: parseBrandAssetsMap(data.assets, data),
    updatedAt: data.updatedAt ? formatFirestoreDate(data.updatedAt) : undefined,
  };
}

export function subscribeToBrandLiveConfig(
  onUpdate: (config: BrandLiveConfig) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'brand'),
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ ...DEFAULT_BRAND_LIVE_CONFIG, assets: {} });
        return;
      }
      onUpdate(parseBrandLiveConfigData(snap.data() as Record<string, unknown>));
    },
    () => {
      // Keep current brand config on transient snapshot error
    }
  );
}

export async function saveBrandLiveConfigInFirestore(
  input: Partial<BrandLiveConfig>,
  base: BrandLiveConfig = DEFAULT_BRAND_LIVE_CONFIG
): Promise<BrandLiveConfig> {
  const merged: BrandLiveConfig = {
    ...base,
    ...input,
    assets: input.assets !== undefined ? input.assets : base.assets,
  };

  const cleanWaDigits = (merged.whatsappNumber || '').replace(/[^0-9]/g, '').slice(0, 20);
  const safeWaDigits = cleanWaDigits.length >= 8 ? cleanWaDigits : '';

  const cleanAssets: CustomAssetsMap = {};
  for (const key of ALLOWED_BRAND_ASSET_KEYS) {
    const val = sanitizeCloudAssetUrl(merged.assets?.[key]);
    if (val && val.length > 0) {
      cleanAssets[key] = val;
    }
  }

  const brandNameMain = clampString(
    merged.brandNameMain || DEFAULT_BRAND_LIVE_CONFIG.brandNameMain,
    40
  );
  const brandNameAr = clampString(
    merged.brandNameAr || DEFAULT_BRAND_LIVE_CONFIG.brandNameAr,
    60
  );

  const payload = {
    brandNameTop: clampString(merged.brandNameTop ?? '', 40),
    brandNameMain: brandNameMain.length >= 1 ? brandNameMain : 'HARMANE',
    brandNameAr: brandNameAr.length >= 1 ? brandNameAr : 'دار حرمن',
    tagline: clampString(merged.tagline ?? '', 120),
    heroHeadlineAr: clampString(merged.heroHeadlineAr ?? '', 160),
    heroHeadlineFr: clampString(merged.heroHeadlineFr ?? '', 160),
    heroHeadlineEn: clampString(merged.heroHeadlineEn ?? '', 160),
    heroSubheadlineAr: clampString(merged.heroSubheadlineAr ?? '', 280),
    heroSubheadlineFr: clampString(merged.heroSubheadlineFr ?? '', 280),
    heroSubheadlineEn: clampString(merged.heroSubheadlineEn ?? '', 280),
    announcementAr: clampString(merged.announcementAr ?? '', 220),
    announcementFr: clampString(merged.announcementFr ?? '', 220),
    announcementEn: clampString(merged.announcementEn ?? '', 220),
    whatsappNumber: safeWaDigits,
    whatsappDisplay: clampString(merged.whatsappDisplay ?? '', 28),
    phoneDisplay: clampString(merged.phoneDisplay ?? '', 28),
    blendLogos: Boolean(merged.blendLogos),
    assets: cleanAssets,
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'settings', 'brand');
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
    return {
      ...payload,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/brand');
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

// ============================================================================
// SEO FRAGRANCE JOURNAL ARTICLES (/articles/{slug})
// ============================================================================
const VALID_ARTICLE_CATEGORIES: SeoArticleCategory[] = [
  'guide',
  'seasons',
  'longevity',
  'gifting',
  'niche',
];

function sanitizeArticleSlug(slug: string): string {
  return slug
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

function parseSeoArticleDoc(id: string, data: Record<string, unknown>): SeoArticleRecord {
  const category = VALID_ARTICLE_CATEGORIES.includes(data.category as SeoArticleCategory)
    ? (data.category as SeoArticleCategory)
    : 'guide';
  const sectionsRaw = Array.isArray(data.sections) ? data.sections : [];
  const sections: SeoArticleSection[] = sectionsRaw
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .slice(0, 10)
    .map((s) => ({
      heading: parseTrilingual(s.heading),
      body: parseOptionalTrilingual(s.body) || { ar: '', fr: '', en: '' },
    }));

  const faqRaw = Array.isArray(data.faq) ? data.faq : [];
  const faq: SeoArticleFaq[] = faqRaw
    .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
    .slice(0, 8)
    .map((f) => ({
      question: parseTrilingual(f.question),
      answer: parseOptionalTrilingual(f.answer) || { ar: '', fr: '', en: '' },
    }));

  return {
    slug: typeof data.slug === 'string' ? data.slug : id,
    category,
    readTimeMin: typeof data.readTimeMin === 'number' ? data.readTimeMin : 4,
    eyebrow: parseTrilingual(data.eyebrow),
    title: parseTrilingual(data.title),
    excerpt: parseOptionalTrilingual(data.excerpt) || { ar: '', fr: '', en: '' },
    seoTitle: parseOptionalTrilingual(data.seoTitle),
    seoDescription: parseOptionalTrilingual(data.seoDescription),
    coverImageUrl:
      typeof data.coverImageUrl === 'string' && data.coverImageUrl.trim()
        ? data.coverImageUrl.trim()
        : undefined,
    coverImageAlt: parseOptionalTrilingual(data.coverImageAlt),
    keywords: Array.isArray(data.keywords)
      ? data.keywords.filter((k): k is string => typeof k === 'string').slice(0, 15)
      : [],
    featuredSkus: Array.isArray(data.featuredSkus)
      ? data.featuredSkus.filter((k): k is string => typeof k === 'string').slice(0, 10)
      : [],
    sections,
    faq,
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Maison Harmane Editorial',
    published: Boolean(data.published),
    isBuiltIn: false,
    createdAt: formatFirestoreDate(data.createdAt),
    updatedAt: formatFirestoreDate(data.updatedAt),
  };
}

export function subscribeToPublishedArticles(
  onArticles: (articles: SeoArticleRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'articles'), where('published', '==', true), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed = snapshot.docs
        .map((d) => parseSeoArticleDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onArticles(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'articles');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export function subscribeToAdminArticles(
  onArticles: (articles: SeoArticleRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'articles'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed = snapshot.docs
        .map((d) => parseSeoArticleDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onArticles(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'articles');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function saveSeoArticleInFirestore(
  article: Omit<SeoArticleRecord, 'createdAt' | 'updatedAt' | 'isBuiltIn'>
): Promise<void> {
  const slug = sanitizeArticleSlug(article.slug || article.title.en || article.title.ar);
  if (slug.length < 3) {
    throw new Error('Article slug must be at least 3 ASCII characters.');
  }
  const path = `articles/${slug}`;
  const clampTri = (t: TrilingualText, max = 300, fallback = 'دليل العطور'): TrilingualText => {
    const ar = clampString(t.ar || t.fr || t.en || fallback, max);
    const fr = clampString(t.fr || ar, max);
    const en = clampString(t.en || fr, max);
    return { ar, fr, en };
  };
  const clampLongTri = (t: TrilingualText, max = 2500): TrilingualText => {
    const ar = clampString(t.ar || t.fr || t.en || '', max);
    const fr = clampString(t.fr || ar, max);
    const en = clampString(t.en || fr, max);
    return { ar, fr, en };
  };

  const cleanSections = (article.sections || [])
    .filter((s) => s.heading.ar.trim() || s.body.ar.trim())
    .slice(0, 10)
    .map((s) => ({
      heading: clampTri(s.heading, 240, 'دليل العطور'),
      body: clampLongTri(s.body, 2500),
    }));

  if (cleanSections.length === 0) {
    throw new Error('Article must contain at least one section.');
  }

  const cleanFaq = (article.faq || [])
    .filter((f) => f.question.ar.trim() && f.answer.ar.trim())
    .slice(0, 8)
    .map((f) => ({
      question: clampTri(f.question, 240, 'سؤال شائع'),
      answer: clampLongTri(f.answer, 1200),
    }));

  const payload: Record<string, unknown> = {
    category: VALID_ARTICLE_CATEGORIES.includes(article.category) ? article.category : 'guide',
    readTimeMin: Math.max(1, Math.min(30, Math.round(article.readTimeMin || 4))),
    eyebrow: clampTri(article.eyebrow, 300, 'دليل دار حرمن'),
    title: clampTri(article.title, 300, 'دليل اختيار العطر'),
    excerpt: clampTri(article.excerpt, 400, 'دليل شامل لعشاق العطور في المغرب.'),
    coverImageUrl: sanitizeAllowedImageUrl(article.coverImageUrl),
    keywords: (article.keywords || [])
      .map((k) => clampString(String(k), 60))
      .filter(Boolean)
      .slice(0, 15),
    featuredSkus: (article.featuredSkus || [])
      .map((s) => normalizeSku(String(s)))
      .filter(Boolean)
      .slice(0, 10),
    sections: cleanSections,
    faq: cleanFaq,
    authorName: clampString(article.authorName || 'فريق دار حرمن للـ SEO والعطور', 100),
    published: Boolean(article.published),
    updatedAt: serverTimestamp(),
  };

  if (article.seoTitle && (article.seoTitle.ar || article.seoTitle.en)) {
    payload.seoTitle = clampTri(article.seoTitle, 380);
  }
  if (article.seoDescription && (article.seoDescription.ar || article.seoDescription.en)) {
    payload.seoDescription = clampTri(article.seoDescription, 380);
  }
  if (article.coverImageAlt && (article.coverImageAlt.ar || article.coverImageAlt.en)) {
    payload.coverImageAlt = clampTri(article.coverImageAlt, 380);
  }

  try {
    const ref = doc(db, 'articles', slug);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        slug,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSeoArticleInFirestore(slug: string): Promise<void> {
  const cleaned = sanitizeArticleSlug(slug);
  const path = `articles/${cleaned}`;
  try {
    await deleteDoc(doc(db, 'articles', cleaned));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// OPERATIONAL AUDIT LOG (/auditLogs/{logId})
// ============================================================================
const VALID_AUDIT_ACTIONS: AuditActionType[] = [
  'order_status',
  'order_confirm',
  'order_transfer',
  'order_distribute',
  'inventory_update',
  'perfume_update',
  'label_print',
  'blacklist_update',
  'finance_update',
  'article_update',
  'courier_settle',
  'abandoned_update',
];

export async function logAuditEventInFirestore(params: {
  actionType: AuditActionType;
  actorName: string;
  actorEmail: string;
  actorRole: StaffRole;
  targetId?: string;
  targetLabel: string;
  details: string;
}): Promise<void> {
  const email = params.actorEmail.trim().toLowerCase().slice(0, 160);
  if (!isValidEmailAddress(email)) return;

  const logId = `LOG_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const actionType = VALID_AUDIT_ACTIONS.includes(params.actionType)
    ? params.actionType
    : 'order_status';
  const payload: Record<string, unknown> = {
    actionType,
    actorName: clampString(params.actorName || 'Staff', 120) || 'Staff',
    actorEmail: email,
    actorRole: params.actorRole,
    targetLabel: clampString(params.targetLabel || 'Studio', 180) || 'Studio',
    details: clampString(params.details || 'عملية إدارية', 400) || 'عملية إدارية',
    createdAt: serverTimestamp(),
  };

  if (params.targetId && params.targetId.trim().length > 0) {
    payload.targetId = clampString(params.targetId, 80);
  }

  try {
    await setDoc(doc(db, 'auditLogs', logId), payload);
  } catch (error) {
    console.warn('Audit log write skipped:', error instanceof Error ? error.message : String(error));
  }
}

export function subscribeToAuditLogs(
  onLogs: (logs: AuditLogRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'auditLogs'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: AuditLogRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const actionType = VALID_AUDIT_ACTIONS.includes(data.actionType as AuditActionType)
          ? (data.actionType as AuditActionType)
          : 'order_status';
        const actorRole: StaffRole =
          data.actorRole === 'owner' || data.actorRole === 'manager' || data.actorRole === 'confirmer'
            ? data.actorRole
            : 'confirmer';
        return {
          id: docSnap.id,
          actionType,
          actorName: typeof data.actorName === 'string' ? data.actorName : 'Staff',
          actorEmail: typeof data.actorEmail === 'string' ? data.actorEmail : '',
          actorRole,
          targetId: typeof data.targetId === 'string' && data.targetId ? data.targetId : undefined,
          targetLabel: typeof data.targetLabel === 'string' ? data.targetLabel : '',
          details: typeof data.details === 'string' ? data.details : '',
          createdAt: formatFirestoreDate(data.createdAt),
        };
      });
      onLogs(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'auditLogs');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

// ============================================================================
// COURIER CASH SETTLEMENT (/orders/{orderId})
// ============================================================================
export async function settleOrderCourierCashInFirestore(
  orderId: string,
  settled: boolean,
  courierName?: string
): Promise<void> {
  const path = `orders/${orderId}`;
  const payload: Record<string, unknown> = {
    courierSettled: settled,
    updatedAt: serverTimestamp(),
  };
  if (courierName && courierName.trim()) {
    payload.courierName = clampString(courierName, 48);
  }
  if (settled) {
    payload.settledAt = serverTimestamp();
  }
  try {
    await updateDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function batchSettleOrdersCourierCashInFirestore(
  orderIds: string[],
  courierName?: string
): Promise<void> {
  if (orderIds.length === 0) return;
  const batch = writeBatch(db);
  const cleanCourier = courierName ? clampString(courierName, 48) : undefined;
  for (const orderId of orderIds.slice(0, 100)) {
    const payload: Record<string, unknown> = {
      courierSettled: true,
      settledAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanCourier) payload.courierName = cleanCourier;
    batch.update(doc(db, 'orders', orderId), payload);
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'orders/batch_settle');
  }
}

// ============================================================================
// ABANDONED CARTS RECOVERY (/abandonedCarts/{cartId})
// ============================================================================
export async function saveAbandonedCartInFirestore(params: {
  customerName?: string;
  customerPhone: string;
  customerCity?: string;
  items: AbandonedCartRecord['items'];
  subtotal: number;
}): Promise<string | null> {
  const cleanPhone = clampString(params.customerPhone, 25);
  if (cleanPhone.length < 8 || params.items.length === 0 || params.subtotal < 1) {
    return null;
  }

  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const cartId = `AC-${Date.now().toString(36).toUpperCase()}-${rand}`;
  const path = `abandonedCarts/${cartId}`;

  const safeItems = params.items.slice(0, 20).map((item) => {
    const clean: Record<string, unknown> = {
      name: clampString(item.name, 140),
      displaySku: clampString(item.displaySku, 40),
      size: item.size,
      bottleColor: item.bottleColor,
      qty: Math.max(1, Math.min(50, Math.round(item.qty || 1))),
      unitPrice: Math.max(0, Math.min(10000, Math.round(item.unitPrice || 0))),
    };
    if (item.packSummary && item.packSummary.trim()) {
      clean.packSummary = clampString(item.packSummary, 240);
    }
    return clean;
  });

  const payload: Record<string, unknown> = {
    customerPhone: cleanPhone,
    items: safeItems,
    subtotal: Math.max(1, Math.min(50000, Math.round(params.subtotal))),
    status: 'open' as AbandonedCartStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const cleanName = clampString(params.customerName || '', 120);
  if (cleanName) payload.customerName = cleanName;
  const cleanCity = clampString(params.customerCity || '', 80);
  if (cleanCity) payload.customerCity = cleanCity;

  try {
    await setDoc(doc(db, 'abandonedCarts', cartId), payload);
    return cartId;
  } catch {
    return null;
  }
}

export function subscribeToAbandonedCarts(
  onCarts: (carts: AbandonedCartRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'abandonedCarts'),
    orderBy('createdAt', 'desc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: AbandonedCartRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawItems = Array.isArray(data.items) ? data.items : [];
        const items: AbandonedCartRecord['items'] = rawItems.map(
          (item: Record<string, unknown>) => ({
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
          })
        );
        const status: AbandonedCartStatus =
          data.status === 'contacted' ||
          data.status === 'recovered' ||
          data.status === 'dismissed'
            ? data.status
            : 'open';
        return {
          id: docSnap.id,
          customerName: typeof data.customerName === 'string' ? data.customerName : '',
          customerPhone: typeof data.customerPhone === 'string' ? data.customerPhone : '',
          customerCity:
            typeof data.customerCity === 'string' && data.customerCity
              ? data.customerCity
              : undefined,
          items,
          subtotal: typeof data.subtotal === 'number' ? data.subtotal : 0,
          status,
          agentNote: typeof data.agentNote === 'string' ? data.agentNote : undefined,
          createdAt: formatFirestoreDate(data.createdAt),
          updatedAt: formatFirestoreDate(data.updatedAt),
        };
      });
      onCarts(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'abandonedCarts');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function updateAbandonedCartStatusInFirestore(
  cartId: string,
  status: AbandonedCartStatus,
  agentNote?: string
): Promise<void> {
  const path = `abandonedCarts/${cartId}`;
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (agentNote !== undefined) {
    payload.agentNote = clampString(agentNote, 300);
  }
  try {
    await updateDoc(doc(db, 'abandonedCarts', cartId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAbandonedCartInFirestore(cartId: string): Promise<void> {
  const path = `abandonedCarts/${cartId}`;
  try {
    await deleteDoc(doc(db, 'abandonedCarts', cartId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// OWNER ACCOUNTING CONFIG (/accountingConfig/main)
// ============================================================================
export const DEFAULT_ACCOUNTING_CONFIG: AccountingConfig = {
  openingCashMad: 0,
  initialCapitalMad: 10000,
  retourFeePerOrderMad: 10,
  retourPackagingLossMad: 5,
  retourConfirmLossMad: 10,
  taxRegime: 'auto_entrepreneur_trade',
  taxRatePercent: 0.5,
  reinvestReservePct: 30,
  emergencyReservePct: 20,
  doubleCountGuard: true,
};

const VALID_TAX_REGIMES: MoroccanTaxRegime[] = [
  'auto_entrepreneur_trade',
  'auto_entrepreneur_service',
  'sarl_is',
  'custom',
];

export function subscribeToAccountingConfig(
  onConfig: (config: AccountingConfig) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, 'accountingConfig', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onConfig({ ...DEFAULT_ACCOUNTING_CONFIG });
        return;
      }
      const data = snap.data();
      const taxRegime = VALID_TAX_REGIMES.includes(data.taxRegime as MoroccanTaxRegime)
        ? (data.taxRegime as MoroccanTaxRegime)
        : DEFAULT_ACCOUNTING_CONFIG.taxRegime;
      onConfig({
        openingCashMad:
          typeof data.openingCashMad === 'number' && Number.isFinite(data.openingCashMad)
            ? data.openingCashMad
            : DEFAULT_ACCOUNTING_CONFIG.openingCashMad,
        initialCapitalMad:
          typeof data.initialCapitalMad === 'number' && Number.isFinite(data.initialCapitalMad)
            ? data.initialCapitalMad
            : DEFAULT_ACCOUNTING_CONFIG.initialCapitalMad,
        retourFeePerOrderMad:
          typeof data.retourFeePerOrderMad === 'number' && Number.isFinite(data.retourFeePerOrderMad)
            ? data.retourFeePerOrderMad
            : DEFAULT_ACCOUNTING_CONFIG.retourFeePerOrderMad,
        retourPackagingLossMad:
          typeof data.retourPackagingLossMad === 'number' && Number.isFinite(data.retourPackagingLossMad)
            ? data.retourPackagingLossMad
            : DEFAULT_ACCOUNTING_CONFIG.retourPackagingLossMad,
        retourConfirmLossMad:
          typeof data.retourConfirmLossMad === 'number' && Number.isFinite(data.retourConfirmLossMad)
            ? data.retourConfirmLossMad
            : DEFAULT_ACCOUNTING_CONFIG.retourConfirmLossMad,
        taxRegime,
        taxRatePercent:
          typeof data.taxRatePercent === 'number' && Number.isFinite(data.taxRatePercent)
            ? data.taxRatePercent
            : DEFAULT_ACCOUNTING_CONFIG.taxRatePercent,
        reinvestReservePct:
          typeof data.reinvestReservePct === 'number' && Number.isFinite(data.reinvestReservePct)
            ? data.reinvestReservePct
            : DEFAULT_ACCOUNTING_CONFIG.reinvestReservePct,
        emergencyReservePct:
          typeof data.emergencyReservePct === 'number' && Number.isFinite(data.emergencyReservePct)
            ? data.emergencyReservePct
            : DEFAULT_ACCOUNTING_CONFIG.emergencyReservePct,
        doubleCountGuard:
          typeof data.doubleCountGuard === 'boolean'
            ? data.doubleCountGuard
            : DEFAULT_ACCOUNTING_CONFIG.doubleCountGuard,
        updatedAt: formatFirestoreDate(data.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'accountingConfig/main');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) onError(wrappedErr);
      }
    }
  );
}

export async function saveAccountingConfigInFirestore(
  config: AccountingConfig
): Promise<AccountingConfig> {
  const reinvest = Math.max(0, Math.min(100, Math.round(config.reinvestReservePct || 0)));
  const emergency = Math.max(
    0,
    Math.min(100 - reinvest, Math.round(config.emergencyReservePct || 0))
  );
  const taxRegime = VALID_TAX_REGIMES.includes(config.taxRegime)
    ? config.taxRegime
    : 'auto_entrepreneur_trade';
  const clean: AccountingConfig = {
    openingCashMad: Math.max(-100000000, Math.min(100000000, Math.round(config.openingCashMad || 0))),
    initialCapitalMad: Math.max(0, Math.min(100000000, Math.round(config.initialCapitalMad || 0))),
    retourFeePerOrderMad: Math.max(0, Math.min(500, Math.round(config.retourFeePerOrderMad || 0))),
    retourPackagingLossMad: Math.max(0, Math.min(200, Math.round(config.retourPackagingLossMad || 0))),
    retourConfirmLossMad: Math.max(0, Math.min(200, Math.round(config.retourConfirmLossMad || 0))),
    taxRegime,
    taxRatePercent: Math.max(0, Math.min(50, Math.round((config.taxRatePercent || 0) * 100) / 100)),
    reinvestReservePct: reinvest,
    emergencyReservePct: emergency,
    doubleCountGuard: Boolean(config.doubleCountGuard),
  };

  try {
    const ref = doc(db, 'accountingConfig', 'main');
    const existingSnap = await getDoc(ref);
    const payload = {
      ...clean,
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'accountingConfig/main');
  }
}

// ============================================================================
// SUPPLIER BILLS & ACCOUNTS PAYABLE (/supplierBills/{billId})
// ============================================================================
const VALID_SUPPLIER_CATEGORIES: SupplierBillCategory[] = [
  'oils',
  'bottles',
  'packaging',
  'labels',
  'other',
];

export function subscribeToSupplierBills(
  onBills: (bills: SupplierBillRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'supplierBills'), orderBy('purchaseDate', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: SupplierBillRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const cat = VALID_SUPPLIER_CATEGORIES.includes(data.itemCategory as SupplierBillCategory)
          ? (data.itemCategory as SupplierBillCategory)
          : 'other';
        return {
          id: docSnap.id,
          supplierName: typeof data.supplierName === 'string' ? data.supplierName : '',
          itemCategory: cat,
          description: typeof data.description === 'string' ? data.description : '',
          quantity: typeof data.quantity === 'number' ? data.quantity : 1,
          totalAmountMad: typeof data.totalAmountMad === 'number' ? data.totalAmountMad : 0,
          paidAmountMad: typeof data.paidAmountMad === 'number' ? data.paidAmountMad : 0,
          purchaseDate:
            typeof data.purchaseDate === 'string'
              ? data.purchaseDate
              : new Date().toISOString().slice(0, 10),
          dueDate:
            typeof data.dueDate === 'string' && data.dueDate.trim() ? data.dueDate : undefined,
          notes: typeof data.notes === 'string' && data.notes.trim() ? data.notes : undefined,
          createdAt: formatFirestoreDate(data.createdAt),
          updatedAt: formatFirestoreDate(data.updatedAt),
        };
      });
      onBills(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'supplierBills');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) onError(wrappedErr);
      }
    }
  );
}

export async function saveSupplierBillInFirestore(params: {
  id?: string;
  supplierName: string;
  itemCategory: SupplierBillCategory;
  description: string;
  quantity: number;
  totalAmountMad: number;
  paidAmountMad: number;
  purchaseDate: string;
  dueDate?: string;
  notes?: string;
}): Promise<string> {
  const billId =
    params.id && /^[a-zA-Z0-9_-]+$/.test(params.id)
      ? params.id
      : `SUP_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const path = `supplierBills/${billId}`;
  const supplierName = clampString(params.supplierName, 120);
  const description = clampString(params.description, 200);
  const itemCategory = VALID_SUPPLIER_CATEGORIES.includes(params.itemCategory)
    ? params.itemCategory
    : 'other';
  const quantity = Math.max(1, Math.min(1000000, Number(params.quantity) || 1));
  const totalAmountMad = Math.max(1, Math.min(10000000, Math.round(params.totalAmountMad || 1)));
  const paidAmountMad = Math.max(
    0,
    Math.min(totalAmountMad, Math.round(params.paidAmountMad || 0))
  );
  const purchaseDate = /^\d{4}-\d{2}-\d{2}$/.test(params.purchaseDate)
    ? params.purchaseDate
    : new Date().toISOString().slice(0, 10);
  const dueDate =
    params.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(params.dueDate) ? params.dueDate : '';
  const notes = params.notes ? clampString(params.notes, 300) : '';

  try {
    const ref = doc(db, 'supplierBills', billId);
    const existingSnap = await getDoc(ref);
    const shared = {
      supplierName,
      itemCategory,
      description,
      quantity,
      totalAmountMad,
      paidAmountMad,
      purchaseDate,
      dueDate,
      notes,
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(ref, shared);
    } else {
      await setDoc(ref, {
        ...shared,
        createdAt: serverTimestamp(),
      });
    }
    return billId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordSupplierPaymentInFirestore(
  billId: string,
  newPaidAmountMad: number,
  totalAmountMad: number
): Promise<void> {
  const path = `supplierBills/${billId}`;
  const clampedPaid = Math.max(
    0,
    Math.min(Math.round(totalAmountMad), Math.round(newPaidAmountMad))
  );
  try {
    await updateDoc(doc(db, 'supplierBills', billId), {
      paidAmountMad: clampedPaid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSupplierBillInFirestore(billId: string): Promise<void> {
  const path = `supplierBills/${billId}`;
  try {
    await deleteDoc(doc(db, 'supplierBills', billId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// CAPITAL MOVEMENTS, DRAWINGS & COURIER RECONCILIATION (/capitalMovements/{id})
// ============================================================================
const VALID_CAPITAL_KINDS: CapitalMovementKind[] = [
  'owner_draw',
  'capital_injection',
  'courier_reconciliation',
  'tax_payment',
];

export function subscribeToCapitalMovements(
  onMovements: (records: CapitalMovementRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'capitalMovements'), orderBy('dateStr', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: CapitalMovementRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const kind = VALID_CAPITAL_KINDS.includes(data.kind as CapitalMovementKind)
          ? (data.kind as CapitalMovementKind)
          : 'owner_draw';
        return {
          id: docSnap.id,
          kind,
          title: typeof data.title === 'string' ? data.title : '',
          amountMad: typeof data.amountMad === 'number' ? data.amountMad : 0,
          expectedAmountMad:
            typeof data.expectedAmountMad === 'number' ? data.expectedAmountMad : undefined,
          courierName:
            typeof data.courierName === 'string' && data.courierName ? data.courierName : undefined,
          orderCount: typeof data.orderCount === 'number' ? data.orderCount : undefined,
          dateStr:
            typeof data.dateStr === 'string'
              ? data.dateStr
              : new Date().toISOString().slice(0, 10),
          notes: typeof data.notes === 'string' && data.notes ? data.notes : undefined,
          createdAt: formatFirestoreDate(data.createdAt),
          updatedAt: formatFirestoreDate(data.updatedAt),
        };
      });
      onMovements(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'capitalMovements');
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) onError(wrappedErr);
      }
    }
  );
}

export async function saveCapitalMovementInFirestore(params: {
  kind: CapitalMovementKind;
  title: string;
  amountMad: number;
  expectedAmountMad?: number;
  courierName?: string;
  orderCount?: number;
  dateStr: string;
  notes?: string;
}): Promise<string> {
  const moveId = `CAP_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const path = `capitalMovements/${moveId}`;
  const kind = VALID_CAPITAL_KINDS.includes(params.kind) ? params.kind : 'owner_draw';
  const title = clampString(params.title, 140);
  const amountMad = Math.max(1, Math.min(10000000, Math.round(params.amountMad || 1)));
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(params.dateStr)
    ? params.dateStr
    : new Date().toISOString().slice(0, 10);

  const payload: Record<string, unknown> = {
    kind,
    title,
    amountMad,
    dateStr,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof params.expectedAmountMad === 'number' && Number.isFinite(params.expectedAmountMad)) {
    payload.expectedAmountMad = Math.max(0, Math.min(10000000, Math.round(params.expectedAmountMad)));
  }
  if (params.courierName && params.courierName.trim()) {
    payload.courierName = clampString(params.courierName, 48);
  }
  if (typeof params.orderCount === 'number' && Number.isFinite(params.orderCount)) {
    payload.orderCount = Math.max(0, Math.min(10000, Math.round(params.orderCount)));
  }
  if (params.notes && params.notes.trim()) {
    payload.notes = clampString(params.notes, 300);
  }

  try {
    await setDoc(doc(db, 'capitalMovements', moveId), payload);
    return moveId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCapitalMovementInFirestore(moveId: string): Promise<void> {
  const path = `capitalMovements/${moveId}`;
  try {
    await deleteDoc(doc(db, 'capitalMovements', moveId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// QUOTA-SAFE SHARED PUBLIC STOREFRONT CATALOG LOADER
// Uses /api/public-catalog (1 server refresh / 5 min for ALL visitors),
// with one-shot Firestore SDK fallback only for static hosts without Express.
// ============================================================================
export interface PublicStorefrontCatalog {
  perfumes: DynamicPerfumeRecord[];
  reviews: CustomerReviewRecord[];
  articles: SeoArticleRecord[];
  storeSettings: StoreSettingsRecord | null;
  brandConfig: BrandLiveConfig | null;
  fetchedAt: number;
  quotaLimited: boolean;
  source: 'server' | 'firestore' | 'empty';
}

function parseStoreSettingsData(data: Record<string, unknown> | null | undefined): StoreSettingsRecord {
  if (!data) {
    return {
      shippingFee: null,
      marketingPixels: { ...DEFAULT_MARKETING_PIXELS },
      sizeAvailability: { ...DEFAULT_STORE_SIZES },
    };
  }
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
    ga4MeasurementId: typeof data.ga4MeasurementId === 'string' ? data.ga4MeasurementId : '',
    pixelsEnabled: typeof data.pixelsEnabled === 'boolean' ? data.pixelsEnabled : true,
  });
  return {
    shippingFee: fee,
    marketingPixels,
    sizeAvailability: parseStoreSizeAvailability(data),
  };
}

function parseReviewDocData(id: string, data: Record<string, unknown>): CustomerReviewRecord {
  return {
    id,
    authorName: typeof data.authorName === 'string' ? data.authorName : '',
    city: typeof data.city === 'string' ? data.city : '',
    perfumeName: typeof data.perfumeName === 'string' ? data.perfumeName : '',
    rating: typeof data.rating === 'number' ? data.rating : 5,
    comment: typeof data.comment === 'string' ? data.comment : '',
    orderCode: typeof data.orderCode === 'string' ? data.orderCode : undefined,
    verifiedPurchase: Boolean(data.verifiedPurchase),
    approved: Boolean(data.approved),
    createdAt: formatFirestoreDate(data.createdAt),
  };
}

interface RawServerCatalogResponse {
  perfumes?: Array<{ id: string; data: Record<string, unknown> }>;
  reviews?: Array<{ id: string; data: Record<string, unknown> }>;
  articles?: Array<{ id: string; data: Record<string, unknown> }>;
  storeSettings?: Record<string, unknown> | null;
  brandSettings?: Record<string, unknown> | null;
  fetchedAt?: number;
  quotaLimited?: boolean;
}

export function parsePublicCatalogPayload(raw: Record<string, unknown>): PublicStorefrontCatalog {
  const payload = raw as RawServerCatalogResponse;
  const perfumes = Array.isArray(payload.perfumes)
    ? payload.perfumes
        .filter((item) => item && typeof item.id === 'string' && item.data && typeof item.data === 'object')
        .map((item) => parseDynamicPerfumeDoc(item.id, item.data))
    : [];
  const reviews = Array.isArray(payload.reviews)
    ? payload.reviews
        .filter((item) => item && typeof item.id === 'string' && item.data && typeof item.data === 'object')
        .map((item) => parseReviewDocData(item.id, item.data))
        .filter((r) => r.approved)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const articles = Array.isArray(payload.articles)
    ? payload.articles
        .filter((item) => item && typeof item.id === 'string' && item.data && typeof item.data === 'object')
        .map((item) => parseSeoArticleDoc(item.id, item.data))
        .filter((a) => a.published)
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
    : [];
  const storeSettings =
    payload.storeSettings && typeof payload.storeSettings === 'object'
      ? parseStoreSettingsData(payload.storeSettings)
      : null;
  const brandConfig =
    payload.brandSettings && typeof payload.brandSettings === 'object'
      ? parseBrandLiveConfigData(payload.brandSettings)
      : null;

  return {
    perfumes,
    reviews,
    articles,
    storeSettings,
    brandConfig,
    fetchedAt: typeof payload.fetchedAt === 'number' ? payload.fetchedAt : Date.now(),
    quotaLimited: Boolean(payload.quotaLimited),
    source: 'server',
  };
}

export async function fetchPublicStorefrontCatalog(options?: {
  allowDirectFallback?: boolean;
}): Promise<{ catalog: PublicStorefrontCatalog | null; raw?: Record<string, unknown> }> {
  const allowDirectFallback = options?.allowDirectFallback !== false;

  // 1) Try shared server-cached endpoint first (0 Firestore reads per visitor!)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch('/api/public-catalog', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    }).finally(() => clearTimeout(timer));

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = (await res.json()) as Record<string, unknown>;
      const catalog = parsePublicCatalogPayload(json);
      if (catalog.perfumes.length > 0 || catalog.brandConfig || catalog.storeSettings || catalog.quotaLimited) {
        return { catalog, raw: json };
      }
      if (res.ok && catalog.fetchedAt > 0) {
        return { catalog, raw: json };
      }
    }
  } catch {
    // Server endpoint unreachable (e.g. static host); fall through only when allowed
  }

  if (!allowDirectFallback) {
    return { catalog: null };
  }

  // 2) One-shot direct Firestore fallback (NO always-on onSnapshot listeners)
  try {
    const [perfumesSnap, reviewsSnap, articlesSnap, storeSnap, brandSnap] = await Promise.all([
      getDocs(query(collection(db, 'perfumes'), limit(200))),
      getDocs(query(collection(db, 'reviews'), where('approved', '==', true), limit(60))),
      getDocs(query(collection(db, 'articles'), where('published', '==', true), limit(50))),
      getDoc(doc(db, 'settings', 'store')),
      getDoc(doc(db, 'settings', 'brand')),
    ]);

    const rawPerfumes = perfumesSnap.docs.map((d) => ({
      id: d.id,
      data: d.data() as Record<string, unknown>,
    }));
    const rawReviews = reviewsSnap.docs.map((d) => ({
      id: d.id,
      data: d.data() as Record<string, unknown>,
    }));
    const rawArticles = articlesSnap.docs.map((d) => ({
      id: d.id,
      data: d.data() as Record<string, unknown>,
    }));
    const rawStore = storeSnap.exists() ? (storeSnap.data() as Record<string, unknown>) : null;
    const rawBrand = brandSnap.exists() ? (brandSnap.data() as Record<string, unknown>) : null;

    const raw: Record<string, unknown> = {
      perfumes: rawPerfumes,
      reviews: rawReviews,
      articles: rawArticles,
      storeSettings: rawStore,
      brandSettings: rawBrand,
      fetchedAt: Date.now(),
      quotaLimited: false,
    };

    const parsed = parsePublicCatalogPayload(raw);
    return {
      catalog: { ...parsed, source: 'firestore' },
      raw,
    };
  } catch {
    return { catalog: null };
  }
}



