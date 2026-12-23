import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  Flame,
  Flower2,
  Moon,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Sun,
  Trees,
  Wind,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  PERFUMES,
  STORE_CONFIG,
  getPerfumeDisplayName,
  getPerfumeProfile,
  getPerfumeSizePrice,
} from '../data/products';
import type {
  BottleSize,
  CategoryId,
  CustomAssetsMap,
  Language,
  Perfume,
  ScentFamilyId,
  Theme,
} from '../types/store';
import { playSoftTap, triggerHaptic } from '../utils/luxurySound';
import { getDefaultAvailableSize } from '../utils/sizeAvailability';
import { PerfumeImage } from './BrandVisuals';
import { LUXURY_EASE } from './LuxuryMotion';

type VibeId = 'day' | 'evening' | 'night';
type QuizFamilyId = 'fresh' | 'woody' | 'gourmand' | 'floral' | 'oriental';

interface FragranceFinderModalProps {
  isOpen: boolean;
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onClose: () => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size: BottleSize) => void;
  onAddPack4: (skus: string[], size: BottleSize) => void;
}

function getEffectiveFamily(perfume: Perfume): QuizFamilyId {
  const family = perfume.scentFamily;
  if (family === 'fresh') return 'fresh';
  if (family === 'woody') return 'woody';
  if (family === 'gourmand') return 'gourmand';
  if (family === 'floral') return 'floral';
  if (family === 'oriental' || family === 'leather') return 'oriental';
  const notes = `${perfume.top.en} ${perfume.heart.en} ${perfume.base.en}`.toLowerCase();
  if (/oud|amber|saffron|incense|resinous|leather/.test(notes)) return 'oriental';
  if (/vanilla|caramel|tonka|honey|praline|sweet|cinnamon|chestnut/.test(notes)) return 'gourmand';
  if (/rose|jasmine|iris|tuberose|floral|musk|peony|orange blossom/.test(notes)) return 'floral';
  if (/cedar|vetiver|sandalwood|wood|pepper|spice|patchouli/.test(notes)) return 'woody';
  return 'fresh';
}

function scorePerfumeForQuiz(
  perfume: Perfume,
  gender: CategoryId,
  vibe: VibeId,
  family: QuizFamilyId
): number {
  let score = 0;

  // 1) Gender match
  if (gender === 'all') {
    score += 3;
  } else if (perfume.category === gender) {
    score += 7;
  } else if (perfume.category === 'unisex') {
    score += 4;
  }

  // 2) Vibe / Time of day match
  const profile = getPerfumeProfile(perfume);
  const notes = `${perfume.top.en} ${perfume.heart.en} ${perfume.base.en}`.toLowerCase();
  if (vibe === 'day') {
    if (profile.bestTime === 'day') score += 6;
    else if (profile.bestTime === 'both') score += 4;
    if (/fresh|citrus|bergamot|marine|clean|daily|green|apple|lemon/.test(notes)) score += 2;
  } else if (vibe === 'evening') {
    if (profile.bestTime === 'both') score += 5;
    else if (profile.bestTime === 'night') score += 5;
    if (/vanilla|amber|warm|sensual|honey|caramel|jasmine|tonka|sweet/.test(notes)) score += 3;
  } else {
    // night / oud & luxury events
    if (profile.bestTime === 'night') score += 6;
    else if (profile.bestTime === 'both') score += 3;
    if (profile.sillageLevel === 'veryStrong') score += 2;
    if (/oud|saffron|leather|incense|amber|royal|dark|intense|spice/.test(notes)) score += 3;
  }

  // 3) Scent family match
  const effectiveFamily = getEffectiveFamily(perfume);
  if (effectiveFamily === family) {
    score += 8;
  } else {
    const familyKeywordMap: Record<QuizFamilyId, RegExp> = {
      fresh: /citrus|bergamot|lemon|grapefruit|marine|aquatic|mint|fresh|apple|ginger/,
      woody: /wood|cedar|vetiver|sandalwood|pepper|cardamom|spicy|patchouli|oakmoss/,
      gourmand: /vanilla|caramel|tonka|honey|amber|praline|cinnamon|chestnut|sweet/,
      floral: /rose|jasmine|musk|floral|iris|tuberose|peony|neroli|orange blossom/,
      oriental: /oud|saffron|amber|incense|oriental|leather|resin|labdanum/,
    };
    if (familyKeywordMap[family].test(notes)) {
      score += 4;
    }
  }

  // Subtle boost for popular customer favorites
  if (BEST_SELLER_SKUS.includes(perfume.sku)) score += 1.5;

  return score;
}

