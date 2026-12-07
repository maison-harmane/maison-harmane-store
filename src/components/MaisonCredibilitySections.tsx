import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Expand,
  Gift,
  Layers,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import storyUnboxingImg from '../assets/images/story_unboxing_gift_1795946149549.jpg';
import atomizerMistImg from '../assets/images/mh_bottle_black_dark_1795884026783.jpg';
import atelierCraftImg from '../assets/images/ingredient_saffron_amber_1795946146107.jpg';
import bottleInHandImg from '../assets/images/mh_bottle_beige_dark_1795884027436.jpg';
import { STORE_CONFIG } from '../data/products';
import type { BrandLiveConfig, Language } from '../types/store';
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

        {/* 4-Step Editorial Timeline Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.article
                key={step.num}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: LUXURY_EASE }}
                className="rounded-2xl border border-theme bg-theme-card p-6 flex flex-col justify-between gap-5 hover:border-theme-strong transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-bold text-theme-gold tabular-nums">
                      {step.num}.
                    </span>
                    <Icon className="w-4 h-4 text-theme-gold shrink-0" aria-hidden="true" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-serif-luxury text-lg font-bold text-theme-primary leading-snug">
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
 * 2. REAL UNBOXING, ATOMIZER & BOTTLE-IN-HAND PROOF GALLERY (WITH LIGHTBOX)
 * ========================================================================== */
interface RealProofGallerySectionProps {
  lang: Language;
  onScrollToTestimonials: () => void;
  onScrollToTransparency: () => void;
}

export function RealProofGallerySection({
  lang,
  onScrollToTestimonials,
  onScrollToTransparency,
}: RealProofGallerySectionProps) {
  const [activeLightboxIdx, setActiveLightboxIdx] = useState<number | null>(null);

  const galleryItems = [
    {
      id: 'unboxing',
      img: storyUnboxingImg,
      kicker: {
        ar: 'التغليف وتجربة الاستلام',
        fr: 'Coffret & Expérience Unboxing',
        en: 'Packaging & Unboxing Ritual',
      },
      title: {
        ar: 'تغليف فخم ومحمي جاهز للإهداء',
        fr: 'Présentation soignée prête à offrir',
        en: 'Protective, Gift-Ready Presentation',
      },
      caption: {
        ar: 'كل طلب يُغلف بعناية وحماية مزدوجة ليصل سليماً ومحمياً إلى باب منزلك في جميع مدن المغرب.',
        fr: 'Chaque commande est emballée avec double protection pour arriver intacte partout au Maroc.',
        en: 'Every order is carefully double-cushioned to arrive safely anywhere in Morocco.',
      },
    },
    {
      id: 'atomizer',
      img: atomizerMistImg,
      kicker: {
        ar: 'بخاخ Micro-Mist دقيق',
        fr: 'Vaporisateur Micro-Mist Précis',
        en: 'Precision Fine-Mist Atomizer',
      },
      title: {
        ar: 'انتشار ناعم يوزّع زيت 30% Extrait بتوازن',
        fr: 'Diffusion fine qui sublime l’Extrait 30%',
        en: 'Ultra-Fine Diffusion for 30% Extrait Oils',
      },
      caption: {
        ar: 'رشتان فقط تكفيان بفضل بخاخ عالي الضغط يوزع العطر كضباب حريري دون بقع على الملابس.',
        fr: 'Deux pulvérisations suffisent grâce à une brume fine qui respecte vos tissus.',
        en: 'High-pressure golden mist spreads evenly without pooling or staining fabrics.',
      },
    },
    {
      id: 'scale',
      img: bottleInHandImg,
      kicker: {
        ar: 'الأحجام الحقيقية في اليد',
        fr: 'Proportions Réelles en Main',
        en: 'True-to-Life Bottle Scale in Hand',
      },
      title: {
        ar: 'زجاج سميك وثابت: 100ml و50ml و30ml وعينات 5ml',
        fr: 'Verre épais signature : 100ml, 50ml, 30ml et 5ml',
        en: 'Heavy Glass Craft Across Every Format',
      },
      caption: {
        ar: 'زجاج ثقيل بغطاء متين يمنحك فخامة الاستخدام اليومي ويحفظ جودة العطر من الحرارة والضوء.',
        fr: 'Verre lourd et capot ajusté pour protéger durablement la richesse de vos essences.',
        en: 'Substantial thick glass and snug caps preserve your fragrance from light and heat.',
      },
    },
  ];

  const activeItem = activeLightboxIdx !== null ? galleryItems[activeLightboxIdx] : null;

  return (
    <section
      id="realProofGallerySection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-elevated scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold tracking-wider text-theme-gold">
              {lang === 'ar'
                ? 'جودة ملموسة عن قرب'
                : lang === 'fr'
                  ? 'Qualité Visible de Près'
                  : 'Tangible Craft Up Close'}
            </div>
            <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
              {lang === 'ar'
                ? 'التغليف، البخاخ، وحجم القنينة في الواقع'
                : lang === 'fr'
                  ? 'L’Emballage, le Vaporisateur & le Flacon en Réel'
                  : 'Packaging, Atomizer & Real Bottle Presence'}
            </h2>
            <p className="text-sm text-theme-secondary leading-relaxed">
              {lang === 'ar'
                ? 'اضغط على أي صورة لتكبير التفاصيل — ما تراه هنا هو نفس مستوى العناية والجودة التي تفحصها بيدك قبل الأداء.'
                : lang === 'fr'
                  ? 'Cliquez sur une photo pour zoomer — ce que vous voyez reflète le soin exact vérifié à la livraison.'
                  : 'Tap any frame to inspect up close — reflecting the exact care you inspect in person before paying.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <button
              type="button"
              onClick={onScrollToTransparency}
              className="text-theme-gold hover:underline cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar'
                ? 'حاسبة التوصيل لمدينتك'
                : lang === 'fr'
                  ? 'Calculer la livraison'
                  : 'Check City Delivery'}
            </button>
            <span className="text-theme-muted" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onScrollToTestimonials}
              className="text-theme-secondary hover:text-theme-gold hover:underline cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar'
                ? 'قراءة آراء الزبناء الموثّقة'
                : lang === 'fr'
                  ? 'Lire les avis clients vérifiés'
                  : 'Read Verified Reviews'}
            </button>
          </div>
        </RevealSection>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {galleryItems.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.07, ease: LUXURY_EASE }}
              className="group rounded-2xl border border-theme bg-theme-card overflow-hidden flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => setActiveLightboxIdx(idx)}
                  aria-label={item.title[lang]}
                  className="relative block w-full aspect-[4/3] overflow-hidden bg-theme-elevated cursor-zoom-in"
                >
                  <img
                    src={item.img}
                    alt={item.title[lang]}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                  <span className="absolute top-3 end-3 w-8 h-8 rounded-lg bg-black/55 backdrop-blur-sm text-white flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity">
                    <Expand className="w-4 h-4" />
                  </span>
                  <div className="absolute bottom-3 inset-x-4 text-start text-[11px] font-semibold text-[#F5EFE6]">
                    {item.kicker[lang]}
                  </div>
                </button>

                <div className="p-5 space-y-2">
                  <h3 className="font-serif-luxury text-lg font-bold text-theme-primary leading-snug">
                    {item.title[lang]}
                  </h3>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {item.caption[lang]}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-4 pt-2 border-t border-theme flex items-center justify-between text-[11px] text-theme-muted">
                <span className="inline-flex items-center gap-1.5 font-semibold text-theme-primary">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  {lang === 'ar'
                    ? 'تفحصه بنفسك قبل الدفع'
                    : lang === 'fr'
                      ? 'Vérifiable avant paiement'
                      : 'Inspect before paying'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveLightboxIdx(idx)}
                  className="font-bold text-theme-gold hover:underline cursor-pointer"
                >
                  {lang === 'ar' ? 'تكبير' : lang === 'fr' ? 'Zoomer' : 'Zoom'}
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setActiveLightboxIdx(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl rounded-2xl border border-[#D4AF37]/40 bg-theme-elevated overflow-hidden shadow-2xl"
            >
              <div className="relative aspect-[4/3] bg-black">
                <img
                  src={activeItem.img}
                  alt={activeItem.title[lang]}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setActiveLightboxIdx(null)}
                  aria-label="Close preview"
                  className="absolute top-3 end-3 w-10 h-10 rounded-xl bg-black/70 text-white hover:text-[#D4AF37] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 sm:p-6 space-y-1.5">
                <div className="text-xs font-semibold text-theme-gold">
                  {activeItem.kicker[lang]}
                </div>
                <h3 className="font-serif-luxury text-xl font-bold text-theme-primary">
                  {activeItem.title[lang]}
                </h3>
                <p className="text-sm text-theme-secondary leading-relaxed">
                  {activeItem.caption[lang]}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ============================================================================
 * 3. EDITORIAL MAISON HARMANE STORY & HONEST COMMERCE MANIFESTO
 * ========================================================================== */
interface EditorialMaisonStorySectionProps {
  lang: Language;
  onScrollToCatalog: () => void;
  onScrollToDiscovery: () => void;
}

export function EditorialMaisonStorySection({
  lang,
  onScrollToCatalog,
  onScrollToDiscovery,
}: EditorialMaisonStorySectionProps) {
  const ActionArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section
      id="maisonEditorialStory"
      className="py-14 sm:py-20 border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-theme-strong bg-theme-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Editorial Documentary Photograph */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-theme-elevated">
            <img
              src={atelierCraftImg}
              alt={
                lang === 'ar'
                  ? 'طاولة تحضير وتعتيق زيوت ميزون حرمن العطرية في الدار البيضاء'
                  : 'Maison Harmane Casablanca perfume oil blending and maceration bench'
              }
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-5 inset-x-5 text-[#F5EFE6] space-y-1">
              <div className="text-[11px] font-semibold text-[#F3D77D]">
                {lang === 'ar'
                  ? 'الدار البيضاء · المغرب'
                  : lang === 'fr'
                    ? 'Casablanca · Maroc'
                    : 'Casablanca · Morocco'}
              </div>
              <div className="font-serif-luxury text-lg font-bold">
                {lang === 'ar'
                  ? 'أتيليه ميزون حرمن — فلسفة الزيت قبل الدعاية'
                  : lang === 'fr'
                    ? 'Atelier Maison Harmane — L’Essence avant le Marketing'
                    : 'Maison Harmane Atelier — Oil First, Never Hype'}
              </div>
            </div>
          </div>

          {/* Editorial Brand Manifesto */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-theme-gold">
                <span>
                  {lang === 'ar'
                    ? 'قصة الدار ووعد الأمانة'
                    : lang === 'fr'
                      ? 'L’Histoire de la Maison'
                      : 'The Maison Story & Pledge'}
                </span>
                <span className="text-theme-muted" aria-hidden="true">
                  ·
                </span>
                <span className="text-theme-muted font-mono">Extrait 30%</span>
              </div>

              <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary leading-tight [text-wrap:balance]">
                {lang === 'ar'
                  ? 'أسّسنا ميزون حرمن لتدفع ثمن العطر الحقيقي لا ثمن الإعلانات'
                  : lang === 'fr'
                    ? 'Nous avons créé Maison Harmane pour payer l’essence réelle, jamais le superflu'
                    : 'Founded so you pay for pure fragrance oil, never celebrity ad markups'}
              </h2>

              <div className="space-y-3.5 text-sm sm:text-[15px] text-theme-secondary leading-relaxed max-w-2xl">
                <p>
                  {lang === 'ar'
                    ? 'في سوق العطور التقليدي، يذهب أغلب السعر نحو قوالب زجاجية دعائية وحملات إشهارية ضخمة. في ميزون حرمن، عكسنا القاعدة: اخترنا قنينتين موحّدتين من الزجاج السميك (السوداء والبيج) ووجّهنا كل اهتمامنا نحو جودة الزيوت العطرية النقية بتركيز 30% Extrait de Parfum مع فترة تعتيق تمنحك ثباتاً صادقاً يرافقك طوال اليوم.'
                    : lang === 'fr'
                      ? 'Dans la parfumerie classique, l’essentiel du prix finance les campagnes publicitaires et des flacons coûteux. Chez Maison Harmane, nous avons inversé la logique : deux flacons architecturaux en verre épais, afin d’investir dans des essences Extrait de Parfum 30% macérées pour une tenue sincère.'
                      : 'In traditional perfumery, most of the retail price pays for celebrity ads and novelty bottles. At Maison Harmane, we reversed that equation: two heavy-glass signature flacons so our investment goes directly into 30% Extrait de Parfum oils macerated for honest, all-day longevity.'}
                </p>
                <p>
                  {lang === 'ar'
                    ? 'عهدنا بسيط وواضح: أسعار شفافة وموحّدة لكل عطورنا (50 درهم لـ 30ml، 80 درهم لـ 50ml، و120 درهم لـ 100ml)، حق فحص الطرد قبل الأداء عند الاستلام، وحق الاستبدال أو الإرجاع خلال 7 أيام للقنينات غير المفتوحة وفق القانون 31-08.'
                    : lang === 'fr'
                      ? 'Notre promesse est simple : des tarifs transparents et uniques (50 MAD en 30ml, 80 MAD en 50ml, 120 MAD en 100ml), la vérification du colis avant paiement à la livraison et un droit de retour/échange de 7 jours (non ouvert).'
                      : 'Our promise is straightforward: transparent unified pricing (50 MAD for 30ml, 80 MAD for 50ml, 120 MAD for 100ml), inspection before cash payment on delivery, and a 7-day unopened return & exchange policy.'}
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-theme flex flex-col sm:flex-row sm:items-end justify-between gap-5">
              <div className="space-y-1">
                <div className="font-serif-luxury italic text-xl sm:text-2xl text-theme-gold">
                  Maison Harmane
                </div>
                <div className="text-xs text-theme-muted">
                  {lang === 'ar'
                    ? 'دار ميزون حرمن للعطور · الدار البيضاء، المغرب'
                    : lang === 'fr'
                      ? 'Maison Harmane Parfums · Casablanca, Maroc'
                      : 'Maison Harmane Perfumes · Casablanca, Morocco'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onScrollToCatalog}
                  className="btn-gold px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {lang === 'ar'
                      ? 'تصفّح الكتالوج الكامل'
                      : lang === 'fr'
                        ? 'Explorer le Catalogue'
                        : 'Browse Full Catalog'}
                  </span>
                  <ActionArrow className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={onScrollToDiscovery}
                  className="px-4 py-2.5 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold font-bold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  {lang === 'ar'
                    ? 'جرّب 10 عينات أولاً'
                    : lang === 'fr'
                      ? 'Tester 10 Échantillons'
                      : 'Try 10 Samples First'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. CALM LUXURY STUDIO TABBED HUB (CONSOLIDATES SECONDARY INTERACTIVE TOOLS)
 * Reduces mobile scroll fatigue while preserving 100% of interactive features!
 * ========================================================================== */
export type StudioTabId = 'mood' | 'layering' | 'gifts' | 'spritz';

interface MaisonStudioTabbedHubProps {
  lang: Language;
  renderMoodBoard: () => ReactNode;
  renderLayeringLab: () => ReactNode;
  renderGiftConcierge: () => ReactNode;
  renderSpritzShowcase: () => ReactNode;
}

export function MaisonStudioTabbedHub({
  lang,
  renderMoodBoard,
  renderLayeringLab,
  renderGiftConcierge,
  renderSpritzShowcase,
}: MaisonStudioTabbedHubProps) {
  const [activeTab, setActiveTab] = useState<StudioTabId>('mood');

  const tabs: Array<{
    id: StudioTabId;
    icon: typeof Sparkles;
    label: Record<Language, string>;
  }> = [
    {
      id: 'mood',
      icon: Sparkles,
      label: {
        ar: 'المزاج العطري',
        fr: 'Humeur Olfactive',
        en: 'Scent Moods',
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
        ar: 'تجربة الرش التفاعلية',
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-18 pb-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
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
                ? 'صمّم تجربتك العطرية بهدوء في مكان واحد'
                : lang === 'fr'
                  ? 'Créez Votre Signature Olfactive en Un Seul Espace'
                  : 'Craft Your Fragrance Experience in One Calm Space'}
            </h2>
            <p className="text-sm text-theme-secondary">
              {lang === 'ar'
                ? 'تنقّل بسلاسة بين اكتشاف المزاج العطري، مزج عطرين معاً، تجهيز بطاقة هدية ملكية، وتجربة الرش.'
                : lang === 'fr'
                  ? 'Passez librement entre l’humeur olfactive, le layering duo, la carte cadeau et l’essai interactif.'
                  : 'Switch effortlessly between mood discovery, scent layering, bespoke gift notes, and interactive spritz.'}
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
        {activeTab === 'mood' && renderMoodBoard()}
        {activeTab === 'layering' && renderLayeringLab()}
        {activeTab === 'gifts' && renderGiftConcierge()}
        {activeTab === 'spritz' && renderSpritzShowcase()}
      </div>
    </section>
  );
}
