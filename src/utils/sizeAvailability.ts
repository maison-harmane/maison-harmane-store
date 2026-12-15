import { useSyncExternalStore } from 'react';
import type {
  BottleSize,
  Language,
  Perfume,
  StoreSizeAvailability,
} from '../types/store';
import { playSoftTap } from './luxurySound';

export const ALL_BOTTLE_SIZES: readonly BottleSize[] = ['30ml', '50ml', '100ml'];
export const DEFAULT_AVAILABLE_SIZE: BottleSize = '30ml';
export const UNAVAILABLE_BOTTLE_SIZES: readonly BottleSize[] = ['50ml', '100ml'];
export const SIZE_UNAVAILABLE_EVENT = 'mh:size-unavailable';

export const DEFAULT_STORE_SIZE_AVAILABILITY: StoreSizeAvailability = {
  size30Available: true,
  size50Available: true,
  size100Available: true,
};

const STORAGE_KEY = 'mh_store_size_availability';

function loadCachedStoreAvailability(): StoreSizeAvailability {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_STORE_SIZE_AVAILABILITY };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE_SIZE_AVAILABILITY };
    const parsed = JSON.parse(raw) as Partial<StoreSizeAvailability>;
    return {
      size30Available:
        typeof parsed.size30Available === 'boolean' ? parsed.size30Available : true,
      size50Available:
        typeof parsed.size50Available === 'boolean' ? parsed.size50Available : true,
      size100Available:
        typeof parsed.size100Available === 'boolean' ? parsed.size100Available : true,
    };
  } catch {
    return { ...DEFAULT_STORE_SIZE_AVAILABILITY };
  }
}

let globalStoreAvailability: StoreSizeAvailability = loadCachedStoreAvailability();
const listeners = new Set<() => void>();

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

export function getGlobalStoreSizeAvailability(): StoreSizeAvailability {
  return globalStoreAvailability;
}

export function setGlobalStoreSizeAvailability(next: Partial<StoreSizeAvailability>): void {
  const normalized: StoreSizeAvailability = {
    size30Available:
      typeof next.size30Available === 'boolean' ? next.size30Available : true,
    size50Available:
      typeof next.size50Available === 'boolean' ? next.size50Available : true,
    size100Available:
      typeof next.size100Available === 'boolean' ? next.size100Available : true,
  };
  if (
    normalized.size30Available === globalStoreAvailability.size30Available &&
    normalized.size50Available === globalStoreAvailability.size50Available &&
    normalized.size100Available === globalStoreAvailability.size100Available
  ) {
    return;
  }
  globalStoreAvailability = normalized;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota errors
    }
  }
  emitChange();
}

function subscribeSizeAvailability(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function useStoreSizeAvailability(): StoreSizeAvailability {
  return useSyncExternalStore(
    subscribeSizeAvailability,
    getGlobalStoreSizeAvailability,
    () => DEFAULT_STORE_SIZE_AVAILABILITY
  );
}

export type PerfumeSizeFlags = Pick<
  Perfume,
  'size30Available' | 'size50Available' | 'size100Available'
>;

export function isBottleSizeAvailable(
  size: BottleSize,
  perfume?: PerfumeSizeFlags | null
): boolean {
  const store = globalStoreAvailability;
  const storeAllowed =
    size === '30ml'
      ? store.size30Available
      : size === '50ml'
        ? store.size50Available
        : store.size100Available;
  if (!storeAllowed) return false;
  if (!perfume) return true;
  if (size === '30ml') return perfume.size30Available !== false;
  if (size === '50ml') return perfume.size50Available !== false;
  return perfume.size100Available !== false;
}

export function isSizeAvailableForAllPerfumes(
  size: BottleSize,
  perfumes: Array<PerfumeSizeFlags | undefined | null>
): boolean {
  if (!isBottleSizeAvailable(size)) return false;
  return perfumes.every((p) => !p || isBottleSizeAvailable(size, p));
}

export function getAvailableSizesForPerfume(
  perfume?: PerfumeSizeFlags | null
): BottleSize[] {
  return ALL_BOTTLE_SIZES.filter((sz) => isBottleSizeAvailable(sz, perfume));
}

export function getDefaultAvailableSize(
  perfume?: PerfumeSizeFlags | null
): BottleSize {
  const available = getAvailableSizesForPerfume(perfume);
  return available[0] ?? '30ml';
}

export function resolveAvailableSize(
  preferred: BottleSize | undefined,
  perfume?: PerfumeSizeFlags | null
): BottleSize {
  if (preferred && isBottleSizeAvailable(preferred, perfume)) {
    return preferred;
  }
  return getDefaultAvailableSize(perfume);
}

export function triggerUnavailableSizeNotice(size: BottleSize): void {
  playSoftTap();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<{ size: BottleSize }>(SIZE_UNAVAILABLE_EVENT, {
        detail: { size },
      })
    );
  }
}

