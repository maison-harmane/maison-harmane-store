import { useEffect, useState } from 'react';
import {
  ChevronDown,
  Clock,
  Globe,
  Instagram,
  Mail,
  MapPin,
  PackageSearch,
  Phone,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import {
  PERFUMES,
  STORE_CONFIG,
  getPerfumeDisplayName,
  getPerfumePath,
} from '../data/products';
import {
  SEO_CITY_LANDINGS,
  SEO_COLLECTION_LANDINGS,
  SEO_COMPARISON_LANDINGS,
  SEO_NOTE_LANDINGS,
} from '../data/seoCollections';
import { POLICIES, translate } from '../data/translations';
import type {
  BrandLiveConfig,
  CustomAssetsMap,
  Language,
  PolicyKey,
  Theme,
} from '../types/store';
import { getCookieConsent, openCookieSettings } from '../utils/adPixels';
import { POLICY_ROUTE_PATHS, withLangPrefix } from '../utils/urlRouting';
import { MaisonHarmaneWordmark, SmartAssetImage } from './BrandVisuals';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ModalsAndFooterProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  brandConfig?: BrandLiveConfig;
  catalogVersion?: number;
  hideFloatingWa?: boolean;
  liftFloatingWa?: boolean;
  activePolicy: PolicyKey | null;
  onClosePolicy: () => void;
  onOpenPolicy: (key: PolicyKey) => void;
  onOpenCollection?: (slug: string) => void;
  onOpenProduct?: (sku: string) => void;
  onOpenOrderTracking?: () => void;
  onOpenJournal?: () => void;
}

