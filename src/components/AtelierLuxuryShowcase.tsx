import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Droplets,
  Flame,
  FlaskConical,
  Moon,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MOROCCAN_CITIES,
  PERFUMES,
  STORE_CONFIG,
  getBottleSlotKey,
  getDisplaySku,
  getPerfumeBySku,
} from '../data/products';
import type {
  BottleSize,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import { SmartAssetImage } from './BrandVisuals';
import {
  AnimatedCounter,
  GoldenSpotlightCard,
  LUXURY_EASE,
  MaskedEditorialReveal,
  RevealSection,
  TiltBottleCard,
} from './LuxuryMotion';

/* ============================================================================
 * 1. MOROCCAN GEOMETRIC HAIRLINE DIVIDER (Subtle Andalusian/Moroccan 8-Point Star)
 * ========================================================================== */

export function MoroccanHairlineDivider() {
  return (
    <div
      aria-hidden="true"
      className="w-full py-2 bg-theme-page flex items-center justify-center px-6"
    >
      <div className="max-w-5xl w-full flex items-center gap-4">
        <motion.div
          initial={{ scaleX: 0, opacity: 0.25 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.85, ease: LUXURY_EASE }}
          className="h-px flex-1 origin-right bg-gradient-to-r from-transparent via-[#D4AF37]/45 to-[#D4AF37]/75 will-change-transform"
        />
        <motion.svg
          initial={{ rotate: -25, opacity: 0.3, scale: 0.82 }}
          whileInView={{ rotate: 0, opacity: 0.9, scale: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.85, ease: LUXURY_EASE }}
          className="w-5 h-5 text-[#D4AF37] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
        >
          <motion.path
            d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.95, ease: LUXURY_EASE }}
          />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </motion.svg>
        <motion.div
          initial={{ scaleX: 0, opacity: 0.25 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.85, ease: LUXURY_EASE }}
          className="h-px flex-1 origin-left bg-gradient-to-l from-transparent via-[#D4AF37]/45 to-[#D4AF37]/75 will-change-transform"
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. EDITORIAL TYPOGRAPHIC MARQUEE DIVIDER (Byredo / Dior Rhythm — Zero Gap)
 * ========================================================================== */

const EDITORIAL_PHRASES = [
  'MAISON HARMANE',
  'EXTRAIT DE PARFUM 30%',
  'BORN IN MOROCCO',
  '33 SIGNATURE CREATIONS',
  'CASH ON DELIVERY',
  'HAUTE PARFUMERIE',
];

export function TypographicLuxuryMarquee() {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="w-full overflow-hidden border-y border-theme bg-theme-elevated py-3.5 select-none"
    >
      <div className="mh-editorial-marquee items-center">
        {[0, 1].map((copyIdx) => (
          <div key={copyIdx} className="flex shrink-0 items-center">
            {EDITORIAL_PHRASES.map((phrase) => (
              <div
                key={`${copyIdx}-${phrase}`}
                className="flex shrink-0 items-center"
              >
                <span className="px-7 sm:px-10 font-serif-luxury text-sm sm:text-base font-bold tracking-[0.26em] text-theme-gold/80 whitespace-nowrap">
                  {phrase}
                </span>
                <span className="text-[10px] text-theme-gold/45">✦</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. ATELIER CRAFTSMANSHIP TIMELINE + 100% HONEST VERIFIABLE HOUSE METRICS
 *    (Zero fabricated sales/ratings — ONLY verifiable store facts!)
 * ========================================================================== */

interface AtelierCraftsmanshipSectionProps {
  lang: Language;
  onScrollToCatalog: () => void;
}

export function AtelierCraftsmanshipSection({
  lang,
  onScrollToCatalog,
}: AtelierCraftsmanshipSectionProps) {
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  // 100% real, verifiable numbers directly from the store catalog & policy
  const verifiableFacts = [
    {
      value: PERFUMES.length,
      suffix: '',
      label: {
        ar: 'عطر Extrait في التشكيلة',
        fr: 'Créations Extrait au catalogue',
        en: 'Extrait Creations in Catalog',
      },
    },
    {
      value: 30,
      suffix: '%',
      label: {
        ar: 'تركيز الزيوت العطرية (Extrait)',
        fr: 'Concentration Extrait de Parfum',
        en: 'Extrait Oil Concentration',
      },
    },
    {
      value: MOROCCAN_CITIES.length,
      suffix: '',
      label: {
        ar: 'مدينة مغربية متوفرة للتوصيل',
        fr: 'Villes marocaines desservies',
        en: 'Moroccan Cities Covered',
      },
    },
    {
      value: 48,
      suffix: lang === 'ar' ? ' ساعة' : 'h',
      label: {
        ar: 'ضمان الاستبدال السريع',
        fr: 'Garantie d’échange rapide',
        en: 'Fast Exchange Guarantee',
      },
    },
  ];

  const steps = [
    {
      num: '01',
      icon: Droplets,
      title: {
        ar: 'تركيز Extrait de Parfum النقي',
        fr: 'Essences Extrait de Parfum',
        en: 'Pure Extrait Concentration',
      },
      desc: {
        ar: 'نعتمد تركيز Extrait de Parfum الغني بالزيوت العطرية ليمنحك ثباتاً واضحاً وفوحاناً متزناً من أول رشة.',
        fr: 'Chaque création est formulée en Extrait de Parfum pour une tenue remarquable et un sillage équilibré.',
        en: 'Every bottle is crafted as true Extrait de Parfum for rich longevity and refined projection.',
      },
    },
    {
      num: '02',
      icon: FlaskConical,
      title: {
        ar: 'توازن الهرم العطري والتعتيق',
        fr: 'Équilibre Olfactif & Macération',
        en: 'Balanced Pyramid & Maceration',
      },
      desc: {
        ar: 'تتناغم الافتتاحية والقلب والقاعدة بعناية بحيث يتطور العطر بهدوء على البشرة والملابس دون حدة مزعجة.',
        fr: 'Notes de tête, de cœur et de fond s’harmonisent pour évoluer avec élégance tout au long de la journée.',
        en: 'Top, heart, and base notes harmonize cleanly so the scent evolves gracefully across the day.',
      },
    },
    {
      num: '03',
      icon: Sparkles,
      title: {
        ar: 'قوارير فاخرة بـ 3 أحجام واضحة',
        fr: 'Flacons Signatures en 3 Formats',
        en: 'Signature Bottles in 3 Clear Sizes',
      },
      desc: {
        ar: 'أسعار شفافة وموحدة لكل العطور: 30ml (50 درهم)، 50ml (80 درهم)، و100ml (120 درهم) بدون أي رسوم خفية.',
        fr: 'Tarifs transparents et uniques : 30ml (50 MAD), 50ml (80 MAD) et 100ml (120 MAD), sans frais cachés.',
        en: 'Honest, unified pricing across all scents: 30ml (50 MAD), 50ml (80 MAD), and 100ml (120 MAD).',
      },
    },
    {
      num: '04',
      icon: PackageCheck,
      title: {
        ar: 'شفافية تامة وفحص قبل الأداء',
        fr: 'Transparence & Vérification avant Paiement',
        en: 'Full Transparency & Inspect Before Pay',
      },
      desc: {
        ar: 'التجارة الصادقة مبدؤنا: تفحص طلبيتك وتتأكد من سلامتها عند الاستلام قبل أن تدفع درهماً واحداً.',
        fr: 'Notre principe : vérifiez votre colis à la réception avant de régler en espèces à la livraison.',
        en: 'Honest commerce first: inspect your order upon arrival before paying Cash on Delivery.',
      },
    },
  ];

  return (
    <section
      id="atelierCraftSection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <RevealSection className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center justify-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'دار ميزون حرمن · الأمانة والجودة'
                : lang === 'fr'
                  ? 'L’Atelier Maison Harmane · Savoir-Faire'
                  : 'The Maison Harmane Atelier · Honest Craft'}
            </span>
          </div>
          <MaskedEditorialReveal>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl font-bold text-theme-primary [text-wrap:balance]">
              {lang === 'ar'
                ? 'رحلة العطر من الدار إلى يديك بكل شفافية'
                : lang === 'fr'
                  ? 'De l’Atelier à Vos Mains en Toute Transparence'
                  : 'From Our Atelier to Your Hands With Total Honesty'}
            </h2>
          </MaskedEditorialReveal>
          <p className="text-xs sm:text-base text-theme-secondary leading-relaxed">
            {lang === 'ar'
              ? 'نلتزم بالصدق والوضوح في كل تفصيل: تركيز واضح، أسعار موحدة بلا مفاجآت، وحق فحص الطلبية قبل الدفع.'
              : lang === 'fr'
                ? 'Une parfumerie sincère : concentration claire, prix transparents et droit de vérification avant paiement.'
                : 'Sincere perfumery built on clear concentration, transparent pricing, and inspection before payment.'}
          </p>
        </RevealSection>

        {/* Verifiable Animated House Facts */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {verifiableFacts.map((fact, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.07, ease: LUXURY_EASE }}
              className="rounded-2xl border border-theme-strong bg-theme-card p-5 text-center space-y-1.5 shadow-sm"
            >
              <div className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-gold">
                <AnimatedCounter target={fact.value} suffix={fact.suffix} />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-theme-secondary leading-snug">
                {fact.label[lang]}
              </div>
            </motion.div>
          ))}
        </div>

        {/* 4-Step Scroll-Animated Connected Golden Timeline */}
        <div className="relative">
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 1.0, ease: LUXURY_EASE }}
            className="hidden lg:block origin-center absolute top-11 inset-x-12 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/75 to-transparent"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.5,
                    delay: idx * 0.09,
                    ease: LUXURY_EASE,
                  }}
                >
                  <GoldenSpotlightCard className="h-full rounded-3xl border border-theme hover:border-theme-strong bg-theme-card p-6 space-y-4 transition-all hover:-translate-y-1 hover:shadow-luxury">
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div className="w-11 h-11 rounded-2xl border border-[#D4AF37]/50 bg-theme-badge text-theme-gold flex items-center justify-center shadow-sm">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-serif-luxury text-2xl font-bold text-theme-gold/35 tabular-nums">
                        {step.num}
                      </span>
                    </div>
                    <div className="relative z-10 space-y-1.5">
                      <h3 className="font-serif-luxury text-lg font-bold text-theme-primary leading-snug">
                        {step.title[lang]}
                      </h3>
                      <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                        {step.desc[lang]}
                      </p>
                    </div>
                  </GoldenSpotlightCard>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={onScrollToCatalog}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-gold font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            <span>
              {lang === 'ar'
                ? 'تصفح جميع العطور الـ 33'
                : lang === 'fr'
                  ? 'Découvrir les 33 Créations'
                  : 'Explore All 33 Creations'}
            </span>
            <ArrowIcon className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. INTERACTIVE SCENT MOOD BOARD (4 Atmospheric Worlds — Smooth Glow Shift)
 * ========================================================================== */

type MoodId = 'royal_night' | 'executive' | 'fresh_morning' | 'warm_velvet';

interface MoodConfig {
  id: MoodId;
  icon: typeof Moon;
  glowClass: string;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  skus: string[];
}

const SCENT_MOODS: MoodConfig[] = [
  {
    id: 'royal_night',
    icon: Moon,
    glowClass: 'from-[#D4AF37]/20 via-[#7A4915]/15 to-transparent',
    title: {
      ar: 'السهرات والأعراس الملكية',
      fr: 'Soirées & Cérémonies Royales',
      en: 'Royal Evenings & Weddings',
    },
    subtitle: {
      ar: 'عطور عودية وعنبرية فخمة تترك حضوراً راقياً في الأعراس والسهرات والمناسبات الخاصة',
      fr: 'Oud, ambre et safran pour une présence inoubliable en soirée et mariages',
      en: 'Rich oud, saffron, and amber signatures crafted for weddings & memorable nights',
    },
    skus: [
      'MH-BAC-32',
      'MH-TOM-06',
      'MH-IMP-27',
      'MH-YSL-18',
      'MH-LAT-26',
      'MH-LIN-24',
    ],
  },
  {
    id: 'executive',
    icon: Briefcase,
    glowClass: 'from-[#4B6B8A]/20 via-[#D4AF37]/12 to-transparent',
    title: {
      ar: 'العمل والحضور القوي',
      fr: 'Bureau & Charisme Formel',
      en: 'Executive & Daily Signature',
    },
    subtitle: {
      ar: 'توليفات خشبية وحمضية متزنة تعكس الثقة والهيبة والأناقة طوال ساعات العمل',
      fr: 'Boisés nobles et agrumes élégants pour un charisme maîtrisé au travail',
      en: 'Crisp citrus and noble woods tailored for confident daily poise',
    },
    skus: [
      'MH-CRE-02',
      'MH-BLE-01',
      'MH-COC-22',
      'MH-DIO-03',
      'MH-AMO-04',
      'MH-NIS-10',
    ],
  },
  {
    id: 'fresh_morning',
    icon: Sun,
    glowClass: 'from-[#4F8A6B]/20 via-[#D4AF37]/10 to-transparent',
    title: {
      ar: 'الانتعاش الصباحي والنظافة',
      fr: 'Fraîcheur Matinale & Pureté',
      en: 'Morning Freshness & Crisp Air',
    },
    subtitle: {
      ar: 'نفحات برغموت وحمضيات ومسك نقي مثالية للصباح والأجواء الدافئة واليوميات',
      fr: 'Bergamote, agrumes et musc propre pour une fraîcheur lumineuse',
      en: 'Luminous bergamot, clean musk, and airy florals for warm days',
    },
    skus: [
      'MH-ACQ-07',
      'MH-LIG-13',
      'MH-LIM-15',
      'MH-FLO-17',
      'MH-DIO-19',
      'MH-BOR-28',
    ],
  },
  {
    id: 'warm_velvet',
    icon: Flame,
    glowClass: 'from-[#A8523B]/20 via-[#D4AF37]/15 to-transparent',
    title: {
      ar: 'الدفء المخملي والفانيلا',
      fr: 'Chaleur Veloutée & Vanille',
      en: 'Warm Velvet & Gourmand',
    },
    subtitle: {
      ar: 'نوتات فانيلا وتونكا وقهوة وتوابل دافئة تمنحك إحساساً مخملياً فاخراً وجذاباً',
      fr: 'Vanille, fève tonka et épices douces pour une aura enveloppante',
      en: 'Sensual vanilla, tonka, and soft spices for a cozy enveloping trail',
    },
    skus: [
      'MH-KAY-16',
      'MH-KHA-12',
      'MH-STR-11',
      'MH-YSL-20',
      'MH-AZZ-09',
      'MH-DIO-21',
    ],
  },
];

interface ScentMoodBoardSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
}

export function ScentMoodBoardSection({
  lang,
  theme,
  customAssets,
  onOpenProduct,
  onQuickAddPerfume,
}: ScentMoodBoardSectionProps) {
  const [activeMoodId, setActiveMoodId] = useState<MoodId>('royal_night');
  const activeMood =
    SCENT_MOODS.find((m) => m.id === activeMoodId) || SCENT_MOODS[0];

  const matchingPerfumes = activeMood.skus
    .map((sku) => getPerfumeBySku(sku))
    .filter((p): p is Perfume => Boolean(p));

  return (
    <section
      id="scentMoodSection"
      className="relative py-14 sm:py-20 border-b border-theme bg-theme-elevated overflow-hidden scroll-mt-24"
    >
      {/* Dynamic Ambient Mood Glow */}
      <motion.div
        key={activeMood.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.65, ease: LUXURY_EASE }}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${activeMood.glowClass}`}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <RevealSection className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
            {lang === 'ar'
              ? 'اختر حسب مزاجك · Scent Mood Board'
              : lang === 'fr'
                ? 'Choisissez Selon Votre Ambiance'
                : 'Choose By Your Mood'}
          </span>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
            {lang === 'ar'
              ? 'أي أجواء عطرية تبحث عنها اليوم؟'
              : lang === 'fr'
                ? 'Quelle atmosphère olfactive recherchez-vous ?'
                : 'Which Scent Atmosphere Fits Today?'}
          </h2>
        </RevealSection>

        {/* 4 Mood Selector Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {SCENT_MOODS.map((mood) => {
            const Icon = mood.icon;
            const isSelected = mood.id === activeMood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => setActiveMoodId(mood.id)}
                className={`p-4 sm:p-5 rounded-2xl border text-start transition-all cursor-pointer space-y-2 ${
                  isSelected
                    ? 'border-[#D4AF37] bg-theme-card shadow-luxury luxury-glow-border -translate-y-0.5'
                    : 'border-theme bg-theme-card/70 hover:border-theme-strong'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                      : 'border-theme bg-theme-elevated text-theme-gold'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="font-serif-luxury text-sm sm:text-base font-bold text-theme-primary leading-snug">
                  {mood.title[lang]}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Mood Perfumes Stage with 3D Tilt Cards */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeMood.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: LUXURY_EASE }}
            className="space-y-5"
          >
            <p className="text-center text-xs sm:text-sm text-theme-secondary max-w-xl mx-auto">
              {activeMood.subtitle[lang]}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {matchingPerfumes.map((perfume) => {
                const catLabel =
                  perfume.category === 'men'
                    ? lang === 'ar'
                      ? 'رجال'
                      : lang === 'fr'
                        ? 'Homme'
                        : 'Men'
                    : perfume.category === 'women'
                      ? lang === 'ar'
                        ? 'نساء'
                        : lang === 'fr'
                          ? 'Femme'
                          : 'Women'
                      : lang === 'ar'
                        ? 'للجنسين'
                        : 'Unisex';
                return (
                  <TiltBottleCard key={perfume.sku} maxTilt={5}>
                    <div className="rounded-3xl border border-theme-strong bg-theme-card p-5 flex flex-col justify-between gap-4 h-full shadow-sm hover:shadow-luxury transition-shadow">
                      <button
                        type="button"
                        onClick={() => onOpenProduct(perfume.sku)}
                        className="group text-center space-y-3 cursor-pointer"
                      >
                        <div className="relative arch-niche mh-arch-sheen aspect-[4/4.3] max-h-[240px] mx-auto w-full border-2 border-[#D4AF37]/50 group-hover:border-[#D4AF37] overflow-hidden transition-colors">
                          <SmartAssetImage
                            slotKey={getBottleSlotKey(perfume.defaultBottle, theme)}
                            customAssets={customAssets}
                            alt={perfume.name}
                            className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-700"
                            fallbackType={
                              perfume.defaultBottle === 'beige'
                                ? 'bottleBeige'
                                : 'bottleBlack'
                            }
                            theme={theme}
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-1.5 arch-niche border border-[#D4AF37]/30"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-center gap-1.5 text-[11px] text-theme-muted">
                            <span className="font-bold text-theme-gold">{catLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono" dir="ltr">
                              {getDisplaySku(perfume)}
                            </span>
                          </div>
                          <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary group-hover:text-theme-gold transition-colors">
                            {perfume.name}
                          </h3>
                          <p className="text-xs text-theme-secondary line-clamp-1">
                            {perfume.top[lang]}
                          </p>
                        </div>
                      </button>

                      <div className="pt-3 border-t border-theme flex items-center justify-between gap-2">
                        <div className="text-xs font-extrabold text-theme-gold tabular-nums">
                          50ml · {STORE_CONFIG.prices['50ml']} MAD
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickAddPerfume(perfume, '50ml')}
                          className="btn-gold px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {lang === 'ar'
                              ? 'أضف للسلة'
                              : lang === 'fr'
                                ? 'Ajouter'
                                : 'Add to Bag'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </TiltBottleCard>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. EDITORIAL BOTTLE LOOKBOOK & VISUAL SIZE GUIDE (30ml / 50ml / 100ml)
 * ========================================================================== */

interface EditorialLookbookSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onOpenProduct: (sku: string) => void;
}

export function EditorialLookbookSection({
  lang,
  theme,
  customAssets,
  onOpenProduct,
}: EditorialLookbookSectionProps) {
  const [previewSize, setPreviewSize] = useState<BottleSize>('50ml');
  const [previewEdition, setPreviewEdition] = useState<'black' | 'beige'>('black');

  const sizeScales: Record<BottleSize, { scale: number; sprays: number; note: Record<Language, string> }> = {
    '30ml': {
      scale: 0.74,
      sprays: 350,
      note: {
        ar: 'مثالية للجيب والحقيبة والتنقل اليومي',
        fr: 'Format nomade idéal pour le sac et les voyages',
        en: 'Pocket-friendly format for travel & daily refresh',
      },
    },
    '50ml': {
      scale: 0.88,
      sprays: 600,
      note: {
        ar: 'الحجم المتوازن والأكثر اختياراً للاستعمال اليومي',
        fr: 'Le format équilibré idéal au quotidien',
        en: 'Balanced signature bottle for everyday wear',
      },
    },
    '100ml': {
      scale: 1.0,
      sprays: 1200,
      note: {
        ar: 'أفضل قيمة اقتصادية مقابل الكمية — يدوم لأشهر طويلة',
        fr: 'Meilleur rapport quantité/prix pour plusieurs mois',
        en: 'Best value per ml — built to last for months',
      },
    },
  };

  const blackFeature = getPerfumeBySku('MH-CRE-02') || PERFUMES[0];
  const beigeFeature = getPerfumeBySku('MH-YSL-18') || PERFUMES[1];
  const featured = previewEdition === 'black' ? blackFeature : beigeFeature;

  return (
    <section
      id="bottleLookbookSection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-theme-strong bg-theme-card p-6 sm:p-10 shadow-luxury luxury-glow-border grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Interactive Visual Bottle Scale Stage */}
          <div className="lg:col-span-6">
            <TiltBottleCard maxTilt={5} className="arch-niche">
              <div className="relative arch-niche mh-gold-rim mh-arch-sheen border-2 border-[#D4AF37]/70 aspect-[4/4.4] max-h-[420px] overflow-hidden shadow-luxury">
                <motion.div
                  animate={{
                    scale:
                      previewSize === '30ml' ? 1 : previewSize === '50ml' ? 1.05 : 1.11,
                  }}
                  transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  className="w-full h-full"
                >
                  <SmartAssetImage
                    slotKey={getBottleSlotKey(previewEdition, theme)}
                    customAssets={customAssets}
                    alt={`Maison Harmane ${previewEdition} ${previewSize}`}
                    className="w-full h-full object-cover object-center"
                    fallbackType={
                      previewEdition === 'beige' ? 'bottleBeige' : 'bottleBlack'
                    }
                    theme={theme}
                    sizeLabel={previewSize}
                  />
                </motion.div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2 arch-niche border border-[#F3D77D]/40 z-10"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/25 to-transparent z-10"
                />

                <div className="absolute bottom-4 inset-x-4 z-20 flex items-center justify-between text-[11px] font-bold px-3.5 py-2 rounded-xl border border-[#D4AF37]/50 bg-black/75 backdrop-blur-md tabular-nums">
                  <span className="text-white">
                    {previewSize} · ~{sizeScales[previewSize].sprays}{' '}
                    {lang === 'ar' ? 'رشة' : 'sprays'}
                  </span>
                  <span className="text-[#F3D77D] font-extrabold">
                    {STORE_CONFIG.prices[previewSize]} MAD
                  </span>
                </div>
              </div>
            </TiltBottleCard>
          </div>

          {/* Editorial Controls & Bottle Edition Comparison */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                {lang === 'ar'
                  ? 'معرض القوارير ودليل الأحجام'
                  : lang === 'fr'
                    ? 'Galerie Flacons & Guide des Formats'
                    : 'Bottle Lookbook & Visual Size Guide'}
              </span>
              <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
                {lang === 'ar'
                  ? 'قارن بين القارورة السوداء والبيج وشاهد الحجم مباشرة'
                  : lang === 'fr'
                    ? 'Comparez nos Flacons Noir & Beige et leurs Formats'
                    : 'Compare Obsidian & Ivory Bottles & Live Size Scale'}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {sizeScales[previewSize].note[lang]}
              </p>
            </div>

            {/* Bottle Finish Toggle */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-theme-secondary">
                {lang === 'ar'
                  ? 'اختر لون القارورة للمعاينة:'
                  : lang === 'fr'
                    ? 'Choisissez la finition du flacon :'
                    : 'Preview Bottle Finish:'}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewEdition('black')}
                  className={`py-3 px-4 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    previewEdition === 'black'
                      ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                      : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-[#090909] border border-[#D4AF37]/70 shrink-0" />
                  <span>
                    {lang === 'ar' ? 'القارورة السوداء الملكية' : 'Obsidian Black'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewEdition('beige')}
                  className={`py-3 px-4 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    previewEdition === 'beige'
                      ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                      : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-[#F4EAD7] border border-[#D4AF37]/70 shrink-0" />
                  <span>
                    {lang === 'ar' ? 'القارورة البيج العاجية' : 'Warm Ivory Beige'}
                  </span>
                </button>
              </div>
            </div>

            {/* Live Size Scale Buttons */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-theme-secondary">
                {lang === 'ar'
                  ? 'جرّب التبديل بين الأحجام لمشاهدة الفرق:'
                  : lang === 'fr'
                    ? 'Comparez les formats visuellement :'
                    : 'Tap a size to preview scale:'}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                  const active = previewSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setPreviewSize(sz)}
                      className={`py-3 px-3 rounded-2xl border text-center transition-all cursor-pointer tabular-nums ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] font-extrabold'
                          : 'border-theme bg-theme-elevated text-theme-primary hover:border-theme-strong font-bold'
                      }`}
                    >
                      <div className="text-sm">{sz}</div>
                      <div
                        className={`text-[11px] ${
                          active ? 'text-[#050505]/80' : 'text-theme-gold'
                        }`}
                      >
                        {STORE_CONFIG.prices[sz]} MAD
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Open Featured Bottle */}
            <button
              type="button"
              onClick={() => onOpenProduct(featured.sku)}
              className="w-full btn-gold btn-gold-shimmer py-3.5 px-5 rounded-2xl font-extrabold text-xs sm:text-sm shadow-lg cursor-pointer"
            >
              {lang === 'ar'
                ? `استكشف عطر ${featured.name} الآن`
                : lang === 'fr'
                  ? `Découvrir ${featured.name} maintenant`
                  : `Explore ${featured.name} Now`}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
