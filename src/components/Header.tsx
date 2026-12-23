import { useState } from 'react';
import {
  ChevronDown,
  Clock,
  Heart,
  Menu,
  Moon,
  PackageSearch,
  Pause,
  Phone,
  Play,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PERFUMES, SCENT_FAMILIES, STORE_CONFIG } from '../data/products';
import { translate } from '../data/translations';
import type {
  BrandLiveConfig,
  CategoryId,
  CustomAssetsMap,
  Language,
  ScentFamilyId,
  Theme,
  ThemeMode,
} from '../types/store';
import { MaisonHarmaneWordmark, SmartAssetImage } from './BrandVisuals';
import { LUXURY_EASE } from './LuxuryMotion';
import { PWAInstallButton } from './PWAInstallBanner';
import { WhatsAppIcon } from './WhatsAppIcon';

interface HeaderProps {
  lang: Language;
  theme: Theme;
  themeMode: ThemeMode;
  soundEnabled: boolean;
  cartCount: number;
  wishlistCount: number;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  brandConfig?: BrandLiveConfig;
  catalogVersion?: number;
  onSetLanguage: (lang: Language) => void;
  onSetThemeMode: (mode: ThemeMode) => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  onOpenQuizModal?: () => void;
  onNavigateHome: () => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenOrderTracking?: () => void;
  onSelectCategory?: (category: CategoryId) => void;
  onSelectFamily?: (family: ScentFamilyId) => void;
}

const TOP_ANNOUNCEMENTS: Array<{
  id: string;
  targetSection: string;
  text: Record<Language, string>;
}> = [
  {
    id: 'pack-4',
    targetSection: 'packsSection',
    text: {
      ar: '✦ عرض خاص: صمّم باقتك الرباعية (4 عطور 30ml) بـ 200 درهم فقط + توصيل مجاني',
      fr: '✦ Offre Spéciale : Composez votre Pack Quatuor (4 × 30ml) à 200 MAD + Livraison Gratuite',
      en: '✦ Special Offer: Build Your 4-Perfume Pack (4 × 30ml) for 200 MAD + Free Shipping',
    },
  },
  {
    id: 'cod-shipping',
    targetSection: 'catalogSection',
    text: {
      ar: '✦ توصيل مجاني ابتداءً من 200 درهم لجميع المدن المغربية · الدفع عند الاستلام بعد فحص الطرد',
      fr: '✦ Livraison gratuite dès 200 MAD partout au Maroc · Paiement à la livraison après vérification',
      en: '✦ Free Delivery from 200 MAD across Morocco · Inspect Before Paying (Cash on Delivery)',
    },
  },
  {
    id: 'discovery-box',
    targetSection: 'discoveryBoxSection',
    text: {
      ar: '✦ جرّب قبل الشراء: صندوق التجربة الملكي (10 عينات × 5ml) بـ 130 درهم فقط — الدفع عند الاستلام',
      fr: '✦ Coffret Découverte Royal : 10 échantillons × 5ml à 130 MAD — Paiement à la livraison',
      en: '✦ Try First: Royal Discovery Box (10 × 5ml) for 130 MAD — Cash on Delivery',
    },
  },
  {
    id: 'extrait-quality',
    targetSection: 'catalogSection',
    text: {
      ar: '✦ تركيز Extrait de Parfum الفاخر (30% زيوت عطرية) · ثبات وفوحان طويل يدوم لساعات',
      fr: '✦ Véritable Extrait de Parfum (30% d’essences nobles) · Tenue longue durée',
      en: '✦ True Extrait de Parfum (30% oil concentration) · Rich, long-lasting wear',
    },
  },
  {
    id: 'bag-rewards',
    targetSection: 'packsSection',
    text: {
      ar: '✦ جميع عطور 30ml بتركيز Extrait de Parfum بـ 50 درهم فقط — و4 عطور بـ 200 درهم مع توصيل مجاني',
      fr: '✦ Tous nos Extraits 30ml à 50 MAD seulement — Pack 4 parfums à 200 MAD + Livraison Gratuite',
      en: '✦ All 30ml Extraits for 50 MAD — 4-Perfume Pack for 200 MAD + Free Shipping across Morocco',
    },
  },
  {
    id: 'wa-guarantee',
    targetSection: 'orderJourneySection',
    text: {
      ar: '✦ اطلب في 30 ثانية عبر الواتساب الرسمي \u2066+212 750 110 111\u2069 · استبدال مجاني عند الخطأ أو الكسر وحق الإرجاع خلال 7 أيام',
      fr: '✦ Commandez en 30s sur WhatsApp +212 750 110 111 · Échange gratuit si casse/erreur & retour sous 7 jours',
      en: '✦ Order in 30s on Official WhatsApp +212 750 110 111 · Free replacement if damaged & 7-day return policy',
    },
  },
];

