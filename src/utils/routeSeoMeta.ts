import {
  PERFUMES,
  STORE_CONFIG,
  getDisplaySku,
  getPerfumeBySlugOrSku,
  getPerfumeDisplayName,
  getPerfumePath,
  getPerfumeSlug,
} from '../data/products.ts';
import { BUILTIN_SEO_ARTICLES } from '../data/seoArticles.ts';
import {
  SEO_COLLECTION_LANDINGS,
  findSeoCollectionBySlug,
} from '../data/seoCollections.ts';
import { POLICIES } from '../data/translations.ts';
import type { Perfume, PolicyKey } from '../types/store.ts';

const SITE_BRAND = 'Maison Harmane | ميزون حرمن';
const DEFAULT_ORIGIN = 'https://www.maisonharmane.com';
const DEFAULT_OG_IMAGE = '/og-cover.jpg';
const DEFAULT_PRICE_VALID_UNTIL = '2027-12-31';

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

const POLICY_KEYS: PolicyKey[] = [
  'privacy',
  'terms',
  'returns',
  'shipping',
  'payment',
  'security',
  'purchasing',
  'contact',
];

function findPolicyKeyByPathname(pathname: string): PolicyKey | null {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  for (const key of POLICY_KEYS) {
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

function resolvePerfumeFromLegacySlug(rawSlug: string): Perfume | null {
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

  // 3) Match suffix/token stem (e.g., legacy "<old-prefix>-aventus" -> "harmane-aventus")
  for (const entry of NEUTRAL_PERFUME_STEMS) {
    if (
      normalized === entry.stem ||
      normalized.endsWith(`-${entry.stem}`) ||
      normalized.startsWith(`${entry.stem}-`)
    ) {
      return entry.perfume;
    }
  }

  // 4) Extra alias suffix check (e.g., "*-hypnotic-poison" or "*-rouge-540")
  for (const [aliasKey, targetSlug] of Object.entries(EXTRA_NEUTRAL_ALIASES)) {
    if (normalized.endsWith(`-${aliasKey}`)) {
      return getPerfumeBySlugOrSku(targetSlug) ?? null;
    }
  }

  return null;
}

/**
 * Returns a canonical redirect target pathname if `pathname` is a legacy,
 * SKU-based, trailing-slash-malformed, or old-slug route; otherwise returns null.
 */
export function resolveLegacyRedirect(pathname: string): string | null {
  const cleanPath = pathname.split('?')[0].split('#')[0];
  if (!cleanPath || cleanPath === '/') return null;

  const trimmed = cleanPath.replace(/\/+$/, '');

  // Legacy /perfume/:slug or /product/:slug
  const perfumeMatch = trimmed.match(/^\/(?:perfume|product)\/([^/]+)$/i);
  if (perfumeMatch) {
    const rawSlug = perfumeMatch[1];
    const resolved = resolvePerfumeFromLegacySlug(rawSlug);
    if (resolved) {
      const canonicalPath = getPerfumePath(resolved);
      if (trimmed.toLowerCase() !== canonicalPath.toLowerCase() || /^\/product\//i.test(trimmed)) {
        return canonicalPath;
      }
    }
    return null;
  }

  // Legacy /journal/review-<old-slug>-extrait-de-parfum-morocco (or -extrait-morocco)
  const reviewArticleMatch = trimmed.match(
    /^\/journal\/review-(.+?)-extrait(?:-de-parfum)?-morocco$/i
  );
  if (reviewArticleMatch) {
    const exactSlug = trimmed.slice('/journal/'.length).toLowerCase();
    if (BUILTIN_SEO_ARTICLES.some((a) => a.slug.toLowerCase() === exactSlug)) {
      return null;
    }
    const resolved = resolvePerfumeFromLegacySlug(reviewArticleMatch[1]);
    if (resolved) {
      const targetSlug = `review-${getPerfumeSlug(resolved)}-extrait-de-parfum-morocco`;
      if (BUILTIN_SEO_ARTICLES.some((a) => a.slug === targetSlug)) {
        return `/journal/${targetSlug}`;
      }
    }
    return null;
  }

  // Legacy policy aliases
  const lower = trimmed.toLowerCase();
  if (lower === '/privacy') return '/privacy-policy';
  if (lower === '/terms-and-conditions' || lower === '/cgv') return '/terms';
  if (lower === '/return-policy' || lower === '/refund-policy') return '/returns';
  if (lower === '/shipping-policy' || lower === '/delivery') return '/shipping';
  if (lower === '/contact-us') return '/contact';

  return null;
}

export interface RouteSeoMeta {
  status: 200 | 301 | 404;
  redirectTo?: string;
  title: string;
  description: string;
  canonical: string;
  ogType: 'website' | 'product' | 'article';
  ogImage: string;
  robots: string;
  jsonLd?: Record<string, unknown>;
}

function getCategoryCollectionInfo(category: Perfume['category']): {
  slug: string;
  labelAr: string;
} {
  if (category === 'men') {
    return { slug: 'men-perfumes-morocco', labelAr: 'عطور رجالية' };
  }
  if (category === 'women') {
    return { slug: 'women-perfumes-morocco', labelAr: 'عطور نسائية' };
  }
  return { slug: 'unisex-perfumes-morocco', labelAr: 'عطور للجنسين' };
}

function buildMerchantShippingSchema() {
  return [
    {
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: String(STORE_CONFIG.discoveryBox.casablancaShippingFee),
        currency: 'MAD',
      },
      shippingDestination: {
        '@type': 'DefinedRegion',
        addressCountry: 'MA',
        addressRegion: 'Casablanca-Settat',
      },
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: {
          '@type': 'QuantitativeValue',
          minValue: 0,
          maxValue: 1,
          unitCode: 'DAY',
        },
        transitTime: {
          '@type': 'QuantitativeValue',
          minValue: 1,
          maxValue: 2,
          unitCode: 'DAY',
        },
      },
    },
    {
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: String(STORE_CONFIG.discoveryBox.shippingFee),
        currency: 'MAD',
      },
      shippingDestination: {
        '@type': 'DefinedRegion',
        addressCountry: 'MA',
      },
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: {
          '@type': 'QuantitativeValue',
          minValue: 0,
          maxValue: 1,
          unitCode: 'DAY',
        },
        transitTime: {
          '@type': 'QuantitativeValue',
          minValue: 1,
          maxValue: 3,
          unitCode: 'DAY',
        },
      },
    },
  ];
}

