import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Gift,
  Layers,
  Lock,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { STORE_CONFIG } from '../data/products';
import { translate } from '../data/translations';
import type { BrandLiveConfig, Language } from '../types/store';
import { buildWhatsAppClubUrl } from '../utils/assetDb';
import { HorizontalScrollRail } from './HorizontalScrollRail';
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
                ? 'رحلة طلبك في دار حرمن خطوة بخطوة'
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
        <HorizontalScrollRail
          variant="cards"
          fadeBg="page"
          wrapperClassName="-mx-4 lg:mx-0"
          scrollClassName="flex lg:grid lg:grid-cols-4 gap-3.5 sm:gap-5 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory px-4 lg:px-0 py-1 lg:py-0"
        >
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
        </HorizontalScrollRail>

        {/* Real Casablanca Customer Service Hours + Realistic Moroccan WhatsApp Order Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* Customer Care Hours & Direct Contact */}
          <div className="lg:col-span-7 rounded-2xl border border-theme-strong bg-theme-elevated px-5 py-5 sm:px-7 sm:py-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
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

              <div className="space-y-1.5">
                <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary">
                  {lang === 'ar'
                    ? 'عطار دار حرمن في الدار البيضاء رهن إشارتك'
                    : lang === 'fr'
                      ? 'Votre parfumeur à Casablanca à votre écoute'
                      : 'Our Perfumer in Casablanca at Your Service'}
                </h3>
                <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                  {lang === 'ar'
                    ? 'محتار بين عطرين؟ تواصل معنا مباشرة ونقترح عليك الأنسب لذوقك، لموسمك ولميزانيتك قبل أن تؤكد طلبك.'
                    : lang === 'fr'
                      ? 'Vous hésitez entre deux fragrances ? Écrivez-nous pour un avis sincère selon votre style et votre saison.'
                      : 'Deciding between two scents? Message us for honest guidance tailored to your taste, season, and occasion.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-theme-secondary tabular-nums pt-1">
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

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-theme">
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

          {/* Real Moroccan WhatsApp Order Conversation Preview */}
          <div className="lg:col-span-5 rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-theme">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#1EA952]/15 border border-[#1EA952]/35 text-[#1EA952] flex items-center justify-center shrink-0">
                  <WhatsAppIcon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-theme-primary truncate">
                    {lang === 'ar'
                      ? 'اطلب كما تكتب لشخص عزيز'
                      : lang === 'fr'
                        ? 'Commandez comme à un proche'
                        : 'Order Like Texting a Friend'}
                  </div>
                  <div className="text-[11px] text-theme-muted truncate">
                    {lang === 'ar'
                      ? 'مثال لمحادثة طلب حقيقية في أقل من دقيقتين'
                      : lang === 'fr'
                        ? 'Exemple réel de commande confirmée en 2 min'
                        : 'Real 2-minute order confirmation example'}
                  </div>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-[#1EA952] shrink-0" aria-hidden="true" />
            </div>

            {/* 3-Turn Realistic Moroccan Exchange */}
            <div className="space-y-2.5 text-xs leading-relaxed">
              {/* Bubble 1: Customer */}
              <div className="flex justify-start">
                <div className="max-w-[90%] rounded-2xl rounded-ts-sm border border-theme bg-theme-elevated px-3.5 py-2.5 text-theme-primary">
                  <p>
                    {lang === 'ar'
                      ? 'سلام خويا، بغيت باك 4 عطور للدار البيضاء: حرمن أفينتوس، حرمن بلو، حرمن سوفاج إلكسير، وحرمن أمواج.'
                      : lang === 'fr'
                        ? 'Salam, je voudrais le Pack 4 parfums à Casablanca : Harmane Aventus, Bleu, Sauvage Elixir et Amouage.'
                        : 'Hi! I would like the 4-perfume pack to Casablanca: Harmane Aventus, Bleu, Sauvage Elixir, and Amouage.'}
                  </p>
                  <span className="block mt-1 text-[10px] text-theme-muted tabular-nums text-end">
                    18:42
                  </span>
                </div>
              </div>

              {/* Bubble 2: Maison Harmane Concierge */}
              <div className="flex justify-end">
                <div className="max-w-[90%] rounded-2xl rounded-te-sm bg-[#1EA952]/14 border border-[#1EA952]/30 px-3.5 py-2.5 text-theme-primary">
                  <p>
                    {lang === 'ar'
                      ? 'مرحبا بك في دار حرمن! الثمن هو 200 درهم فقط والتوصيل مجاني لباب منزلك. عطينا غير الاسم والحي اللي فيه.'
                      : lang === 'fr'
                        ? 'Bienvenue chez Maison Harmane ! Total 200 MAD seulement avec livraison gratuite. Envoyez juste votre nom et quartier.'
                        : 'Welcome to Maison Harmane! Total is just 200 MAD with free shipping. Just share your name and area.'}
                  </p>
                  <span className="block mt-1 text-[10px] text-theme-muted tabular-nums text-end">
                    18:44 ✓✓
                  </span>
                </div>
              </div>

              {/* Bubble 3: Final COD Reassurance */}
              <div className="flex justify-end">
                <div className="max-w-[90%] rounded-2xl rounded-te-sm bg-[#D4AF37]/12 border border-[#D4AF37]/30 px-3.5 py-2 text-theme-primary">
                  <p className="font-semibold">
                    {lang === 'ar'
                      ? 'تم تسجيل طلبك! غداً يصلك المندوب، تفتح وتفحص الطرد قبل الأداء.'
                      : lang === 'fr'
                        ? 'Commande validée ! Livraison demain, vous vérifiez votre colis avant de payer.'
                        : 'Order confirmed! Courier arrives tomorrow — inspect your parcel before paying.'}
                  </p>
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                lang === 'ar'
                  ? 'السلام عليكم دار حرمن، بغيت نطلب باك 4 عطور بـ 200 درهم (التوصيل مجاني):'
                  : lang === 'fr'
                    ? 'Bonjour Maison Harmane, je souhaite commander le Pack 4 parfums à 200 MAD (livraison gratuite) :'
                    : 'Hello Maison Harmane, I would like to order the 4-perfume pack (200 MAD, free shipping):'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'ابدأ رسالتك الآن على واتساب'
                  : lang === 'fr'
                    ? 'Démarrer ma commande sur WhatsApp'
                    : 'Start Your WhatsApp Order Now'}
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. CALM LUXURY STUDIO TABBED HUB (QUIZ + LAYERING + DESKTOP GIFTS)
 * ========================================================================== */
export type StudioTabId = 'quiz' | 'layering' | 'gifts';

interface MaisonStudioTabbedHubProps {
  lang: Language;
  renderQuiz: () => ReactNode;
  renderLayeringLab: () => ReactNode;
  renderGiftConcierge: () => ReactNode;
}

export function MaisonStudioTabbedHub({
  lang,
  renderQuiz,
  renderLayeringLab,
  renderGiftConcierge,
}: MaisonStudioTabbedHubProps) {
  const [activeTab, setActiveTab] = useState<StudioTabId>('quiz');

  const tabs: Array<{
    id: StudioTabId;
    icon: typeof Sparkles;
    desktopOnly?: boolean;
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
      desktopOnly: true,
      label: {
        ar: 'خدمة الهدايا',
        fr: 'Conciergerie Cadeaux',
        en: 'Gift Concierge',
      },
    },
  ];

  return (
    <section
      id="maisonStudioHub"
      className="border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div
        id="scentQuizSection"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-4 sm:pb-5 space-y-4 sm:space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-semibold tracking-wider text-theme-gold">
              {lang === 'ar'
                ? 'استوديو دار حرمن التفاعلي'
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
                ? 'اكتشف العطر الأنسب لذوقك خلال 30 ثانية أو امزج عطرين معاً لتوقيع خاص بك.'
                : lang === 'fr'
                  ? 'Trouvez votre parfum idéal en 30 secondes ou créez votre duo signature en layering.'
                  : 'Find your ideal scent in 30 seconds or pair two fragrances into your own signature duo.'}
            </p>
          </div>

          {/* Clean Segmented Tab Bar (Crisp 2-Col on Mobile, 3-Tab Flex on Desktop) */}
          <div
            role="tablist"
            aria-label={lang === 'ar' ? 'أدوات استوديو دار حرمن' : 'Maison Studio Tools'}
            className="grid grid-cols-2 lg:flex items-center gap-1.5 p-1.5 rounded-2xl border border-theme bg-theme-card max-w-full"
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
                  className={`${
                    tab.desktopOnly ? 'hidden lg:inline-flex' : 'inline-flex'
                  } items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                      : 'text-theme-secondary hover:text-theme-primary hover:bg-theme-elevated'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label[lang]}</span>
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
      </div>
    </section>
  );
}

/* ============================================================================
 * 3. RESTORED PRIVATE WHATSAPP VIP CLUB (STRICTLY SEPARATE MEN & WOMEN GROUPS)
 * ========================================================================== */
interface WhatsAppVipClubSectionProps {
  lang: Language;
  brandConfig?: BrandLiveConfig | null;
}

export function WhatsAppVipClubSection({
  lang,
  brandConfig,
}: WhatsAppVipClubSectionProps) {
  const waNumber = brandConfig?.whatsappNumber?.trim() || STORE_CONFIG.whatsappPrimary;

  const menClubUrl = buildWhatsAppClubUrl(
    'men',
    waNumber,
    lang === 'ar'
      ? 'السلام عليكم دار حرمن، أرغب في الانضمام إلى نادي الواتساب الخاص بالرجال للاستفادة من الكوبونات والعروض الحصرية.'
      : lang === 'fr'
        ? 'Bonjour Maison Harmane, je souhaite rejoindre le Club Privé Hommes sur WhatsApp pour les coupons exclusifs.'
        : 'Hello Maison Harmane, I would like to join the Men’s Private WhatsApp Club for exclusive member coupons.',
    STORE_CONFIG.whatsappClubMenUrl
  );

  const womenClubUrl = buildWhatsAppClubUrl(
    'women',
    waNumber,
    lang === 'ar'
      ? 'السلام عليكم دار حرمن، أرغب في الانضمام إلى نادي الواتساب الخاص بالنساء (بدون اختلاط) للاستفادة من الكوبونات والعروض الحصرية.'
      : lang === 'fr'
        ? 'Bonjour Maison Harmane, je souhaite rejoindre le Club Privé Femmes (non-mixte) sur WhatsApp pour les coupons exclusifs.'
        : 'Hello Maison Harmane, I would like to join the Women’s Private WhatsApp Club (strictly separate) for exclusive coupons.',
    STORE_CONFIG.whatsappClubWomenUrl
  );

  const perks = [
    translate(lang, 'waVipPerk1'),
    translate(lang, 'waVipPerk2'),
    translate(lang, 'waVipPerk3'),
    translate(lang, 'waVipPerk4'),
  ];

  const clubs = [
    {
      id: 'men' as const,
      tag: translate(lang, 'waClubMenTag'),
      title: translate(lang, 'waClubMenTitle'),
      desc: translate(lang, 'waClubMenDesc'),
      perk1: translate(lang, 'waClubMenPerk1'),
      perk2: translate(lang, 'waClubMenPerk2'),
      btn: translate(lang, 'waClubMenBtn'),
      url: menClubUrl,
      accentBorder: 'border-[#D4AF37]/45 hover:border-[#D4AF37]',
    },
    {
      id: 'women' as const,
      tag: translate(lang, 'waClubWomenTag'),
      title: translate(lang, 'waClubWomenTitle'),
      desc: translate(lang, 'waClubWomenDesc'),
      perk1: translate(lang, 'waClubWomenPerk1'),
      perk2: translate(lang, 'waClubWomenPerk2'),
      btn: translate(lang, 'waClubWomenBtn'),
      url: womenClubUrl,
      accentBorder: 'border-[#D4AF37]/45 hover:border-[#D4AF37]',
    },
  ];

  return (
    <section
      id="whatsappClubSection"
      aria-label={translate(lang, 'waClubTitle')}
      className="py-14 sm:py-20 border-b border-theme bg-theme-elevated scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <RevealSection className="text-center max-w-2xl mx-auto space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{translate(lang, 'waClubEyebrow')}</span>
          </div>
          <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
            {translate(lang, 'waClubTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
            {translate(lang, 'waClubSubtitle')}
          </p>
        </RevealSection>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {clubs.map((club, idx) => (
            <motion.article
              key={club.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: LUXURY_EASE }}
              className={`rounded-3xl border ${club.accentBorder} bg-theme-card p-6 sm:p-7 shadow-luxury flex flex-col justify-between gap-5 transition-colors`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-theme-gold">
                    {club.tag}
                  </span>
                  <span className="w-9 h-9 rounded-full bg-[#1EA952]/12 border border-[#1EA952]/30 text-[#1EA952] flex items-center justify-center shrink-0">
                    <WhatsAppIcon className="w-4 h-4" />
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary">
                    {club.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {club.desc}
                  </p>
                </div>

                <ul className="space-y-2 pt-2 border-t border-theme text-xs sm:text-sm text-theme-primary">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-theme-gold shrink-0 mt-0.5" />
                    <span>{club.perk1}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-theme-gold shrink-0 mt-0.5" />
                    <span>{club.perk2}</span>
                  </li>
                </ul>
              </div>

              <a
                href={club.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] px-4 py-3 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>{club.btn}</span>
              </a>
            </motion.article>
          ))}
        </div>

        {/* Calm Privacy & Perks Strip */}
        <div className="rounded-2xl border border-theme bg-theme-card/80 px-5 py-4 text-center space-y-2.5">
          <div className="text-xs sm:text-sm font-bold text-theme-gold">
            {translate(lang, 'waVipMessageTitle')}
          </div>
          <p className="text-[11px] sm:text-xs text-theme-secondary max-w-3xl mx-auto leading-relaxed">
            {translate(lang, 'waVipMessageBody')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-[11px] font-bold text-theme-primary">
            {perks.map((perk, idx) => (
              <span key={idx} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>{perk}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