export interface UnavailableSizeCopy {
  badge: string;
  title: string;
  message: string;
  tip: string;
  cta: string;
}

export function getUnavailableSizeCopy(
  size: BottleSize,
  lang: Language,
  perfume?: PerfumeSizeFlags | null
): UnavailableSizeCopy {
  const fallbackSize = getDefaultAvailableSize(perfume);
  const availableSizes = getAvailableSizesForPerfume(perfume);
  const fallbackPrice = fallbackSize === '30ml' ? 50 : fallbackSize === '50ml' ? 80 : 120;
  const packPrice = fallbackSize === '30ml' ? 200 : fallbackSize === '50ml' ? 280 : 420;
  const hasAnyAvailable = availableSizes.length > 0;

  if (lang === 'ar') {
    return {
      badge: 'قريباً في دار حرمن',
      title: `حجم ${size} غير متوفر حالياً`,
      message: `نعتذر منك بكل محبة، قنينات ${size} غير متوفرة حالياً وستتوفر قريباً إن شاء الله.`,
      tip: hasAnyAvailable
        ? `يمكنك الآن الاستمتاع بنفس العطر والتركيز العالي بحجم ${fallbackSize} (${fallbackPrice} درهم) أو باقة 4 عطور بـ ${packPrice} درهم مع توصيل مجاني.`
        : 'سيتم توفير الأحجام قريباً إن شاء الله. تواصل معنا عبر واتساب لأي استفسار.',
      cta: hasAnyAvailable ? `حسناً، متابعة بحجم ${fallbackSize}` : 'حسناً',
    };
  }
  if (lang === 'fr') {
    return {
      badge: 'Bientôt disponible',
      title: `Le format ${size} est indisponible pour le moment`,
      message: `Avec toutes nos excuses, le format ${size} n’est pas encore disponible et reviendra très bientôt.`,
      tip: hasAnyAvailable
        ? `Profitez dès maintenant du même Extrait 30% en format ${fallbackSize} (${fallbackPrice} MAD) ou du Pack 4 parfums à ${packPrice} MAD avec livraison gratuite.`
        : 'Les formats seront bientôt de retour. Contactez-nous sur WhatsApp pour toute demande.',
      cta: hasAnyAvailable ? `Compris, continuer en ${fallbackSize}` : 'Compris',
    };
  }
  return {
    badge: 'Coming Soon',
    title: `${size} is currently unavailable`,
    message: `With our warmest apologies, the ${size} bottle is temporarily unavailable and will be back soon.`,
    tip: hasAnyAvailable
      ? `You can enjoy the exact same 30% Extrait right now in ${fallbackSize} (${fallbackPrice} MAD) or our 4-Perfume Pack (${packPrice} MAD) with free delivery.`
      : 'Sizes will be back in stock very soon. Reach out on WhatsApp for assistance.',
    cta: hasAnyAvailable ? `Got it, continue with ${fallbackSize}` : 'Got it',
  };
}
