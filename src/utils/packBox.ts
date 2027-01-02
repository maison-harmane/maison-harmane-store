import { getPerfumeBySku } from '../data/products';
import type { CartItem, Language, PackBoxStyle } from '../types/store';
import { withBuildVersion } from './assetVersion';

export type PackBoxPreference = 'auto' | PackBoxStyle;

export const PACK_PERFUMER_HAND_CUTOUT = withBuildVersion('/assets/packs/hand-perfumer-cutout.webp');
export const PACK_PERFUMER_HAND_BACK = withBuildVersion('/assets/packs/hand-perfumer-back.webp');
export const PACK_PERFUMER_HAND_FRONT = withBuildVersion('/assets/packs/hand-perfumer-front.webp');

export const PACK_BOX_ASSETS: Record<
  PackBoxStyle,
  { front: string; closed: string; closedCutout: string; open: string }
> = {
  men: {
    front: withBuildVersion('/assets/packs/box-men-front.webp'),
    closed: withBuildVersion('/assets/packs/box-men-closed.webp'),
    closedCutout: withBuildVersion('/assets/packs/box-men-closed-cutout.webp'),
    open: withBuildVersion('/assets/packs/box-men-open.webp'),
  },
  women: {
    front: withBuildVersion('/assets/packs/box-women-front.webp'),
    closed: withBuildVersion('/assets/packs/box-women-closed.webp'),
    closedCutout: withBuildVersion('/assets/packs/box-women-closed-cutout.webp'),
    open: withBuildVersion('/assets/packs/box-women-open.webp'),
  },
};

/**
 * Inspects the 4 chosen perfume SKUs:
 * - All women -> automatically 'women' (Blush Rose Floral Box)
 * - All men   -> automatically 'men' (Royal Black & Gold Box)
 * - Mixed or includes unisex -> 'mixed' (let the customer choose their preferred box)
 */
export function resolveAutoPackBoxStyle(skus: string[]): PackBoxStyle | 'mixed' {
  const categories = skus
    .map((sku) => getPerfumeBySku(sku)?.category)
    .filter((cat): cat is 'men' | 'women' | 'unisex' => Boolean(cat));

  if (categories.length === 0) return 'mixed';
  if (categories.every((cat) => cat === 'women')) return 'women';
  if (categories.every((cat) => cat === 'men')) return 'men';
  return 'mixed';
}

export function getPackBoxLabel(style: PackBoxStyle, lang: Language): string {
  if (style === 'women') {
    if (lang === 'ar') return 'التغليف النسائي الوردي';
    if (lang === 'fr') return 'Coffret Rose Floral (Femme)';
    return 'Blush Floral Box (Women)';
  }
  if (lang === 'ar') return 'التغليف الرجالي الأسود';
  if (lang === 'fr') return 'Coffret Noir Royal (Homme)';
  return 'Royal Black Box (Men)';
}

export function getPackBoxShortLabel(style: PackBoxStyle, lang: Language): string {
  if (style === 'women') {
    if (lang === 'ar') return 'العلبة النسائية الوردية';
    if (lang === 'fr') return 'Coffret Rose';
    return 'Women’s Rose Box';
  }
  if (lang === 'ar') return 'العلبة الرجالية السوداء';
  if (lang === 'fr') return 'Coffret Noir';
  return 'Men’s Black Box';
}

export function formatPackSummaryWithBox(
  skus: string[],
  boxStyle: PackBoxStyle,
  lang: Language
): string {
  const names = skus.map((sku) => getPerfumeBySku(sku)?.name || sku).join(' · ');
  const prefix = lang === 'ar' ? 'التغليف' : lang === 'fr' ? 'Coffret' : 'Box';
  return `${names} | ${prefix}: ${getPackBoxLabel(boxStyle, lang)}`;
}

export function inferPackBoxStyleFromItem(item: Pick<CartItem, 'packBoxStyle' | 'bottleColor' | 'packSummary'>): PackBoxStyle {
  if (item.packBoxStyle === 'men' || item.packBoxStyle === 'women') {
    return item.packBoxStyle;
  }
  if (item.bottleColor === 'beige') return 'women';
  const summary = (item.packSummary || '').toLowerCase();
  if (
    summary.includes('النسائي') ||
    summary.includes('النسائية') ||
    summary.includes('الوردي') ||
    summary.includes('rose') ||
    summary.includes('floral') ||
    summary.includes('femme') ||
    summary.includes('women')
  ) {
    return 'women';
  }
  return 'men';
}
