import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Gift,
  Layers,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import atelierCraftImg from '../assets/images/ingredient_saffron_amber_1795946146107.webp';
import unboxingGiftImg from '../assets/images/story_unboxing_gift_1795946149549.webp';
import {
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  STORE_CONFIG,
} from '../data/products';
import type { BrandLiveConfig, CustomAssetsMap, Language, Theme } from '../types/store';
import { LUXURY_EASE, RevealSection } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

/* ============================================================================
 * HELPER: REAL CASABLANCA BUSINESS HOURS CHECK (HONEST LIVE STATUS, NO FAKE DOT)
 * ========================================================================== */
function getCasablancaSupportStatus(): {
  isOpen: boolean;
  localTimeLabel: string;
} {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Casablanca',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || '12');
    const minute = parts.find((p) => p.type === 'minute')?.value || '00';
    const isSunday = weekday === 'Sun';
    const isOpen = isSunday ? hour >= 11 && hour < 19 : hour >= 9 && hour < 21;

    return {
      isOpen,
      localTimeLabel: `${String(hour).padStart(2, '0')}:${minute}`,
    };
  } catch {
    return { isOpen: true, localTimeLabel: '' };
  }
}

/* ============================================================================
 * 1. ORDER JOURNEY STEP-BY-STEP + REAL CUSTOMER SUPPORT HOURS
 * ========================================================================== */
interface OrderJourneyAndHoursSectionProps {
  lang: Language;
  brandConfig?: BrandLiveConfig | null;
  onScrollToTrack: () => void;
}

