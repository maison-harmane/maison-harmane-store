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
  ALL_SEO_LANDINGS,
  findSeoCollectionBySlug,
  getMatchingPerfumesForCollection,
} from '../data/seoCollections.ts';
import { POLICIES } from '../data/translations.ts';
import type { Perfume } from '../types/store.ts';
import {
  POLICY_ROUTE_PATHS,
  findPolicyKeyByPathname,
  getRouteLangFromPath,
  isEnglishRoutePath,
  isFrenchRoutePath,
  resolveLegacyRedirectLite,
  resolvePerfumeFromLegacySlug,
  stripLangPrefix,
} from './urlRouting.ts';

export { POLICY_ROUTE_PATHS };

const SITE_BRAND_AR = 'Maison Harmane | دار حرمن';
const SITE_BRAND_FR = 'Maison Harmane — Parfumerie Maroc';
const SITE_BRAND_EN = 'Maison Harmane — Luxury Perfumes Morocco';
const DEFAULT_ORIGIN = 'https://www.maisonharman.com';
const DEFAULT_OG_IMAGE = '/og-cover.jpg';
const DEFAULT_PRICE_VALID_UNTIL = '2027-12-31';

/**
 * Returns a canonical redirect target pathname if `pathname` is a legacy,
 * SKU-based, trailing-slash-malformed, or old-slug route; otherwise returns null.
 * Preserves /ar or /fr language prefix when present.
 */
export function resolveLegacyRedirect(pathname: string): string | null {
  const cleanPath = pathname.split('?')[0].split('#')[0];
  if (!cleanPath || cleanPath === '/' || cleanPath === '/ar' || cleanPath === '/fr') return null;

  const routeLang = getRouteLangFromPath(cleanPath);
  const langPrefix = routeLang ? `/${routeLang}` : '';
  const stripped = stripLangPrefix(cleanPath);
  const trimmed = stripped === '/' ? '/' : stripped.replace(/\/+$/, '');

  // Verify review article redirects against actual BUILTIN_SEO_ARTICLES slugs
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
        return `${langPrefix}/journal/${targetSlug}`;
      }
    }
    return null;
  }

  return resolveLegacyRedirectLite(pathname);
}

export interface RouteSeoMeta {
  status: 200 | 301 | 404;
  lang: 'ar' | 'fr' | 'en';
  redirectTo?: string;
  title: string;
  description: string;
  canonical: string;
  alternates?: {
    arUrl: string;
    frUrl: string;
    enUrl: string;
  };
  ogType: 'website' | 'product' | 'article';
  ogImage: string;
  robots: string;
  jsonLd?: Record<string, unknown>;
  semanticHtml?: string;
}

function getCategoryCollectionInfo(category: Perfume['category']): {
  slug: string;
  labelAr: string;
  labelFr: string;
} {
  if (category === 'men') {
    return {
      slug: 'men-perfumes-morocco',
      labelAr: 'عطور رجالية',
      labelFr: 'Parfums Homme',
    };
  }
  if (category === 'women') {
    return {
      slug: 'women-perfumes-morocco',
      labelAr: 'عطور نسائية',
      labelFr: 'Parfums Femme',
    };
  }
  return {
    slug: 'unisex-perfumes-morocco',
    labelAr: 'عطور للجنسين',
    labelFr: 'Parfums Unisexe',
  };
}

function buildAlternates(
  origin: string,
  basePath: string
): { arUrl: string; frUrl: string; enUrl: string } {
  const normalizedBase = basePath === '/' ? '/' : basePath.replace(/\/+$/, '');
  return {
    arUrl: normalizedBase === '/' ? `${origin}/ar` : `${origin}/ar${normalizedBase}`,
    frUrl: normalizedBase === '/' ? `${origin}/fr` : `${origin}/fr${normalizedBase}`,
    enUrl: normalizedBase === '/' ? `${origin}/en` : `${origin}/en${normalizedBase}`,
  };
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
    returnFees: 'https://schema.org/ReturnShippingFees',
    customerRemorseReturnFees: 'https://schema.org/ReturnShippingFees',
    itemDefectReturnFees: 'https://schema.org/FreeReturn',
  };
}

