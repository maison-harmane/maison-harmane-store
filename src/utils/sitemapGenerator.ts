import {
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  PERFUMES,
  getPerfumeDisplayName,
  getPerfumePath,
} from '../data/products.ts';
import { BUILTIN_SEO_ARTICLES } from '../data/seoArticles.ts';
import { ALL_SEO_LANDINGS } from '../data/seoCollections.ts';
import { POLICY_ROUTE_PATHS } from './urlRouting.ts';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsolute(origin: string, pathOrUrl?: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (!pathOrUrl) return `${cleanOrigin}/og-cover.jpg`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${cleanOrigin}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;
}

interface SitemapEntrySpec {
  basePath: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  imageLoc?: string;
  imageTitleAr?: string;
  imageTitleFr?: string;
}

/**
 * Generates a fresh, comprehensive trilingual (ar-MA + fr-MA + en) sitemap.xml
 * with Google Image Sitemap extensions (<image:image>) on https://www.maisonharman.com.
 */
export function generateSitemapXml(origin = 'https://www.maisonharman.com'): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const lastmod = new Date().toISOString().slice(0, 10);

  const specs: SitemapEntrySpec[] = [
    {
      basePath: '/',
      changefreq: 'daily',
      priority: '1.0',
      imageLoc: `${cleanOrigin}/og-cover.jpg`,
      imageTitleAr: 'دار حرمن — عطور فاخرة بتركيز Extrait de Parfum في المغرب',
      imageTitleFr: 'Maison Harmane — Extraits de Parfum de Luxe au Maroc',
    },
    {
      basePath: '/journal',
      changefreq: 'weekly',
      priority: '0.85',
      imageLoc: `${cleanOrigin}/og-cover.jpg`,
      imageTitleAr: 'مجلة دار حرمن — أدلة ومراجعات العطور في المغرب',
      imageTitleFr: 'Journal Maison Harmane — Guides & Avis Parfums au Maroc',
    },
    ...ALL_SEO_LANDINGS.map<SitemapEntrySpec>((col) => ({
      basePath: `/collection/${col.slug}`,
      changefreq: 'weekly',
      priority: col.kind === 'city' ? '0.85' : '0.9',
      imageLoc: `${cleanOrigin}/og-cover.jpg`,
      imageTitleAr: col.h1.ar,
      imageTitleFr: col.h1.fr,
    })),
    ...PERFUMES.map<SitemapEntrySpec>((perfume) => {
      const fallbackImg =
        perfume.defaultBottle === 'beige'
          ? OFFICIAL_BOTTLE_BEIGE_CUTOUT
          : OFFICIAL_BOTTLE_BLACK_CUTOUT;
      const customImg =
        perfume.customImageUrlDark ||
        perfume.customImageUrl ||
        perfume.customImageUrlLight ||
        fallbackImg;
      return {
        basePath: getPerfumePath(perfume),
        changefreq: 'weekly',
        priority: '0.85',
        imageLoc: toAbsolute(cleanOrigin, customImg),
        imageTitleAr: `${getPerfumeDisplayName(perfume, 'ar')} — Extrait de Parfum | دار حرمن`,
        imageTitleFr: `${getPerfumeDisplayName(perfume, 'fr')} — Extrait de Parfum | Maison Harmane`,
      };
    }),
    ...BUILTIN_SEO_ARTICLES.filter((a) => a.published).map<SitemapEntrySpec>((article) => ({
      basePath: `/journal/${article.slug}`,
      changefreq: 'monthly',
      priority: '0.8',
      imageLoc: toAbsolute(cleanOrigin, article.coverImageUrl || '/og-cover.jpg'),
      imageTitleAr: article.title.ar,
      imageTitleFr: article.title.fr,
    })),
    ...Object.values(POLICY_ROUTE_PATHS).map<SitemapEntrySpec>((policyPath) => ({
      basePath: policyPath,
      changefreq: 'monthly',
      priority: '0.5',
    })),
  ];

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ];

  for (const spec of specs) {
    const enLoc = spec.basePath === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${spec.basePath}`;
    const arLoc = spec.basePath === '/' ? `${cleanOrigin}/ar` : `${cleanOrigin}/ar${spec.basePath}`;
    const frLoc = spec.basePath === '/' ? `${cleanOrigin}/fr` : `${cleanOrigin}/fr${spec.basePath}`;

    const alternates =
      `<xhtml:link rel="alternate" hreflang="ar-MA" href="${escapeXml(arLoc)}" />` +
      `<xhtml:link rel="alternate" hreflang="fr-MA" href="${escapeXml(frLoc)}" />` +
      `<xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enLoc)}" />` +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(arLoc)}" />`;

    const arImg = spec.imageLoc
      ? `<image:image><image:loc>${escapeXml(spec.imageLoc)}</image:loc>${
          spec.imageTitleAr
            ? `<image:title>${escapeXml(spec.imageTitleAr)}</image:title>`
            : ''
        }</image:image>`
      : '';

    const frImg = spec.imageLoc
      ? `<image:image><image:loc>${escapeXml(spec.imageLoc)}</image:loc>${
          spec.imageTitleFr
            ? `<image:title>${escapeXml(spec.imageTitleFr)}</image:title>`
            : ''
        }</image:image>`
      : '';

    lines.push(
      `  <url><loc>${escapeXml(arLoc)}</loc>${alternates}<lastmod>${lastmod}</lastmod><changefreq>${spec.changefreq}</changefreq><priority>${spec.priority}</priority>${arImg}</url>`
    );
    lines.push(
      `  <url><loc>${escapeXml(frLoc)}</loc>${alternates}<lastmod>${lastmod}</lastmod><changefreq>${spec.changefreq}</changefreq><priority>${spec.priority}</priority>${frImg}</url>`
    );
    lines.push(
      `  <url><loc>${escapeXml(enLoc)}</loc>${alternates}<lastmod>${lastmod}</lastmod><changefreq>${spec.changefreq}</changefreq><priority>${spec.priority}</priority>${frImg}</url>`
    );
  }

  lines.push('</urlset>');
  return `${lines.join('\n')}\n`;
}