export function OrderJourneyAndHoursSection({
  lang,
  brandConfig,
  onScrollToTrack,
}: OrderJourneyAndHoursSectionProps) {
  const waNumber = brandConfig?.whatsappNumber?.trim() || STORE_CONFIG.whatsappPrimary;
  const waDisplay = brandConfig?.whatsappDisplay?.trim() || STORE_CONFIG.whatsappPrimaryDisplay;
  const phoneDisplay = brandConfig?.phoneDisplay?.trim() || STORE_CONFIG.phonePrimaryDisplay;
  const phoneHref = phoneDisplay.replace(/[^+\d]/g, '') || STORE_CONFIG.phonePrimary;
  const supportStatus = useMemo(() => getCasablancaSupportStatus(), []);
  const ActionArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const steps = [
    {
      num: '01',
      icon: Phone,
      title: {
        ar: 'تأكيد سريع خلال 15–30 دقيقة',
        fr: 'Confirmation rapide en 15–30 min',
        en: 'Fast Confirmation in 15–30 min',
      },
      desc: {
        ar: 'فور تسجيل طلبك، يتواصل معك فريقنا بالدار البيضاء عبر واتساب أو الهاتف لتأكيد العطور والعنوان وموعد التسليم المناسب لك.',
        fr: 'Dès votre commande validée, notre équipe à Casablanca vous confirme vos parfums et l’adresse par WhatsApp ou téléphone.',
        en: 'Right after ordering, our Casablanca concierge confirms your scents, address, and preferred delivery window via WhatsApp or call.',
      },
      meta: {
        ar: 'بدون دفع مسبق',
        fr: 'Aucun paiement anticipé',
        en: 'No prepayment required',
      },
    },
    {
      num: '02',
      icon: PackageCheck,
      title: {
        ar: 'تجهيز وتغليف محكم ضد الكسر',
        fr: 'Préparation & emballage renforcé',
        en: 'Careful Atelier Packing',
      },
      desc: {
        ar: 'تُعبّأ القنينات السميكة بتركيز 30% Extrait وتُغلف بحماية مزدوجة مع بطاقة الطلب وبطاقة الإهداء المجانية إذا طلبتها.',
        fr: 'Vos flacons en verre épais (Extrait 30%) sont protégés en double couche avec votre carte cadeau si souhaitée.',
        en: 'Heavy-glass 30% Extrait flacons are double-cushioned inside rigid protective packaging with your optional gift card.',
      },
      meta: {
        ar: 'مراقبة جودة يدوية',
        fr: 'Contrôle qualité manuel',
        en: 'Hand-checked before dispatch',
      },
    },
    {
      num: '03',
      icon: Truck,
      title: {
        ar: 'شحن سريع مع تتبع مباشر',
        fr: 'Expédition express & suivi en direct',
        en: 'Express Shipping & Live Tracking',
      },
      desc: {
        ar: 'توصيل خلال 24 ساعة بالدار البيضاء والمدن الكبرى، و24–72 ساعة عمل لباقي مدن المغرب مع إمكانية تتبع رقم طلبك.',
        fr: 'Livraison 24h sur Casablanca et grandes villes, 24–72h ouvrées partout au Maroc avec suivi en temps réel via votre code.',
        en: '24h delivery in Casablanca & major cities, 24–72 business hours nationwide across Morocco with live order-code tracking.',
      },
      meta: {
        ar: 'تتبع حي برقم #MH',
        fr: 'Suivi direct par code #MH',
        en: 'Live #MH order tracking',
      },
    },
    {
      num: '04',
      icon: ShieldCheck,
      title: {
        ar: 'افحص طردك ثم ادفع نقداً',
        fr: 'Vérifiez votre colis puis payez',
        en: 'Inspect First, Pay in Cash',
      },
      desc: {
        ar: 'لك كامل الحق في فتح الطرد والتأكد من العطور والأحجام أمام المندوب قبل دفع أي درهم، مع حق الاستبدال أو الإرجاع خلال 7 أيام للقنينات غير المفتوحة.',
        fr: 'Vous avez le droit d’ouvrir et vérifier vos parfums devant le livreur avant de régler en espèces, avec retour sous 7 jours (flacon non ouvert).',
        en: 'Open and inspect your bottles in front of the courier before paying a single dirham, backed by our 7-day unopened return & exchange policy.',
      },
      meta: {
        ar: 'استبدال وإرجاع 7 أيام',
        fr: 'Retour & échange 7 jours',
        en: '7-day return & exchange',
      },
    },
  ];

  return (
    <section
      id="orderJourneySection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <RevealSection className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold tracking-wider text-theme-gold">
              {lang === 'ar'
                ? 'وضوح كامل قبل وبعد الشراء'
                : lang === 'fr'
                  ? 'Transparence avant et après commande'
                  : 'Complete Clarity From Click to Delivery'}
            </div>
            <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
              {lang === 'ar'
                ? 'رحلة طلبك في ميزون حرمن خطوة بخطوة'
                : lang === 'fr'
                  ? 'Le Parcours de Votre Commande Étape par Étape'
                  : 'Your Order Journey, Step by Step'}
            </h2>
            <p className="text-sm text-theme-secondary leading-relaxed">
              {lang === 'ar'
                ? 'نعرف أن الثقة في الشراء أونلاين بالمغرب تبدأ بالوضوح. إليك بالضبط ما يحدث من لحظة تأكيد طلبك حتى وصول العطر إلى يديك.'
                : lang === 'fr'
                  ? 'Acheter un parfum en ligne exige une confiance totale. Voici exactement comment nous préparons et livrons chaque commande au Maroc.'
                  : 'Confidence starts with clarity. Here is exactly what happens from the moment you submit your order until your bottles arrive.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onScrollToTrack}
            className="self-start lg:self-auto px-5 py-2.5 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-gold text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {lang === 'ar'
                ? 'تتبّع طلبك الحالي'
                : lang === 'fr'
                  ? 'Suivre une commande'
                  : 'Track an Existing Order'}
            </span>
            <ActionArrow className="w-4 h-4 shrink-0" />
          </button>
        </RevealSection>

        {/* 4-Step Editorial Timeline (Horizontal Rail on Mobile/Tablet, 4-Col Grid on Desktop) */}
        <div className="flex lg:grid lg:grid-cols-4 gap-3.5 sm:gap-5 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 py-1 lg:py-0">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.article
                key={step.num}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: LUXURY_EASE }}
                className="w-[248px] sm:w-[272px] lg:w-auto shrink-0 snap-start rounded-2xl border border-theme bg-theme-card p-5 sm:p-6 flex flex-col justify-between gap-4 sm:gap-5 hover:border-theme-strong transition-colors"
              >
                <div className="space-y-3.5 sm:space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-bold text-theme-gold tabular-nums">
                      {step.num}.
                    </span>
                    <Icon className="w-4 h-4 text-theme-gold shrink-0" aria-hidden="true" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-serif-luxury text-base sm:text-lg font-bold text-theme-primary leading-snug">
                      {step.title[lang]}
                    </h3>
                    <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                      {step.desc[lang]}
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-theme text-[11px] font-semibold text-theme-muted">
                  {step.meta[lang]}
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Real Casablanca Customer Service Hours & Direct Concierge Strip */}
        <div className="rounded-2xl border border-theme-strong bg-theme-elevated px-5 py-5 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-theme-gold">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'خدمة الزبناء وتأكيد الطلبات'
                    : lang === 'fr'
                      ? 'Service Client & Confirmation'
                      : 'Customer Care & Order Confirmation'}
                </span>
              </span>
              <span className="text-theme-muted" aria-hidden="true">
                ·
              </span>
              <span
                className={
                  supportStatus.isOpen ? 'text-emerald-500 font-bold' : 'text-theme-secondary'
                }
              >
                {supportStatus.isOpen
                  ? lang === 'ar'
                    ? `متاحون الآن للرد (${supportStatus.localTimeLabel} بتوقيت المغرب)`
                    : lang === 'fr'
                      ? `Équipe disponible maintenant (${supportStatus.localTimeLabel} Maroc)`
                      : `Team available now (${supportStatus.localTimeLabel} Morocco time)`
                  : lang === 'ar'
                    ? 'خارج أوقات العمل حالياً — سجّل طلبك وسنتصل بك أول الصباح'
                    : lang === 'fr'
                      ? 'Hors horaires — commandez librement, rappel dès l’ouverture'
                      : 'After hours — place your order anytime for first-morning callback'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-theme-secondary tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold text-theme-primary">
                <MapPin className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                {lang === 'ar'
                  ? 'انطلاق الشحن: الدار البيضاء، المغرب'
                  : lang === 'fr'
                    ? 'Départ expéditions : Casablanca, Maroc'
                    : 'Dispatched from Casablanca, Morocco'}
              </span>
              <span className="text-theme-muted" aria-hidden="true">
                ·
              </span>
              <span>
                {lang === 'ar'
                  ? 'الإثنين – السبت: 09:00 – 21:00'
                  : lang === 'fr'
                    ? 'Lun – Sam : 09h00 – 21h00'
                    : 'Mon – Sat: 09:00 – 21:00'}
              </span>
              <span className="text-theme-muted" aria-hidden="true">
                ·
              </span>
              <span>
                {lang === 'ar'
                  ? 'الأحد: 11:00 – 19:00'
                  : lang === 'fr'
                    ? 'Dim : 11h00 – 19h00'
                    : 'Sun: 11:00 – 19:00'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={`https://wa.me/${waNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span dir="ltr" className="tabular-nums">
                {waDisplay}
              </span>
            </a>
            <a
              href={`tel:${phoneHref}`}
              className="px-4 py-2.5 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-theme-gold shrink-0" />
              <span dir="ltr" className="tabular-nums">
                {phoneDisplay}
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. REAL PACKAGING & DELIVERY PROOF GALLERY (HORIZONTAL STRIP — READY FOR REAL PHOTOS)
 * ========================================================================== */
interface RealPackagingProofStripProps {
  lang: Language;
  theme?: Theme;
  customAssets?: CustomAssetsMap;
}

export function RealPackagingProofStrip({
  lang,
  customAssets,
}: RealPackagingProofStripProps) {
  const proofCards = [
    {
      id: 'packaging',
      img: customAssets?.proofPackaging || unboxingGiftImg,
      isContain: false,
      kicker: {
        ar: 'التغليف الملكي',
        fr: 'Écrin & Emballage',
        en: 'Royal Packaging',
      },
      title: {
        ar: 'علبة محكمة وحماية مزدوجة ضد الكسر',
        fr: 'Boîte rigide & double protection',
        en: 'Rigid Box & Double Protection',
      },
      caption: {
        ar: 'كل طلب يُغلف يدوياً في الدار البيضاء ليصلك في أبهى حلة.',
        fr: 'Chaque commande est emballée à la main à Casablanca.',
        en: 'Every order is hand-packed in Casablanca for safe arrival.',
      },
    },
    {
      id: 'flacon-black',
      img: customAssets?.['proofBottle'] || OFFICIAL_BOTTLE_BLACK_CUTOUT,
      isContain: !customAssets?.['proofBottle'],
      kicker: {
        ar: 'زجاج سميك 30%',
        fr: 'Flacon Verre Épais',
        en: 'Heavy-Glass Flacon',
      },
      title: {
        ar: 'قنينات Extrait de Parfum بلمسة فاخرة',
        fr: 'Flacons Extrait de Parfum 30%',
        en: 'Signature 30% Extrait Flacons',
      },
      caption: {
        ar: 'بخّاخ ناعم يوزّع العطر بدقة وتركيز عالٍ يدوم لساعات.',
        fr: 'Vaporisateur fin haute précision à tenue longue durée.',
        en: 'Fine mist atomizer built for rich, all-day longevity.',
      },
    },
    {
      id: 'craft',
      img: customAssets?.['proofCraft'] || atelierCraftImg,
      isContain: false,
      kicker: {
        ar: 'تعتيق الزيوت',
        fr: 'Macération Atelier',
        en: 'Oil Maceration',
      },
      title: {
        ar: 'مكوّنات نقية وتعتيق متوازن للثبات',
        fr: 'Essences nobles & macération soignée',
        en: 'Pure Oils & Careful Maceration',
      },
      caption: {
        ar: 'زيوت عطرية مركزة ومعتّقة لتمنحك فوحاناً متدرجاً وصادقاً.',
        fr: 'Essences concentrées pour un sillage authentique.',
        en: 'Concentrated oils aged for a true, lasting sillage.',
      },
    },
    {
      id: 'delivery',
      img: customAssets?.['proofDelivery'] || OFFICIAL_BOTTLE_BEIGE_CUTOUT,
      isContain: !customAssets?.['proofDelivery'],
      kicker: {
        ar: 'توصيل موثّق بالمغرب',
        fr: 'Livraison Vérifiée',
        en: 'Verified Morocco Delivery',
      },
      title: {
        ar: 'فحص الطرد قبل الأداء عند الاستلام',
        fr: 'Vérification avant paiement COD',
        en: 'Inspect Parcel Before Paying',
      },
      caption: {
        ar: 'شحن سريع خلال 24–72 ساعة لكل المدن مع تأكيد عبر واتساب.',
        fr: 'Livraison 24–72h partout au Maroc avec suivi WhatsApp.',
        en: '24–72h express delivery across Morocco with WhatsApp support.',
      },
    },
  ];

  return (
    <section
      id="packagingProofSection"
      className="py-10 sm:py-14 border-b border-theme bg-theme-elevated scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <RevealSection className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-theme-gold">
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'من الأتيليه حتى باب منزلك'
                  : lang === 'fr'
                    ? 'De l’Atelier Jusqu’à Votre Porte'
                    : 'From Our Atelier to Your Door'}
              </span>
            </div>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary [text-wrap:balance]">
              {lang === 'ar'
                ? 'جودة التغليف وتوثيق طلبات زبنائنا في المغرب'
                : lang === 'fr'
                  ? 'Qualité d’Emballage & Livraisons Réelles au Maroc'
                  : 'Real Packaging Craft & Verified Morocco Deliveries'}
            </h2>
          </div>
          <p className="text-xs text-theme-muted max-w-sm">
            {lang === 'ar'
              ? 'نحرص أن يصلك عطرك بنفس الفخامة التي تراها — مع حق فتح الطرد وفحصه قبل الدفع.'
              : lang === 'fr'
                ? 'Chaque colis arrive intact et soigné — avec droit de vérification avant règlement.'
                : 'Every parcel arrives protected and gift-ready — inspect before you pay.'}
          </p>
        </RevealSection>

        <div className="flex lg:grid lg:grid-cols-4 gap-3.5 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 py-1 lg:py-0">
          {proofCards.map((card) => (
            <article
              key={card.id}
              className="w-[238px] sm:w-[260px] lg:w-auto shrink-0 snap-start rounded-2xl border border-theme bg-theme-card overflow-hidden flex flex-col hover:border-theme-strong transition-colors"
            >
              <div className="relative aspect-[4/3] w-full bg-[#090806] overflow-hidden border-b border-theme">
                <img
                  src={card.img}
                  alt={card.title[lang]}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className={
                    card.isContain
                      ? 'w-full h-full object-contain object-center p-3'
                      : 'w-full h-full object-cover object-center'
                  }
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
                />
                <span className="absolute bottom-2.5 start-3 text-[11px] font-bold text-[#F3D77D]">
                  {card.kicker[lang]}
                </span>
              </div>
              <div className="p-4 space-y-1.5 flex-1">
                <h3 className="font-serif-luxury text-sm sm:text-base font-bold text-theme-primary leading-snug">
                  {card.title[lang]}
                </h3>
                <p className="text-xs text-theme-secondary leading-relaxed">
                  {card.caption[lang]}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 3. CALM LUXURY STUDIO TABBED HUB (QUIZ + LAYERING + GIFTS + SPRITZ IN ONE PLACE)
 * ========================================================================== */
export type StudioTabId = 'quiz' | 'layering' | 'gifts' | 'spritz';

interface MaisonStudioTabbedHubProps {
  lang: Language;
  renderQuiz: () => ReactNode;
  renderLayeringLab: () => ReactNode;
  renderGiftConcierge: () => ReactNode;
  renderSpritzShowcase: () => ReactNode;
}

export function MaisonStudioTabbedHub({
  lang,
  renderQuiz,
  renderLayeringLab,
  renderGiftConcierge,
  renderSpritzShowcase,
}: MaisonStudioTabbedHubProps) {
  const [activeTab, setActiveTab] = useState<StudioTabId>('quiz');

  const tabs: Array<{
    id: StudioTabId;
    icon: typeof Sparkles;
    label: Record<Language, string>;
  }> = [
    {
      id: 'quiz',
      icon: Sparkles,
      label: {
        ar: 'اختبار عطرك (30 ثانية)',
        fr: 'Quiz Parfum (30s)',
        en: 'Scent Quiz (30s)',
      },
    },
    {
      id: 'layering',
      icon: Layers,
      label: {
        ar: 'مختبر المزج',
        fr: 'Atelier Layering',
        en: 'Layering Lab',
      },
    },
    {
      id: 'gifts',
      icon: Gift,
      label: {
        ar: 'خدمة الهدايا',
        fr: 'Conciergerie Cadeaux',
        en: 'Gift Concierge',
      },
    },
    {
      id: 'spritz',
      icon: ShieldCheck,
      label: {
        ar: 'الرش التفاعلي',
        fr: 'Expérience Spritz',
        en: 'Interactive Spritz',
      },
    },
  ];

  return (
    <section
      id="maisonStudioHub"
      className="border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div id="scentQuizSection" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-semibold tracking-wider text-theme-gold">
              {lang === 'ar'
                ? 'استوديو ميزون حرمن التفاعلي'
                : lang === 'fr'
                  ? 'Studio Interactif Maison Harmane'
                  : 'Maison Harmane Interactive Studio'}
            </div>
            <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
              {lang === 'ar'
                ? 'اكتشف عطرك وخصّص تجربتك في مكان واحد'
                : lang === 'fr'
                  ? 'Trouvez Votre Parfum & Créez Votre Expérience'
                  : 'Find Your Scent & Personalize Your Ritual'}
            </h2>
            <p className="text-xs sm:text-sm text-theme-secondary">
              {lang === 'ar'
                ? 'تنقّل بسلاسة بين اختبار اكتشاف العطر، مزج عطرين معاً، تجهيز بطاقة هدية ملكية، والرش التفاعلي.'
                : lang === 'fr'
                  ? 'Passez librement du quiz parfum au layering duo, à la carte cadeau royale et au spritz interactif.'
                  : 'Switch effortlessly between our 30s scent finder, layering lab, bespoke gift cards, and interactive spritz.'}
            </p>
          </div>

          {/* Clean Segmented Tab Bar */}
          <div
            role="tablist"
            aria-label={lang === 'ar' ? 'أدوات استوديو ميزون حرمن' : 'Maison Studio Tools'}
            className="flex items-center gap-1.5 p-1.5 rounded-2xl border border-theme bg-theme-card overflow-x-auto no-scrollbar max-w-full"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                      : 'text-theme-secondary hover:text-theme-primary hover:bg-theme-elevated'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label[lang]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Studio Panel */}
      <div>
        {activeTab === 'quiz' && renderQuiz()}
        {activeTab === 'layering' && renderLayeringLab()}
        {activeTab === 'gifts' && renderGiftConcierge()}
        {activeTab === 'spritz' && renderSpritzShowcase()}
      </div>
    </section>
  );
}