export function Header({
  lang,
  theme,
  themeMode,
  soundEnabled,
  cartCount,
  wishlistCount,
  customAssets,
  blendLogos,
  brandConfig,
  onSetLanguage,
  onSetThemeMode,
  onToggleTheme,
  onToggleSound,
  onOpenCart,
  onOpenWishlist,
  onOpenSearch,
  onOpenQuizModal,
  onNavigateHome,
  onScrollToSection,
  onOpenOrderTracking,
  onSelectCategory,
  onSelectFamily,
}: HeaderProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [announcementPaused, setAnnouncementPaused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopMegaOpen, setDesktopMegaOpen] = useState(false);

  const brandTop = brandConfig?.brandNameTop?.trim() ?? 'MAISON';
  const brandMain = brandConfig?.brandNameMain?.trim() || 'HARMANE';
  const isDefaultMaisonHarmane =
    brandTop.toUpperCase() === 'MAISON' &&
    brandMain.toUpperCase() === 'HARMANE';
  const waNumber = brandConfig?.whatsappNumber?.trim() || STORE_CONFIG.whatsappPrimary;
  const waDisplay = brandConfig?.whatsappDisplay?.trim() || STORE_CONFIG.whatsappPrimaryDisplay;
  const phoneDisplay = brandConfig?.phoneDisplay?.trim() || STORE_CONFIG.phonePrimaryDisplay;
  const phoneHref = phoneDisplay.replace(/[^+0-9]/g, '') || STORE_CONFIG.phonePrimary;

  const customAnnouncementText =
    lang === 'ar'
      ? brandConfig?.announcementAr?.trim()
      : lang === 'fr'
        ? brandConfig?.announcementFr?.trim() || brandConfig?.announcementAr?.trim()
        : brandConfig?.announcementEn?.trim() || brandConfig?.announcementAr?.trim();

  const effectiveAnnouncements = customAnnouncementText
    ? [
        {
          id: 'live-custom-banner',
          targetSection: 'packsSection',
          text: {
            ar: customAnnouncementText,
            fr: customAnnouncementText,
            en: customAnnouncementText,
          },
        },
        ...TOP_ANNOUNCEMENTS,
      ]
    : TOP_ANNOUNCEMENTS;

  const handleMobileNav = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  return (
    <>
      {!bannerDismissed && (
        <div
          role="region"
          aria-label={
            lang === 'ar'
              ? 'إعلانات وعروض دار حرمن'
              : lang === 'fr'
                ? 'Annonces et offres Maison Harmane'
                : 'Maison Harmane announcements'
          }
          className="relative w-full bg-gradient-to-r from-[#B88F27] via-[#E5C567] to-[#B88F27] text-[#070604] border-b border-[#070604]/15"
        >
          <div className="max-w-7xl mx-auto px-2 sm:px-4 h-8 sm:h-10 flex items-center gap-1.5 sm:gap-2">
            {/* Play / Pause Button (Side Control) */}
            <button
              type="button"
              onClick={() => setAnnouncementPaused((prev) => !prev)}
              aria-pressed={announcementPaused}
              aria-label={
                announcementPaused
                  ? lang === 'ar'
                    ? 'تشغيل شريط العروض'
                    : lang === 'fr'
                      ? 'Reprendre le défilement'
                      : 'Play ticker'
                  : lang === 'ar'
                    ? 'إيقاف شريط العروض مؤقتاً'
                    : lang === 'fr'
                      ? 'Mettre en pause'
                      : 'Pause ticker'
              }
              title={
                announcementPaused
                  ? lang === 'ar'
                    ? 'تشغيل'
                    : 'Play'
                  : lang === 'ar'
                    ? 'إيقاف مؤقت'
                    : 'Pause'
              }
              className="shrink-0 h-6 sm:h-7 px-1.5 sm:px-2.5 rounded-lg bg-[#070604]/14 hover:bg-[#070604]/24 border border-[#070604]/22 inline-flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold transition-colors cursor-pointer"
            >
              {announcementPaused ? (
                <Play className="w-3 h-3 fill-current shrink-0" />
              ) : (
                <Pause className="w-3 h-3 fill-current shrink-0" />
              )}
              <span className="hidden sm:inline">
                {announcementPaused
                  ? lang === 'ar'
                    ? 'تشغيل'
                    : lang === 'fr'
                      ? 'Lire'
                      : 'Play'
                  : lang === 'ar'
                    ? 'إيقاف'
                    : lang === 'fr'
                      ? 'Pause'
                      : 'Pause'}
              </span>
            </button>

            {/* Continuous Horizontal Scrolling Marquee Track (dir="ltr" guarantees zero RTL offset/blank gap) */}
            <div
              dir="ltr"
              className="mh-ticker-viewport relative flex-1 min-w-0 overflow-hidden h-full flex items-center justify-start"
            >
              {/* Soft edge gradients so text glides smoothly under side buttons */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-5 sm:w-8 z-10 bg-gradient-to-r from-[#CBA53E] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-5 sm:w-8 z-10 bg-gradient-to-l from-[#CBA53E] to-transparent"
              />

              <div
                dir="ltr"
                className={`${
                  lang === 'ar' ? 'mh-ticker-track-rtl' : 'mh-ticker-track-ltr'
                } ${announcementPaused ? 'mh-ticker-paused' : ''}`}
              >
                {[0, 1].map((dupIdx) => (
                  <div
                    key={dupIdx}
                    aria-hidden={dupIdx === 1}
                    className="flex shrink-0 items-center"
                  >
                    {effectiveAnnouncements.map((item) => (
                      <div
                        key={`${dupIdx}-${item.id}`}
                        className="flex shrink-0 items-center"
                      >
                        <button
                          type="button"
                          tabIndex={dupIdx === 1 ? -1 : 0}
                          dir={lang === 'ar' ? 'rtl' : 'ltr'}
                          onClick={() => onScrollToSection(item.targetSection)}
                          className="px-6 sm:px-10 text-[11px] sm:text-xs font-extrabold whitespace-nowrap tracking-wide hover:underline underline-offset-2 cursor-pointer"
                        >
                          {item.text[lang]}
                        </button>
                        <span
                          aria-hidden="true"
                          className="text-[10px] opacity-45 select-none"
                        >
                          ◆
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Dismiss Button */}
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="shrink-0 w-7 h-7 rounded-lg hover:bg-[#070604]/15 flex items-center justify-center text-[#070604]/80 hover:text-[#070604] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 header-glass border-b border-theme transition-colors max-w-full">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 2xl:px-8">
          <div className="grid grid-cols-[1fr_auto_1fr] lg:flex items-center lg:justify-between h-15 sm:h-[72px] gap-2 xl:gap-3 min-w-0">
            {/* Mobile Left Slot: Hamburger + Instant Search (Sound Toggle stays inside Mobile Drawer) */}
            <div className="flex items-center justify-start gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label={translate(lang, 'mobileMenuTitle')}
                className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Menu className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label={
                  lang === 'ar'
                    ? 'بحث فوري عن العطور'
                    : lang === 'fr'
                      ? 'Rechercher un parfum'
                      : 'Instant perfume search'
                }
                className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>

            {/* Brand Lockup: Centered Luxury Focal Point on Mobile, Start on Desktop */}
            <button
              type="button"
              onClick={onNavigateHome}
              className="flex items-center gap-2 sm:gap-3 text-start group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-xl justify-self-center lg:justify-self-start shrink-0 cursor-pointer"
            >
              <div className="w-8 h-10 sm:w-11 sm:h-12 flex items-center justify-center shrink-0">
                <SmartAssetImage
                  slotKey={theme === 'dark' ? 'monogramDark' : 'monogramLight'}
                  customAssets={customAssets}
                  alt="Maison Harmane Monogram"
                  className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(212,175,55,0.28)]"
                  isLogo
                  eager
                  blendLogos={blendLogos}
                  fallbackType="monogram"
                  theme={theme}
                />
              </div>
              <span className="flex flex-col items-center justify-center text-center shrink-0 group-hover:opacity-90 transition-opacity">
                {isDefaultMaisonHarmane ? (
                  <MaisonHarmaneWordmark
                    className="h-[30px] min-[390px]:h-[33px] sm:h-[38px] w-auto text-theme-gold"
                    gradientId="mhHeaderWordmarkGold"
                  />
                ) : (
                  <span
                    dir="ltr"
                    className="flex flex-col items-center justify-center text-center leading-[1.05] font-serif-luxury font-bold text-theme-gold"
                  >
                    {brandTop && (
                      <span className="text-[10px] min-[390px]:text-[11px] sm:text-xs tracking-[0.22em] ps-[0.22em] whitespace-nowrap">
                        {brandTop}
                      </span>
                    )}
                    <span className="text-[14px] min-[390px]:text-[15px] sm:text-lg tracking-[0.12em] ps-[0.12em] whitespace-nowrap">
                      {brandMain}
                    </span>
                  </span>
                )}
              </span>
            </button>

            {/* Primary Desktop Navigation with Interactive Perfumes Hover Mega-Menu */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-3 xl:gap-3.5 2xl:gap-6 text-[13px] 2xl:text-sm font-semibold text-theme-secondary min-w-0"
            >
              <button
                type="button"
                onClick={onNavigateHome}
                className="hover:text-theme-gold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {translate(lang, 'navHome')}
              </button>
              <button
                type="button"
                onClick={() => onScrollToSection('packsSection')}
                className="text-theme-gold hover:opacity-85 transition-opacity font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {translate(lang, 'navPacks')}
              </button>

              {/* Desktop Hover Dropdown for Perfumes & Scent Families */}
              <div
                className="relative"
                onMouseEnter={() => setDesktopMegaOpen(true)}
                onMouseLeave={() => setDesktopMegaOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => onScrollToSection('catalogSection')}
                  aria-expanded={desktopMegaOpen}
                  className="inline-flex items-center gap-1 py-2 hover:text-theme-gold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    {lang === 'ar'
                      ? `المجموعة (${PERFUMES.length})`
                      : `Collection (${PERFUMES.length})`}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      desktopMegaOpen ? 'rotate-180 text-theme-gold' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {desktopMegaOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.18, ease: LUXURY_EASE }}
                      className="absolute top-full start-1/2 -translate-x-1/2 rtl:translate-x-1/2 pt-2 z-50 w-[520px]"
                    >
                      <div className="rounded-2xl border border-theme-strong bg-theme-elevated/98 backdrop-blur-xl shadow-2xl p-5 grid grid-cols-2 gap-5">
                        {/* Column 1: By Gender / Collection */}
                        <div className="space-y-2.5">
                          <div className="text-[11px] font-extrabold text-theme-gold tracking-wider uppercase pb-1.5 border-b border-theme">
                            {lang === 'ar'
                              ? 'حسب الفئة'
                              : lang === 'fr'
                                ? 'Par Catégorie'
                                : 'By Category'}
                          </div>
                          <div className="space-y-1">
                            {(
                              [
                                {
                                  id: 'all',
                                  label: `${translate(lang, 'filterAll')} (${PERFUMES.length})`,
                                },
                                { id: 'men', label: translate(lang, 'catMen') },
                                { id: 'women', label: translate(lang, 'catWomen') },
                                { id: 'unisex', label: translate(lang, 'catUnisex') },
                              ] as Array<{ id: CategoryId; label: string }>
                            ).map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setDesktopMegaOpen(false);
                                  if (onSelectCategory) {
                                    onSelectCategory(cat.id);
                                  } else {
                                    onScrollToSection('catalogSection');
                                  }
                                }}
                                className="w-full text-start px-3 py-2 rounded-xl text-xs font-bold text-theme-primary hover:bg-theme-card hover:text-theme-gold transition-colors cursor-pointer"
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Column 2: By Scent Family + Quick Links */}
                        <div className="space-y-2.5">
                          <div className="text-[11px] font-extrabold text-theme-gold tracking-wider uppercase pb-1.5 border-b border-theme">
                            {lang === 'ar'
                              ? 'العائلات العطرية'
                              : lang === 'fr'
                                ? 'Familles Olfactives'
                                : 'Scent Families'}
                          </div>
                          <div className="space-y-1">
                            {SCENT_FAMILIES.map((fam) => (
                              <button
                                key={fam.id}
                                type="button"
                                onClick={() => {
                                  setDesktopMegaOpen(false);
                                  if (onSelectFamily) {
                                    onSelectFamily(fam.id);
                                  } else {
                                    onScrollToSection('catalogSection');
                                  }
                                }}
                                className="w-full text-start px-3 py-2 rounded-xl hover:bg-theme-card transition-colors cursor-pointer group"
                              >
                                <div className="text-xs font-bold text-theme-primary group-hover:text-theme-gold transition-colors">
                                  {fam.title[lang]}
                                </div>
                                <div className="text-[10px] text-theme-muted">
                                  {fam.season[lang]}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Bottom Shortcut Row */}
                        <div className="col-span-2 pt-3 border-t border-theme flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setDesktopMegaOpen(false);
                              if (onOpenQuizModal) {
                                onOpenQuizModal();
                              } else {
                                onScrollToSection('maisonStudioHub');
                              }
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-theme-gold hover:underline cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? 'محتار؟ اكتشف عطرك في 30 ثانية'
                                : lang === 'fr'
                                  ? 'Trouvez votre parfum en 30s'
                                  : 'Find your scent in 30s'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDesktopMegaOpen(false);
                              onScrollToSection('discoveryBoxSection');
                            }}
                            className="text-xs font-bold text-theme-secondary hover:text-theme-gold transition-colors cursor-pointer"
                          >
                            {lang === 'ar'
                              ? 'صندوق التجربة 10×5ml'
                              : lang === 'fr'
                                ? 'Coffret 10×5ml'
                                : '10×5ml Discovery Box'}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={() => onScrollToSection('testimonialsSection')}
                className="hover:text-theme-gold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ar' ? 'آراء الزبناء' : lang === 'fr' ? 'Avis Clients' : 'Reviews'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenOrderTracking
                    ? onOpenOrderTracking()
                    : onScrollToSection('orderTrackingSection')
                }
                className="hover:text-theme-gold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {translate(lang, 'navTrackOrder')}
              </button>
            </nav>

            {/* Controls: Clean Mobile (Theme + Cart only; Search/Wishlist are in MobileBottomAppBar) | Full Desktop */}
            <div className="flex items-center justify-end gap-1 xl:gap-1.5 2xl:gap-2 shrink-0">
              <div
                className="hidden lg:inline-flex items-center rounded-xl border border-theme bg-theme-card p-0.5 text-[11px] 2xl:text-xs font-bold"
                role="group"
                aria-label="Language switcher"
              >
                {(['ar', 'fr', 'en'] as Language[]).map((code) => {
                  const active = lang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onSetLanguage(code)}
                      className={`px-2 2xl:px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#D4AF37] text-[#050505]'
                          : 'text-theme-secondary hover:text-theme-gold'
                      }`}
                    >
                      {code.toUpperCase()}
                    </button>
                  );
                })}
              </div>

              <PWAInstallButton lang={lang} variant="header" />

              <button
                type="button"
                onClick={onOpenSearch}
                aria-label={
                  lang === 'ar'
                    ? 'بحث فوري عن العطور'
                    : lang === 'fr'
                      ? 'Rechercher un parfum'
                      : 'Instant perfume search'
                }
                className="hidden lg:flex w-9 h-9 2xl:w-10 2xl:h-10 rounded-xl border border-theme bg-theme-card hover:border-theme-strong text-theme-gold items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Search className="w-[17px] h-[17px] 2xl:w-[18px] 2xl:h-[18px]" />
              </button>

              <button
                type="button"
                onClick={onOpenWishlist}
                aria-label={translate(lang, 'wishlistTitle')}
                className="hidden lg:flex relative w-9 h-9 2xl:w-10 2xl:h-10 rounded-xl border border-theme bg-theme-card hover:border-theme-strong text-theme-gold items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Heart
                  className={`w-[18px] h-[18px] ${
                    wishlistCount > 0 ? 'fill-current' : ''
                  }`}
                />
                {wishlistCount > 0 && (
                  <motion.span
                    key={wishlistCount}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D4AF37] text-[#050505] text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow"
                  >
                    {wishlistCount}
                  </motion.span>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                title={
                  soundEnabled
                    ? lang === 'ar'
                      ? 'المؤثرات الصوتية: مفعّلة'
                      : lang === 'fr'
                        ? 'Effets sonores : Activés'
                        : 'Sound Effects: On'
                    : lang === 'ar'
                      ? 'المؤثرات الصوتية: صامت'
                      : lang === 'fr'
                        ? 'Effets sonores : Muet'
                        : 'Sound Effects: Muted'
                }
                aria-label={
                  soundEnabled
                    ? lang === 'ar'
                      ? 'كتم المؤثرات الصوتية'
                      : lang === 'fr'
                        ? 'Couper les effets sonores'
                        : 'Mute sound effects'
                    : lang === 'ar'
                      ? 'تفعيل المؤثرات الصوتية'
                      : lang === 'fr'
                        ? 'Activer les effets sonores'
                        : 'Enable sound effects'
                }
                className={`hidden lg:flex w-9 h-9 2xl:w-10 2xl:h-10 rounded-xl border bg-theme-card hover:border-theme-strong items-center justify-center transition-colors shrink-0 cursor-pointer ${
                  soundEnabled
                    ? 'border-theme text-theme-gold'
                    : 'border-theme text-theme-muted'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-[17px] h-[17px] 2xl:w-[18px] 2xl:h-[18px]" />
                ) : (
                  <VolumeX className="w-[17px] h-[17px] 2xl:w-[18px] 2xl:h-[18px]" />
                )}
              </button>

              {/* 3-Mode Smart Theme Switcher (Auto / Day / Night) on Desktop */}
              <div
                role="group"
                aria-label={
                  lang === 'ar'
                    ? 'اختيار وضع العرض: تلقائي أو نهار أو ليل'
                    : lang === 'fr'
                      ? 'Mode d’affichage : Automatique, Jour ou Nuit'
                      : 'Display theme mode: Auto, Day, or Night'
                }
                className="hidden md:inline-flex items-center p-0.5 rounded-xl border border-theme bg-theme-card shrink-0"
              >
                {(
                  [
                    {
                      id: 'auto' as ThemeMode,
                      icon: Clock,
                      label: lang === 'ar' ? 'تلقائي' : 'Auto',
                      title:
                        lang === 'ar'
                          ? 'وضع تلقائي حسب توقيت النهار والليل'
                          : lang === 'fr'
                            ? 'Automatique selon l’heure du jour et de la nuit'
                            : 'Automatic based on day & night hour',
                    },
                    {
                      id: 'light' as ThemeMode,
                      icon: Sun,
                      label: lang === 'ar' ? 'نهار' : lang === 'fr' ? 'Jour' : 'Day',
                      title:
                        lang === 'ar'
                          ? 'الوضع النهاري المشرق'
                          : lang === 'fr'
                            ? 'Mode Jour lumineux'
                            : 'Bright Day Mode',
                    },
                    {
                      id: 'dark' as ThemeMode,
                      icon: Moon,
                      label: lang === 'ar' ? 'ليل' : lang === 'fr' ? 'Nuit' : 'Night',
                      title:
                        lang === 'ar'
                          ? 'الوضع الليلي الفاخر'
                          : lang === 'fr'
                            ? 'Mode Nuit luxueux'
                            : 'Luxury Night Mode',
                    },
                  ]
                ).map((item) => {
                  const Icon = item.icon;
                  const active = themeMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSetThemeMode(item.id)}
                      aria-pressed={active}
                      title={item.title}
                      className={`h-8 px-1.5 2xl:px-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#D4AF37] text-[#050505] shadow-xs'
                          : 'text-theme-secondary hover:text-theme-gold'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden xl:inline">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Theme Button on Mobile / Small Tablet */}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={
                  lang === 'ar'
                    ? 'تبديل وضع العرض (تلقائي / نهار / ليل)'
                    : lang === 'fr'
                      ? 'Changer le thème (Auto / Jour / Nuit)'
                      : 'Switch display theme (Auto / Day / Night)'
                }
                title={
                  themeMode === 'auto'
                    ? lang === 'ar'
                      ? 'الوضع التلقائي حسب الساعة'
                      : lang === 'fr'
                        ? 'Mode Automatique'
                        : 'Auto Mode'
                    : theme === 'dark'
                      ? lang === 'ar'
                        ? 'الوضع الليلي'
                        : lang === 'fr'
                          ? 'Mode Nuit'
                          : 'Night Mode'
                      : lang === 'ar'
                        ? 'الوضع النهاري'
                        : lang === 'fr'
                          ? 'Mode Jour'
                          : 'Day Mode'
                }
                className="md:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors shrink-0 cursor-pointer relative"
              >
                {themeMode === 'auto' ? (
                  <Clock className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                ) : theme === 'dark' ? (
                  <Moon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                ) : (
                  <Sun className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                )}
              </button>

              <button
                type="button"
                data-cart-target="desktop"
                onClick={onOpenCart}
                className="flex items-center gap-1 sm:gap-1.5 2xl:gap-2 px-2.5 sm:px-3 2xl:px-4 h-9 2xl:h-10 rounded-xl btn-gold font-bold text-xs 2xl:text-sm shadow-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{translate(lang, 'cartBtn')}</span>
                <motion.span
                  key={cartCount}
                  initial={{ scale: 1.35 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="inline-flex items-center justify-center min-w-[19px] h-5 px-1.5 rounded-full bg-[#050505] text-[#D4AF37] text-[11px] font-extrabold tabular-nums"
                >
                  {cartCount}
                </motion.span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ANIMATED MOBILE NAVIGATION DRAWER */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-start"
          >
            <motion.nav
              key="mobile-nav-drawer"
              aria-label="Mobile navigation"
              initial={{ x: lang === 'ar' ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? '100%' : '-100%' }}
              transition={{ duration: 0.3, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-[84%] max-w-xs h-full bg-theme-elevated border-e border-theme shadow-2xl flex flex-col justify-between p-5 overflow-y-auto"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-theme">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-9 flex items-center justify-center shrink-0">
                      <SmartAssetImage
                        slotKey={theme === 'dark' ? 'monogramDark' : 'monogramLight'}
                        customAssets={customAssets}
                        alt="Maison Harmane"
                        className="w-full h-full object-contain"
                        isLogo
                        blendLogos={blendLogos}
                        fallbackType="monogram"
                        theme={theme}
                      />
                    </div>
                    <span className="flex flex-col items-center justify-center text-center shrink-0">
                      {isDefaultMaisonHarmane ? (
                        <MaisonHarmaneWordmark
                          className="h-[30px] w-auto text-theme-gold"
                          gradientId="mhDrawerWordmarkGold"
                        />
                      ) : (
                        <span
                          dir="ltr"
                          className="flex flex-col items-center justify-center text-center leading-[1.05] font-serif-luxury font-bold text-theme-gold"
                        >
                          {brandTop && (
                            <span className="text-[10px] tracking-[0.22em] ps-[0.22em] whitespace-nowrap">
                              {brandTop}
                            </span>
                          )}
                          <span className="text-sm tracking-[0.12em] ps-[0.12em] whitespace-nowrap">
                            {brandMain}
                          </span>
                        </span>
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Language Switcher for Mobile */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border border-theme bg-theme-card">
                  {(['ar', 'fr', 'en'] as Language[]).map((code) => {
                    const active = lang === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onSetLanguage(code)}
                        className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#D4AF37] text-[#050505]'
                            : 'text-theme-secondary hover:text-theme-gold'
                        }`}
                      >
                        {code === 'ar' ? 'العربية' : code === 'fr' ? 'FR' : 'EN'}
                      </button>
                    );
                  })}
                </div>

                {/* 3-Mode Auto / Day / Night Switcher for Mobile */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border border-theme bg-theme-card">
                  {(
                    [
                      {
                        id: 'auto' as ThemeMode,
                        icon: Clock,
                        label: lang === 'ar' ? 'تلقائي' : 'Auto',
                      },
                      {
                        id: 'light' as ThemeMode,
                        icon: Sun,
                        label: lang === 'ar' ? 'نهار' : lang === 'fr' ? 'Jour' : 'Day',
                      },
                      {
                        id: 'dark' as ThemeMode,
                        icon: Moon,
                        label: lang === 'ar' ? 'ليل' : lang === 'fr' ? 'Nuit' : 'Night',
                      },
                    ]
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = themeMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSetThemeMode(item.id)}
                        aria-pressed={active}
                        className={`py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#D4AF37] text-[#050505]'
                            : 'text-theme-secondary hover:text-theme-gold'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Luxury Sound Effects Toggle Row */}
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-pressed={soundEnabled}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-card flex items-center justify-between text-xs font-bold text-theme-primary hover:border-theme-strong transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-theme-gold shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-theme-muted shrink-0" />
                    )}
                    <span>
                      {lang === 'ar'
                        ? 'المؤثرات الصوتية الفاخرة'
                        : lang === 'fr'
                          ? 'Effets sonores de luxe'
                          : 'Luxury Sound Effects'}
                    </span>
                  </span>
                  <span
                    className={`text-[11px] font-extrabold ${
                      soundEnabled ? 'text-theme-gold' : 'text-theme-muted'
                    }`}
                  >
                    {soundEnabled
                      ? lang === 'ar'
                        ? 'مفعّل'
                        : lang === 'fr'
                          ? 'Activé'
                          : 'ON'
                      : lang === 'ar'
                        ? 'صامت'
                        : lang === 'fr'
                          ? 'Muet'
                          : 'OFF'}
                  </span>
                </button>

                {/* Navigation Links */}
                <div className="flex flex-col gap-1.5 text-sm font-bold">
                  <button
                    type="button"
                    onClick={() => handleMobileNav(onOpenSearch)}
                    className="w-full text-start px-3.5 py-2.5 rounded-xl border border-theme bg-theme-card text-theme-primary flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4 text-theme-gold shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'بحث فوري عن عطر أو نوتة...'
                        : lang === 'fr'
                          ? 'Rechercher un parfum...'
                          : 'Search perfumes or notes...'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMobileNav(onNavigateHome)}
                    className="w-full text-start px-3.5 py-2.5 rounded-xl hover:bg-theme-card text-theme-primary transition-colors cursor-pointer"
                  >
                    {translate(lang, 'navHome')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMobileNav(() => onScrollToSection('packsSection'))}
                    className="w-full text-start px-3.5 py-2.5 rounded-xl bg-theme-badge text-theme-gold border border-theme-strong cursor-pointer"
                  >
                    {translate(lang, 'navPacks')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMobileNav(() => onScrollToSection('catalogSection'))}
                    className="w-full text-start px-3.5 py-2.5 rounded-xl hover:bg-theme-card text-theme-primary transition-colors cursor-pointer"
                  >
                    {lang === 'ar'
                      ? `المجموعة (${PERFUMES.length})`
                      : `Collection (${PERFUMES.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleMobileNav(() =>
                        onOpenOrderTracking
                          ? onOpenOrderTracking()
                          : onScrollToSection('orderTrackingSection')
                      )
                    }
                    className="w-full text-start px-3.5 py-2.5 rounded-xl hover:bg-theme-card text-theme-primary flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <PackageSearch className="w-4 h-4 text-theme-gold shrink-0" />
                    <span>{translate(lang, 'navTrackOrder')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleMobileNav(() =>
                        onOpenQuizModal
                          ? onOpenQuizModal()
                          : onScrollToSection('maisonStudioHub')
                      )
                    }
                    className="w-full text-start px-3.5 py-2.5 rounded-xl hover:bg-theme-card text-theme-primary transition-colors cursor-pointer"
                  >
                    {translate(lang, 'navQuiz')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMobileNav(() => onScrollToSection('faqSection'))}
                    className="w-full text-start px-3.5 py-2.5 rounded-xl hover:bg-theme-card text-theme-primary transition-colors cursor-pointer"
                  >
                    {translate(lang, 'navFaq')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMobileNav(onOpenWishlist)}
                    className="w-full text-start px-3.5 py-2.5 rounded-xl hover:bg-theme-card text-theme-secondary flex items-center justify-between cursor-pointer"
                  >
                    <span>{translate(lang, 'wishlistTitle')}</span>
                    <span className="text-xs font-extrabold text-theme-gold tabular-nums">
                      {wishlistCount}
                    </span>
                  </button>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <PWAInstallButton lang={lang} variant="drawer" />
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                  <span dir="ltr" className="tabular-nums">
                    {waDisplay}
                  </span>
                </a>
                <a
                  href={`tel:${phoneHref}`}
                  className="w-full py-2.5 rounded-2xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <span>{lang === 'ar' ? 'الهاتف' : lang === 'fr' ? 'Tél' : 'Call'}</span>
                  <span dir="ltr" className="tabular-nums">
                    {phoneDisplay}
                  </span>
                </a>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