export function ModalsAndFooter({
  lang,
  theme,
  customAssets,
  blendLogos,
  brandConfig,
  hideFloatingWa = false,
  liftFloatingWa = false,
  activePolicy,
  onClosePolicy,
  onOpenPolicy,
  onOpenCollection,
  onOpenProduct,
  onOpenOrderTracking,
  onOpenJournal,
}: ModalsAndFooterProps) {
  const [mobileDirectoryOpen, setMobileDirectoryOpen] = useState(false);
  const [mobileCitiesOpen, setMobileCitiesOpen] = useState(false);
  const [mobileNotesOpen, setMobileNotesOpen] = useState(false);
  const [mobileComparisonsOpen, setMobileComparisonsOpen] = useState(false);
  const [hasCookieChoice, setHasCookieChoice] = useState<boolean>(() =>
    Boolean(getCookieConsent())
  );

  useEffect(() => {
    const syncCookieState = () => {
      setHasCookieChoice(Boolean(getCookieConsent()));
    };
    window.addEventListener('mh-cookie-consent-updated', syncCookieState);
    return () => {
      window.removeEventListener('mh-cookie-consent-updated', syncCookieState);
    };
  }, []);
  const brandTopLatin = brandConfig?.brandNameTop?.trim() ?? 'MAISON';
  const brandMainLatin = brandConfig?.brandNameMain?.trim() || 'HARMANE';
  const brandFullLatin = [brandTopLatin, brandMainLatin]
    .filter(Boolean)
    .join(' ');
  const isDefaultMaisonHarmane =
    brandTopLatin.toUpperCase() === 'MAISON' &&
    brandMainLatin.toUpperCase() === 'HARMANE';
  const brandAr =
    brandConfig?.brandNameAr?.trim() &&
    brandConfig.brandNameAr.trim() !== 'ميزون حرمن' &&
    brandConfig.brandNameAr.trim() !== 'دار الحرمن'
      ? brandConfig.brandNameAr.trim()
      : 'دار حرمن';
  const brandTagline =
    brandConfig?.tagline?.trim() || 'Born in Morocco · Crafted for the World';
  const waNumber = brandConfig?.whatsappNumber?.trim() || STORE_CONFIG.whatsappPrimary;
  const waDisplay = brandConfig?.whatsappDisplay?.trim() || STORE_CONFIG.whatsappPrimaryDisplay;
  const phoneDisplay = brandConfig?.phoneDisplay?.trim() || STORE_CONFIG.phonePrimaryDisplay;
  const phoneHref = phoneDisplay.replace(/[^+0-9]/g, '') || STORE_CONFIG.phonePrimary;

  return (
    <>
      {/* FOOTER (100% Pure Customer Storefront — Zero Admin Controls) */}
      <footer
        id="contactFooter"
        className="border-t border-theme bg-theme-elevated pt-12 pb-24 lg:pb-8"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-theme">
            {/* Brand Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-12 flex items-center justify-center shrink-0">
                  <SmartAssetImage
                    slotKey={theme === 'dark' ? 'monogramDark' : 'monogramLight'}
                    customAssets={customAssets}
                    alt="Maison Harmane Monogram"
                    className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(212,175,55,0.26)]"
                    isLogo
                    blendLogos={blendLogos}
                    fallbackType="monogram"
                    theme={theme}
                  />
                </div>
                <div className="space-y-1">
                  {isDefaultMaisonHarmane ? (
                    <MaisonHarmaneWordmark
                      className="h-9 sm:h-10 w-auto text-theme-gold"
                      gradientId="mhFooterWordmarkGold"
                    />
                  ) : (
                    <div className="font-serif-luxury text-lg font-bold text-theme-gold tracking-wider">
                      {brandFullLatin}
                    </div>
                  )}
                  <div className="text-[11px] font-semibold text-theme-muted">
                    {brandTagline}
                  </div>
                </div>
              </div>
              <p className="text-xs text-theme-secondary leading-relaxed">
                {translate(lang, 'footerAbout')}
              </p>
              {/* Social Media Links */}
              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-bold text-theme-muted uppercase tracking-wider">
                  {translate(lang, 'followUsTitle')}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="https://www.instagram.com/maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram Maison Harmane"
                    title="Instagram"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                  <a
                    href="https://www.tiktok.com/@maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok Maison Harmane"
                    title="TikTok"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.facebook.com/maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook Maison Harmane"
                    title="Facebook"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
                    </svg>
                  </a>
                  <a
                    href={`https://wa.me/${waNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp ${brandFullLatin}`}
                    title="WhatsApp"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#1EA952] text-theme-secondary hover:text-[#1EA952] flex items-center justify-center transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Official Contact */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-theme-gold tracking-wide">
                {translate(lang, 'footerContactTitle')}
              </h3>
              <ul className="space-y-2.5 text-xs text-theme-secondary">
                <li className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <a
                    href={STORE_CONFIG.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-theme-gold transition-colors"
                    dir="ltr"
                  >
                    {STORE_CONFIG.websiteDisplay}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <a
                    href={`mailto:${STORE_CONFIG.email}`}
                    className="hover:text-theme-gold transition-colors"
                    dir="ltr"
                  >
                    {STORE_CONFIG.email}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <WhatsAppIcon className="w-3.5 h-3.5 text-[#1EA952] shrink-0" />
                  <span className="text-theme-muted shrink-0">
                    {lang === 'ar' ? 'واتساب:' : 'WhatsApp:'}
                  </span>
                  <a
                    href={`https://wa.me/${waNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#1EA952] font-semibold transition-colors tabular-nums"
                    dir="ltr"
                  >
                    {waDisplay}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <span className="text-theme-muted shrink-0">
                    {lang === 'ar' ? 'الهاتف:' : lang === 'fr' ? 'Tél :' : 'Phone:'}
                  </span>
                  <a
                    href={`tel:${phoneHref}`}
                    className="hover:text-theme-gold font-semibold transition-colors tabular-nums"
                    dir="ltr"
                  >
                    {phoneDisplay}
                  </a>
                </li>
                <li className="flex items-center gap-2 pt-1 border-t border-theme/60">
                  <MapPin className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'الدار البيضاء، المغرب (شحن لجميع المدن)'
                      : lang === 'fr'
                        ? 'Casablanca, Maroc (Livraison nationale)'
                        : 'Casablanca, Morocco (Nationwide delivery)'}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <span className="tabular-nums">
                    {lang === 'ar'
                      ? 'الإثنين–السبت 09:00–21:00 · الأحد 11:00–19:00'
                      : lang === 'fr'
                        ? 'Lun–Sam 09h–21h · Dim 11h–19h'
                        : 'Mon–Sat 09:00–21:00 · Sun 11:00–19:00'}
                  </span>
                </li>
              </ul>
            </div>

            {/* Policies Part 1 */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-theme-gold tracking-wide">
                {translate(lang, 'footerPoliciesTitle1')}
              </h3>
              <ul className="space-y-2 text-xs text-theme-secondary">
                {(
                  [
                    ['privacy', 'policyPrivacy'],
                    ['security', 'policySecurity'],
                    ['purchasing', 'policyPurchasing'],
                    ['payment', 'policyPayment'],
                  ] as Array<[PolicyKey, string]>
                ).map(([key, labelKey]) => (
                  <li key={key}>
                    <a
                      href={withLangPrefix(POLICY_ROUTE_PATHS[key], lang)}
                      onClick={(e) => {
                        if (
                          e.metaKey ||
                          e.ctrlKey ||
                          e.shiftKey ||
                          e.altKey ||
                          e.button !== 0
                        ) {
                          return;
                        }
                        e.preventDefault();
                        onOpenPolicy(key);
                      }}
                      className="hover:text-theme-gold transition-colors"
                    >
                      {translate(lang, labelKey)}
                    </a>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => openCookieSettings()}
                    className="hover:text-theme-gold transition-colors cursor-pointer text-start"
                  >
                    {lang === 'ar'
                      ? 'إعدادات الكوكيز'
                      : lang === 'fr'
                        ? 'Paramètres des cookies'
                        : 'Cookie Settings'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Policies Part 2 */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-theme-gold tracking-wide">
                {translate(lang, 'footerPoliciesTitle2')}
              </h3>
              <ul className="space-y-2 text-xs text-theme-secondary">
                {(
                  [
                    ['shipping', 'policyShipping'],
                    ['returns', 'policyReturns'],
                    ['terms', 'policyTerms'],
                    ['contact', 'policyContact'],
                  ] as Array<[PolicyKey, string]>
                ).map(([key, labelKey]) => (
                  <li key={key}>
                    <a
                      href={withLangPrefix(POLICY_ROUTE_PATHS[key], lang)}
                      onClick={(e) => {
                        if (
                          e.metaKey ||
                          e.ctrlKey ||
                          e.shiftKey ||
                          e.altKey ||
                          e.button !== 0
                        ) {
                          return;
                        }
                        e.preventDefault();
                        onOpenPolicy(key);
                      }}
                      className="hover:text-theme-gold transition-colors"
                    >
                      {translate(lang, labelKey)}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href={withLangPrefix('/journal', lang)}
                    onClick={(e) => {
                      if (
                        e.metaKey ||
                        e.ctrlKey ||
                        e.shiftKey ||
                        e.altKey ||
                        e.button !== 0 ||
                        !onOpenJournal
                      ) {
                        return;
                      }
                      e.preventDefault();
                      onOpenJournal();
                    }}
                    className="hover:text-theme-gold transition-colors font-semibold"
                  >
                    {lang === 'ar'
                      ? 'مجلة وأدلة العطور'
                      : lang === 'fr'
                        ? 'Journal & Guides Parfums'
                        : 'Fragrance Journal & Guides'}
                  </a>
                </li>
                {onOpenOrderTracking && (
                  <li className="pt-1">
                    <button
                      type="button"
                      onClick={onOpenOrderTracking}
                      className="inline-flex items-center gap-1.5 text-theme-gold font-bold hover:underline cursor-pointer"
                    >
                      <PackageSearch className="w-3.5 h-3.5 shrink-0" />
                      <span>{translate(lang, 'navTrackOrder')}</span>
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="py-4 border-b border-theme flex flex-wrap items-center justify-center sm:justify-between gap-x-5 gap-y-2 text-[11px] text-theme-secondary">
            {SEO_COLLECTION_LANDINGS.map((col) => (
              <a
                key={col.slug}
                href={withLangPrefix(`/collection/${col.slug}`, lang)}
                onClick={(e) => {
                  if (
                    e.metaKey ||
                    e.ctrlKey ||
                    e.shiftKey ||
                    e.altKey ||
                    e.button !== 0 ||
                    !onOpenCollection
                  ) {
                    return;
                  }
                  e.preventDefault();
                  onOpenCollection(col.slug);
                }}
                className="hover:text-theme-gold transition-colors font-semibold"
              >
                {col.h1[lang]}
              </a>
            ))}
          </div>

          {/* Moroccan City SEO Delivery Pages Strip (Collapsible on Mobile, Always Open on Desktop) */}
          <nav
            aria-label={
              lang === 'ar'
                ? 'توصيل العطور حسب المدينة في المغرب'
                : lang === 'fr'
                  ? 'Livraison de parfums par ville au Maroc'
                  : 'Perfume Delivery by Moroccan City'
            }
            className="py-3.5 border-b border-theme space-y-2 md:space-y-0 md:flex md:flex-wrap md:items-center md:justify-between gap-x-4 gap-y-2 text-[11px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-theme-gold shrink-0">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'توصيل العطور حسب المدينة:'
                    : lang === 'fr'
                      ? 'Livraison par ville :'
                      : 'Delivery by City:'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setMobileCitiesOpen((prev) => !prev)}
                aria-expanded={mobileCitiesOpen}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-theme bg-theme-card text-[11px] font-bold text-theme-gold cursor-pointer shrink-0 tabular-nums"
              >
                <span>
                  {mobileCitiesOpen
                    ? lang === 'ar'
                      ? 'إخفاء'
                      : lang === 'fr'
                        ? 'Masquer'
                        : 'Hide'
                    : lang === 'ar'
                      ? `عرض (${SEO_CITY_LANDINGS.length})`
                      : lang === 'fr'
                        ? `Voir (${SEO_CITY_LANDINGS.length})`
                        : `Show (${SEO_CITY_LANDINGS.length})`}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    mobileCitiesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
            <div
              className={`${
                mobileCitiesOpen ? 'flex' : 'hidden'
              } md:flex flex-wrap items-center justify-start md:justify-end gap-x-4 gap-y-1.5`}
            >
              {SEO_CITY_LANDINGS.map((city) => (
                <a
                  key={city.slug}
                  href={withLangPrefix(`/collection/${city.slug}`, lang)}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0 ||
                      !onOpenCollection
                    ) {
                      return;
                    }
                    e.preventDefault();
                    onOpenCollection(city.slug);
                  }}
                  className="inline-flex items-center gap-1 text-theme-secondary hover:text-theme-gold transition-colors font-semibold"
                >
                  <span>{city.cityLabel ? city.cityLabel[lang] : city.h1[lang]}</span>
                  {city.deliverySpeed && (
                    <span className="text-[10px] text-theme-muted tabular-nums" dir="ltr">
                      ({city.deliverySpeed})
                    </span>
                  )}
                </a>
              ))}
            </div>
          </nav>

          {/* Olfactory Note Landing Pages Strip (Collapsible on Mobile, Always Open on Desktop) */}
          <nav
            aria-label={
              lang === 'ar'
                ? 'تسوق العطور حسب النوتة العطرية'
                : lang === 'fr'
                  ? 'Parfums par note olfactive au Maroc'
                  : 'Shop Perfumes by Olfactory Note'
            }
            className="py-3.5 border-b border-theme space-y-2 md:space-y-0 md:flex md:flex-wrap md:items-center md:justify-between gap-x-4 gap-y-2 text-[11px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-theme-gold shrink-0">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'العطور حسب النوتة:'
                    : lang === 'fr'
                      ? 'Par note olfactive :'
                      : 'By Scent Note:'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setMobileNotesOpen((prev) => !prev)}
                aria-expanded={mobileNotesOpen}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-theme bg-theme-card text-[11px] font-bold text-theme-gold cursor-pointer shrink-0 tabular-nums"
              >
                <span>
                  {mobileNotesOpen
                    ? lang === 'ar'
                      ? 'إخفاء'
                      : lang === 'fr'
                        ? 'Masquer'
                        : 'Hide'
                    : lang === 'ar'
                      ? `عرض (${SEO_NOTE_LANDINGS.length})`
                      : lang === 'fr'
                        ? `Voir (${SEO_NOTE_LANDINGS.length})`
                        : `Show (${SEO_NOTE_LANDINGS.length})`}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    mobileNotesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
            <div
              className={`${
                mobileNotesOpen ? 'flex' : 'hidden'
              } md:flex flex-wrap items-center justify-start md:justify-end gap-x-4 gap-y-1.5`}
            >
              {SEO_NOTE_LANDINGS.map((noteCol) => (
                <a
                  key={noteCol.slug}
                  href={withLangPrefix(`/collection/${noteCol.slug}`, lang)}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0 ||
                      !onOpenCollection
                    ) {
                      return;
                    }
                    e.preventDefault();
                    onOpenCollection(noteCol.slug);
                  }}
                  className="text-theme-secondary hover:text-theme-gold transition-colors font-semibold"
                >
                  {noteCol.h1[lang]}
                </a>
              ))}
            </div>
          </nav>

          {/* Head-to-Head Perfume Comparison Guides Strip (Collapsible on Mobile, Always Open on Desktop) */}
          <nav
            aria-label={
              lang === 'ar'
                ? 'مقارنات أشهر العطور في المغرب'
                : lang === 'fr'
                  ? 'Comparatifs des parfums iconiques au Maroc'
                  : 'Head-to-Head Perfume Comparisons'
            }
            className="py-3.5 border-b border-theme space-y-2 md:space-y-0 md:flex md:flex-wrap md:items-center md:justify-between gap-x-4 gap-y-2 text-[11px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-theme-gold shrink-0">
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'مقارنات العطور:'
                    : lang === 'fr'
                      ? 'Comparatifs :'
                      : 'Comparisons:'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setMobileComparisonsOpen((prev) => !prev)}
                aria-expanded={mobileComparisonsOpen}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-theme bg-theme-card text-[11px] font-bold text-theme-gold cursor-pointer shrink-0 tabular-nums"
              >
                <span>
                  {mobileComparisonsOpen
                    ? lang === 'ar'
                      ? 'إخفاء'
                      : lang === 'fr'
                        ? 'Masquer'
                        : 'Hide'
                    : lang === 'ar'
                      ? `عرض (${SEO_COMPARISON_LANDINGS.length})`
                      : lang === 'fr'
                        ? `Voir (${SEO_COMPARISON_LANDINGS.length})`
                        : `Show (${SEO_COMPARISON_LANDINGS.length})`}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    mobileComparisonsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
            <div
              className={`${
                mobileComparisonsOpen ? 'flex' : 'hidden'
              } md:flex flex-wrap items-center justify-start md:justify-end gap-x-4 gap-y-1.5`}
            >
              {SEO_COMPARISON_LANDINGS.map((cmpCol) => (
                <a
                  key={cmpCol.slug}
                  href={withLangPrefix(`/collection/${cmpCol.slug}`, lang)}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0 ||
                      !onOpenCollection
                    ) {
                      return;
                    }
                    e.preventDefault();
                    onOpenCollection(cmpCol.slug);
                  }}
                  className="text-theme-secondary hover:text-theme-gold transition-colors font-semibold"
                >
                  {cmpCol.h1[lang]}
                </a>
              ))}
            </div>
          </nav>

          {/* Compact Crawlable Perfume Quick Directory (Collapsible on Mobile, Always Open on Desktop) */}
          <nav
            aria-label={
              lang === 'ar'
                ? `دليل عطور دار حرمن (${PERFUMES.length})`
                : lang === 'fr'
                  ? `Répertoire des ${PERFUMES.length} Parfums Maison Harmane`
                  : `Maison Harmane ${PERFUMES.length} Fragrances Directory`
            }
            className="py-4 border-b border-theme space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-theme-gold">
                {lang === 'ar'
                  ? `جميع عطور دار حرمن (${PERFUMES.length} تركيبة Extrait de Parfum):`
                  : lang === 'fr'
                    ? `Nos ${PERFUMES.length} Créations Extrait de Parfum :`
                    : `All ${PERFUMES.length} Maison Harmane Extrait de Parfum Creations:`}
              </div>
              <button
                type="button"
                onClick={() => setMobileDirectoryOpen((prev) => !prev)}
                aria-expanded={mobileDirectoryOpen}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-theme bg-theme-card text-[11px] font-bold text-theme-gold cursor-pointer shrink-0"
              >
                <span>
                  {mobileDirectoryOpen
                    ? lang === 'ar'
                      ? 'إخفاء'
                      : lang === 'fr'
                        ? 'Masquer'
                        : 'Hide'
                    : lang === 'ar'
                      ? `عرض (${PERFUMES.length})`
                      : lang === 'fr'
                        ? `Voir (${PERFUMES.length})`
                        : `Show (${PERFUMES.length})`}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    mobileDirectoryOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
            <div
              className={`${
                mobileDirectoryOpen ? 'flex' : 'hidden'
              } md:flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-theme-muted`}
            >
              {PERFUMES.map((p) => (
                <a
                  key={p.sku}
                  href={withLangPrefix(getPerfumePath(p), lang)}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0 ||
                      !onOpenProduct
                    ) {
                      return;
                    }
                    e.preventDefault();
                    onOpenProduct(p.sku);
                  }}
                  className="hover:text-theme-gold transition-colors"
                >
                  {getPerfumeDisplayName(p, lang)}
                </a>
              ))}
            </div>
          </nav>

          {/* Institutional Trust & Moroccan COD Guarantees Bar */}
          <div className="py-4 border-b border-theme flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-2 text-[11px] font-semibold text-theme-secondary">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
              {lang === 'ar'
                ? 'الدفع نقداً عند الاستلام (COD)'
                : lang === 'fr'
                  ? 'Paiement à la livraison (COD)'
                  : 'Cash on Delivery (COD)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              {lang === 'ar'
                ? 'فحص الطرد قبل الأداء'
                : lang === 'fr'
                  ? 'Vérification du colis avant paiement'
                  : 'Inspect Parcel Before Paying'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
              {lang === 'ar'
                ? 'توصيل سريع 24–72 ساعة لكل مدن المغرب'
                : lang === 'fr'
                  ? 'Livraison express 24–72h partout au Maroc'
                  : 'Express 24–72h Across Morocco'}
            </span>
            <span className="text-theme-gold font-bold">
              {lang === 'ar'
                ? 'تركيز Extrait 30% · استرجاع/استبدال خلال 7 أيام'
                : lang === 'fr'
                  ? 'Extrait 30% · Retour/Échange sous 7j (Loi 31-08)'
                  : '30% Extrait · 7-Day Return/Exchange'}
            </span>
          </div>

          {/* Legal & Trademark Independence Disclaimer */}
          <div className="py-4 border-b border-theme">
            <p className="text-[11px] leading-relaxed text-theme-muted text-center sm:text-start">
              <strong className="text-theme-secondary">
                {lang === 'ar'
                  ? 'إخلاء مسؤولية قانوني: '
                  : lang === 'fr'
                    ? 'Mentions légales et indépendance : '
                    : 'Legal Disclaimer: '}
              </strong>
              {lang === 'ar'
                ? 'دار حرمن (Maison Harmane) هي دار عطور مغربية مستقلة. جميع العطور المعروضة على هذا الموقع هي تركيبات عطرية خاصة بدار حرمن بتركيز Extrait de Parfum، وتُقدّم بقوارير وتغليف دار حرمن الحصري ولا ترتبط بأي شراكة أو ترخيص أو تبعية لأي علامات تجارية خارجية.'
                : lang === 'fr'
                  ? 'Maison Harmane est une maison de parfumerie marocaine indépendante. Toutes les fragrances présentées sur ce site sont des créations propres à Maison Harmane en concentration Extrait de Parfum, conditionnées sous notre marque exclusive, sans aucune affiliation ni licence avec des marques tierces.'
                  : 'Maison Harmane is an independent Moroccan fragrance house. All perfumes featured on this store are proprietary Extrait de Parfum formulations crafted and bottled exclusively under the Maison Harmane brand, with no affiliation, endorsement, or partnership with any third-party brands.'}
            </p>
          </div>

          <div className="pt-6 pb-10 sm:pb-12 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-theme-muted">
            <div>
              © {new Date().getFullYear()} {brandFullLatin} / {brandAr} —{' '}
              {translate(lang, 'rightsReserved')}.
            </div>
            <span className="font-mono text-[11px]" dir="ltr">
              {STORE_CONFIG.ordersEmail}
            </span>
          </div>
        </div>
      </footer>

      {/* FLOATING WHATSAPP BUTTON */}
      <a
        href={`https://wa.me/${waNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`WhatsApp ${brandFullLatin}`}
        className={`fixed ${
          liftFloatingWa
            ? 'bottom-[172px] lg:bottom-5'
            : 'bottom-[calc(64px+12px)] lg:bottom-5'
        } end-3 sm:end-5 z-30 flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 rounded-full bg-[#1EA952] hover:bg-[#199347] text-white shadow-xl transition-all hover:scale-105 ${
          hideFloatingWa || !hasCookieChoice ? 'hidden' : ''
        }`}
      >
        <WhatsAppIcon className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline text-xs sm:text-sm font-bold">
          {translate(lang, 'floatingWa')}
        </span>
      </a>

      {/* POLICY MODAL */}
      {activePolicy && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClosePolicy}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mh-policy-modal-title"
            className="w-full max-w-2xl max-h-[85vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-theme">
              <h3
                id="mh-policy-modal-title"
                className={`text-lg font-bold text-theme-gold ${
                  lang === 'ar' ? 'leading-[1.55]' : ''
                }`}
              >
                {POLICIES[activePolicy].title[lang]}
              </h3>
              <button
                type="button"
                onClick={onClosePolicy}
                aria-label="Close policy"
                className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto text-sm text-theme-secondary leading-relaxed space-y-3">
              {POLICIES[activePolicy].paragraphs[lang].map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