function buildMerchantReturnPolicySchema() {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'MA',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 7,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/FreeReturn',
  };
}

function toAbsoluteUrl(origin: string, urlOrPath?: string): string {
  const cleanOrigin = (origin || DEFAULT_ORIGIN).replace(/\/+$/, '');
  if (!urlOrPath) return `${cleanOrigin}${DEFAULT_OG_IMAGE}`;
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  return `${cleanOrigin}${urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`}`;
}

export function resolveRouteSeoMeta(
  pathname: string,
  origin: string = DEFAULT_ORIGIN
): RouteSeoMeta {
  const cleanOrigin = (origin || DEFAULT_ORIGIN).replace(/\/+$/, '');
  const rawPath = pathname.split('?')[0].split('#')[0] || '/';
  const normalizedPath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '');

  // 1) Legacy 301 Redirect Check
  const redirectTarget = resolveLegacyRedirect(normalizedPath);
  if (redirectTarget) {
    return {
      status: 301,
      redirectTo: redirectTarget,
      title: `Redirecting — ${SITE_BRAND}`,
      description: 'Redirecting to canonical Maison Harmane URL.',
      canonical: `${cleanOrigin}${redirectTarget}`,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      robots: 'noindex, follow',
    };
  }

  // 2) Homepage
  if (normalizedPath === '/') {
    return {
      status: 200,
      title: `${SITE_BRAND} — Extrait de Parfum`,
      description:
        'تسوّق 33 عطراً من تركيبات ميزون حرمن بتركيز Extrait de Parfum من 50 درهم. باقات 4 عطور وتوصيل بالمغرب مع فحص الطرد والدفع عند الاستلام.',
      canonical: `${cleanOrigin}/`,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      robots:
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    };
  }

  // 3) Product Detail Page (/perfume/:slug)
  const perfumeMatch = normalizedPath.match(/^\/perfume\/([^/]+)$/i);
  if (perfumeMatch) {
    const perfume = getPerfumeBySlugOrSku(decodeURIComponent(perfumeMatch[1]));
    if (perfume) {
      const displayNameAr = getPerfumeDisplayName(perfume, 'ar');
      const canonical = `${cleanOrigin}${getPerfumePath(perfume)}`;
      const ogImage = toAbsoluteUrl(cleanOrigin, perfume.customImageUrl || DEFAULT_OG_IMAGE);
      const price30 = perfume.price30Mad ?? STORE_CONFIG.prices['30ml'];
      const price50 = perfume.price50Mad ?? STORE_CONFIG.prices['50ml'];
      const price100 = perfume.price100Mad ?? STORE_CONFIG.prices['100ml'];
      const displaySku = getDisplaySku(perfume);

      const title =
        perfume.seoTitle?.ar?.trim() ||
        `${displayNameAr} (${perfume.name}) — Extrait de Parfum | ${SITE_BRAND}`;
      const description =
        perfume.seoDescription?.ar?.trim() ||
        `اطلب عطر ${displayNameAr} (${perfume.name}) من ميزون حرمن بتركيز Extrait de Parfum (30%) ابتداءً من ${price30} درهم. النوتات: ${perfume.top.ar}. توصيل لجميع مدن المغرب والدفع عند الاستلام.`;

      return {
        status: 200,
        title,
        description,
        canonical,
        ogType: 'product',
        ogImage,
        robots:
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Product',
              '@id': `${canonical}#product`,
              name: `${displayNameAr} — ${perfume.name} Extrait de Parfum`,
              sku: displaySku,
              mpn: displaySku,
              image: [ogImage],
              description,
              brand: {
                '@type': 'Brand',
                name: 'Maison Harmane',
              },
              category:
                perfume.category === 'men'
                  ? 'عطور رجالية / Men Extrait de Parfum'
                  : perfume.category === 'women'
                    ? 'عطور نسائية / Women Extrait de Parfum'
                    : 'عطور للجنسين / Unisex Extrait de Parfum',
              offers: [
                {
                  '@type': 'Offer',
                  name: `${perfume.name} 30ml`,
                  url: canonical,
                  priceCurrency: 'MAD',
                  price: String(price30),
                  priceValidUntil: DEFAULT_PRICE_VALID_UNTIL,
                  availability: 'https://schema.org/InStock',
                  itemCondition: 'https://schema.org/NewCondition',
                  shippingDetails: buildMerchantShippingSchema(),
                  hasMerchantReturnPolicy: buildMerchantReturnPolicySchema(),
                },
                {
                  '@type': 'Offer',
                  name: `${perfume.name} 50ml`,
                  url: canonical,
                  priceCurrency: 'MAD',
                  price: String(price50),
                  priceValidUntil: DEFAULT_PRICE_VALID_UNTIL,
                  availability: 'https://schema.org/InStock',
                  itemCondition: 'https://schema.org/NewCondition',
                  shippingDetails: buildMerchantShippingSchema(),
                  hasMerchantReturnPolicy: buildMerchantReturnPolicySchema(),
                },
                {
                  '@type': 'Offer',
                  name: `${perfume.name} 100ml`,
                  url: canonical,
                  priceCurrency: 'MAD',
                  price: String(price100),
                  priceValidUntil: DEFAULT_PRICE_VALID_UNTIL,
                  availability: 'https://schema.org/InStock',
                  itemCondition: 'https://schema.org/NewCondition',
                  shippingDetails: buildMerchantShippingSchema(),
                  hasMerchantReturnPolicy: buildMerchantReturnPolicySchema(),
                },
              ],
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: SITE_BRAND,
                  item: `${cleanOrigin}/`,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: getCategoryCollectionInfo(perfume.category).labelAr,
                  item: `${cleanOrigin}/collection/${getCategoryCollectionInfo(perfume.category).slug}`,
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: displayNameAr,
                  item: canonical,
                },
              ],
            },
          ],
        },
      };
    }
  }

  // 4) Collection Landing Page (/collection/:slug)
  const collectionMatch = normalizedPath.match(/^\/collection\/([^/]+)$/i);
  if (collectionMatch) {
    const col = findSeoCollectionBySlug(decodeURIComponent(collectionMatch[1]));
    if (col) {
      const canonical = `${cleanOrigin}/collection/${col.slug}`;
      const matchingPerfumes =
        col.filterCategory === 'all'
          ? PERFUMES
          : PERFUMES.filter((p) => p.category === col.filterCategory);

      return {
        status: 200,
        title: col.seoTitle.ar,
        description: col.seoDescription.ar,
        canonical,
        ogType: 'website',
        ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
        robots:
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': `${canonical}#collection`,
              name: col.h1.ar,
              description: col.seoDescription.ar,
              url: canonical,
              inLanguage: 'ar',
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: matchingPerfumes.length,
                itemListElement: matchingPerfumes.map((p, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: getPerfumeDisplayName(p, 'ar'),
                  url: `${cleanOrigin}${getPerfumePath(p)}`,
                })),
              },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: SITE_BRAND,
                  item: `${cleanOrigin}/`,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: col.h1.ar,
                  item: canonical,
                },
              ],
            },
          ],
        },
      };
    }
  }

  // 5) Journal Article (/journal/:slug)
  const articleMatch = normalizedPath.match(/^\/journal\/([^/]+)$/i);
  if (articleMatch) {
    const slug = decodeURIComponent(articleMatch[1]).toLowerCase();
    const article = BUILTIN_SEO_ARTICLES.find((a) => a.slug.toLowerCase() === slug);
    if (article) {
      const canonical = `${cleanOrigin}/journal/${article.slug}`;
      const title = article.seoTitle?.ar || `${article.title.ar} | ${SITE_BRAND}`;
      const description = article.seoDescription?.ar || article.excerpt.ar;
      const ogImage = toAbsoluteUrl(cleanOrigin, article.coverImageUrl || DEFAULT_OG_IMAGE);

      return {
        status: 200,
        title,
        description,
        canonical,
        ogType: 'article',
        ogImage,
        robots:
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              '@id': `${canonical}#article`,
              headline: article.title.ar,
              description,
              image: [ogImage],
              inLanguage: 'ar',
              author: {
                '@type': 'Organization',
                name: article.authorName || SITE_BRAND,
              },
              publisher: {
                '@type': 'Organization',
                name: SITE_BRAND,
                logo: {
                  '@type': 'ImageObject',
                  url: `${cleanOrigin}/pwa-512x512.png`,
                },
              },
              mainEntityOfPage: {
                '@type': 'WebPage',
                '@id': canonical,
              },
            },
            ...(article.faq && article.faq.length > 0
              ? [
                  {
                    '@type': 'FAQPage',
                    mainEntity: article.faq.map((q) => ({
                      '@type': 'Question',
                      name: q.question.ar,
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: q.answer.ar,
                      },
                    })),
                  },
                ]
              : []),
          ],
        },
      };
    }
  }

  // 6) Legal Policy Pages (/privacy-policy, /terms, /returns, /shipping, ...)
  const policyKey = findPolicyKeyByPathname(normalizedPath);
  if (policyKey) {
    const policy = POLICIES[policyKey];
    const canonical = `${cleanOrigin}${POLICY_ROUTE_PATHS[policyKey]}`;
    const title = `${policy.title.ar} | ${SITE_BRAND}`;
    const description = (policy.paragraphs.ar[0] || policy.title.ar).slice(0, 160);

    return {
      status: 200,
      title,
      description,
      canonical,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      robots:
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': `${canonical}#webpage`,
            name: policy.title.ar,
            description,
            url: canonical,
            inLanguage: ['ar', 'fr', 'en'],
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: SITE_BRAND,
                item: `${cleanOrigin}/`,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: policy.title.ar,
                item: canonical,
              },
            ],
          },
        ],
      },
    };
  }

  // 7) Real 404 Not Found
  return {
    status: 404,
    title: `404 — الصفحة غير موجودة | ${SITE_BRAND}`,
    description:
      'الصفحة التي تبحث عنها غير موجودة في متجر ميزون حرمن. تصفح مجموعتنا الكاملة المكونة من 33 عطراً بتركيز Extrait de Parfum.',
    canonical: `${cleanOrigin}/`,
    ogType: 'website',
    ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
    robots: 'noindex, nofollow',
  };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeJsonLdStringify(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function injectRouteMetaIntoHtml(
  baseHtml: string,
  meta: RouteSeoMeta
): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeCanonical = escapeHtmlAttr(meta.canonical);
  const safeOgImage = escapeHtmlAttr(meta.ogImage);
  const safeOgType = escapeHtmlAttr(meta.ogType);
  const safeRobots = escapeHtmlAttr(meta.robots);

  let html = baseHtml;

  // Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  // Replace canonical
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );

  // Replace robots
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${safeRobots}" />`
  );

  // Replace meta description
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );

  // Replace OpenGraph tags
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${safeOgType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${safeOgImage}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:secure_url" content="${safeOgImage}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:alt" content="${safeTitle}" />`
  );

  // Replace Twitter tags
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${safeOgImage}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image:alt" content="${safeTitle}" />`
  );

  // Strip homepage-only FAQPage JSON-LD on subpages and 404 pages to satisfy Google Structured Data guidelines
  const isHomepage = meta.status === 200 && /^https?:\/\/[^/]+\/?$/i.test(meta.canonical);
  if (!isHomepage) {
    html = html.replace(
      /\s*<script[^>]*id="mh-home-faq-ld"[^>]*>[\s\S]*?<\/script>/i,
      ''
    );
  }

  // Inject route-specific JSON-LD script right before </head>
  if (meta.jsonLd) {
    const ldScript = `    <script type="application/ld+json" id="mh-route-ssr-ld">${safeJsonLdStringify(meta.jsonLd)}</script>\n  </head>`;
    html = html.replace(/<\/head>/i, ldScript);
  }

  return html;
}

/**
 * Returns all static SEO routes to pre-render at build time for Cloudflare Pages / CDN hosting.
 * Covers 100% of sitemap URLs: legal policies, collections, 33 perfumes, and all published journal articles.
 */
export function getStaticPrerenderRoutes(): string[] {
  return [
    ...Object.values(POLICY_ROUTE_PATHS),
    ...SEO_COLLECTION_LANDINGS.map((c) => `/collection/${c.slug}`),
    ...PERFUMES.map((p) => getPerfumePath(p)),
    ...BUILTIN_SEO_ARTICLES.filter((a) => a.published).map((a) => `/journal/${a.slug}`),
  ];
}
