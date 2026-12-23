import {
  PERFUMES,
  getPerfumeBySlugOrSku,
  getPerfumePath,
  getPerfumeSlug,
} from '../data/products.ts';
import type { Language, Perfume, PolicyKey } from '../types/store.ts';

export const POLICY_ROUTE_PATHS: Record<PolicyKey, string> = {
  privacy: '/privacy-policy',
  terms: '/terms',
  returns: '/returns',
  shipping: '/shipping',
  payment: '/payment-policy',
  security: '/security-policy',
  purchasing: '/purchasing-policy',
  contact: '/contact',
};

export const POLICY_KEYS_ORDER: PolicyKey[] = [
  'privacy',
  'terms',
  'returns',
  'shipping',
  'payment',
  'security',
  'purchasing',
  'contact',
];

/**
 * Returns true if the URL pathname explicitly selects the indexed Arabic route (/ar or /ar/...).
 */
export function isArabicRoutePath(pathname: string): boolean {
  const clean = (pathname || '/').split('?')[0].split('#')[0];
  return clean === '/ar' || clean.startsWith('/ar/');
}

/**
 * Returns true if the URL pathname explicitly selects the indexed French route (/fr or /fr/...).
 */
export function isFrenchRoutePath(pathname: string): boolean {
  const clean = (pathname || '/').split('?')[0].split('#')[0];
  return clean === '/fr' || clean.startsWith('/fr/');
}

/**
 * Returns true if the URL pathname explicitly selects the indexed English route (/en or /en/...).
 */
export function isEnglishRoutePath(pathname: string): boolean {
  const clean = (pathname || '/').split('?')[0].split('#')[0];
  return clean === '/en' || clean.startsWith('/en/');
}

/**
 * Resolves explicit language prefix from pathname (/ar -> 'ar', /fr -> 'fr', /en -> 'en', otherwise null).
 */
export function getRouteLangFromPath(pathname: string): Language | null {
  if (isArabicRoutePath(pathname)) return 'ar';
  if (isFrenchRoutePath(pathname)) return 'fr';
  if (isEnglishRoutePath(pathname)) return 'en';
  return null;
}

/**
 * Strips any leading /ar, /fr, or /en language prefix so route parsers can match a single canonical pattern.
 * Examples:
 * - "/ar" -> "/"
 * - "/ar/contact" -> "/contact"
 * - "/fr/perfume/harmane-aventus" -> "/perfume/harmane-aventus"
 * - "/en/contact" -> "/contact"
 * - "/perfume/harmane-aventus" -> "/perfume/harmane-aventus"
 */
export function stripLangPrefix(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].split('#')[0] || '/';
  if (clean === '/ar' || clean === '/ar/') return '/';
  if (clean.startsWith('/ar/')) {
    return clean.slice(3) || '/';
  }
  if (clean === '/fr' || clean === '/fr/') return '/';
  if (clean.startsWith('/fr/')) {
    return clean.slice(3) || '/';
  }
  if (clean === '/en' || clean === '/en/') return '/';
  if (clean.startsWith('/en/')) {
    return clean.slice(3) || '/';
  }
  return clean;
}

/**
 * Prefixes a base route (e.g. "/", "/perfume/harmane-aventus", "/contact") with:
 * - "/ar" when Arabic is active
 * - "/fr" when French is active
 * - "/en" when English is active
 */
export function withLangPrefix(basePath: string, lang: Language): string {
  const normalizedBase = stripLangPrefix(basePath);
  if (lang === 'ar') {
    return normalizedBase === '/' ? '/ar' : `/ar${normalizedBase}`;
  }
  if (lang === 'fr') {
    return normalizedBase === '/' ? '/fr' : `/fr${normalizedBase}`;
  }
  return normalizedBase === '/' ? '/en' : `/en${normalizedBase}`;
}

export function findPolicyKeyByPathname(pathname: string): PolicyKey | null {
  const normalized = stripLangPrefix(pathname).replace(/\/+$/, '').toLowerCase();
  for (const key of POLICY_KEYS_ORDER) {
    if (POLICY_ROUTE_PATHS[key] === normalized) {
      return key;
    }
  }
  return null;
}

function normalizeAsciiSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Neutral slug stems derived exclusively from Maison Harmane's own product names
 * (zero third-party trademark strings) to 301-redirect legacy/short/malformed URLs
 * seamlessly to the current canonical /perfume/harmane-* URLs.
 */
const NEUTRAL_PERFUME_STEMS: Array<{ stem: string; perfume: Perfume }> = PERFUMES.map(
  (perfume) => {
    const canonicalSlug = getPerfumeSlug(perfume);
    const stem = canonicalSlug.replace(/^harmane-/, '');
    return { stem, perfume };
  }
).sort((a, b) => b.stem.length - a.stem.length);

