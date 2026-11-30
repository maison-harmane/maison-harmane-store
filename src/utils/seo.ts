import {
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  PERFUMES,
  STORE_CONFIG,
  getDisplaySku,
  getPerfumePath,
} from '../data/products';
import type {
  CustomerReviewRecord,
  Language,
  Perfume,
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

function setDynamicJsonLd(payload: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const scriptId = 'mh-dynamic-seo-jsonld';
  const legacyId = 'mh-dynamic-product-jsonld';
  const legacyEl = document.getElementById(legacyId);
  if (legacyEl) legacyEl.remove();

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
  merchantReturnDays: 2,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/FreeReturn',
};

export function syncDynamicSeo(params: {
  perfume: Perfume | null;
  lang: Language;
  approvedReviews: CustomerReviewRecord[];
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const { perfume, lang, approvedReviews } = params;
  const canonicalOrigin = STORE_CONFIG.website.replace(/\/+$/, '');
  const runtimeOrigin = window.location.origin;
  const ogCoverUrl = `${canonicalOrigin}/og-cover.jpg`;

  if (!perfume) {
    const homeCanonical = `${canonicalOrigin}/`;
    const title =
      lang === 'ar'
        ? 'Maison Harmane | ميزون حرمن — Extrait de Parfum'
        : lang === 'fr'
          ? 'Maison Harmane — Extrait de Parfum au Maroc'
          : 'Maison Harmane — Moroccan Extrait de Parfum';
    const description =
      lang === 'ar'
        ? 'تسوّق 33 عطراً فاخراً بتركيز Extrait de Parfum من ميزون حرمن المغرب. أسعار موحّدة من 50 درهم، باقات 4 عطور وتوصيل لجميع مدن المغرب مع حق فحص الطرد والدفع عند الاستلام.'
        : lang === 'fr'
          ? 'Découvrez 33 Extraits de Parfum Maison Harmane au Maroc dès 50 MAD. Packs 4 parfums, coffret découverte 10×5ml et paiement à la livraison.'
          : 'Explore 33 Maison Harmane Extrait de Parfum fragrances in Morocco from 50 MAD. 4-bottle packs, 10×5ml discovery box, and Cash on Delivery.';

    document.title = title;
    setCanonicalLink(homeCanonical);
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
          ? 'تشكيلة عطور ميزون حرمن — 33 عطراً بتركيز Extrait de Parfum'
          : lang === 'fr'
            ? 'Collection Maison Harmane — 33 Extraits de Parfum'
            : 'Maison Harmane Collection — 33 Extrait de Parfum Fragrances',
      numberOfItems: PERFUMES.length,
      itemListElement: PERFUMES.map((item, idx) => {
        const itemUrl = `${canonicalOrigin}${getPerfumePath(item)}`;
        const itemImg =
          item.defaultBottle === 'beige'
            ? `${canonicalOrigin}${OFFICIAL_BOTTLE_BEIGE_CUTOUT}`
            : `${canonicalOrigin}${OFFICIAL_BOTTLE_BLACK_CUTOUT}`;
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
              '@type': 'AggregateOffer',
              priceCurrency: 'MAD',
              lowPrice: STORE_CONFIG.prices['30ml'],
              highPrice: STORE_CONFIG.prices['100ml'],
              offerCount: 3,
              availability: 'https://schema.org/InStock',
            },
          },
        };
      }),
    };

    setDynamicJsonLd(itemListSchema);
    return;
  }

  const displaySku = getDisplaySku(perfume);
  const perfumePath = getPerfumePath(perfume);
  const canonicalUrl = `${canonicalOrigin}${perfumePath}`;
  const bottleImgCanonical =
    perfume.defaultBottle === 'beige'
      ? `${canonicalOrigin}${OFFICIAL_BOTTLE_BEIGE_CUTOUT}`
      : `${canonicalOrigin}${OFFICIAL_BOTTLE_BLACK_CUTOUT}`;
  const bottleImgRuntime =
    perfume.defaultBottle === 'beige'
      ? `${runtimeOrigin}${OFFICIAL_BOTTLE_BEIGE_CUTOUT}`
      : `${runtimeOrigin}${OFFICIAL_BOTTLE_BLACK_CUTOUT}`;

  const title =
    lang === 'ar'
      ? `${perfume.name} — Extrait de Parfum | ميزون حرمن`
      : `${perfume.name} — Extrait de Parfum | Maison Harmane`;

  const description =
    lang === 'ar'
      ? `عطر ${perfume.name} (${displaySku}) بتركيز Extrait de Parfum من ميزون حرمن المغرب. الافتتاحية: ${perfume.top.ar}. متوفر بحجم 30ml (50 د.م) و50ml (80 د.م) و100ml (120 د.م) مع فحص الطرد والدفع عند الاستلام.`
      : lang === 'fr'
        ? `${perfume.name} (${displaySku}) Extrait de Parfum par Maison Harmane Maroc. Notes : ${perfume.top.fr}. 30ml (50 MAD), 50ml (80 MAD), 100ml (120 MAD). Paiement à la livraison.`
        : `${perfume.name} (${displaySku}) Extrait de Parfum by Maison Harmane Morocco. Notes: ${perfume.top.en}. 30ml (50 MAD), 50ml (80 MAD), 100ml (120 MAD). Cash on Delivery across Morocco.`;

  document.title = title;
  setCanonicalLink(canonicalUrl);
  setMetaTag('name', 'description', description);
  setMetaTag('property', 'og:type', 'product');
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:image', bottleImgRuntime);
  setMetaTag('property', 'og:image:width', '900');
  setMetaTag('property', 'og:image:height', '1100');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', bottleImgRuntime);

  const matchingReviews = approvedReviews.filter(
    (r) =>
      r.approved &&
      r.perfumeName.trim().toLowerCase() === perfume.name.trim().toLowerCase()
  );

  const sizeOffers = (['30ml', '50ml', '100ml'] as const).map((size) => ({
    '@type': 'Offer',
    name: `${perfume.name} ${size} Extrait de Parfum`,
    sku: `${displaySku}-${size.toUpperCase()}`,
    url: canonicalUrl,
    priceCurrency: 'MAD',
    price: STORE_CONFIG.prices[size],
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    seller: {
      '@type': 'Organization',
      name: STORE_CONFIG.brandName,
      url: canonicalOrigin,
    },
    shippingDetails: buildShippingDetails(false),
    hasMerchantReturnPolicy: MERCHANT_RETURN_POLICY,
  }));

  const productNode: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${canonicalUrl}#product`,
    name: `${perfume.name} — Extrait de Parfum`,
    sku: displaySku,
    category: getCategoryLabel(perfume.category, lang),
    image: [bottleImgCanonical, ogCoverUrl],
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
      lowPrice: STORE_CONFIG.prices['30ml'],
      highPrice: STORE_CONFIG.prices['100ml'],
      offerCount: sizeOffers.length,
      availability: 'https://schema.org/InStock',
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
  }

  const homeLabel =
    lang === 'ar' ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home';
  const categoryLabel = getCategoryLabel(perfume.category, lang);

  const breadcrumbNode: Record<string, unknown> = {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: homeLabel,
        item: `${canonicalOrigin}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: categoryLabel,
        item: `${canonicalOrigin}/#catalogSection`,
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
