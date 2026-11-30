import {
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  STORE_CONFIG,
  getDisplaySku,
} from '../data/products';
import type { CustomerReviewRecord, Language, Perfume } from '../types/store';

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function setDynamicProductJsonLd(payload: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const scriptId = 'mh-dynamic-product-jsonld';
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

export function syncDynamicSeo(params: {
  perfume: Perfume | null;
  lang: Language;
  approvedReviews: CustomerReviewRecord[];
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const { perfume, lang, approvedReviews } = params;
  const origin = window.location.origin;
  const baseUrl = `${origin}${window.location.pathname}`;

  if (!perfume) {
    const title =
      lang === 'ar'
        ? 'Maison Harmane | ميزون حرمن — Extrait de Parfum'
        : lang === 'fr'
          ? 'Maison Harmane — Extrait de Parfum au Maroc'
          : 'Maison Harmane — Moroccan Extrait de Parfum';
    const description =
      lang === 'ar'
        ? 'تسوّق 33 عطراً فاخراً بتركيز Extrait de Parfum من ميزون حرمن المغرب. أسعار موحّدة من 50 درهم، باقات 4 عطور وتوصيل لجميع مدن المغرب مع الدفع عند الاستلام.'
        : lang === 'fr'
          ? 'Découvrez 33 Extraits de Parfum Maison Harmane au Maroc dès 50 MAD. Packs 4 parfums, coffret découverte 10×5ml et paiement à la livraison.'
          : 'Explore 33 Maison Harmane Extrait de Parfum fragrances in Morocco from 50 MAD. 4-bottle packs, 10×5ml discovery box, and Cash on Delivery.';

    document.title = title;
    setCanonicalLink(baseUrl);
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:url', baseUrl);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', `${origin}/pwa-512x512.png`);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', `${origin}/pwa-512x512.png`);
    setDynamicProductJsonLd(null);
    return;
  }

  const displaySku = getDisplaySku(perfume);
  const productUrl = `${baseUrl}#product/${encodeURIComponent(perfume.sku)}`;
  const bottleImg =
    perfume.defaultBottle === 'beige'
      ? `${origin}${OFFICIAL_BOTTLE_BEIGE_CUTOUT}`
      : `${origin}${OFFICIAL_BOTTLE_BLACK_CUTOUT}`;

  const title =
    lang === 'ar'
      ? `${perfume.name} — Extrait de Parfum | ميزون حرمن`
      : `${perfume.name} — Extrait de Parfum | Maison Harmane`;

  const description =
    lang === 'ar'
      ? `عطر ${perfume.name} (${displaySku}) بتركيز Extrait de Parfum من ميزون حرمن. الافتتاحية: ${perfume.top.ar}. متوفر بحجم 30ml (50 د.م) و50ml (80 د.م) و100ml (120 د.م) مع الدفع عند الاستلام.`
      : lang === 'fr'
        ? `${perfume.name} (${displaySku}) Extrait de Parfum par Maison Harmane. Notes : ${perfume.top.fr}. 30ml (50 MAD), 50ml (80 MAD), 100ml (120 MAD). Paiement à la livraison.`
        : `${perfume.name} (${displaySku}) Extrait de Parfum by Maison Harmane. Notes: ${perfume.top.en}. 30ml (50 MAD), 50ml (80 MAD), 100ml (120 MAD). Cash on Delivery across Morocco.`;

  document.title = title;
  setCanonicalLink(productUrl);
  setMetaTag('name', 'description', description);
  setMetaTag('property', 'og:type', 'product');
  setMetaTag('property', 'og:url', productUrl);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:image', bottleImg);
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', bottleImg);

  const matchingReviews = approvedReviews.filter(
    (r) =>
      r.approved &&
      r.perfumeName.trim().toLowerCase() === perfume.name.trim().toLowerCase()
  );

  const productSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${perfume.name} — Extrait de Parfum`,
    sku: displaySku,
    image: [bottleImg],
    description,
    brand: {
      '@type': 'Brand',
      name: STORE_CONFIG.brandName,
    },
    offers: {
      '@type': 'AggregateOffer',
      url: productUrl,
      priceCurrency: 'MAD',
      lowPrice: STORE_CONFIG.prices['30ml'],
      highPrice: STORE_CONFIG.prices['100ml'],
      offerCount: 3,
      availability: 'https://schema.org/InStock',
    },
  };

  if (matchingReviews.length > 0) {
    const avg =
      matchingReviews.reduce((sum, r) => sum + r.rating, 0) / matchingReviews.length;
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(avg.toFixed(1)),
      reviewCount: matchingReviews.length,
      bestRating: 5,
      worstRating: 1,
    };
  }

  setDynamicProductJsonLd(productSchema);
}
