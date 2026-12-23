import {
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  PERFUMES,
  STORE_CONFIG,
  getDisplaySku,
  getPerfumeDisplayName,
  getPerfumePath,
  getPerfumeSizePrice,
} from '../data/products';
import {
  getDefaultAvailableSize,
  isBottleSizeAvailable,
} from './sizeAvailability';
import { POLICY_ROUTE_PATHS, withLangPrefix } from './urlRouting';
import {
  getMatchingPerfumesForCollection,
  type SeoCollectionLanding,
} from '../data/seoCollections';
import { POLICIES } from '../data/translations';
import type {
  CustomerReviewRecord,
  Language,
  Perfume,
  PolicyKey,
  SeoArticleRecord,
} from '../types/store';

function setMetaTag(
  attr: 'name' | 'property',
  key: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function isOfficialProductionHost(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname.toLowerCase();
  return host === 'www.maisonharman.com' || host === 'maisonharman.com';
}

function setHreflangLinks(
  arUrl: string | null,
  frUrl: string | null,
  enUrl?: string | null
): void {
  if (typeof document === 'undefined') return;
  const existing = document.head.querySelectorAll<HTMLLinkElement>(
    'link[rel="alternate"][hreflang]'
  );
  existing.forEach((node) => node.remove());
  if (!arUrl || !frUrl) return;

  const entries: Array<[string, string]> = [
    ['ar-MA', arUrl],
    ['fr-MA', frUrl],
    ...(enUrl ? ([['en', enUrl]] as Array<[string, string]>) : []),
    ['x-default', arUrl],
  ];
  for (const [hreflang, href] of entries) {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    link.setAttribute('href', href);
    document.head.appendChild(link);
  }
}

function setDynamicJsonLd(payload: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const scriptId = 'mh-dynamic-seo-jsonld';
  const legacyId = 'mh-dynamic-product-jsonld';
  const ssrId = 'mh-route-ssr-ld';
  const legacyEl = document.getElementById(legacyId);
  if (legacyEl) legacyEl.remove();
  // Remove pre-rendered/SSR route JSON-LD before replacing with hydrated client JSON-LD
  // so Google never sees duplicate Product/Article/BreadcrumbList scripts on the same page
  const ssrEl = document.getElementById(ssrId);
  if (ssrEl) ssrEl.remove();

  const existing = document.getElementById(scriptId);
  if (!payload) {
    if (existing) existing.remove();
    return;
  }
  let script = existing as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

let cachedHomeFaqJson: string | null = null;

function syncHomeFaqVisibility(isHomepage: boolean): void {
  if (typeof document === 'undefined') return;
  const faqId = 'mh-home-faq-ld';
  const existing = document.getElementById(faqId) as HTMLScriptElement | null;
  if (existing && existing.textContent && !cachedHomeFaqJson) {
    cachedHomeFaqJson = existing.textContent;
  }
  if (!isHomepage) {
    if (existing) existing.remove();
    return;
  }
  if (!existing && cachedHomeFaqJson) {
    const script = document.createElement('script');
    script.id = faqId;
    script.type = 'application/ld+json';
    script.textContent = cachedHomeFaqJson;
    document.head.appendChild(script);
  }
}

function getCategoryLabel(category: Perfume['category'], lang: Language): string {
  if (category === 'men') {
    return lang === 'ar'
      ? 'عطور رجالية'
      : lang === 'fr'
        ? 'Parfums Homme'
        : 'Men Perfumes';
  }
  if (category === 'women') {
    return lang === 'ar'
      ? 'عطور نسائية'
      : lang === 'fr'
        ? 'Parfums Femme'
        : 'Women Perfumes';
  }
  return lang === 'ar'
    ? 'عطور للجنسين'
    : lang === 'fr'
      ? 'Parfums Unisexe'
      : 'Unisex Perfumes';
}

function resolveCanonicalImage(origin: string, url?: string, fallback?: string): string {
  if (url && url.trim()) {
    const clean = url.trim();
    if (/^https?:\/\//i.test(clean)) return clean;
    if (clean.startsWith('/')) return `${origin}${clean}`;
  }
  return fallback || `${origin}/og-cover.jpg`;
}

function buildShippingDetails(freeShipping: boolean): Record<string, unknown>[] {
  if (freeShipping) {
    return [
      {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: 0,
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

  return [
    {
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: STORE_CONFIG.discoveryBox.casablancaShippingFee,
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
        value: STORE_CONFIG.discoveryBox.shippingFee,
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

const MERCHANT_RETURN_POLICY: Record<string, unknown> = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: 'MA',
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 7,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/ReturnShippingFees',
  customerRemorseReturnFees: 'https://schema.org/ReturnShippingFees',
  itemDefectReturnFees: 'https://schema.org/FreeReturn',
};

const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

export function syncDynamicSeo(params: {
  perfume: Perfume | null;
  article?: SeoArticleRecord | null;
  collection?: SeoCollectionLanding | null;
  policyPage?: PolicyKey | null;
  isJournalIndexPage?: boolean;
  isCheckoutOpen?: boolean;
  isThankYouPage?: boolean;
  isNotFoundPage?: boolean;
  lang: Language;
  approvedReviews: CustomerReviewRecord[];
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const {
    perfume,
    article,
    collection,
    policyPage,
    isJournalIndexPage,
    isCheckoutOpen,
    isThankYouPage,
    isNotFoundPage,
    lang,
    approvedReviews,
  } = params;
  const canonicalOrigin = STORE_CONFIG.website.replace(/\/+$/, '');
  const runtimeOrigin = window.location.origin;
  const ogCoverUrl = `${canonicalOrigin}/og-cover.jpg`;
  const effectiveRobots = isOfficialProductionHost() ? DEFAULT_ROBOTS : 'noindex, nofollow';
  const isHomepageRoute =
    !isThankYouPage &&
    !isCheckoutOpen &&
    !isNotFoundPage &&
    !isJournalIndexPage &&
    !policyPage &&
    !article &&
    !collection &&
    !perfume;
  syncHomeFaqVisibility(isHomepageRoute && lang !== 'fr');
  setMetaTag(
    'property',
    'og:locale',
    lang === 'fr' ? 'fr_MA' : lang === 'en' ? 'en_US' : 'ar_MA'
  );
  const homeCanonicalUrl = `${canonicalOrigin}${withLangPrefix('/', lang)}`;

  // 0) Order Thank You View, Checkout, or 404 Page — strictly noindex, nofollow
  if (isThankYouPage || isNotFoundPage || isCheckoutOpen) {
    document.title = isNotFoundPage
      ? lang === 'ar'
        ? 'الصفحة غير موجودة (404) | Maison Harmane — دار حرمن'
        : lang === 'fr'
          ? 'Page introuvable (404) | Maison Harmane'
          : 'Page Not Found (404) | Maison Harmane'
      : isCheckoutOpen
        ? lang === 'ar'
          ? 'إتمام الطلب — الدفع عند الاستلام | دار حرمن'
          : lang === 'fr'
            ? 'Finaliser la commande — Paiement à la livraison | Maison Harmane'
            : 'Checkout — Cash on Delivery | Maison Harmane'
        : lang === 'ar'
          ? 'تأكيد الطلب | Maison Harmane — دار حرمن'
          : lang === 'fr'
            ? 'Confirmation de commande | Maison Harmane'
            : 'Order Confirmation | Maison Harmane';
    setMetaTag('name', 'robots', 'noindex, nofollow');
    setHreflangLinks(null, null, null);
    setDynamicJsonLd(null);
    return;
  }

  // Restore indexable robots meta strictly on official production domain (noindex on staging/backup)
  setMetaTag('name', 'robots', effectiveRobots);

  // 0.25) Journal Index Hub (/journal, /ar/journal, /fr/journal, /en/journal)
  if (isJournalIndexPage) {
    const arUrl = `${canonicalOrigin}/ar/journal`;
    const frUrl = `${canonicalOrigin}/fr/journal`;
    const enUrl = `${canonicalOrigin}/en/journal`;
    const journalCanonical = lang === 'ar' ? arUrl : lang === 'fr' ? frUrl : enUrl;
    const title =
      lang === 'ar'
        ? 'مجلة دار حرمن — أدلة ومراجعات العطور في المغرب | Maison Harmane'
        : lang === 'fr'
          ? 'Journal Maison Harmane — Guides & Avis Parfums au Maroc'
          : 'Maison Harmane Journal — Perfume Guides & Reviews in Morocco';
    const description =
      lang === 'ar'
        ? 'تصفح أدلة ومقالات دار حرمن حول عطور Extrait de Parfum في المغرب، نصائح الثبات والتوصيل لجميع المدن.'
        : lang === 'fr'
          ? 'Découvrez nos guides sur les Extraits de Parfum au Maroc, conseils de tenue et livraison par ville.'
          : 'Explore Maison Harmane fragrance guides, longevity tips, and delivery guides across Morocco.';
    document.title = title;
    setCanonicalLink(journalCanonical);
    setHreflangLinks(arUrl, frUrl, enUrl);
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:url', journalCanonical);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', ogCoverUrl);
    setDynamicJsonLd(null);
    return;
  }

  // 0.5) Dedicated Legal / Contact Policy Pages (/ar/privacy-policy, /fr/privacy-policy, /en/privacy-policy)
  if (policyPage) {
    const policy = POLICIES[policyPage];
    const policyBasePath = POLICY_ROUTE_PATHS[policyPage];
    const arUrl = `${canonicalOrigin}/ar${policyBasePath}`;
    const frUrl = `${canonicalOrigin}/fr${policyBasePath}`;
    const enUrl = `${canonicalOrigin}/en${policyBasePath}`;
    const policyCanonical = lang === 'ar' ? arUrl : lang === 'fr' ? frUrl : enUrl;
    const title =
      lang === 'ar'
        ? `${policy.title.ar} | دار حرمن — Maison Harmane`
        : `${policy.title[lang]} | Maison Harmane`;
    const firstParagraph = policy.paragraphs[lang]?.[0] || policy.paragraphs.ar[0] || '';
    const description =
      firstParagraph.slice(0, 158) ||
      `${policy.title[lang]} — Maison Harmane Morocco`;

    document.title = title;
    setCanonicalLink(policyCanonical);
    setHreflangLinks(arUrl, frUrl, enUrl);
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:url', policyCanonical);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', ogCoverUrl);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogCoverUrl);

    setDynamicJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': policyPage === 'contact' ? 'ContactPage' : 'WebPage',
          '@id': `${policyCanonical}#webpage`,
          url: policyCanonical,
          name: policy.title[lang],
          description,
          inLanguage: lang,
          isPartOf: {
            '@id': `${canonicalOrigin}/#website`,
          },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${policyCanonical}#breadcrumb`,
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: lang === 'ar' ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home',
              item: homeCanonicalUrl,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: policy.title[lang],
              item: policyCanonical,
            },
          ],
        },
      ],
    });
    return;
  }

  // 1) SEO Magazine Article View (/journal/:slug & /fr/journal/:slug) — BlogPosting + FAQPage + BreadcrumbList
  if (article) {
    const arUrl = `${canonicalOrigin}/journal/${article.slug}`;
    const frUrl = `${canonicalOrigin}/fr/journal/${article.slug}`;
    const articleCanonical = lang === 'fr' ? frUrl : arUrl;
    const title =
      article.seoTitle?.[lang]?.trim() ||
      `${article.title[lang]} | ${lang === 'ar' ? 'دار حرمن' : 'Maison Harmane'}`;
    const description =
      article.seoDescription?.[lang]?.trim() || article.excerpt[lang];
    const coverCanonical = resolveCanonicalImage(
      canonicalOrigin,
      article.coverImageUrl,
      ogCoverUrl
    );
    const coverRuntime = resolveCanonicalImage(
      runtimeOrigin,
      article.coverImageUrl,
      ogCoverUrl
    );

    document.title = title;
    setCanonicalLink(articleCanonical);
    setHreflangLinks(arUrl, frUrl);
    setMetaTag('name', 'description', description);
    if (article.keywords && article.keywords.length > 0) {
      setMetaTag('name', 'keywords', article.keywords.join(', '));
    }
    setMetaTag('property', 'og:type', 'article');
    setMetaTag('property', 'og:url', articleCanonical);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', coverRuntime);
    setMetaTag(
      'property',
      'og:image:alt',
      article.coverImageAlt?.[lang] || article.title[lang]
    );
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', coverRuntime);

    const articleBody = article.sections
      .map((s) => `${s.heading[lang]}\n${s.body[lang]}`)
      .join('\n\n');

    const graphNodes: Record<string, unknown>[] = [
      {
        '@type': 'BlogPosting',
        '@id': `${articleCanonical}#article`,
        headline: article.title[lang],
        description,
        articleBody,
        inLanguage: lang,
        keywords: article.keywords?.join(', '),
        image: {
          '@type': 'ImageObject',
          url: coverCanonical,
          caption: article.coverImageAlt?.[lang] || article.title[lang],
          encodingFormat: coverCanonical.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
        },
        author: {
          '@type': 'Organization',
          name: article.authorName || STORE_CONFIG.brandName,
          url: canonicalOrigin,
        },
        publisher: {
          '@type': 'Organization',
          name: STORE_CONFIG.brandName,
          logo: {
            '@type': 'ImageObject',
            url: `${canonicalOrigin}/pwa-512x512.png`,
          },
        },
        mainEntityOfPage: articleCanonical,
        datePublished: article.createdAt || new Date().toISOString().slice(0, 10),
        dateModified: article.updatedAt || article.createdAt || new Date().toISOString().slice(0, 10),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${articleCanonical}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: lang === 'ar' ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home',
            item: `${canonicalOrigin}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: lang === 'ar' ? 'مجلة العطور' : lang === 'fr' ? 'Journal Olfactif' : 'Fragrance Journal',
            item: `${canonicalOrigin}/#fragranceGuidesSection`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.title[lang],
            item: articleCanonical,
          },
        ],
      },
    ];

    if (article.faq && article.faq.length > 0) {
      graphNodes.push({
        '@type': 'FAQPage',
        '@id': `${articleCanonical}#faq`,
        mainEntity: article.faq.map((f) => ({
          '@type': 'Question',
          name: f.question[lang],
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer[lang],
          },
        })),
      });
    }

    setDynamicJsonLd({
      '@context': 'https://schema.org',
      '@graph': graphNodes,
    });
    return;
  }

  // 1.5) High-Intent SEO Collection Landing Page (/ar/collection/:slug, /fr/collection/:slug, /collection/:slug)
  if (!perfume && collection) {
    const arUrl = `${canonicalOrigin}/ar/collection/${collection.slug}`;
    const frUrl = `${canonicalOrigin}/fr/collection/${collection.slug}`;
    const enUrl = `${canonicalOrigin}/collection/${collection.slug}`;
    const collectionCanonical = lang === 'ar' ? arUrl : lang === 'fr' ? frUrl : enUrl;
    const title = collection.seoTitle[lang] || collection.seoTitle.ar;
    const description = collection.seoDescription[lang] || collection.seoDescription.ar;

    document.title = title;
    setCanonicalLink(collectionCanonical);
    setHreflangLinks(arUrl, frUrl, enUrl);
    setMetaTag('name', 'description', description);
    if (collection.keywords.length > 0) {
      setMetaTag('name', 'keywords', collection.keywords.join(', '));
    }
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:url', collectionCanonical);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', ogCoverUrl);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogCoverUrl);

    const matchingPerfumes = getMatchingPerfumesForCollection(
      collection,
      PERFUMES
    );

    setDynamicJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${collectionCanonical}#collection`,
          name: collection.h1[lang] || collection.h1.ar,
          description,
          url: collectionCanonical,
          inLanguage: lang,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: matchingPerfumes.length,
            itemListElement: matchingPerfumes.map((item, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: `${canonicalOrigin}${withLangPrefix(getPerfumePath(item), lang)}`,
              name: `${item.name} — Extrait de Parfum`,
            })),
          },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${collectionCanonical}#breadcrumb`,
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: lang === 'ar' ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home',
              item: homeCanonicalUrl,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: collection.h1[lang] || collection.h1.ar,
              item: collectionCanonical,
            },
          ],
        },
      ],
    });
    return;
  }

  // 2) Homepage / Catalog Overview (/ar, /fr, /)
  if (!perfume) {
    const arUrl = `${canonicalOrigin}/ar`;
    const frUrl = `${canonicalOrigin}/fr`;
    const enUrl = `${canonicalOrigin}/`;
    const homeCanonical = lang === 'ar' ? arUrl : lang === 'fr' ? frUrl : enUrl;
    const title =
      lang === 'ar'
        ? 'دار حرمن — عطور فاخرة في المغرب ابتداءً من 50 درهم | Maison Harmane'
        : lang === 'fr'
          ? 'Maison Harmane — Parfums de Luxe au Maroc dès 50 MAD | Paiement à la livraison'
          : 'Maison Harmane — Luxury Perfumes in Morocco from 50 MAD | Cash on Delivery';
    const description =
      lang === 'ar'
        ? `تسوّق عطور فاخرة في المغرب من دار حرمن (${PERFUMES.length} تركيبة Extrait de Parfum) ابتداءً من 50 درهم. باقة 4 عطور بـ 200 درهم مع توصيل مجاني والدفع عند الاستلام.`
        : lang === 'fr'
          ? `Découvrez ${PERFUMES.length} Extraits de Parfum Maison Harmane au Maroc dès 50 MAD. Pack 4 parfums à 200 MAD livraison offerte et paiement à la livraison.`
          : `Shop ${PERFUMES.length} Extrait de Parfum (30%) fragrances in Morocco from 50 MAD. 4-bottle pack 200 MAD free delivery & Cash on Delivery nationwide.`;

    document.title = title;
    setCanonicalLink(homeCanonical);
    setHreflangLinks(arUrl, frUrl, enUrl);
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:url', homeCanonical);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', ogCoverUrl);
    setMetaTag('property', 'og:image:width', '1200');
    setMetaTag('property', 'og:image:height', '630');
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogCoverUrl);

    const itemListSchema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      '@id': `${canonicalOrigin}/#catalog`,
      name:
        lang === 'ar'
          ? `تشكيلة عطور دار حرمن — ${PERFUMES.length} عطراً بتركيز Extrait de Parfum`
          : lang === 'fr'
            ? `Collection Maison Harmane — ${PERFUMES.length} Extraits de Parfum`
            : `Maison Harmane Collection — ${PERFUMES.length} Extrait de Parfum Fragrances`,
      numberOfItems: PERFUMES.length,
      itemListElement: PERFUMES.map((item, idx) => {
        const itemUrl = `${canonicalOrigin}${getPerfumePath(item)}`;
        const fallbackImg =
          item.defaultBottle === 'beige'
            ? `${canonicalOrigin}${OFFICIAL_BOTTLE_BEIGE_CUTOUT}`
            : `${canonicalOrigin}${OFFICIAL_BOTTLE_BLACK_CUTOUT}`;
        const itemCustomImg =
          item.customImageUrlDark || item.customImageUrl || item.customImageUrlLight;
        const itemImg = resolveCanonicalImage(canonicalOrigin, itemCustomImg, fallbackImg);
        const itemDefaultSize = getDefaultAvailableSize(item);
        return {
          '@type': 'ListItem',
          position: idx + 1,
          url: itemUrl,
          item: {
            '@type': 'Product',
            name: `${item.name} — Extrait de Parfum`,
            sku: getDisplaySku(item),
            url: itemUrl,
            image: itemImg,
            brand: {
              '@type': 'Brand',
              name: STORE_CONFIG.brandName,
            },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'MAD',
              price: getPerfumeSizePrice(item, itemDefaultSize),
              availability:
                item.inStock === false
                  ? 'https://schema.org/OutOfStock'
                  : 'https://schema.org/InStock',
              url: itemUrl,
            },
          },
        };
      }),
    };

    setDynamicJsonLd(itemListSchema);
    return;
  }

  // 3) Product Detail Page (/ar/perfume/:slug, /fr/perfume/:slug, /perfume/:slug)
  const displaySku = getDisplaySku(perfume);
  const perfumePath = getPerfumePath(perfume);
  const arUrl = `${canonicalOrigin}/ar${perfumePath}`;
  const frUrl = `${canonicalOrigin}/fr${perfumePath}`;
  const enUrl = `${canonicalOrigin}${perfumePath}`;
  const canonicalUrl = lang === 'ar' ? arUrl : lang === 'fr' ? frUrl : enUrl;
  const defaultCanonicalImg =
    perfume.defaultBottle === 'beige'
      ? `${canonicalOrigin}${OFFICIAL_BOTTLE_BEIGE_CUTOUT}`
      : `${canonicalOrigin}${OFFICIAL_BOTTLE_BLACK_CUTOUT}`;
  const defaultRuntimeImg =
    perfume.defaultBottle === 'beige'
      ? `${runtimeOrigin}${OFFICIAL_BOTTLE_BEIGE_CUTOUT}`
      : `${runtimeOrigin}${OFFICIAL_BOTTLE_BLACK_CUTOUT}`;

  const perfumeCustomImg =
    perfume.customImageUrlDark ||
    perfume.customImageUrl ||
    perfume.customImageUrlLight;
  const bottleImgCanonical = resolveCanonicalImage(
    canonicalOrigin,
    perfumeCustomImg,
    defaultCanonicalImg
  );
  const bottleImgRuntime = resolveCanonicalImage(
    runtimeOrigin,
    perfumeCustomImg,
    defaultRuntimeImg
  );

  const defaultSize = getDefaultAvailableSize(perfume);
  const pDefault = getPerfumeSizePrice(perfume, defaultSize);

  const displayName = getPerfumeDisplayName(perfume, lang);
  const title =
    perfume.seoTitle?.[lang]?.trim() ||
    (lang === 'ar'
      ? `${displayName} (${perfume.name}) — Extrait de Parfum ${defaultSize} بـ ${pDefault} درهم | دار حرمن`
      : lang === 'fr'
        ? `${displayName} — Extrait de Parfum ${defaultSize} (${pDefault} MAD) | Maison Harmane`
        : `${displayName} — Extrait de Parfum ${defaultSize} (${pDefault} MAD) | Maison Harmane`);

  const description =
    perfume.seoDescription?.[lang]?.trim() ||
    (lang === 'ar'
      ? `عطر ${displayName} بتركيز 30% Extrait de Parfum من دار حرمن المغرب. النوتات: ${perfume.top.ar}. متوفر بحجم ${defaultSize} (${pDefault} درهم) وباقة 4 عطور بـ 200 درهم مع توصيل مجاني والدفع عند الاستلام.`
      : lang === 'fr'
        ? `${displayName} (${displaySku}) Extrait de Parfum 30% par Maison Harmane Maroc. Notes : ${perfume.top.fr}. Format ${defaultSize} (${pDefault} MAD) et Pack 4 parfums à 200 MAD livraison offerte. Paiement à la livraison.`
        : `${displayName} (${displaySku}) 30% Extrait de Parfum by Maison Harmane Morocco. Notes: ${perfume.top.en}. ${defaultSize} (${pDefault} MAD) & 4-Bottle Pack (200 MAD free shipping). Cash on Delivery across Morocco.`);

  const imageAltText =
    perfume.imageAlt?.[lang]?.trim() ||
    `${displayName} Extrait de Parfum — Maison Harmane Morocco`;

  document.title = title;
  setCanonicalLink(canonicalUrl);
  setHreflangLinks(arUrl, frUrl, enUrl);
  setMetaTag('name', 'description', description);
  if (perfume.seoKeywords && perfume.seoKeywords.length > 0) {
    setMetaTag('name', 'keywords', perfume.seoKeywords.join(', '));
  }
  setMetaTag('property', 'og:type', 'product');
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:image', bottleImgRuntime);
  setMetaTag('property', 'og:image:alt', imageAltText);
  setMetaTag('property', 'og:image:width', '900');
  setMetaTag('property', 'og:image:height', '1100');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', bottleImgRuntime);
  setMetaTag('name', 'twitter:image:alt', imageAltText);

  const matchingReviews = approvedReviews.filter(
    (r) =>
      r.approved &&
      r.perfumeName.trim().toLowerCase() === perfume.name.trim().toLowerCase()
  );

  const sizeOffers = (['30ml', '50ml', '100ml'] as const).map((size) => {
    const sizeAvailable = perfume.inStock !== false && isBottleSizeAvailable(size, perfume);
    return {
      '@type': 'Offer',
      name: `${perfume.name} ${size} Extrait de Parfum`,
      sku: `${displaySku}-${size.toUpperCase()}`,
      url: canonicalUrl,
      priceCurrency: 'MAD',
      price: getPerfumeSizePrice(perfume, size),
      priceValidUntil: '2027-12-31',
      availability: sizeAvailable
        ? 'https://schema.org/InStock'
        : 'https://schema.org/PreOrder',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: STORE_CONFIG.brandName,
        url: canonicalOrigin,
      },
      ...(sizeAvailable
        ? {
            shippingDetails: buildShippingDetails(false),
            hasMerchantReturnPolicy: MERCHANT_RETURN_POLICY,
          }
        : {}),
    };
  });

  const primaryImageObject: Record<string, unknown> = {
    '@type': 'ImageObject',
    contentUrl: bottleImgCanonical,
    url: bottleImgCanonical,
    name: perfume.imageTitle?.[lang] || `${perfume.name} Extrait de Parfum`,
    caption: perfume.imageCaption?.[lang] || imageAltText,
    description: imageAltText,
    encodingFormat: bottleImgCanonical.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
  };

  const productNode: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${canonicalUrl}#product`,
    name: `${perfume.name} — Extrait de Parfum`,
    sku: displaySku,
    category: getCategoryLabel(perfume.category, lang),
    image: [primaryImageObject, ogCoverUrl],
    description,
    url: canonicalUrl,
    brand: {
      '@type': 'Brand',
      name: STORE_CONFIG.brandName,
    },
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: 'Concentration',
        value: 'Extrait de Parfum (30%)',
      },
      {
        '@type': 'PropertyValue',
        name: 'Top Notes',
        value: perfume.top[lang],
      },
      {
        '@type': 'PropertyValue',
        name: 'Heart Notes',
        value: perfume.heart[lang],
      },
      {
        '@type': 'PropertyValue',
        name: 'Base Notes',
        value: perfume.base[lang],
      },
    ],
    offers: {
      '@type': 'AggregateOffer',
      url: canonicalUrl,
      priceCurrency: 'MAD',
      lowPrice: Math.min(...sizeOffers.map((o) => o.price)),
      highPrice: Math.max(...sizeOffers.map((o) => o.price)),
      offerCount: sizeOffers.length,
      availability: sizeOffers.some(
        (o) => o.availability === 'https://schema.org/InStock'
      )
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      offers: sizeOffers,
    },
  };

  if (matchingReviews.length > 0) {
    const avg =
      matchingReviews.reduce((sum, r) => sum + r.rating, 0) /
      matchingReviews.length;
    productNode.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(avg.toFixed(1)),
      reviewCount: matchingReviews.length,
      bestRating: 5,
      worstRating: 1,
    };
    productNode.review = matchingReviews.slice(0, 10).map((rev) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: rev.authorName,
      },
      datePublished: rev.createdAt || new Date().toISOString().slice(0, 10),
      reviewBody: rev.comment,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: rev.rating,
        bestRating: 5,
        worstRating: 1,
      },
    }));
  }

  const homeLabel =
    lang === 'ar' ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home';
  const categoryLabel = getCategoryLabel(perfume.category, lang);
  const categoryCollectionSlug =
    perfume.category === 'men'
      ? 'men-perfumes-morocco'
      : perfume.category === 'women'
        ? 'women-perfumes-morocco'
        : 'unisex-perfumes-morocco';

  const breadcrumbNode: Record<string, unknown> = {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: homeLabel,
        item: homeCanonicalUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: categoryLabel,
        item: `${canonicalOrigin}${withLangPrefix(`/collection/${categoryCollectionSlug}`, lang)}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: perfume.name,
        item: canonicalUrl,
      },
    ],
  };

  setDynamicJsonLd({
    '@context': 'https://schema.org',
    '@graph': [productNode, breadcrumbNode],
  });
}