function buildFrenchHomeFaqSchema(origin: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${origin}/fr#faq`,
    inLanguage: 'fr',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Quelle est la tenue des parfums Maison Harmane ?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Toutes nos créations sont formulées en concentration Extrait de Parfum (30%), offrant une tenue prolongée de 8 à 12 heures sur la peau et durable sur les vêtements selon le type de peau et le climat.',
        },
      },
      {
        '@type': 'Question',
        name: 'Quels sont les tarifs des flacons, packs et coffret découverte ?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Nos tarifs sont transparents sur toute notre collection : 30ml à 50 MAD, 50ml à 80 MAD et 100ml à 120 MAD. Le pack de 4 parfums × 30ml est à 200 MAD avec livraison offerte, et le coffret découverte 10×5ml à 130 MAD.',
        },
      },
      {
        '@type': 'Question',
        name: 'Quels sont les frais et délais de livraison au Maroc ?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'La livraison est gratuite partout au Maroc dès 200 MAD (y compris les packs de 4 parfums). Sous 200 MAD, les frais sont de 20 MAD à Casablanca et 40 MAD dans les autres villes, sous 24 à 72h ouvrées.',
        },
      },
      {
        '@type': 'Question',
        name: 'Puis-je vérifier mon colis avant de payer à la livraison ?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Oui, nous proposons le paiement en espèces à la livraison (Cash on Delivery) dans tout le Maroc, sans carte bancaire, avec vérification du colis avant règlement.',
        },
      },
      {
        '@type': 'Question',
        name: 'Quelle est la politique de retour et d’échange ?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Conformément à la loi marocaine 31-08, nous garantissons un échange 100% gratuit en cas d’erreur ou de dommage. Pour un changement d’avis sous 7 jours (flacon non ouvert dans son emballage d’origine), les frais de retour sont à la charge du client.',
        },
      },
    ],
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
  const routeLang = getRouteLangFromPath(rawPath);
  const isFr = isFrenchRoutePath(rawPath);
  const isEn = isEnglishRoutePath(rawPath);
  const lang: 'ar' | 'fr' | 'en' = isFr ? 'fr' : isEn ? 'en' : 'ar';
  const langPrefix = routeLang ? `/${routeLang}` : '';
  const siteBrand = isFr ? SITE_BRAND_FR : isEn ? SITE_BRAND_EN : SITE_BRAND_AR;

  // 1) Legacy 301 Redirect Check
  const redirectTarget = resolveLegacyRedirect(rawPath);
  if (redirectTarget) {
    return {
      status: 301,
      lang,
      redirectTo: redirectTarget,
      title: `Redirecting — ${SITE_BRAND_AR}`,
      description: 'Redirecting to canonical Maison Harmane URL.',
      canonical: `${cleanOrigin}${redirectTarget}`,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      robots: 'noindex, follow',
    };
  }

  const strippedPath = stripLangPrefix(rawPath);
  const normalizedBase =
    strippedPath === '/' ? '/' : strippedPath.replace(/\/+$/, '');
  const homeUrl = isFr
    ? `${cleanOrigin}/fr`
    : isEn
      ? `${cleanOrigin}/en`
      : routeLang === 'ar'
        ? `${cleanOrigin}/ar`
        : `${cleanOrigin}/`;

  // 2) Homepage (/ and /ar and /fr and /en)
  if (normalizedBase === '/') {
    const alternates = buildAlternates(cleanOrigin, '/');
    const count = PERFUMES.length;
    const homeTitle = isFr
      ? 'Parfum Maroc — Extraits de Parfum 30% dès 50 MAD | Maison Harmane'
      : isEn
        ? 'Maison Harmane — Luxury 30% Extrait Perfumes in Morocco from 50 MAD'
        : 'دار حرمن — عطور فاخرة في المغرب بـ 50 درهم (Extrait 30%) | Maison Harmane';
    const homeDesc = isFr
      ? `Parfum Maroc : ${count} Extraits de Parfum concentrés à 30% par Maison Harmane dès 50 MAD (30ml). Pack 4 parfums à 200 MAD livraison offerte et paiement à la livraison.`
      : isEn
        ? `Discover ${count} signature 30% Extrait de Parfum creations by Maison Harmane in Morocco from 50 MAD (30ml). 4-Perfume Pack for 200 MAD with free nationwide Cash on Delivery.`
        : `عطور فاخرة في المغرب من دار حرمن بتركيز Extrait de Parfum (30%) بـ 50 درهم لـ 30ml. باقة 4 عطور بـ 200 درهم مع توصيل مجاني وفحص الطرد والدفع عند الاستلام.`;
    const homeSemanticHtml = `<main style="max-width:960px;margin:2rem auto;padding:1.5rem;font-family:sans-serif;line-height:1.8;color:#141311;background:#F9F7F3;border:1px solid rgba(20,19,17,0.12);border-radius:6px;">
      <h1>${escapeHtmlAttr(
        isFr
          ? 'Parfum Maroc — Extraits de Parfum 30% Homme, Femme & Unisexe'
          : isEn
            ? 'Maison Harmane — Luxury 30% Extrait de Parfum Collection in Morocco'
            : 'عطور فاخرة في المغرب — تركيز Extrait de Parfum 30%'
      )}</h1>
      <p>${escapeHtmlAttr(homeDesc)}</p>
      <h2>${escapeHtmlAttr(
        isFr
          ? `Nos ${count} Extraits de Parfum au Maroc (30ml — 50 MAD)`
          : isEn
            ? `All ${count} Extrait de Parfum Creations in Morocco (30ml — 50 MAD)`
            : `مجموعتنا الكاملة من ${count} عطراً بتركيز Extrait 30% في المغرب (30ml — 50 درهم)`
      )}</h2>
      <ul>
        ${PERFUMES.map(
          (p) =>
            `<li><a href="${langPrefix}${getPerfumePath(p)}" style="color:#8E6E2F;">${escapeHtmlAttr(
              getPerfumeDisplayName(p, lang)
            )}</a> — ${escapeHtmlAttr(p.top[lang])} (${p.price30Mad ?? STORE_CONFIG.prices['30ml']} MAD)</li>`
        ).join('')}
      </ul>
      <nav>
        <a href="${langPrefix}/collection/men-perfumes-morocco" style="color:#8E6E2F;margin-inline-end:12px;">${isFr ? 'Parfums Homme' : isEn ? 'Men Perfumes' : 'عطور رجالية'}</a>
        <a href="${langPrefix}/collection/women-perfumes-morocco" style="color:#8E6E2F;margin-inline-end:12px;">${isFr ? 'Parfums Femme' : isEn ? 'Women Perfumes' : 'عطور نسائية'}</a>
        <a href="${langPrefix}/collection/unisex-perfumes-morocco" style="color:#8E6E2F;margin-inline-end:12px;">${isFr ? 'Parfums Unisexe' : isEn ? 'Unisex Perfumes' : 'عطور للجنسين'}</a>
        <a href="${langPrefix}/journal" style="color:#8E6E2F;margin-inline-end:12px;">${isFr ? 'Journal Parfums Maroc' : isEn ? 'Fragrance Journal' : 'مجلة العطور في المغرب'}</a>
      </nav>
    </main>`;

    return {
      status: 200,
      lang,
      title: homeTitle,
      description: homeDesc,
      canonical: isFr ? alternates.frUrl : isEn ? alternates.enUrl : alternates.arUrl,
      alternates,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      semanticHtml: homeSemanticHtml,
      robots:
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      jsonLd: isFr ? buildFrenchHomeFaqSchema(cleanOrigin) : undefined,
    };
  }

  // 2.5) Checkout & Order Confirmation routes (noindex funnel routes)
  if (normalizedBase === '/checkout' || normalizedBase === '/order-confirmation') {
    const isConfirm = normalizedBase === '/order-confirmation';
    return {
      status: 200,
      lang,
      title: isFr
        ? `${isConfirm ? 'Confirmation de commande' : 'Finaliser votre commande'} | ${SITE_BRAND_FR}`
        : `${isConfirm ? 'تأكيد الطلب' : 'إتمام الطلب'} | ${SITE_BRAND_AR}`,
      description: isFr
        ? 'Paiement en espèces à la livraison partout au Maroc.'
        : 'الدفع نقداً عند الاستلام في جميع مدن المغرب.',
      canonical: `${cleanOrigin}${langPrefix}${normalizedBase}`,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      robots: 'noindex, nofollow',
    };
  }

  // 2.6) Journal Index Hub (/journal, /ar/journal, /fr/journal)
  if (normalizedBase === '/journal') {
    const alternates = buildAlternates(cleanOrigin, '/journal');
    const canonical = isFr ? alternates.frUrl : routeLang === 'ar' ? alternates.arUrl : alternates.enUrl;
    const publishedArticles = BUILTIN_SEO_ARTICLES.filter((a) => a.published);
    const title = isFr
      ? `Journal Parfums Maroc (${publishedArticles.length} Guides) | ${SITE_BRAND_FR}`
      : `مجلة العطور في المغرب (${publishedArticles.length} مقالاً) | ${SITE_BRAND_AR}`;
    const description = isFr
      ? `Découvrez nos ${publishedArticles.length} guides et avis sur les Extraits de Parfum au Maroc, conseils de tenue et livraison par ville.`
      : `تصفح ${publishedArticles.length} دليلاً ومقالاً حول عطور Extrait de Parfum في المغرب، نصائح الثبات والتوصيل لجميع المدن.`;
    const journalIndexHtml = `<main style="max-width:820px;margin:2rem auto;padding:1.5rem;font-family:sans-serif;line-height:1.8;color:#f5efe2;background:#12100c;border:1px solid #d4af37;border-radius:12px;">
      <h1>${escapeHtmlAttr(isFr ? 'Journal Maison Harmane — Guides Parfums au Maroc' : 'مجلة دار حرمن — أدلة ومقالات العطور في المغرب')}</h1>
      <p>${escapeHtmlAttr(description)}</p>
      <ul>
        ${publishedArticles
          .slice(0, 40)
          .map(
            (a) =>
              `<li><a href="${langPrefix}/journal/${a.slug}" style="color:#d4af37;">${escapeHtmlAttr(isFr ? a.title.fr : a.title.ar)}</a></li>`
          )
          .join('')}
      </ul>
    </main>`;
    return {
      status: 200,
      lang,
      title,
      description,
      canonical,
      alternates,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      semanticHtml: journalIndexHtml,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    };
  }

  // 3) Product Detail Page (/perfume/:slug and /fr/perfume/:slug)
  const perfumeMatch = normalizedBase.match(/^\/perfume\/([^/]+)$/i);
  if (perfumeMatch) {
    const perfume = getPerfumeBySlugOrSku(decodeURIComponent(perfumeMatch[1]));
    if (perfume) {
      const perfumeBasePath = getPerfumePath(perfume);
      const alternates = buildAlternates(cleanOrigin, perfumeBasePath);
      const canonical = isFr ? alternates.frUrl : alternates.arUrl;
      const displayName = getPerfumeDisplayName(perfume, lang);
      const ogImage = toAbsoluteUrl(
        cleanOrigin,
        perfume.customImageUrlDark ||
          perfume.customImageUrl ||
          perfume.customImageUrlLight ||
          DEFAULT_OG_IMAGE
      );
      const price30 = perfume.price30Mad ?? STORE_CONFIG.prices['30ml'];
      const price50 = perfume.price50Mad ?? STORE_CONFIG.prices['50ml'];
      const price100 = perfume.price100Mad ?? STORE_CONFIG.prices['100ml'];
      const displaySku = getDisplaySku(perfume);
      const catInfo = getCategoryCollectionInfo(perfume.category);

      const title = isFr
        ? perfume.seoTitle?.fr?.trim() ||
          `${displayName} — Extrait de Parfum | Maison Harmane Maroc`
        : perfume.seoTitle?.ar?.trim() ||
          `${displayName} (${perfume.name}) — Extrait de Parfum | ${SITE_BRAND_AR}`;

      const description = isFr
        ? perfume.seoDescription?.fr?.trim() ||
          `Commandez ${displayName} par Maison Harmane en Extrait de Parfum (30%) dès ${price30} MAD. Notes : ${perfume.top.fr}. Livraison partout au Maroc et paiement à la livraison.`
        : perfume.seoDescription?.ar?.trim() ||
          `اطلب عطر ${displayName} (${perfume.name}) من دار حرمن بتركيز Extrait de Parfum (30%) ابتداءً من ${price30} درهم. النوتات: ${perfume.top.ar}. توصيل لجميع مدن المغرب والدفع عند الاستلام.`;

      const relatedPerfumes = PERFUMES.filter(
        (p) => p.category === perfume.category && p.sku !== perfume.sku
      ).slice(0, 4);
      const productFaqItems = isFr
        ? [
            {
              q: `${displayName} est-il un parfum inspiré concentré à 30% ?`,
              a: `Oui. Maison Harmane crée des Extraits de Parfum indépendants concentrés à 30%, offrant une tenue durable de 8 à 12h au Maroc sans affiliation avec d’autres marques.`,
            },
            {
              q: `Quel est le prix de ${displayName} au Maroc (MAD) ?`,
              a: `Le flacon 30ml est disponible immédiatement à ${price30} MAD, ou en Pack 4 × 30ml à 200 MAD avec livraison gratuite partout au Maroc. Les formats 50ml et 100ml arrivent bientôt.`,
            },
            {
              q: `Comment fonctionne la livraison au Maroc et le paiement ?`,
              a: `Expédition depuis Casablanca en 24h à 48h partout au Maroc avec paiement en espèces à la livraison après vérification du colis et droit de retour sous 7 jours (flacon scellé, Loi 31-08).`,
            },
          ]
        : [
            {
              q: `هل عطر ${displayName} مستوحى وبتركيز 30% Extrait؟`,
              a: `نعم بكل شفافية: عطور دار حرمن هي تركيبات مستقلة مستوحاة بتركيز Extrait de Parfum بنسبة 30% لثبات يدوم من 8 إلى 12 ساعة في المغرب دون أي انتساب لعلامات أخرى.`,
            },
            {
              q: `ما هو ثمن عطر ${displayName} بالدرهم المغربي؟`,
              a: `حجم 30ml متوفر للطلب الفوري بـ ${price30} درهم مغربي، أو ضمن باقة 4 عطور × 30ml بـ 200 درهم مع توصيل مجاني. حجما 50ml و100ml قريباً.`,
            },
            {
              q: `كيف يتم التوصيل والدفع في المغرب؟`,
              a: `الشحن من الدار البيضاء خلال 24 إلى 48 ساعة لجميع المدن المغربية مع الدفع نقداً عند الاستلام بعد فحص الطرد، وحق الاسترجاع خلال 7 أيام للقنينات المغلقة وفق القانون 31-08.`,
            },
          ];

      const semanticHtml = `<article style="max-width:860px;margin:2rem auto;padding:1.5rem;font-family:sans-serif;line-height:1.8;color:#141311;background:#F9F7F3;border:1px solid rgba(20,19,17,0.12);border-radius:6px;">
        <h1>${escapeHtmlAttr(displayName)} — Extrait de Parfum 30% | ${escapeHtmlAttr(siteBrand)}</h1>
        <p>${escapeHtmlAttr(description)}</p>
        <h2>${escapeHtmlAttr(isFr ? `1. Odeur, caractère et tenue de ${displayName}` : `1. الرائحة والطابع ومدة الثبات لعطر ${displayName}`)}</h2>
        <p>${escapeHtmlAttr(isFr ? `Extrait de Parfum concentré à 30% conçu pour le climat marocain, offrant une tenue prolongée de 8 à 12 heures.` : `عطر بتركيز Extrait de Parfum 30% مصمم لأجواء المغرب بثبات طويل يدوم من 8 إلى 12 ساعة على البشرة وأطول على الملابس.`)}</p>
        <h2>${escapeHtmlAttr(isFr ? '2. Composition & pyramide olfactive complète' : '2. التركيبة العطرية الكاملة')}</h2>
        <ul>
          <li><strong>${isFr ? 'Notes de tête :' : 'المقدمة:'}</strong> ${escapeHtmlAttr(perfume.top[lang])}</li>
          <li><strong>${isFr ? 'Notes de cœur :' : 'القلب:'}</strong> ${escapeHtmlAttr(perfume.heart[lang])}</li>
          <li><strong>${isFr ? 'Notes de fond :' : 'القاعدة:'}</strong> ${escapeHtmlAttr(perfume.base[lang])}</li>
        </ul>
        <h2>${escapeHtmlAttr(isFr ? '3. Livraison au Maroc & paiement à la livraison' : '3. التوصيل بالمغرب والدفع عند الاستلام')}</h2>
        <p>${escapeHtmlAttr(isFr ? 'Expédié depuis Casablanca sous 24 à 48h vers Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir et tout le Maroc. Paiement à la livraison après vérification du colis.' : 'شحن سريع من الدار البيضاء خلال 24 إلى 48 ساعة نحو جميع المدن المغربية مع فحص الطرد قبل الدفع نقداً عند الاستلام.')}</p>
        <h2>${escapeHtmlAttr(isFr ? '4. Prix au Maroc (MAD) & formats disponibles' : '4. الثمن بالدرهم المغربي والأحجام المتوفرة')}</h2>
        <p><strong>30ml: ${price30} MAD</strong> · ${escapeHtmlAttr(isFr ? 'Pack 4 × 30ml : 200 MAD (livraison gratuite) · 50ml & 100ml bientôt disponibles.' : 'باقة 4 × 30ml بـ 200 درهم مع توصيل مجاني · حجما 50ml و100ml قريباً.')}</p>
        <h2>${escapeHtmlAttr(isFr ? `5. Questions fréquentes sur ${displayName}` : `5. أسئلة شائعة حول ${displayName}`)}</h2>
        ${productFaqItems
          .map(
            (item) =>
              `<h3>${escapeHtmlAttr(item.q)}</h3><p>${escapeHtmlAttr(item.a)}</p>`
          )
          .join('')}
        <nav>
          <a href="${langPrefix}/collection/${catInfo.slug}" style="color:#8E6E2F;margin-inline-end:12px;">${escapeHtmlAttr(isFr ? catInfo.labelFr : catInfo.labelAr)}</a>
          ${relatedPerfumes
            .map(
              (rel) =>
                `<a href="${langPrefix}${getPerfumePath(rel)}" style="color:#8E6E2F;margin-inline-end:12px;">${escapeHtmlAttr(getPerfumeDisplayName(rel, lang))}</a>`
            )
            .join('')}
        </nav>
      </article>`;

      return {
        status: 200,
        lang,
        title,
        description,
        canonical: isFr ? alternates.frUrl : routeLang === 'ar' ? alternates.arUrl : alternates.enUrl,
        alternates,
        ogType: 'product',
        ogImage,
        semanticHtml,
        robots:
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Product',
              '@id': `${canonical}#product`,
              name: isFr
                ? `${displayName} — Extrait de Parfum`
                : `${displayName} — ${perfume.name} Extrait de Parfum`,
              sku: displaySku,
              mpn: displaySku,
              image: [ogImage],
              description,
              brand: {
                '@type': 'Brand',
                name: 'Maison Harmane',
              },
              category: isFr
                ? perfume.category === 'men'
                  ? 'Parfums Homme — Extrait de Parfum'
                  : perfume.category === 'women'
                    ? 'Parfums Femme — Extrait de Parfum'
                    : 'Parfums Unisexe — Extrait de Parfum'
                : perfume.category === 'men'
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
                  availability: 'https://schema.org/PreOrder',
                  itemCondition: 'https://schema.org/NewCondition',
                },
                {
                  '@type': 'Offer',
                  name: `${perfume.name} 100ml`,
                  url: canonical,
                  priceCurrency: 'MAD',
                  price: String(price100),
                  priceValidUntil: DEFAULT_PRICE_VALID_UNTIL,
                  availability: 'https://schema.org/PreOrder',
                  itemCondition: 'https://schema.org/NewCondition',
                },
              ],
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: siteBrand,
                  item: homeUrl,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: isFr ? catInfo.labelFr : catInfo.labelAr,
                  item: `${cleanOrigin}${langPrefix}/collection/${catInfo.slug}`,
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: displayName,
                  item: canonical,
                },
              ],
            },
            {
              '@type': 'FAQPage',
              '@id': `${canonical}#faq`,
              inLanguage: lang,
              mainEntity: productFaqItems.map((item) => ({
                '@type': 'Question',
                name: item.q,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: item.a,
                },
              })),
            },
          ],
        },
      };
    }
  }

  // 4) Collection Landing Page (/collection/:slug and /fr/collection/:slug)
  const collectionMatch = normalizedBase.match(/^\/collection\/([^/]+)$/i);
  if (collectionMatch) {
    const col = findSeoCollectionBySlug(decodeURIComponent(collectionMatch[1]));
    if (col) {
      const colBasePath = `/collection/${col.slug}`;
      const alternates = buildAlternates(cleanOrigin, colBasePath);
      const canonical = isFr ? alternates.frUrl : alternates.arUrl;
      const matchingPerfumes = getMatchingPerfumesForCollection(col, PERFUMES);
      const colH1 = isFr ? col.h1.fr : col.h1.ar;
      const colLead = isFr ? col.lead.fr : col.lead.ar;
      const colComp = col.comparisonSummary
        ? `<p>${escapeHtmlAttr(isFr ? col.comparisonSummary.fr : col.comparisonSummary.ar)}</p>`
        : '';
      const semanticHtml = `<main style="max-width:820px;margin:2rem auto;padding:1.5rem;font-family:sans-serif;line-height:1.8;color:#f5efe2;background:#12100c;border:1px solid #d4af37;border-radius:12px;">
        <h1>${escapeHtmlAttr(colH1)}</h1>
        <p>${escapeHtmlAttr(colLead)}</p>
        ${colComp}
        <ul>
          ${matchingPerfumes
            .slice(0, 18)
            .map(
              (p) =>
                `<li><a href="${langPrefix}${getPerfumePath(p)}" style="color:#d4af37;">${escapeHtmlAttr(getPerfumeDisplayName(p, lang))}</a> — ${escapeHtmlAttr(p.top[lang])} (${p.price30Mad ?? STORE_CONFIG.prices['30ml']} MAD)</li>`
            )
            .join('')}
        </ul>
      </main>`;

      return {
        status: 200,
        lang,
        title: isFr ? col.seoTitle.fr : col.seoTitle.ar,
        description: isFr ? col.seoDescription.fr : col.seoDescription.ar,
        canonical,
        alternates,
        ogType: 'website',
        ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
        semanticHtml,
        robots:
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': `${canonical}#collection`,
              name: isFr ? col.h1.fr : col.h1.ar,
              description: isFr ? col.seoDescription.fr : col.seoDescription.ar,
              url: canonical,
              inLanguage: lang,
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: matchingPerfumes.length,
                itemListElement: matchingPerfumes.map((p, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: getPerfumeDisplayName(p, lang),
                  url: `${cleanOrigin}${langPrefix}${getPerfumePath(p)}`,
                })),
              },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: siteBrand,
                  item: homeUrl,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: isFr ? col.h1.fr : col.h1.ar,
                  item: canonical,
                },
              ],
            },
          ],
        },
      };
    }
  }

  // 5) Journal Article (/journal/:slug and /fr/journal/:slug)
  const articleMatch = normalizedBase.match(/^\/journal\/([^/]+)$/i);
  if (articleMatch) {
    const slug = decodeURIComponent(articleMatch[1]).toLowerCase();
    const article = BUILTIN_SEO_ARTICLES.find((a) => a.slug.toLowerCase() === slug);
    if (article) {
      const articleBasePath = `/journal/${article.slug}`;
      const alternates = buildAlternates(cleanOrigin, articleBasePath);
      const canonical = isFr ? alternates.frUrl : alternates.arUrl;
      const title = isFr
        ? article.seoTitle?.fr || `${article.title.fr} | Maison Harmane`
        : article.seoTitle?.ar || `${article.title.ar} | ${SITE_BRAND_AR}`;
      const description = isFr
        ? article.seoDescription?.fr || article.excerpt.fr
        : article.seoDescription?.ar || article.excerpt.ar;
      const ogImage = toAbsoluteUrl(
        cleanOrigin,
        article.coverImageUrl || DEFAULT_OG_IMAGE
      );

      const articleSemanticHtml = `<article style="max-width:820px;margin:2rem auto;padding:1.5rem;font-family:sans-serif;line-height:1.8;color:#f5efe2;background:#12100c;border:1px solid #d4af37;border-radius:12px;">
        <h1>${escapeHtmlAttr(isFr ? article.title.fr : article.title.ar)}</h1>
        <p>${escapeHtmlAttr(description)}</p>
        ${article.sections
          .map(
            (sec) =>
              `<section><h2>${escapeHtmlAttr(isFr ? sec.heading.fr : sec.heading.ar)}</h2><p>${escapeHtmlAttr(isFr ? sec.body.fr : sec.body.ar)}</p></section>`
          )
          .join('')}
      </article>`;

      return {
        status: 200,
        lang,
        title,
        description,
        canonical,
        alternates,
        ogType: 'article',
        ogImage,
        semanticHtml: articleSemanticHtml,
        robots:
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              '@id': `${canonical}#article`,
              headline: isFr ? article.title.fr : article.title.ar,
              description,
              image: [ogImage],
              inLanguage: lang,
              author: {
                '@type': 'Organization',
                name: article.authorName || siteBrand,
              },
              publisher: {
                '@type': 'Organization',
                name: SITE_BRAND_AR,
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
                      name: isFr ? q.question.fr : q.question.ar,
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: isFr ? q.answer.fr : q.answer.ar,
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

  // 6) Legal Policy Pages (/privacy-policy..., /ar/..., /fr/..., /en/...)
  const policyKey = findPolicyKeyByPathname(normalizedBase);
  if (policyKey) {
    const policy = POLICIES[policyKey];
    const policyBasePath = POLICY_ROUTE_PATHS[policyKey];
    const alternates = buildAlternates(cleanOrigin, policyBasePath);
    const canonical = isFr ? alternates.frUrl : isEn ? alternates.enUrl : alternates.arUrl;
    const policyTitle = policy.title[lang] || policy.title.ar;
    const title = `${policyTitle} | ${siteBrand}`;
    const firstPara = policy.paragraphs[lang]?.[0] || policyTitle;
    const description = firstPara.slice(0, 160);

    const policyParagraphs = policy.paragraphs[lang] || policy.paragraphs.ar;
    const policySemanticHtml = `<main style="max-width:820px;margin:2rem auto;padding:1.5rem;font-family:sans-serif;line-height:1.8;color:#f5efe2;background:#12100c;border:1px solid #d4af37;border-radius:12px;">
      <h1>${escapeHtmlAttr(policyTitle)}</h1>
      ${policyParagraphs.map((p) => `<p>${escapeHtmlAttr(p)}</p>`).join('')}
    </main>`;

    return {
      status: 200,
      lang,
      title,
      description,
      canonical,
      alternates,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      semanticHtml: policySemanticHtml,
      robots:
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': policyKey === 'contact' ? 'ContactPage' : 'WebPage',
            '@id': `${canonical}#webpage`,
            name: policyTitle,
            description,
            url: canonical,
            inLanguage: lang,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: siteBrand,
                item: homeUrl,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: policyTitle,
                item: canonical,
              },
            ],
          },
        ],
      },
    };
  }

  // 6.5) Checkout route (/checkout, /ar/checkout, /fr/checkout, /en/checkout)
  if (normalizedBase === '/checkout') {
    return {
      status: 200,
      lang,
      title: isFr
        ? `Finaliser la commande — Paiement à la livraison | ${SITE_BRAND_FR}`
        : isEn
          ? `Checkout — Cash on Delivery | ${SITE_BRAND_EN}`
          : `إتمام الطلب — الدفع عند الاستلام | ${SITE_BRAND_AR}`,
      description: isFr
        ? 'Finalisez votre commande Maison Harmane avec paiement à la livraison partout au Maroc.'
        : isEn
          ? 'Complete your Maison Harmane order with Cash on Delivery across Morocco.'
          : 'أكمل طلبك من دار حرمن مع الدفع نقداً عند الاستلام بعد فحص الطرد في جميع مدن المغرب.',
      canonical: `${cleanOrigin}${langPrefix}/checkout`,
      ogType: 'website',
      ogImage: `${cleanOrigin}${DEFAULT_OG_IMAGE}`,
      robots: 'noindex, nofollow',
    };
  }

  // 7) Real 404 Not Found
  return {
    status: 404,
    lang,
    title: isFr
      ? `404 — Page introuvable | ${SITE_BRAND_FR}`
      : isEn
        ? `404 — Page Not Found | ${SITE_BRAND_EN}`
        : `404 — الصفحة غير موجودة | ${SITE_BRAND_AR}`,
    description: isFr
      ? 'La page demandée est introuvable sur Maison Harmane. Découvrez notre collection complète d’Extraits de Parfum de luxe au Maroc.'
      : isEn
        ? 'The requested page could not be found on Maison Harmane. Explore our full luxury 30% Extrait de Parfum collection in Morocco.'
        : 'الصفحة التي تبحث عنها غير موجودة في متجر دار حرمن. تصفح مجموعتنا الكاملة من العطور الفاخرة بتركيز Extrait de Parfum في المغرب.',
    canonical: homeUrl,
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

const FRENCH_NOSCRIPT_BLOCK = `<noscript>
      <div style="max-width:760px;margin:2rem auto;padding:1.5rem;font-family:sans-serif;line-height:1.8;color:#f5efe2;background:#12100c;border:1px solid #d4af37;border-radius:12px;">
        <h1>Maison Harmane — Parfums de Luxe au Maroc (Extrait de Parfum 30%)</h1>
        <p>Maison de parfumerie indépendante au Maroc proposant 33 créations en concentration Extrait de Parfum (30%) : flacon 30ml disponible à 50 MAD (formats 50ml et 100ml bientôt disponibles) et pack de 4 parfums × 30ml à 200 MAD avec livraison offerte partout au Maroc et paiement à la livraison après vérification du colis.</p>
        <p>Livraison : 20 MAD à Casablanca / 40 MAD dans les autres villes sous 24 à 72h ouvrées (offerte dès 200 MAD). Échange 100% gratuit en cas d'erreur ou de dommage, et retour sous 7 jours (flacon scellé, frais de retour à la charge du client en cas de changement d'avis) conformément à la loi marocaine 31-08.</p>
        <p>Contact (Téléphone & WhatsApp) : +212 750 110 111 | contact@maisonharman.com | Casablanca, Maroc</p>
        <nav>
          <a href="/fr/collection/men-perfumes-morocco" style="color:#d4af37;margin-inline-end:12px;">Parfums Homme</a>
          <a href="/fr/collection/women-perfumes-morocco" style="color:#d4af37;margin-inline-end:12px;">Parfums Femme</a>
          <a href="/fr/collection/unisex-perfumes-morocco" style="color:#d4af37;margin-inline-end:12px;">Parfums Unisexe</a>
          <a href="/fr/journal" style="color:#d4af37;margin-inline-end:12px;">Journal</a>
          <a href="/fr/privacy-policy" style="color:#d4af37;margin-inline-end:12px;">Confidentialité</a>
          <a href="/fr/returns" style="color:#d4af37;margin-inline-end:12px;">Retours</a>
          <a href="/fr/shipping" style="color:#d4af37;margin-inline-end:12px;">Livraison</a>
          <a href="/fr/terms" style="color:#d4af37;">CGV</a>
        </nav>
      </div>
    </noscript>`;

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

  // Set <html lang="..." dir="..."> and og:locale for French and English pages
  if (meta.lang === 'fr') {
    html = html.replace(
      /<html\s+lang="ar"\s+dir="rtl"/i,
      '<html lang="fr" dir="ltr"'
    );
    html = html.replace(
      /<meta\s+property="og:locale"\s+content="ar_MA"\s*\/?>/i,
      '<meta property="og:locale" content="fr_MA" />'
    );
    html = html.replace(
      /<meta\s+property="og:locale:alternate"\s+content="fr_MA"\s*\/?>/i,
      '<meta property="og:locale:alternate" content="ar_MA" />'
    );
    html = html.replace(
      /<noscript\s+data-seo-body="true">[\s\S]*?<\/noscript>/i,
      FRENCH_NOSCRIPT_BLOCK.replace('<noscript>', '<noscript data-seo-body="true">')
    );
  } else if (meta.lang === 'en') {
    html = html.replace(
      /<html\s+lang="ar"\s+dir="rtl"/i,
      '<html lang="en" dir="ltr"'
    );
    html = html.replace(
      /<meta\s+property="og:locale"\s+content="ar_MA"\s*\/?>/i,
      '<meta property="og:locale" content="en_US" />'
    );
  }

  // Inject route-specific semantic HTML inside both <div id="root"> (for immediate crawler HTML reading, cleanly replaced by React createRoot) and <noscript data-seo-body="true">
  if (meta.semanticHtml) {
    html = html.replace(
      /<div\s+id="root">\s*<\/div>/i,
      `<div id="root">${meta.semanticHtml}</div>`
    );
    html = html.replace(
      /<noscript\s+data-seo-body="true">[\s\S]*?<\/noscript>/i,
      `<noscript data-seo-body="true">\n      ${meta.semanticHtml}\n    </noscript>`
    );
  }

  // Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  // Strip any existing hreflang alternates before injecting route-accurate ones
  html = html.replace(
    /\s*<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>/gi,
    ''
  );

  // Replace canonical + inject bidirectional hreflang links on indexable 200 pages
  const hreflangTags = meta.alternates
    ? `\n    <link rel="alternate" hreflang="ar-MA" href="${escapeHtmlAttr(meta.alternates.arUrl)}" />\n    <link rel="alternate" hreflang="fr-MA" href="${escapeHtmlAttr(meta.alternates.frUrl)}" />\n    <link rel="alternate" hreflang="en" href="${escapeHtmlAttr(meta.alternates.enUrl)}" />\n    <link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(meta.alternates.arUrl)}" />`
    : '';
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeCanonical}" />${hreflangTags}`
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

  // Keep Arabic homepage-only FAQPage JSON-LD strictly on Arabic homepage "/"
  // (Subpages get their own schema, and /fr gets its dedicated French FAQPage in meta.jsonLd)
  const isArabicHomepage =
    meta.status === 200 &&
    meta.lang === 'ar' &&
    /^https?:\/\/[^/]+\/?$/i.test(meta.canonical);
  if (!isArabicHomepage) {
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
 * Covers 100% of bilingual AR + FR URLs: home (/fr), legal policies, collections, 33 perfumes, and all published journal articles.
 */
export function getStaticPrerenderRoutes(): string[] {
  const baseRoutes = [
    '/journal',
    ...Object.values(POLICY_ROUTE_PATHS),
    ...ALL_SEO_LANDINGS.map((c) => `/collection/${c.slug}`),
    ...PERFUMES.map((p) => getPerfumePath(p)),
    ...BUILTIN_SEO_ARTICLES.filter((a) => a.published).map((a) => `/journal/${a.slug}`),
  ];
  return [
    ...baseRoutes,
    '/ar',
    ...baseRoutes.map((route) => `/ar${route}`),
    '/fr',
    ...baseRoutes.map((route) => `/fr${route}`),
  ];
}