export function FragranceFinderModal({
  isOpen,
  lang,
  theme,
  customAssets,
  onClose,
  onOpenProduct,
  onQuickAddPerfume,
  onAddPack4,
}: FragranceFinderModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [gender, setGender] = useState<CategoryId>('all');
  const [vibe, setVibe] = useState<VibeId>('evening');
  const [family, setFamily] = useState<QuizFamilyId>('oriental');
  const [addedSku, setAddedSku] = useState<string | null>(null);
  const [packAdded, setPackAdded] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const rankedMatches = useMemo(() => {
    return [...PERFUMES]
      .map((perfume) => ({
        perfume,
        score: scorePerfumeForQuiz(perfume, gender, vibe, family),
      }))
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.perfume);
  }, [gender, vibe, family]);

  const top3 = useMemo(() => rankedMatches.slice(0, 3), [rankedMatches]);
  const pack4Skus = useMemo(
    () => rankedMatches.slice(0, 4).map((p) => p.sku),
    [rankedMatches]
  );

  const defaultPackSize: BottleSize = '30ml';
  const pack4Price = STORE_CONFIG.pack4Prices[defaultPackSize]?.price ?? 200;

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const ForwardIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const handleRestart = () => {
    playSoftTap();
    setStep(1);
    setAddedSku(null);
    setPackAdded(false);
  };

  const handleAddSingle = (perfume: Perfume) => {
    const sz = getDefaultAvailableSize(perfume);
    onQuickAddPerfume(perfume, sz);
    triggerHaptic('add');
    setAddedSku(perfume.sku);
    window.setTimeout(() => {
      setAddedSku((prev) => (prev === perfume.sku ? null : prev));
    }, 1800);
  };

  const handleAddAllToPack = () => {
    if (pack4Skus.length < 4) return;
    onAddPack4(pack4Skus, defaultPackSize);
    triggerHaptic('success');
    setPackAdded(true);
    window.setTimeout(() => {
      setPackAdded(false);
      onClose();
    }, 900);
  };

  const genderOptions: Array<{
    id: CategoryId;
    title: Record<Language, string>;
    sub: Record<Language, string>;
  }> = [
    {
      id: 'men',
      title: { ar: 'للرجال', fr: 'Pour Homme', en: 'For Him' },
      sub: {
        ar: 'حضور قوي، خشبي، أروماتيك أو شرقي فاخر',
        fr: 'Boisé, épicé, aromatique ou oriental affirmé',
        en: 'Bold woody, aromatic, spicy or oriental signatures',
      },
    },
    {
      id: 'women',
      title: { ar: 'للنساء', fr: 'Pour Femme', en: 'For Her' },
      sub: {
        ar: 'زهري ناعم، فانيليا عنبرية، وجاذبية أنثوية راقية',
        fr: 'Floral lumineux, vanille ambrée et sillage élégant',
        en: 'Luminous florals, warm vanilla & refined sensuality',
      },
    },
    {
      id: 'unisex',
      title: { ar: 'للجنسين (Unisex)', fr: 'Unisexe', en: 'Unisex' },
      sub: {
        ar: 'عطور نيش فاخرة متوازنة تناسب الجميع',
        fr: 'Créations de niche équilibrées et mémorables',
        en: 'Balanced niche creations crafted for everyone',
      },
    },
    {
      id: 'all',
      title: { ar: 'الكل · فاجئني', fr: 'Tous · Surprenez-moi', en: 'Any · Surprise Me' },
      sub: {
        ar: `ابحث في كامل المجموعة (${PERFUMES.length} عطراً)`,
        fr: `Explorer toute la collection (${PERFUMES.length} parfums)`,
        en: `Search across all ${PERFUMES.length} creations`,
      },
    },
  ];

  const vibeOptions: Array<{
    id: VibeId;
    icon: typeof Sun;
    title: Record<Language, string>;
    sub: Record<Language, string>;
  }> = [
    {
      id: 'day',
      icon: Sun,
      title: {
        ar: 'منعش ويومي (للنهار)',
        fr: 'Frais & Quotidien (Jour)',
        en: 'Fresh & Daily (Day)',
      },
      sub: {
        ar: 'للعمل، الخرجات الصباحية، والأجواء المشمسة',
        fr: 'Bureau, sorties en journée et fraîcheur raffinée',
        en: 'Office, daytime wear & crisp uplifting freshness',
      },
    },
    {
      id: 'evening',
      icon: Flame,
      title: {
        ar: 'دافئ وجذاب (للمساء)',
        fr: 'Chaud & Sensuel (Soirée)',
        en: 'Warm & Sensual (Evening)',
      },
      sub: {
        ar: 'للمواعيد، العشاء، وحضور آسر يلفت الأنظار',
        fr: 'Dîners, rendez-vous et sillage magnétique',
        en: 'Dinners, dates & an irresistible magnetic trail',
      },
    },
    {
      id: 'night',
      icon: Moon,
      title: {
        ar: 'عود وفخامة (المناسبات والليل)',
        fr: 'Oud & Luxe (Événements & Nuit)',
        en: 'Oud & Luxury (Events & Night)',
      },
      sub: {
        ar: 'للأعراس، السهرات الكبرى، وفوحان ملكي طويل الثبات',
        fr: 'Mariages, grandes occasions et tenue royale intense',
        en: 'Weddings, galas & intense long-lasting projection',
      },
    },
  ];

  const familyOptions: Array<{
    id: QuizFamilyId;
    icon: typeof Wind;
    title: Record<Language, string>;
    sub: Record<Language, string>;
  }> = [
    {
      id: 'fresh',
      icon: Wind,
      title: {
        ar: 'حمضيات وانتعاش',
        fr: 'Agrumes & Frais',
        en: 'Fresh Citrus',
      },
      sub: {
        ar: 'برغموت، ليمون، نسيم بحري، ونظافة راقية',
        fr: 'Bergamote, agrumes, notes marines et fraîcheur pure',
        en: 'Bergamot, crisp citrus, marine air & clean energy',
      },
    },
    {
      id: 'woody',
      icon: Trees,
      title: {
        ar: 'أخشاب وتوابل',
        fr: 'Boisé & Épicé',
        en: 'Woody & Spicy',
      },
      sub: {
        ar: 'خشب الأرز، الفيتيفر، الهيل، والفلفل الأسود',
        fr: 'Cèdre, vétiver, cardamome et épices nobles',
        en: 'Cedarwood, vetiver, cardamom & warm spices',
      },
    },
    {
      id: 'gourmand',
      icon: Sparkles,
      title: {
        ar: 'فانيليا حلوة وعنبر',
        fr: 'Vanille Douce & Ambre',
        en: 'Sweet Vanilla & Amber',
      },
      sub: {
        ar: 'فانيليا، كراميل، حبوب التونكا، وعسل دافئ',
        fr: 'Vanille, caramel, fève tonka et ambre gourmand',
        en: 'Vanilla, caramel, tonka bean & golden amber',
      },
    },
    {
      id: 'floral',
      icon: Flower2,
      title: {
        ar: 'زهور ومسك',
        fr: 'Floral & Musc',
        en: 'Floral & Musk',
      },
      sub: {
        ar: 'ياسمين، ورد دمشقي، زهر البرتقال، ومسك أبيض',
        fr: 'Jasmin, rose, fleur d’oranger et musc velouté',
        en: 'Jasmine, damask rose, orange blossom & soft musk',
      },
    },
    {
      id: 'oriental',
      icon: Crown,
      title: {
        ar: 'عود وشرقي فاخر',
        fr: 'Oud & Oriental',
        en: 'Oud & Oriental',
      },
      sub: {
        ar: 'عود ملكي، زعفران، جلد فاخر، وبخور شرقي',
        fr: 'Oud royal, safran, cuir noble et résines orientales',
        en: 'Royal oud, saffron, rich leather & oriental resins',
      },
    },
  ];

  // Keep ScentFamilyId import referenced cleanly
  const _familyCheck: ScentFamilyId | undefined = undefined;
  void _familyCheck;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="mh-fragrance-finder-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            key="mh-fragrance-finder-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mh-fragrance-finder-title"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.26, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[88vh] rounded-t-3xl sm:rounded-3xl border border-[#D4AF37]/50 bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-theme">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/50 bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[10px] font-extrabold tracking-widest uppercase text-theme-gold">
                    {step <= 3
                      ? lang === 'ar'
                        ? `الخطوة ${step} من 3 · 30 ثانية`
                        : lang === 'fr'
                          ? `Étape ${step} sur 3 · 30 secondes`
                          : `Step ${step} of 3 · 30 seconds`
                      : lang === 'ar'
                        ? 'نتيجتك المخصصة · Extrait 30%'
                        : lang === 'fr'
                          ? 'Votre sélection sur-mesure · Extrait 30%'
                          : 'Your Bespoke Matches · 30% Extrait'}
                  </span>
                  <h2
                    id="mh-fragrance-finder-title"
                    className={`font-serif-luxury text-base sm:text-xl font-bold text-theme-primary ${
                      lang === 'ar' ? 'leading-[1.5]' : 'leading-snug'
                    }`}
                  >
                    {lang === 'ar'
                      ? 'اكتشف عطرك المثالي في 30 ثانية'
                      : lang === 'fr'
                        ? 'Trouvez votre parfum idéal en 30s'
                        : 'Find Your Signature Scent in 30s'}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'ar' ? 'إغلاق' : lang === 'fr' ? 'Fermer' : 'Close'}
                className="w-9 h-9 rounded-xl border border-theme bg-theme-card text-theme-muted hover:text-theme-primary flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="shrink-0 h-1 bg-theme-card">
              <div
                className="h-full bg-[#D4AF37] transition-all duration-300"
                style={{ width: `${(step / 4) * 100}%` }}
              />
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
              {step === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3
                      className={`text-base sm:text-lg font-extrabold text-theme-primary ${
                        lang === 'ar' ? 'leading-[1.55]' : ''
                      }`}
                    >
                      {lang === 'ar'
                        ? '1. لمن تبحث عن هذا العطر؟'
                        : lang === 'fr'
                          ? '1. Pour quel style recherchez-vous un parfum ?'
                          : '1. Who is this fragrance for?'}
                    </h3>
                    <p className="text-xs text-theme-secondary">
                      {lang === 'ar'
                        ? 'اختر الفئة الأقرب لذوقك لنرشّح لك أفضل التركيبات من دار حرمن.'
                        : lang === 'fr'
                          ? 'Sélectionnez la catégorie qui vous correspond le mieux.'
                          : 'Choose the style that matches you best.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {genderOptions.map((opt) => {
                      const active = gender === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            setGender(opt.id);
                            setStep(2);
                          }}
                          className={`text-start p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37]/12 shadow-md'
                              : 'border-theme bg-theme-card hover:border-[#D4AF37]/65'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-theme-primary">
                              {opt.title[lang]}
                            </span>
                            {active && (
                              <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#050505] flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-theme-secondary leading-relaxed">
                            {opt.sub[lang]}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3
                      className={`text-base sm:text-lg font-extrabold text-theme-primary ${
                        lang === 'ar' ? 'leading-[1.55]' : ''
                      }`}
                    >
                      {lang === 'ar'
                        ? '2. متى تفضل ارتداء عطرك؟'
                        : lang === 'fr'
                          ? '2. Pour quel moment ou quelle ambiance ?'
                          : '2. What moment or vibe are you dressing for?'}
                    </h3>
                    <p className="text-xs text-theme-secondary">
                      {lang === 'ar'
                        ? 'حدّد التوقيت والأجواء لنضبط قوة الفوحان والطابع العطري.'
                        : lang === 'fr'
                          ? 'Choisissez l’atmosphère idéale pour calibrer le sillage.'
                          : 'Pick the occasion to tailor longevity and trail.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {vibeOptions.map((opt) => {
                      const Icon = opt.icon;
                      const active = vibe === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            setVibe(opt.id);
                            setStep(3);
                          }}
                          className={`text-start p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37]/12 shadow-md'
                              : 'border-theme bg-theme-card hover:border-[#D4AF37]/65'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl border border-[#D4AF37]/40 bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="text-sm font-extrabold text-theme-primary">
                              {opt.title[lang]}
                            </div>
                            <p className="text-xs text-theme-secondary leading-relaxed">
                              {opt.sub[lang]}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-theme-muted hover:text-theme-gold cursor-pointer"
                  >
                    <BackIcon className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar' ? 'الخطوة السابقة' : lang === 'fr' ? 'Étape précédente' : 'Back'}
                    </span>
                  </button>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3
                      className={`text-base sm:text-lg font-extrabold text-theme-primary ${
                        lang === 'ar' ? 'leading-[1.55]' : ''
                      }`}
                    >
                      {lang === 'ar'
                        ? '3. ما هي العائلة العطرية الأقرب لقلبك؟'
                        : lang === 'fr'
                          ? '3. Quelle famille olfactive vous attire le plus ?'
                          : '3. Which scent family speaks to you most?'}
                    </h3>
                    <p className="text-xs text-theme-secondary">
                      {lang === 'ar'
                        ? 'الخطوة الأخيرة! سنعرض لك فوراً أفضل 3 عطور متوفرة تناسب ذوقك.'
                        : lang === 'fr'
                          ? 'Dernière étape ! Découvrez immédiatement vos 3 créations idéales.'
                          : 'Final step! See your top 3 matches from our live collection.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {familyOptions.map((opt) => {
                      const Icon = opt.icon;
                      const active = family === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            setFamily(opt.id);
                            setStep(4);
                          }}
                          className={`text-start p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37]/12 shadow-md'
                              : 'border-theme bg-theme-card hover:border-[#D4AF37]/65'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/35 bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="text-xs sm:text-sm font-extrabold text-theme-primary">
                              {opt.title[lang]}
                            </div>
                            <p className="text-[11px] text-theme-secondary leading-snug">
                              {opt.sub[lang]}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-theme-muted hover:text-theme-gold cursor-pointer"
                  >
                    <BackIcon className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar' ? 'الخطوة السابقة' : lang === 'fr' ? 'Étape précédente' : 'Back'}
                    </span>
                  </button>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3
                        className={`text-base sm:text-lg font-extrabold text-theme-primary ${
                          lang === 'ar' ? 'leading-[1.55]' : ''
                        }`}
                      >
                        {lang === 'ar'
                          ? 'أفضل 3 عطور مختارة لك من دار حرمن'
                          : lang === 'fr'
                            ? 'Vos 3 parfums recommandés Maison Harmane'
                            : 'Your Top 3 Recommended Fragrances'}
                      </h3>
                      <p className="text-xs text-theme-secondary">
                        {lang === 'ar'
                          ? 'تركيز Extrait de Parfum 30% · الدفع عند الاستلام بعد فحص الطرد'
                          : lang === 'fr'
                            ? 'Extrait de Parfum 30% · Paiement à la livraison après vérification'
                            : '30% Extrait de Parfum · Inspect parcel before paying on delivery'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-theme bg-theme-card text-xs font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar' ? 'إعادة الاختبار' : lang === 'fr' ? 'Recommencer' : 'Retake'}
                      </span>
                    </button>
                  </div>

                  {/* Top 3 Perfume Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {top3.map((perfume, idx) => {
                      const defaultSize = getDefaultAvailableSize(perfume);
                      const price = getPerfumeSizePrice(perfume, defaultSize);
                      const justAdded = addedSku === perfume.sku;
                      return (
                        <div
                          key={perfume.sku}
                          className="rounded-2xl border border-theme-strong bg-theme-card p-3 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(perfume.sku);
                              }}
                              className="relative block w-full aspect-[4/5] rounded-xl overflow-hidden border border-[#D4AF37]/30 bg-theme-elevated cursor-pointer group"
                            >
                              <PerfumeImage
                                perfume={perfume}
                                theme={theme}
                                customAssets={customAssets}
                                alt={perfume.imageAlt?.[lang] || perfume.name}
                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                              />
                              <span className="absolute top-2 start-2 px-2 py-0.5 rounded-md bg-black/75 text-[#D4AF37] text-[10px] font-extrabold backdrop-blur-xs">
                                #{idx + 1}
                              </span>
                            </button>

                            <div className="space-y-1">
                              <div className="font-serif-luxury text-sm font-bold text-theme-primary leading-snug line-clamp-1">
                                {getPerfumeDisplayName(perfume, lang)}
                              </div>
                              <p className="text-[11px] text-theme-secondary line-clamp-2 leading-relaxed">
                                {perfume.top[lang]} · {perfume.heart[lang]}
                              </p>
                              <p className="text-[10px] text-theme-muted line-clamp-1">
                                {perfume.base[lang]}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1.5 pt-2 border-t border-theme">
                            <button
                              type="button"
                              onClick={() => handleAddSingle(perfume)}
                              className="w-full btn-gold py-2 px-2.5 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                            >
                              {justAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {lang === 'ar'
                                      ? 'تمت الإضافة'
                                      : lang === 'fr'
                                        ? 'Ajouté !'
                                        : 'Added!'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {lang === 'ar'
                                      ? `أضف للسلة (${price} درهم)`
                                      : lang === 'fr'
                                        ? `Ajouter (${price} MAD)`
                                        : `Add to Cart (${price} MAD)`}
                                  </span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(perfume.sku);
                              }}
                              className="w-full py-1.5 px-2.5 rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] text-theme-primary text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <span>
                                {lang === 'ar'
                                  ? 'عرض العطر'
                                  : lang === 'fr'
                                    ? 'Voir le parfum'
                                    : 'View Perfume'}
                              </span>
                              <ForwardIcon className="w-3 h-3 shrink-0" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pack 4 Upgrade CTA */}
                  {pack4Skus.length === 4 && (
                    <div className="rounded-2xl border border-[#D4AF37]/55 bg-theme-badge p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-theme-gold flex items-center gap-1.5">
                          <PackageCheck className="w-4 h-4 shrink-0" />
                          <span>
                            {lang === 'ar'
                              ? `أضفها جميعاً في باقة 4 عطور (${pack4Price} درهم · توصيل مجاني)`
                              : lang === 'fr'
                                ? `Ajouter en Pack 4 (${pack4Price} MAD · Livraison Offerte)`
                                : `Add All to Pack 4 (${pack4Price} MAD · Free Delivery)`}
                          </span>
                        </div>
                        <p className="text-[11px] text-theme-secondary">
                          {lang === 'ar'
                            ? 'تتضمن عطورك الـ 3 المختارة + العطر الرابع الأقرب لذوقك في علبة فاخرة مع توصيل مجاني.'
                            : lang === 'fr'
                              ? 'Inclut vos 3 parfums + notre 4e meilleure correspondance dans un coffret offert.'
                              : 'Includes your 3 matches + our #4 best match in a luxury box with free nationwide shipping.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddAllToPack}
                        className="btn-gold px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer shadow-md"
                      >
                        {packAdded
                          ? lang === 'ar'
                            ? 'تمت إضافة الباقة ✓'
                            : lang === 'fr'
                              ? 'Pack ajouté ✓'
                              : 'Pack Added ✓'
                          : lang === 'ar'
                            ? `اطلب الباقة (${pack4Price} MAD)`
                            : lang === 'fr'
                              ? `Pack 4 (${pack4Price} MAD)`
                              : `Add Pack 4 (${pack4Price} MAD)`}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