const EXTRA_NEUTRAL_ALIASES: Record<string, string> = {
  'harmane-limp-ratrice': 'harmane-l-imperatrice',
  'harmane-limperatrice': 'harmane-l-imperatrice',
  'limperatrice': 'harmane-l-imperatrice',
  'imperatrice': 'harmane-l-imperatrice',
  'harmane-jadore': 'harmane-j-adore',
  'jadore': 'harmane-j-adore',
  'scandal-by-night': 'harmane-scandal-night',
  'scandal': 'harmane-scandal-night',
  'stronger-with-you-intensely': 'harmane-stronger-intensely',
  'born-in-roma-uomo': 'harmane-roma-uomo',
  'acqua-di-gio-profumo': 'harmane-aqua-profumo',
  'interdit': 'harmane-interdit-rouge',
  'l-interdit-rouge': 'harmane-interdit-rouge',
  'hypnotic-poison': 'harmane-hypnotic',
  'the-most-wanted': 'harmane-most-wanted',
  'rouge-540': 'harmane-rouge-540',
};

export function resolvePerfumeFromLegacySlug(rawSlug: string): Perfume | null {
  const normalized = normalizeAsciiSlug(decodeURIComponent(rawSlug || ''));
  if (!normalized) return null;

  // 1) Exact match via current slug or SKU (internal or neutral displaySku)
  const direct = getPerfumeBySlugOrSku(normalized);
  if (direct) return direct;

  // 2) Explicit neutral alias (e.g., accent-broken legacy sitemap URLs)
  const aliasedCanonical = EXTRA_NEUTRAL_ALIASES[normalized];
  if (aliasedCanonical) {
    return getPerfumeBySlugOrSku(aliasedCanonical) ?? null;
  }

  // 3) Match suffix/token stem
  for (const entry of NEUTRAL_PERFUME_STEMS) {
    if (
      normalized === entry.stem ||
      normalized.endsWith(`-${entry.stem}`) ||
      normalized.startsWith(`${entry.stem}-`)
    ) {
      return entry.perfume;
    }
  }

  // 4) Extra alias suffix check
  for (const [aliasKey, targetSlug] of Object.entries(EXTRA_NEUTRAL_ALIASES)) {
    if (normalized.endsWith(`-${aliasKey}`)) {
      return getPerfumeBySlugOrSku(targetSlug) ?? null;
    }
  }

  return null;
}

/**
 * Lightweight legacy redirect resolver that preserves the /fr prefix when present
 * and has zero dependency on the 223 KB seoArticlesCatalog module.
 */
export function resolveLegacyRedirectLite(pathname: string): string | null {
  const cleanPath = pathname.split('?')[0].split('#')[0];
  if (
    !cleanPath ||
    cleanPath === '/' ||
    cleanPath === '/ar' ||
    cleanPath === '/fr' ||
    cleanPath === '/en'
  ) {
    return null;
  }

  const routeLang = getRouteLangFromPath(cleanPath);
  const langPrefix = routeLang ? `/${routeLang}` : '';
  const stripped = stripLangPrefix(cleanPath);
  const trimmed = stripped === '/' ? '/' : stripped.replace(/\/+$/, '');

  // Normalize "/ar/" or "/fr/" trailing slash
  if (routeLang && cleanPath === `/${routeLang}/`) {
    return `/${routeLang}`;
  }

  // Legacy /perfume/:slug or /product/:slug
  const perfumeMatch = trimmed.match(/^\/(?:perfume|product)\/([^/]+)$/i);
  if (perfumeMatch) {
    const rawSlug = perfumeMatch[1];
    const resolved = resolvePerfumeFromLegacySlug(rawSlug);
    if (resolved) {
      const canonicalPath = getPerfumePath(resolved);
      if (trimmed.toLowerCase() !== canonicalPath.toLowerCase() || /^\/product\//i.test(trimmed)) {
        return `${langPrefix}${canonicalPath}`;
      }
    }
    return null;
  }

  // Legacy /journal/review-<old-slug>-extrait-de-parfum-morocco (or -extrait-morocco)
  const reviewArticleMatch = trimmed.match(
    /^\/journal\/review-(.+?)-extrait(?:-de-parfum)?-morocco$/i
  );
  if (reviewArticleMatch) {
    const resolved = resolvePerfumeFromLegacySlug(reviewArticleMatch[1]);
    if (resolved) {
      const targetPath = `/journal/review-${getPerfumeSlug(resolved)}-extrait-de-parfum-morocco`;
      if (trimmed.toLowerCase() !== targetPath.toLowerCase()) {
        return `${langPrefix}${targetPath}`;
      }
    }
    return null;
  }

  // Legacy policy aliases
  const lower = trimmed.toLowerCase();
  if (lower === '/privacy') return `${langPrefix}/privacy-policy`;
  if (lower === '/terms-and-conditions' || lower === '/cgv') return `${langPrefix}/terms`;
  if (lower === '/return-policy' || lower === '/refund-policy') return `${langPrefix}/returns`;
  if (lower === '/shipping-policy' || lower === '/delivery') return `${langPrefix}/shipping`;
  if (lower === '/contact-us') return `${langPrefix}/contact`;

  return null;
}
