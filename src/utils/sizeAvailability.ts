import type { BottleSize, Language } from '../types/store';
import { playSoftTap } from './luxurySound';

export const DEFAULT_AVAILABLE_SIZE: BottleSize = '30ml';
export const UNAVAILABLE_BOTTLE_SIZES: readonly BottleSize[] = ['50ml', '100ml'];

export const SIZE_UNAVAILABLE_EVENT = 'mh:size-unavailable';

export function isBottleSizeAvailable(size: BottleSize): boolean {
  return size === '30ml';
}

export function triggerUnavailableSizeNotice(size: BottleSize): void {
  if (isBottleSizeAvailable(size)) return;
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
  lang: Language
): UnavailableSizeCopy {
  if (lang === 'ar') {
    return {
      badge: 'قريباً في دار حرمن',
      title: `حجم ${size} غير متوفر حالياً`,
      message: `نعتذر منك بكل محبة، قنينات ${size} غير متوفرة حالياً وستتوفر قريباً إن شاء الله.`,
      tip: 'يمكنك الآن الاستمتاع بنفس العطر والتركيز العالي بحجم 30ml (50 درهم) أو باقة 4 عطور بـ 200 درهم مع توصيل مجاني.',
      cta: 'حسناً، متابعة بحجم 30ml',
    };
  }
  if (lang === 'fr') {
    return {
      badge: 'Bientôt disponible',
      title: `Le format ${size} est indisponible pour le moment`,
      message: `Avec toutes nos excuses, le format ${size} n’est pas encore disponible et reviendra très bientôt.`,
      tip: 'Profitez dès maintenant du même Extrait 30% en format 30ml (50 MAD) ou du Pack 4 parfums à 200 MAD avec livraison gratuite.',
      cta: 'Compris, continuer en 30ml',
    };
  }
  return {
    badge: 'Coming Soon',
    title: `${size} is currently unavailable`,
    message: `With our warmest apologies, the ${size} bottle is temporarily unavailable and will be back soon.`,
    tip: 'You can enjoy the exact same 30% Extrait right now in 30ml (50 MAD) or our 4-Perfume Pack (200 MAD) with free delivery.',
    cta: 'Got it, continue with 30ml',
  };
}
