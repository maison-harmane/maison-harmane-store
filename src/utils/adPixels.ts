import { getDisplaySku } from '../data/products';
import type { MarketingPixelsConfig, OrderRecord, Perfume } from '../types/store';

function normalizePixelSku(rawSku: string): string {
  const clean = (rawSku || '').trim();
  const legacyMatch = clean.match(/^MH-[A-Z]{3}-(\d{1,3})$/i);
  if (legacyMatch) {
    return `MH-${legacyMatch[1]}`;
  }
  return clean;
}

export const OPEN_COOKIE_SETTINGS_EVENT = 'mh:open-cookie-settings';

export function openCookieSettings(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
  }
}

export const META_PIXEL_REGEX = /^[0-9]{10,20}$/;
export const TIKTOK_PIXEL_REGEX = /^[A-Z0-9]{10,32}$/;
export const GA4_ID_REGEX = /^G-[A-Z0-9]{6,16}$/;

export const DEFAULT_MARKETING_PIXELS: MarketingPixelsConfig = {
  metaPixelId: '',
  tiktokPixelId: '',
  ga4MeasurementId: '',
  pixelsEnabled: true,
};

export function sanitizeMarketingPixels(
  raw: Partial<MarketingPixelsConfig>
): MarketingPixelsConfig {
  const metaRaw = (raw.metaPixelId || '').trim().replace(/\s+/g, '');
  const tiktokRaw = (raw.tiktokPixelId || '').trim().toUpperCase().replace(/\s+/g, '');
  const ga4Raw = (raw.ga4MeasurementId || '').trim().toUpperCase().replace(/\s+/g, '');

  return {
    metaPixelId: META_PIXEL_REGEX.test(metaRaw) ? metaRaw : '',
    tiktokPixelId: TIKTOK_PIXEL_REGEX.test(tiktokRaw) ? tiktokRaw : '',
    ga4MeasurementId: GA4_ID_REGEX.test(ga4Raw) ? ga4Raw : '',
    pixelsEnabled: raw.pixelsEnabled !== false,
  };
}

export function validateMarketingPixelsInput(raw: MarketingPixelsConfig): {
  valid: boolean;
  errors: Partial<Record<'metaPixelId' | 'tiktokPixelId' | 'ga4MeasurementId', boolean>>;
} {
  const meta = raw.metaPixelId.trim();
  const tiktok = raw.tiktokPixelId.trim().toUpperCase();
  const ga4 = raw.ga4MeasurementId.trim().toUpperCase();
  const errors: Partial<
    Record<'metaPixelId' | 'tiktokPixelId' | 'ga4MeasurementId', boolean>
  > = {};

  if (meta && !META_PIXEL_REGEX.test(meta)) errors.metaPixelId = true;
  if (tiktok && !TIKTOK_PIXEL_REGEX.test(tiktok)) errors.tiktokPixelId = true;
  if (ga4 && !GA4_ID_REGEX.test(ga4)) errors.ga4MeasurementId = true;

  return { valid: Object.keys(errors).length === 0, errors };
}

type FbqFn = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  loaded?: boolean;
  version?: string;
  push?: (...args: unknown[]) => void;
};

type TtqObject = {
  methods?: string[];
  setAndDefer?: (target: Record<string, unknown>, method: string) => void;
  load?: (pixelId: string, opts?: Record<string, unknown>) => void;
  page?: () => void;
  track?: (event: string, payload?: Record<string, unknown>) => void;
  _i?: Record<string, unknown[]>;
  _t?: Record<string, number>;
  _o?: Record<string, Record<string, unknown>>;
  [key: string]: unknown;
};

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
    ttq?: TtqObject;
    TiktokAnalyticsObject?: string;
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let activeConfig: MarketingPixelsConfig = { ...DEFAULT_MARKETING_PIXELS };
const initializedMetaIds = new Set<string>();
const initializedTikTokIds = new Set<string>();
const initializedGa4Ids = new Set<string>();

function loadMetaPixel(pixelId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!META_PIXEL_REGEX.test(pixelId) || initializedMetaIds.has(pixelId)) return;

  if (!window.fbq) {
    const fbqStub: FbqFn = function (...args: unknown[]) {
      if (fbqStub.callMethod) {
        fbqStub.callMethod(...args);
      } else {
        fbqStub.queue?.push(args);
      }
    };
    fbqStub.push = fbqStub;
    fbqStub.loaded = true;
    fbqStub.version = '2.0';
    fbqStub.queue = [];
    window.fbq = fbqStub;
    if (!window._fbq) window._fbq = fbqStub;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    script.id = 'mh-meta-pixel-sdk';
    document.head.appendChild(script);
  }

  window.fbq('init', pixelId);
  window.fbq('track', 'PageView');
  initializedMetaIds.add(pixelId);
}

