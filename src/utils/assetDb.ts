import type {
  AssetSlotKey,
  CartItem,
  CustomAssetsMap,
  DynamicPerfumeRecord,
  EmailSubscriberRecord,
  OrderRecord,
} from '../types/store';

const DB_NAME = 'MaisonHarmaneAssetsDB';
const STORE_NAME = 'assets';
const FALLBACK_STORAGE_KEY = 'mh_custom_assets_fallback';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const MHAssetDB = {
  async getAll(): Promise<CustomAssetsMap> {
    try {
      const db = await openDb();
      return await new Promise<CustomAssetsMap>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const result: CustomAssetsMap = {};
        const cursorReq = store.openCursor();
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (cursor) {
            result[cursor.key as AssetSlotKey] = String(cursor.value);
            cursor.continue();
          } else {
            resolve(result);
          }
        };
        cursorReq.onerror = () => resolve({});
      });
    } catch {
      return safeReadJSON<CustomAssetsMap>(FALLBACK_STORAGE_KEY, {});
    }
  },

  async set(key: AssetSlotKey, value: string): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      try {
        const map = safeReadJSON<CustomAssetsMap>(FALLBACK_STORAGE_KEY, {});
        map[key] = value;
        localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(map));
      } catch {
        // Ignore storage quota errors
      }
    }
  },

  async remove(key: AssetSlotKey): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore
    }
  },

  async clearAll(): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore
    }
    try {
      localStorage.removeItem(FALLBACK_STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
};

const PERFUME_CACHE_DB_NAME = 'MaisonHarmanePerfumeCacheDB';
const PERFUME_CACHE_STORE = 'catalog_cache';
const PERFUME_CACHE_KEY = 'dynamic_perfumes_v1';
const PUBLIC_SNAPSHOT_KEY = 'public_storefront_snapshot_v1';

export interface CachedStorefrontSnapshot {
  perfumes: DynamicPerfumeRecord[];
  savedAt: number;
  rawSnapshot?: Record<string, unknown>;
}

function openPerfumeCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(PERFUME_CACHE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PERFUME_CACHE_STORE)) {
        db.createObjectStore(PERFUME_CACHE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const MHPerfumeCacheDB = {
  async load(): Promise<DynamicPerfumeRecord[] | null> {
    try {
      const db = await openPerfumeCacheDb();
      return await new Promise<DynamicPerfumeRecord[] | null>((resolve) => {
        const tx = db.transaction(PERFUME_CACHE_STORE, 'readonly');
        const req = tx.objectStore(PERFUME_CACHE_STORE).get(PERFUME_CACHE_KEY);
        req.onsuccess = () => {
          const val = req.result;
          resolve(Array.isArray(val) && val.length > 0 ? (val as DynamicPerfumeRecord[]) : null);
        };
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  },

  async save(records: DynamicPerfumeRecord[]): Promise<void> {
    try {
      const db = await openPerfumeCacheDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(PERFUME_CACHE_STORE, 'readwrite');
        tx.objectStore(PERFUME_CACHE_STORE).put(records, PERFUME_CACHE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore quota or private-mode IndexedDB errors
    }
  },

  async loadSnapshot(): Promise<CachedStorefrontSnapshot | null> {
    try {
      const db = await openPerfumeCacheDb();
      return await new Promise<CachedStorefrontSnapshot | null>((resolve) => {
        const tx = db.transaction(PERFUME_CACHE_STORE, 'readonly');
        const req = tx.objectStore(PERFUME_CACHE_STORE).get(PUBLIC_SNAPSHOT_KEY);
        req.onsuccess = () => {
          const val = req.result as CachedStorefrontSnapshot | undefined;
          if (val && typeof val.savedAt === 'number' && Array.isArray(val.perfumes)) {
            resolve(val);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  },

  async saveSnapshot(snapshot: CachedStorefrontSnapshot): Promise<void> {
    try {
      const db = await openPerfumeCacheDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(PERFUME_CACHE_STORE, 'readwrite');
        tx.objectStore(PERFUME_CACHE_STORE).put(snapshot, PUBLIC_SNAPSHOT_KEY);
        if (snapshot.perfumes.length > 0) {
          tx.objectStore(PERFUME_CACHE_STORE).put(snapshot.perfumes, PERFUME_CACHE_KEY);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore quota or private-mode IndexedDB errors
    }
  },
};

export function safeGetStorage(key: string, fallback = ''): string {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = window.localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

export function safeSetStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or strict private-browsing errors
  }
}

export function safeGetSession(key: string, fallback = ''): string {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = window.sessionStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

export function safeSetSession(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or strict private-browsing errors
  }
}

/**
 * Returns a mobile/public-accessible origin.
 * In AI Studio preview, `ais-dev-*` URLs are private to the developer's browser session
 * and cannot be opened on mobile browsers; `ais-pre-*` is the public shared app URL.
 * On custom production domains (e.g. www.maisonharman.com), returns origin unchanged.
 */
export function getPublicShareOrigin(): string {
  if (typeof window === 'undefined') return '';
  const origin = window.location.origin;
  if (window.location.hostname.startsWith('ais-dev-')) {
    return origin.replace('://ais-dev-', '://ais-pre-');
  }
  return origin;
}

export function safeReadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = safeGetStorage(key, '');
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function compressUploadedImage(file: File, slotKey: AssetSlotKey): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('File read error'));
    reader.onload = (e) => {
      const rawUrl = String(e.target?.result || '');
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        try {
          const isHero = slotKey === 'heroDark' || slotKey === 'heroLight';
          const isLogo =
            slotKey.includes('logo') ||
            slotKey.includes('monogram') ||
            slotKey.includes('wordmark');
          const maxDim = isHero ? 1400 : isLogo ? 600 : 900;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const preserveAlpha =
            (isLogo || slotKey.startsWith('bottle')) &&
            (file.type === 'image/png' || file.type === 'image/webp');
          const compressed = preserveAlpha
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.84);
          resolve(compressed.length < rawUrl.length ? compressed : rawUrl);
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function formatMoroccanPhoneForWhatsApp(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('212')) return digits;
  if (digits.startsWith('00212')) return digits.slice(2);
  if (digits.startsWith('0') && digits.length >= 10) return `212${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppUrl(phoneNumber: string, text: string): string {
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(text)}`;
}

/**
 * Resolves the VIP WhatsApp Club link for Men or Women.
 * Uses the direct group invite link when configured, or falls back to a pre-filled
 * WhatsApp message to the store's primary number so buttons always work cleanly.
 */
export function buildWhatsAppClubUrl(
  group: 'men' | 'women',
  phoneNumber: string,
  fallbackMessage: string,
  configuredInviteUrl?: string
): string {
  const cleaned = (configuredInviteUrl || '').trim();
  if (/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]+/.test(cleaned)) {
    return cleaned;
  }
  return buildWhatsAppUrl(phoneNumber, fallbackMessage);
}

export function buildCartWhatsAppMessage(
  items: CartItem[],
  subtotal: number,
  shipping: number,
  total: number,
  giftNote?: string,
  couponCode?: string,
  discount?: number
): string {
  const lines = [
    'السلام عليكم Maison Harmane / دار حرمن ✦',
    'أرغب في تأكيد هذا الطلب (الدفع عند الاستلام):',
    '',
    ...items.map((item, idx) => {
      const sizeText = item.sku.startsWith('MH-DISCOVERY') ? '10 × 5ml' : item.size;
      const details =
        item.type === 'pack' && item.packSummary
          ? `${item.name} (${sizeText} × ${item.qty}) [${item.packSummary}]`
          : `${item.name} (${item.displaySku} — ${sizeText} × ${item.qty})`;
      return `${idx + 1}. ${details} = ${item.unitPrice * item.qty} MAD`;
    }),
    '',
    `المجموع الفرعي: ${subtotal} MAD`,
  ];
  if (couponCode && discount && discount > 0) {
    lines.push(`كوبون الخصم (${couponCode}): -${discount} MAD`);
  }
  lines.push(`التوصيل: ${shipping === 0 ? 'مجاني' : `${shipping} MAD`}`);
  lines.push(`الإجمالي عند الاستلام: ${total} MAD`);
  if (giftNote && giftNote.trim()) {
    lines.push(`رسالة الإهداء المجانية: ${giftNote.trim()}`);
  }
  return lines.join('\n');
}

export function normalizeMoroccanPhoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 9) return digits.slice(-9);
  return digits;
}

export function exportOrdersToCsv(
  orders: OrderRecord[],
  preset: 'standard' | 'ozons' | 'cathedis' | 'sendit' | 'ameex' = 'standard'
): void {
  const summarizeItems = (o: OrderRecord) =>
    o.items
      .map(
        (i) =>
          `${i.name} (${i.size} x${i.qty}${i.packSummary ? ` | ${i.packSummary}` : ''})`
      )
      .join(' + ');

  let headers: string[];
  let rows: string[];
  let filename = 'maison-harmane-orders.csv';

  if (preset === 'ozons') {
    headers = ['CODE', 'DESTINATAIRE', 'TELEPHONE', 'VILLE', 'ADRESSE', 'PRIX', 'NATURE_PRODUIT', 'COMMENTAIRE'];
    rows = orders.map((o) =>
      [
        o.id,
        o.customer.name,
        o.customer.phone,
        o.customer.city,
        o.customer.address,
        o.total,
        summarizeItems(o),
        o.agentNote || o.customer.giftNote || 'Ouverture autorisée',
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    filename = 'maison-harmane-ozons-express.csv';
  } else if (preset === 'cathedis') {
    headers = ['Reference', 'Client', 'Telephone', 'Ville', 'Adresse', 'Montant_COD', 'Marchandise', 'Remarque'];
    rows = orders.map((o) =>
      [
        o.id,
        o.customer.name,
        o.customer.phone,
        o.customer.city,
        o.customer.address,
        o.total,
        summarizeItems(o),
        o.agentNote || o.customer.giftNote || '',
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    filename = 'maison-harmane-cathedis.csv';
  } else if (preset === 'sendit') {
    headers = ['REF', 'NAME', 'PHONE', 'CITY', 'ADDRESS', 'AMOUNT', 'PRODUCTS', 'COMMENT'];
    rows = orders.map((o) =>
      [
        o.id,
        o.customer.name,
        o.customer.phone,
        o.customer.city,
        o.customer.address,
        o.total,
        summarizeItems(o),
        o.agentNote || o.customer.giftNote || '',
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    filename = 'maison-harmane-sendit.csv';
  } else if (preset === 'ameex') {
    headers = ['Tracking_Ref', 'Nom_Complet', 'Tel', 'Ville', 'Adresse_Complete', 'CRBT_MAD', 'Produit', 'Note_Livreur'];
    rows = orders.map((o) =>
      [
        o.id,
        o.customer.name,
        o.customer.phone,
        o.customer.city,
        o.customer.address,
        o.total,
        summarizeItems(o),
        o.agentNote || o.customer.giftNote || '',
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    filename = 'maison-harmane-ameex.csv';
  } else {
    headers = [
      'OrderID',
      'Date',
      'Source',
      'CustomerName',
      'Phone',
      'City',
      'Address',
      'GiftNote',
      'Items',
      'Subtotal',
      'CouponCode',
      'DiscountMAD',
      'Shipping',
      'TotalMAD',
      'Status',
      'ConfirmedBy',
    ];
    rows = orders.map((o) =>
      [
        o.id,
        o.date,
        o.orderSource || 'storefront',
        o.customer.name,
        o.customer.phone,
        o.customer.city,
        o.customer.address,
        o.customer.giftNote || '',
        summarizeItems(o),
        o.subtotal,
        o.couponCode || '',
        o.discount || 0,
        o.shipping,
        o.total,
        o.status,
        o.confirmedByName || '',
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
  }

  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSubscribersToCsv(subscribers: EmailSubscriberRecord[]): void {
  const headers = ['Date', 'Email', 'CustomerName', 'City', 'OrderCode', 'Source'];
  const rows = subscribers.map((s) =>
    [s.createdAt, s.email, s.name || '', s.city || '', s.orderCode || '', s.source]
      .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
      .join(',')
  );
  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'maison-harmane-subscribers.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
