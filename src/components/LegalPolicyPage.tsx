import {
  ArrowLeft,
  ArrowRight,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { STORE_CONFIG } from '../data/products';
import { POLICIES, translate } from '../data/translations';
import type { BrandLiveConfig, Language, PolicyKey } from '../types/store';
import { WhatsAppIcon } from './WhatsAppIcon';

export const POLICY_ROUTES: Record<PolicyKey, string> = {
  privacy: '/privacy-policy',
  terms: '/terms',
  returns: '/returns',
  shipping: '/shipping',
  payment: '/payment-policy',
  security: '/security-policy',
  purchasing: '/purchasing-policy',
  contact: '/contact',
};

const POLICY_KEYS_ORDER: PolicyKey[] = [
  'privacy',
  'terms',
  'returns',
  'shipping',
  'payment',
  'security',
  'purchasing',
  'contact',
];

export function findPolicyByPath(pathname: string): PolicyKey | null {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  for (const key of POLICY_KEYS_ORDER) {
    if (POLICY_ROUTES[key] === normalized) {
      return key;
    }
  }
  return null;
}

interface LegalPolicyPageProps {
  policyKey: PolicyKey;
  lang: Language;
  brandConfig?: BrandLiveConfig;
  onSelectPolicy: (key: PolicyKey) => void;
  onNavigateHome: () => void;
}

export function LegalPolicyPage({
  policyKey,
  lang,
  brandConfig,
  onSelectPolicy,
  onNavigateHome,
}: LegalPolicyPageProps) {
  const policy = POLICIES[policyKey];
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const waNumber = brandConfig?.whatsappNumber?.trim() || STORE_CONFIG.whatsappPrimary;
  const waDisplay = brandConfig?.whatsappDisplay?.trim() || STORE_CONFIG.whatsappPrimaryDisplay;
  const phoneDisplay = brandConfig?.phoneDisplay?.trim() || STORE_CONFIG.phonePrimaryDisplay;
  const phoneHref = phoneDisplay.replace(/[^+0-9]/g, '') || STORE_CONFIG.phonePrimary;

  return (
    <div className="py-10 sm:py-14 bg-theme-page">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb & Back */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-theme-muted"
          >
            <a
              href="/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                onNavigateHome();
              }}
              className="hover:text-theme-gold transition-colors font-semibold"
            >
              {lang === 'ar' ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home'}
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-theme-primary font-bold">
              {policy.title[lang]}
            </span>
          </nav>

          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-theme-strong bg-theme-card text-xs font-bold text-theme-primary hover:text-theme-gold hover:border-[#D4AF37] transition-colors cursor-pointer"
          >
            <BackArrow className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'العودة إلى المتجر'
                : lang === 'fr'
                  ? 'Retour à la boutique'
                  : 'Back to Store'}
            </span>
          </button>
        </div>

        {/* Header */}
        <header className="rounded-3xl border border-theme-strong bg-theme-elevated p-6 sm:p-8 space-y-3">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-theme-gold">
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'الوثائق الرسمية · ميزون حرمن المغرب'
                : lang === 'fr'
                  ? 'Mentions & Politiques · Maison Harmane Maroc'
                  : 'Official Policies · Maison Harmane Morocco'}
            </span>
          </div>
          <h1 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary leading-tight">
            {policy.title[lang]}
          </h1>
          <p className="text-xs text-theme-muted">
            {lang === 'ar'
              ? 'Maison Harmane — دار عطور مغربية مستقلة (الدار البيضاء، المغرب) · آخر تحديث: 2026'
              : lang === 'fr'
                ? 'Maison Harmane — Maison de parfumerie indépendante (Casablanca, Maroc) · Dernière mise à jour : 2026'
                : 'Maison Harmane — Independent Moroccan Fragrance House (Casablanca, Morocco) · Last updated: 2026'}
          </p>
        </header>

        {/* Layout: Policy Navigation + Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Crawlable Legal Navigation Links */}
          <aside className="lg:col-span-4 rounded-3xl border border-theme bg-theme-card p-4 space-y-1.5">
            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-theme-muted">
              {lang === 'ar'
                ? 'جميع سياسات الدار'
                : lang === 'fr'
                  ? 'Toutes nos politiques'
                  : 'All Store Policies'}
            </div>
            <nav className="flex flex-col gap-1" aria-label="Legal policies">
              {POLICY_KEYS_ORDER.map((key) => {
                const isActive = key === policyKey;
                return (
                  <a
                    key={key}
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
                      onSelectPolicy(key);
                    }}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'text-theme-secondary hover:bg-theme-elevated hover:text-theme-gold'
                    }`}
                  >
                    {POLICIES[key].title[lang]}
                  </a>
                );
              })}
            </nav>
          </aside>

          {/* Policy Document Body */}
          <article className="lg:col-span-8 rounded-3xl border border-theme-strong bg-theme-card p-6 sm:p-8 space-y-6">
            <div className="space-y-4 text-sm text-theme-secondary leading-relaxed">
              {policy.paragraphs[lang].map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Highlighted Trademark Independence Box on Terms Page */}
            {policyKey === 'terms' && (
              <div className="rounded-2xl border border-theme-strong bg-theme-elevated p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
                  <Scale className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'إخلاء مسؤولية قانوني واستقلالية العلامة التجارية'
                      : lang === 'fr'
                        ? 'Avis juridique et indépendance de marque'
                        : 'Legal & Trademark Independence Notice'}
                  </span>
                </div>
                <p className="text-xs text-theme-secondary leading-relaxed">
                  {lang === 'ar'
                    ? 'جميع العطور المعروضة على متجر Maison Harmane (ميزون حرمن) هي تركيبات عطرية مستقلة من إعداد وتعبئة دار ميزون حرمن بتركيز Extrait de Parfum، وتُباع تحت علامتنا التجارية الخاصة وبقواريرنا وتغليفنا الحصري. دار ميزون حرمن مستقلة بالكامل ولا تربطها أي شراكة أو ترخيص أو تبعية بأي دار أو علامة تجارية خارجية.'
                    : lang === 'fr'
                      ? 'Toutes les créations proposées par Maison Harmane sont des formulations indépendantes préparées et conditionnées par Maison Harmane en concentration Extrait de Parfum, vendues sous notre propre marque et notre propre flaconnage. Maison Harmane est une maison totalement indépendante, sans aucune affiliation, licence ni partenariat avec des maisons tierces.'
                      : 'All fragrances offered by Maison Harmane are independent Extrait de Parfum formulations created and bottled under the Maison Harmane brand in our signature flacons. Maison Harmane is an independent Moroccan fragrance house and is not affiliated with, endorsed by, or licensed by any third-party trademark owners.'}
                </p>
              </div>
            )}

            {/* Direct Contact Cards on Contact Page */}
            {policyKey === 'contact' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-2xl border border-[#1EA952]/40 bg-[#1EA952]/10 p-4 flex items-center gap-3 hover:border-[#1EA952] transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#1EA952] text-white flex items-center justify-center shrink-0">
                    <WhatsAppIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#1EA952]">
                      {lang === 'ar' ? 'واتساب الرسمي' : 'WhatsApp Officiel'}
                    </div>
                    <div className="text-sm font-extrabold text-theme-primary tabular-nums" dir="ltr">
                      {waDisplay}
                    </div>
                  </div>
                </a>

                <a
                  href={`tel:${phoneHref}`}
                  className="rounded-2xl border border-theme-strong bg-theme-elevated p-4 flex items-center gap-3 hover:border-[#D4AF37] transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-theme-muted">
                      {lang === 'ar' ? 'الهاتف المباشر' : lang === 'fr' ? 'Téléphone' : 'Phone'}
                    </div>
                    <div className="text-sm font-extrabold text-theme-primary tabular-nums" dir="ltr">
                      {phoneDisplay}
                    </div>
                  </div>
                </a>

                <a
                  href={`mailto:${STORE_CONFIG.email}`}
                  className="rounded-2xl border border-theme-strong bg-theme-elevated p-4 flex items-center gap-3 hover:border-[#D4AF37] transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-theme-muted">
                      {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-theme-primary truncate" dir="ltr">
                      {STORE_CONFIG.email}
                    </div>
                  </div>
                </a>

                <div className="rounded-2xl border border-theme bg-theme-elevated p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-theme-muted">
                      {lang === 'ar'
                        ? 'أوقات العمل (الدار البيضاء)'
                        : lang === 'fr'
                          ? 'Horaires (Casablanca)'
                          : 'Hours (Casablanca)'}
                    </div>
                    <div className="text-xs font-bold text-theme-primary">
                      {lang === 'ar'
                        ? 'الإثنين–السبت 09:00–21:00 · الأحد 11:00–19:00'
                        : lang === 'fr'
                          ? 'Lun–Sam 09h–21h · Dim 11h–19h'
                          : 'Mon–Sat 09:00–21:00 · Sun 11:00–19:00'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Shared Trust Footer inside Policy Page */}
            <div className="pt-5 border-t border-theme flex flex-wrap items-center justify-between gap-3 text-xs text-theme-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'الدار البيضاء، المغرب — توصيل 24–72 ساعة لجميع المدن'
                    : lang === 'fr'
                      ? 'Casablanca, Maroc — Livraison 24–72h partout au Maroc'
                      : 'Casablanca, Morocco — 24–72h nationwide delivery'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-theme-gold font-bold">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{translate(lang, 'policyTerms')} · Maison Harmane</span>
              </span>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