function loadTikTokPixel(pixelId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!TIKTOK_PIXEL_REGEX.test(pixelId) || initializedTikTokIds.has(pixelId)) return;

  if (!window.ttq) {
    window.TiktokAnalyticsObject = 'ttq';
    const queueList = [] as unknown as unknown[] & TtqObject;
    const methods = [
      'page',
      'track',
      'identify',
      'instances',
      'debug',
      'on',
      'off',
      'once',
      'ready',
      'alias',
      'group',
      'enableCookie',
      'disableCookie',
    ];
    queueList.methods = methods;
    queueList.setAndDefer = (target: Record<string, unknown>, method: string) => {
      target[method] = (...args: unknown[]) => {
        queueList.push([method, ...args]);
      };
    };
    for (const m of methods) {
      queueList.setAndDefer(queueList, m);
    }
    queueList._i = {};
    queueList._t = {};
    queueList._o = {};
    queueList.load = (id: string, opts?: Record<string, unknown>) => {
      if (!TIKTOK_PIXEL_REGEX.test(id)) return;
      queueList._i![id] = [];
      queueList._t![id] = Date.now();
      queueList._o![id] = opts || {};
      const script = document.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(id)}&lib=ttq`;
      script.id = `mh-tiktok-pixel-${id}`;
      document.head.appendChild(script);
    };
    window.ttq = queueList;
  }

  window.ttq.load?.(pixelId);
  window.ttq.page?.();
  initializedTikTokIds.add(pixelId);
}

function loadGa4(measurementId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!GA4_ID_REGEX.test(measurementId) || initializedGa4Ids.has(measurementId)) return;

  if (!window.dataLayer) {
    window.dataLayer = [];
  }
  if (!window.gtag) {
    window.gtag = function (...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
  }

  const scriptId = `mh-ga4-sdk-${measurementId}`;
  if (!document.getElementById(scriptId)) {
    const script = document.createElement('script');
    script.async = true;
    script.id = scriptId;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }

  window.gtag('config', measurementId, {
    send_page_view: true,
    currency: 'MAD',
  });
  initializedGa4Ids.add(measurementId);
}

export type CookieConsentChoice = 'accepted' | 'essential';
export const COOKIE_CONSENT_STORAGE_KEY = 'mh_cookie_consent_v1';

export function getCookieConsent(): CookieConsentChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (val === 'accepted' || val === 'essential') return val;
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function hasMarketingCookieConsent(): boolean {
  return getCookieConsent() === 'accepted';
}

export function setCookieConsent(choice: CookieConsentChoice): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage write errors
    }
  }
  if (choice === 'accepted') {
    initAdPixels(activeConfig);
  }
}

export function initAdPixels(config: MarketingPixelsConfig): void {
  activeConfig = sanitizeMarketingPixels(config);
  if (!activeConfig.pixelsEnabled || !hasMarketingCookieConsent()) return;
  if (activeConfig.metaPixelId) loadMetaPixel(activeConfig.metaPixelId);
  if (activeConfig.tiktokPixelId) loadTikTokPixel(activeConfig.tiktokPixelId);
  if (activeConfig.ga4MeasurementId) loadGa4(activeConfig.ga4MeasurementId);
}

function isTrackingActive(): boolean {
  return (
    hasMarketingCookieConsent() &&
    activeConfig.pixelsEnabled &&
    Boolean(
      activeConfig.metaPixelId ||
        activeConfig.tiktokPixelId ||
        activeConfig.ga4MeasurementId
    )
  );
}

export function trackViewContent(perfume: Perfume, priceMad = 50): void {
  if (!isTrackingActive() || typeof window === 'undefined') return;
  const cleanSku = normalizePixelSku(getDisplaySku(perfume));
  if (activeConfig.metaPixelId && window.fbq) {
    window.fbq('track', 'ViewContent', {
      content_ids: [cleanSku],
      content_name: perfume.name,
      content_type: 'product',
      value: priceMad,
      currency: 'MAD',
    });
  }
  if (activeConfig.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('ViewContent', {
      content_id: cleanSku,
      content_name: perfume.name,
      content_type: 'product',
      value: priceMad,
      currency: 'MAD',
    });
  }
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'view_item', {
      currency: 'MAD',
      value: priceMad,
      items: [{ item_id: cleanSku, item_name: perfume.name, price: priceMad }],
    });
  }
}

export function trackAddToCart(params: {
  sku: string;
  name: string;
  value: number;
  qty: number;
}): void {
  if (!isTrackingActive() || typeof window === 'undefined') return;
  const cleanSku = normalizePixelSku(params.sku);
  if (activeConfig.metaPixelId && window.fbq) {
    window.fbq('track', 'AddToCart', {
      content_ids: [cleanSku],
      content_name: params.name,
      content_type: 'product',
      value: params.value,
      currency: 'MAD',
      num_items: params.qty,
    });
  }
  if (activeConfig.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('AddToCart', {
      content_id: cleanSku,
      content_name: params.name,
      content_type: 'product',
      quantity: params.qty,
      value: params.value,
      currency: 'MAD',
    });
  }
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'add_to_cart', {
      currency: 'MAD',
      value: params.value,
      items: [
        {
          item_id: cleanSku,
          item_name: params.name,
          quantity: params.qty,
          price: Math.round(params.value / Math.max(1, params.qty)),
        },
      ],
    });
  }
}

export function trackInitiateCheckout(params: {
  value: number;
  itemCount: number;
}): void {
  if (!isTrackingActive() || typeof window === 'undefined') return;
  if (activeConfig.metaPixelId && window.fbq) {
    window.fbq('track', 'InitiateCheckout', {
      value: params.value,
      currency: 'MAD',
      num_items: params.itemCount,
    });
  }
  if (activeConfig.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('InitiateCheckout', {
      value: params.value,
      currency: 'MAD',
      quantity: params.itemCount,
    });
  }
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'begin_checkout', {
      currency: 'MAD',
      value: params.value,
    });
  }
}

export function trackPurchase(order: OrderRecord): void {
  if (!isTrackingActive() || typeof window === 'undefined') return;
  const contentIds = order.items.map((i) => i.displaySku);
  const totalQty = order.items.reduce((sum, i) => sum + i.qty, 0);

  if (activeConfig.metaPixelId && window.fbq) {
    window.fbq('track', 'Purchase', {
      content_ids: contentIds,
      content_type: 'product',
      value: order.total,
      currency: 'MAD',
      num_items: totalQty,
      order_id: order.id,
    });
  }
  if (activeConfig.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('CompletePayment', {
      content_type: 'product',
      value: order.total,
      currency: 'MAD',
      quantity: totalQty,
      contents: order.items.map((i) => ({
        content_id: i.displaySku,
        content_name: i.name,
        quantity: i.qty,
        price: i.unitPrice,
      })),
    });
  }
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'purchase', {
      transaction_id: order.id,
      currency: 'MAD',
      value: order.total,
      shipping: order.shipping,
      coupon: order.couponCode,
      items: order.items.map((i) => ({
        item_id: i.displaySku,
        item_name: i.name,
        item_variant: `${i.size} / ${i.bottleColor}`,
        quantity: i.qty,
        price: i.unitPrice,
      })),
    });
  }
}

export function sendTestPixelEvent(): {
  meta: boolean;
  tiktok: boolean;
  ga4: boolean;
} {
  const fired = { meta: false, tiktok: false, ga4: false };
  if (!isTrackingActive() || typeof window === 'undefined') return fired;

  if (activeConfig.metaPixelId && window.fbq) {
    window.fbq('trackCustom', 'MaisonHarmaneAdminTest', { currency: 'MAD', value: 200 });
    fired.meta = true;
  }
  if (activeConfig.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('ViewContent', {
      content_id: 'MH-TEST',
      content_name: 'Maison Harmane Pixel Test',
      value: 200,
      currency: 'MAD',
    });
    fired.tiktok = true;
  }
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'mh_pixel_test', { currency: 'MAD', value: 200 });
    fired.ga4 = true;
  }
  return fired;
}

export function trackStoreSearch(params: {
  resultCount: number;
  context: 'catalog' | 'pack_picker' | 'overlay';
}): void {
  if (!isTrackingActive() || typeof window === 'undefined') return;
  if (activeConfig.metaPixelId && window.fbq) {
    window.fbq('track', 'Search', {
      content_category: params.context,
      num_items: params.resultCount,
    });
  }
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'search', {
      search_context: params.context,
      result_count: params.resultCount,
    });
  }
}

export function trackCitySelected(params: {
  city: string;
  shippingFeeMad: number;
  source: 'pdp' | 'checkout';
}): void {
  if (!isTrackingActive() || typeof window === 'undefined') return;
  const cleanCity = params.city.trim().slice(0, 40);
  if (!cleanCity) return;
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'select_shipping_city', {
      shipping_city: cleanCity,
      shipping_fee_mad: params.shippingFeeMad,
      source: params.source,
    });
  }
}

export function trackPackCompleted(params: {
  size: string;
  priceMad: number;
  mode: 'manual' | 'preset' | 'choose_for_me';
}): void {
  if (!isTrackingActive() || typeof window === 'undefined') return;
  if (activeConfig.metaPixelId && window.fbq) {
    window.fbq('trackCustom', 'Pack4Completed', {
      pack_size: params.size,
      value: params.priceMad,
      currency: 'MAD',
      selection_mode: params.mode,
    });
  }
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'pack4_completed', {
      pack_size: params.size,
      value: params.priceMad,
      currency: 'MAD',
      selection_mode: params.mode,
    });
  }
}

export function trackWhatsAppClick(
  source: 'pack' | 'pdp' | 'checkout' | 'discovery' | 'floating'
): void {
  if (!isTrackingActive() || typeof window === 'undefined') return;
  if (activeConfig.metaPixelId && window.fbq) {
    window.fbq('track', 'Contact', {
      contact_channel: 'whatsapp',
      source,
    });
  }
  if (activeConfig.ga4MeasurementId && window.gtag) {
    window.gtag('event', 'whatsapp_click', {
      source,
    });
  }
}
