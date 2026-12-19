import {
  PERFUMES,
  STORE_CONFIG,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeSizePrice,
} from '../data/products';
import type { BottleSize, CartItem, Language } from '../types/store';
import { getDefaultAvailableSize, isBottleSizeAvailable } from './sizeAvailability';

const VALID_SIZES = new Set<BottleSize>(['30ml', '50ml', '100ml']);

export function buildShareableCartUrl(cart: CartItem[]): string {
  if (typeof window === 'undefined' || cart.length === 0) return '';
  const origin = window.location.origin;
  const parts: string[] = [];

  for (const item of cart) {
    if (item.type === 'pack' && item.packSkus && item.packSkus.length === 4) {
      parts.push(`P:${item.size}:${item.packSkus.join('+')}:${Math.min(5, Math.max(1, item.qty))}`);
    } else if (item.sku.startsWith('MH-DISCOVERY')) {
      parts.push(`D:30ml:DISCOVERY:${Math.min(5, Math.max(1, item.qty))}`);
    } else {
      parts.push(`S:${item.size}:${item.sku}:${Math.min(10, Math.max(1, item.qty))}`);
    }
  }

  const encoded = encodeURIComponent(parts.join(','));
  return `${origin}/?share_cart=${encoded}`;
}

export function buildShareablePackUrl(size: BottleSize, skus: string[]): string {
  if (typeof window === 'undefined') return '';
  const validSkus = skus.filter((sku) => Boolean(getPerfumeBySku(sku))).slice(0, 4);
  if (validSkus.length === 0) return '';
  const origin = window.location.origin;
  return `${origin}/?share_pack=${encodeURIComponent(`${size}:${validSkus.join(',')}`)}`;
}

export function parseSharedCartParam(rawParam: string, lang: Language): CartItem[] {
  if (!rawParam.trim()) return [];
  const entries = rawParam.split(',').slice(0, 12);
  const items: CartItem[] = [];

  for (const entry of entries) {
    const [kind, sizeRaw, payload, qtyRaw] = entry.split(':');
    const qty = Math.min(10, Math.max(1, Number.parseInt(qtyRaw || '1', 10) || 1));
    const size = VALID_SIZES.has(sizeRaw as BottleSize)
      ? (sizeRaw as BottleSize)
      : '30ml';

    if (kind === 'S' && payload) {
      const perfume = getPerfumeBySku(payload);
      if (!perfume) continue;
      const resolvedSize = isBottleSizeAvailable(size, perfume)
        ? size
        : getDefaultAvailableSize(perfume);
      items.push({
        id: `${perfume.sku}_${resolvedSize}_${perfume.defaultBottle}`,
        type: 'single',
        sku: perfume.sku,
        displaySku: getDisplaySku(perfume),
        name: perfume.name,
        size: resolvedSize,
        bottleColor: perfume.defaultBottle,
        unitPrice: getPerfumeSizePrice(perfume, resolvedSize),
        qty,
      });
    } else if (kind === 'P' && payload) {
      const skus = payload
        .split('+')
        .map((s) => s.trim())
        .filter((s) => Boolean(getPerfumeBySku(s)))
        .slice(0, 4);
      if (skus.length === 4) {
        const names = skus.map((s) => getPerfumeBySku(s)?.name || s);
        const packPrice = STORE_CONFIG.pack4Prices[size].price;
        items.push({
          id: `PACK4_${size}_${skus.join('_')}`,
          type: 'pack',
          sku: `MH-PACK4-${size.toUpperCase()}`,
          displaySku: `PACK4-${size.toUpperCase()}`,
          name:
            lang === 'ar'
              ? `باقة 4 عطور × ${size}`
              : lang === 'fr'
                ? `Pack 4 Parfums × ${size}`
                : `Custom 4 × ${size} Pack`,
          size,
          bottleColor: 'black',
          unitPrice: packPrice,
          qty,
          packSkus: skus,
          packSummary: names.join(' + '),
        });
      }
    } else if (kind === 'D') {
      items.push({
        id: 'MH-DISCOVERY-10X5',
        type: 'pack',
        sku: 'MH-DISCOVERY-10X5',
        displaySku: 'MH-DISC-10X5',
        name:
          lang === 'ar'
            ? `صندوق التجربة الملكي (${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize})`
            : lang === 'fr'
              ? `Coffret Découverte Royal (${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize})`
              : `Royal Discovery Box (${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize})`,
        size: '30ml',
        bottleColor: 'black',
        unitPrice: STORE_CONFIG.discoveryBox.price,
        qty,
        packSummary: `${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize}`,
      });
    }
  }

  return items;
}

export function parseSharedPackParam(
  rawParam: string
): { size: BottleSize; skus: string[] } | null {
  if (!rawParam.trim()) return null;
  const [sizeRaw, skusRaw] = rawParam.split(':');
  if (!skusRaw) return null;
  const size = VALID_SIZES.has(sizeRaw as BottleSize)
    ? (sizeRaw as BottleSize)
    : '30ml';
  const skus = skusRaw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => PERFUMES.some((p) => p.sku === s))
    .slice(0, 4);
  if (skus.length === 0) return null;
  return { size, skus };
}

export async function shareOrCopyUrl(params: {
  url: string;
  title: string;
  text: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof window === 'undefined' || !params.url) return 'failed';
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: params.title,
        text: params.text,
        url: params.url,
      });
      return 'shared';
    } catch {
      // Fall back to clipboard if user cancels or browser restricts share
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(params.url);
      return 'copied';
    } catch {
      // Fallback below
    }
  }
  try {
    const input = document.createElement('input');
    input.value = params.url;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    return 'copied';
  } catch {
    return 'failed';
  }
}
