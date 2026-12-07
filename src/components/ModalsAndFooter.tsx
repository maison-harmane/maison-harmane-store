import { Clock, Globe, Instagram, Mail, MapPin, Phone, ShieldCheck, Truck, X } from 'lucide-react';
import {
  PERFUMES,
  STORE_CONFIG,
  getPerfumeDisplayName,
  getPerfumePath,
} from '../data/products';
import { SEO_COLLECTION_LANDINGS } from '../data/seoCollections';
import { POLICIES, translate } from '../data/translations';
import type {
  BrandLiveConfig,
  CustomAssetsMap,
  Language,
  PolicyKey,
  Theme,
} from '../types/store';
import { openCookieSettings } from '../utils/adPixels';
import { SmartAssetImage } from './BrandVisuals';
import { POLICY_ROUTES } from './LegalPolicyPage';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ModalsAndFooterProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  brandConfig?: BrandLiveConfig;
  hideFloatingWa?: boolean;
  liftFloatingWa?: boolean;
  activePolicy: PolicyKey | null;
  onClosePolicy: () => void;
  onOpenPolicy: (key: PolicyKey) => void;
  onOpenCollection?: (slug: string) => void;
  onOpenProduct?: (sku: string) => void;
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
}: ModalsAndFooterProps) {
  const brandFullLatin = [
    brandConfig?.brandNameTop?.trim() ?? 'MAISON',
    brandConfig?.brandNameMain?.trim() || 'HARMANE',
  ]
    .filter(Boolean)
    .join(' ');
  const brandAr = brandConfig?.brandNameAr?.trim() || 'ميزون حرمن';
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
                <div>
                  <div className="font-serif-luxury text-lg font-bold text-theme-gold tracking-wider">
                    {brandFullLatin}
                  </div>
                  <div className="text-[11px] text-theme-muted">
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
                    href="https://x.com/maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X (Twitter) Maison Harmane"
                    title="X"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.snapchat.com/add/maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Snapchat Maison Harmane"
                    title="Snapchat"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12.206 2.17c2.448.032 4.696 1.484 5.388 4.027.184.677.223 1.454.172 2.426l-.022.404c.192-.054.415-.097.658-.097.49 0 .938.202 1.158.596.22.393.153.946-.328 1.29-.356.256-.808.438-1.174.59-.154.063-.294.12-.39.17-.08.04-.114.084-.108.163.047.588.625 2.094 2.273 2.944.365.188.78.327 1.168.427.32.083.524.33.5.647-.026.356-.34.62-.918.773-.444.118-.872.2-1.224.287-.164.04-.266.153-.332.42-.073.297-.15.612-.413.79-.244.165-.56.178-.984.132-.482-.052-1.087-.065-1.747.17-.685.244-1.278.698-1.883 1.072-.683.421-1.39.79-2.297.79-.908 0-1.615-.369-2.298-.79-.605-.374-1.198-.828-1.883-1.072-.66-.235-1.265-.222-1.747-.17-.424.046-.74.033-.984-.132-.263-.178-.34-.493-.413-.79-.066-.267-.168-.38-.332-.42-.352-.087-.78-.169-1.224-.287-.578-.153-.892-.417-.918-.773-.024-.317.18-.564.5-.647.388-.1.803-.239 1.168-.427 1.648-.85 2.226-2.356 2.273-2.944.006-.079-.028-.123-.108-.163-.096-.05-.236-.107-.39-.17-.366-.152-.818-.334-1.174-.59-.481-.344-.548-.897-.328-1.29.22-.394.668-.596 1.158-.596.243 0 .466.043.658.097l-.022-.404c-.051-.972-.012-1.75.172-2.426.692-2.543 2.94-3.995 5.388-4.027h.21Z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.threads.net/@maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Threads Maison Harmane"
                    title="Threads"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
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
                      href={POLICY_ROUTES[key]}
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
                      href={POLICY_ROUTES[key]}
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
              </ul>
            </div>
          </div>

          <div className="py-4 border-b border-theme flex flex-wrap items-center justify-center sm:justify-between gap-x-5 gap-y-2 text-[11px] text-theme-secondary">
            {SEO_COLLECTION_LANDINGS.map((col) => (
              <a
                key={col.slug}
                href={`/collection/${col.slug}`}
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

          {/* Compact Crawlable 33-Perfume Quick Directory (1-Hop Internal SEO Graph) */}
          <nav
            aria-label={
              lang === 'ar'
                ? 'دليل عطور ميزون حرمن الـ 33'
                : lang === 'fr'
                  ? 'Répertoire des 33 Parfums Maison Harmane'
                  : 'Maison Harmane 33 Fragrances Directory'
            }
            className="py-4 border-b border-theme space-y-2"
          >
            <div className="text-[11px] font-bold text-theme-gold">
              {lang === 'ar'
                ? 'جميع عطور ميزون حرمن (33 تركيبة Extrait de Parfum):'
                : lang === 'fr'
                  ? 'Nos 33 Créations Extrait de Parfum :'
                  : 'All 33 Maison Harmane Extrait de Parfum Creations:'}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-theme-muted">
              {PERFUMES.map((p) => (
                <a
                  key={p.sku}
                  href={getPerfumePath(p)}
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
                ? 'دار Maison Harmane (ميزون حرمن) هي دار عطور مغربية مستقلة. جميع العطور المعروضة على هذا الموقع هي تركيبات عطرية خاصة بدار ميزون حرمن بتركيز Extrait de Parfum، وتُقدّم بقوارير وتغليف ميزون حرمن الحصري ولا ترتبط بأي شراكة أو ترخيص أو تبعية لأي علامات تجارية خارجية.'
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
          liftFloatingWa ? 'bottom-[170px] lg:bottom-5' : 'bottom-[70px] lg:bottom-5'
        } end-3 sm:end-5 z-30 flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full bg-[#1EA952] hover:bg-[#199347] text-white shadow-xl transition-all hover:scale-105 ${
          hideFloatingWa ? 'max-lg:hidden' : ''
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
            className="w-full max-w-2xl max-h-[85vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-theme">
              <h3 className="text-lg font-bold text-theme-gold">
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
