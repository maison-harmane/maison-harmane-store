import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Gift,
  Layers,
  MapPin,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  PERFUMES,
  SCENT_FAMILIES,
  STORE_CONFIG,
  getBottleSlotKey,
  getPerfumeBySku,
} from '../data/products';
import type {
  CustomAssetsMap,
  Language,
  ScentFamilyId,
  Theme,
} from '../types/store';
import { SmartAssetImage } from './BrandVisuals';
import {
  GoldenSpotlightCard,
  LUXURY_EASE,
  MaskedEditorialReveal,
  RevealSection,
} from './LuxuryMotion';

import storyUnboxingImg from '../assets/images/story_unboxing_gift_1795946149549.webp';
import ingredientRoyalOudImg from '../assets/images/ingredient_royal_oud_1795946145545.webp';
import ingredientSaffronAmberImg from '../assets/images/ingredient_saffron_amber_1795946146107.webp';
import ingredientVanillaTonkaImg from '../assets/images/ingredient_vanilla_tonka_1795946146838.webp';
import ingredientBergamotCitrusImg from '../assets/images/ingredient_bergamot_citrus_1795946148026.webp';

const STORY_UNBOXING_IMG = storyUnboxingImg;

const INGREDIENT_CARDS: Array<{
  id: Exclude<ScentFamilyId, 'all'>;
  img: string;
  origin: Record<Language, string>;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  notesLine: Record<Language, string>;
  accentGradient: string;
}> = [
  {
    id: 'oud',
    img: ingredientRoyalOudImg,
    origin: {
      ar: 'العود الملكي والعنبر',
      fr: 'Oud Royal & Ambre',
      en: 'Royal Oud & Amber',
    },
    title: {
      ar: 'عود كمبودي معتّق',
      fr: 'Oud Boisé & Ambré',
      en: 'Aged Royal Oud',
    },
    subtitle: {
      ar: 'فخامة شرقية دافئة بثبات يتجاوز 18 ساعة للمناسبات والسهرات الراقية.',
      fr: 'Intensité orientale chaleureuse avec une tenue dépassant 18h.',
      en: 'Deep oriental opulence engineered for 18+ hour evening sillage.',
    },
    notesLine: {
      ar: 'عود · زعفران · جلد فاخر · عنبر',
      fr: 'Oud · Safran · Cuir · Ambre',
      en: 'Oud · Saffron · Leather · Amber',
    },
    accentGradient: 'from-[#2A1D0A] via-[#120D06] to-[#080706]',
  },
  {
    id: 'woody',
    img: ingredientSaffronAmberImg,
    origin: {
      ar: 'الزعفران والتوابل',
      fr: 'Safran & Bois Nobles',
      en: 'Saffron & Noble Woods',
    },
    title: {
      ar: 'زعفران تالوين وعنبر ذهبي',
      fr: 'Safran de Taliouine & Résine',
      en: 'Moroccan Saffron & Resin',
    },
    subtitle: {
      ar: 'توازن أرستقراطي بين خشب الأرز الأطلسي وخيوط الزعفران الملكي.',
      fr: 'Équilibre noble entre cèdre de l’Atlas et filaments de safran.',
      en: 'Aristocratic harmony of Atlas cedarwood and golden saffron threads.',
    },
    notesLine: {
      ar: 'زعفران · خشب الأرز · نجيل الهند · هيل',
      fr: 'Safran · Cèdre · Vétiver · Cardamome',
      en: 'Saffron · Cedar · Vetiver · Cardamom',
    },
    accentGradient: 'from-[#33160A] via-[#160B06] to-[#080706]',
  },
  {
    id: 'vanilla',
    img: ingredientVanillaTonkaImg,
    origin: {
      ar: 'الفانيلا والغورماند',
      fr: 'Vanille & Gourmand',
      en: 'Vanilla & Gourmand',
    },
    title: {
      ar: 'فانيلا مدغشقر وحبوب التونكا',
      fr: 'Vanille de Madagascar & Tonka',
      en: 'Madagascar Vanilla & Tonka',
    },
    subtitle: {
      ar: 'لمسة حريرية جذابة تذوب على البشرة وتترك أثراً لا يُنسى.',
      fr: 'Un sillage soyeux et addictif qui sublime chaque instant.',
      en: 'Velvety, captivating warmth that lingers effortlessly on skin.',
    },
    notesLine: {
      ar: 'فانيلا بوربون · تونكا · برالين · مسك أبيض',
      fr: 'Vanille Bourbon · Tonka · Praline · Musc',
      en: 'Bourbon Vanilla · Tonka · Praline · Musk',
    },
    accentGradient: 'from-[#2B1D0F] via-[#130E09] to-[#080706]',
  },
  {
    id: 'fresh',
    img: ingredientBergamotCitrusImg,
    origin: {
      ar: 'الانتعاش والحمضيات',
      fr: 'Agrumes & Fraîcheur',
      en: 'Citrus & Fresh',
    },
    title: {
      ar: 'برغموت كالابريا والمسك النقي',
      fr: 'Bergamote de Calabre & Musc',
      en: 'Calabrian Bergamot & Musk',
    },
    subtitle: {
      ar: 'انتعاش نقي ومشرق للدوام اليومي وأجواء الصيف مع ثبات Extrait.',
      fr: 'Fraîcheur cristalline pour le quotidien avec tenue Extrait.',
      en: 'Crisp sunlit radiance built with true Extrait concentration.',
    },
    notesLine: {
      ar: 'برغموت · يوسفي · أمبروكسان · نيرولي',
      fr: 'Bergamote · Mandarine · Ambroxan · Néroli',
      en: 'Bergamot · Mandarin · Ambroxan · Neroli',
    },
    accentGradient: 'from-[#182614] via-[#0D140B] to-[#080706]',
  },
];

interface EditorialPhotoProps {
  src: string;
  alt: string;
  className?: string;
  fallbackGradient?: string;
}

function EditorialPhoto({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackGradient = 'from-[#2A1D0A] via-[#120D06] to-[#080706]',
}: EditorialPhotoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br ${fallbackGradient} flex items-center justify-center p-4`}
      >
        <Sparkles className="w-8 h-8 text-[#D4AF37]/60" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/* ============================================================================
 * 1. UNBOXING & CUSTOMER EXPERIENCE STORIES RAIL + INTERACTIVE STORY VIEWER
 * ========================================================================== */

interface StoriesExperienceRailProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onScrollToPacks: () => void;
  onScrollToReviews: () => void;
  onScrollToExtrait: () => void;
  onOpenProduct: (sku: string) => void;
}

interface StoryItem {
  id: string;
  ringLabel: Record<Language, string>;
  tag: Record<Language, string>;
  title: Record<Language, string>;
  body: Record<Language, string>;
  highlightStat: Record<Language, string>;
  ctaLabel: Record<Language, string>;
  visualType: 'unboxing' | 'extrait' | 'sizes' | 'reviews' | 'pack4';
}

const STORIES: StoryItem[] = [
  {
    id: 'unboxing',
    ringLabel: {
      ar: 'فتح العلبة',
      fr: 'Unboxing',
      en: 'Unboxing',
    },
    tag: {
      ar: 'تغليف فاخر بالأسود والذهبي',
      fr: 'Écrin Noir & Or Sécurisé',
      en: 'Protective Black & Gold Box',
    },
    title: {
      ar: 'لحظة فتح علبة ميزون حرمن',
      fr: 'L’Expérience Unboxing Maison Harmane',
      en: 'The Maison Harmane Unboxing Ritual',
    },
    body: {
      ar: 'كل طلب يصلك مغلفاً بعناية داخل علبة فاخرة بالأسود والذهبي، محمية بالكامل لضمان وصول قارورتك سليمة وأنيقة إلى باب منزلك.',
      fr: 'Chaque commande est préparée dans un écrin noir & or soigneusement protégé pour arriver intact jusqu’à votre porte.',
      en: 'Every order arrives in a black-and-gold presentation box, carefully cushioned for safe delivery across Morocco.',
    },
    highlightStat: {
      ar: 'تغليف محكم وأنيق يحمي قارورتك أثناء التوصيل',
      fr: 'Protection soignée lors de la livraison',
      en: 'Carefully cushioned luxury packaging',
    },
    ctaLabel: {
      ar: 'صمّم باقتك الرباعية الآن',
      fr: 'Composer mon Pack 4 Parfums',
      en: 'Build Your 4-Perfume Pack',
    },
    visualType: 'unboxing',
  },
  {
    id: 'longevity',
    ringLabel: {
      ar: 'ثبات 24 ساعة',
      fr: 'Tenue 24h',
      en: '24h Extrait',
    },
    tag: {
      ar: 'تركيز زيت عطري 30% Extrait',
      fr: 'Concentration Pure 30% Extrait',
      en: '30% Pure Extrait Perfume Oil',
    },
    title: {
      ar: 'لماذا يدوم Extrait طوال اليوم؟',
      fr: 'Pourquoi l’Extrait tient jusqu’à 24h ?',
      en: 'Why True Extrait Lasts All Day',
    },
    body: {
      ar: 'على عكس العطور المخففة (EDT) التي تتبخر خلال ساعتين، عطور ميزون حرمن مركّزة كـ Extrait de Parfum بنسبة زيوت عالية تبقى على الملابس أكثر من 24 ساعة.',
      fr: 'Contrairement aux EDT qui s’évaporent vite, nos Extraits de Parfum riches en huiles nobles tiennent 12 à 24h sur peau et vêtements.',
      en: 'Unlike diluted EDT sprays that fade in 2 hours, Maison Harmane Extraits use high-density perfume oils that cling to fabric for 24+ hours.',
    },
    highlightStat: {
      ar: 'ثبات أعلى بـ 3 مرات من العطور العادية',
      fr: 'Tenue 3× supérieure aux parfums classiques',
      en: '3× longer wear than standard sprays',
    },
    ctaLabel: {
      ar: 'شاهد مقارنة التركيز',
      fr: 'Voir le comparatif Extrait',
      en: 'See Concentration Comparison',
    },
    visualType: 'extrait',
  },
  {
    id: 'sizes',
    ringLabel: {
      ar: 'مقارنة الأحجام',
      fr: 'Tailles ml',
      en: 'Size Guide',
    },
    tag: {
      ar: '30ml · 50ml · 100ml',
      fr: '30ml · 50ml · 100ml',
      en: '30ml · 50ml · 100ml',
    },
    title: {
      ar: 'اختر الحجم المناسب لاستعمالك',
      fr: 'Quel format choisir ?',
      en: 'Pick Your Ideal Bottle Size',
    },
    body: {
      ar: '• 30ml (50 MAD): مثالي للجيب والحقيبة والتجربة (~350 رشة).\n• 50ml (80 MAD): الأكثر طلباً يومياً (~600 رشة).\n• 100ml (120 MAD): الحجم الملكي الاقتصادي (~1200 رشة).',
      fr: '• 30ml (50 MAD) : format poche & découverte (~350 sprays).\n• 50ml (80 MAD) : le best-seller quotidien (~600 sprays).\n• 100ml (120 MAD) : format prestige longue durée (~1200 sprays).',
      en: '• 30ml (50 MAD): pocket & travel ready (~350 sprays).\n• 50ml (80 MAD): daily bestseller (~600 sprays).\n• 100ml (120 MAD): best-value signature size (~1200 sprays).',
    },
    highlightStat: {
      ar: 'أسعار موحّدة وشفافة لكل الـ 33 عطراً',
      fr: 'Prix uniques transparents sur les 33 parfums',
      en: 'Transparent flat pricing across all 33 scents',
    },
    ctaLabel: {
      ar: 'استكشف الأكثر طلباً',
      fr: 'Découvrir le N°1 des ventes',
      en: 'Explore #1 Best Seller',
    },
    visualType: 'sizes',
  },
  {
    id: 'reviews',
    ringLabel: {
      ar: 'تجارب المغرب',
      fr: 'Avis Clients',
      en: 'Real Reviews',
    },
    tag: {
      ar: 'توصيل لـ 91 مدينة مغربية',
      fr: 'Livraison dans 91 villes au Maroc',
      en: 'Delivery Across 91 Moroccan Cities',
    },
    title: {
      ar: 'تتعامل معنا بأمان وشفافية تامة',
      fr: 'Transparence & Confiance Avant Tout',
      en: 'Honest Commerce & Full Transparency',
    },
    body: {
      ar: 'في ميزون حرمن نلتزم بالتجارة الصادقة: لا رسوم خفية، توصيل مجاني ابتداءً من 200 درهم، وحق فحص الطرد والتأكد من سلامته قبل دفع أي درهم.',
      fr: 'Aucun frais caché, livraison offerte dès 200 MAD et vérification de votre colis avant tout paiement à la livraison.',
      en: 'No hidden fees, free shipping from 200 MAD, and full right to inspect your package before paying on delivery.',
    },
    highlightStat: {
      ar: 'افحص طلبيتك أولاً · الدفع عند الاستلام',
      fr: 'Vérifiez d’abord · Paiement à la livraison',
      en: 'Inspect First · Cash on Delivery',
    },
    ctaLabel: {
      ar: 'تقييمات الزبناء',
      fr: 'Voir les avis clients',
      en: 'Customer Reviews',
    },
    visualType: 'reviews',
  },
  {
    id: 'pack4',
    ringLabel: {
      ar: 'باقة 4 عطور',
      fr: 'Pack Quatuor',
      en: '4-Pack Deal',
    },
    tag: {
      ar: 'توصيل مجاني لجميع المدن',
      fr: 'Livraison Gratuite Incluse',
      en: 'Free Nationwide Delivery Included',
    },
    title: {
      ar: 'وفّر حتى 60 درهم مع باقتك الرباعية',
      fr: 'Économisez jusqu’à 60 MAD sur votre Pack 4',
      en: 'Save Up to 60 MAD With Your 4-Pack',
    },
    body: {
      ar: 'اختر أي 4 عطور تحبها (رجالية، نسائية أو للجنسين) بأسعار شفافة:\n• 4 × 30ml بـ 200 MAD\n• 4 × 50ml بـ 280 MAD\n• 4 × 100ml بـ 420 MAD + توصيل مجاني!',
      fr: 'Choisissez librement vos 4 parfums préférés :\n• 4 × 30ml à 200 MAD\n• 4 × 50ml à 280 MAD\n• 4 × 100ml à 420 MAD + livraison gratuite !',
      en: 'Mix & match any 4 fragrances (Men, Women, Unisex):\n• 4 × 30ml for 200 MAD\n• 4 × 50ml for 280 MAD\n• 4 × 100ml for 420 MAD + Free Delivery!',
    },
    highlightStat: {
      ar: 'العرض الأكثر طلباً في ميزون حرمن',
      fr: 'L’offre la plus commandée de la Maison',
      en: 'Most popular Maison Harmane offer',
    },
    ctaLabel: {
      ar: 'ابدأ تركيب باقتك الآن',
      fr: 'Créer mon Pack maintenant',
      en: 'Build My 4-Pack Now',
    },
    visualType: 'pack4',
  },
];

export function StoriesExperienceRail({
  lang,
  theme,
  customAssets,
  onScrollToPacks,
  onScrollToReviews,
  onScrollToExtrait,
  onOpenProduct,
}: StoriesExperienceRailProps) {
  const [activeStoryIdx, setActiveStoryIdx] = useState<number | null>(null);
  const [seenIds, setSeenIds] = useState<string[]>([]);

  const openStory = (idx: number) => {
    setActiveStoryIdx(idx);
    const id = STORIES[idx].id;
    setSeenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const closeStory = () => setActiveStoryIdx(null);

  const goNext = () => {
    setActiveStoryIdx((prev) => {
      if (prev === null) return null;
      if (prev >= STORIES.length - 1) return null;
      const nextIdx = prev + 1;
      const id = STORIES[nextIdx].id;
      setSeenIds((s) => (s.includes(id) ? s : [...s, id]));
      return nextIdx;
    });
  };

  const goPrev = () => {
    setActiveStoryIdx((prev) => {
      if (prev === null) return null;
      return prev > 0 ? prev - 1 : 0;
    });
  };

  useEffect(() => {
    if (activeStoryIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeStory();
      else if (e.key === 'ArrowRight') {
        if (lang === 'ar') goPrev();
        else goNext();
      } else if (e.key === 'ArrowLeft') {
        if (lang === 'ar') goNext();
        else goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeStoryIdx, lang]);

  const activeStory = activeStoryIdx !== null ? STORIES[activeStoryIdx] : null;
  const topSellerSku = BEST_SELLER_SKUS[0] || PERFUMES[0]?.sku;

  const handleStoryCta = (story: StoryItem) => {
    closeStory();
    if (story.visualType === 'unboxing' || story.visualType === 'pack4') {
      onScrollToPacks();
    } else if (story.visualType === 'extrait') {
      onScrollToExtrait();
    } else if (story.visualType === 'reviews') {
      onScrollToReviews();
    } else if (story.visualType === 'sizes' && topSellerSku) {
      onOpenProduct(topSellerSku);
    }
  };

  return (
    <>
      <section
        aria-label={
          lang === 'ar'
            ? 'قصص وتجارب ميزون حرمن'
            : lang === 'fr'
              ? 'Stories & Expérience Maison Harmane'
              : 'Maison Harmane Stories'
        }
        className="border-b border-theme bg-theme-page py-5 sm:py-6"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-bold tracking-widest uppercase text-theme-gold">
              {lang === 'ar'
                ? 'اكتشف التجربة الملكية في لمحة'
                : lang === 'fr'
                  ? 'Découvrez l’expérience en un clin d’œil'
                  : 'Discover the Royal Experience'}
            </span>
            <span className="text-[11px] text-theme-muted hidden sm:inline">
              {lang === 'ar'
                ? 'اضغط على أي قصة للمشاهدة'
                : lang === 'fr'
                  ? 'Touchez une story pour explorer'
                  : 'Tap any story to explore'}
            </span>
          </div>

          <div className="flex items-start justify-start sm:justify-center gap-3.5 sm:gap-7 overflow-x-auto no-scrollbar pb-1">
            {STORIES.map((story, idx) => {
              const isSeen = seenIds.includes(story.id);
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => openStory(idx)}
                  className="group flex flex-col items-center gap-1.5 shrink-0 w-[74px] sm:w-[88px] cursor-pointer focus-visible:outline-none"
                >
                  <div
                    className={`w-[66px] h-[66px] sm:w-[76px] sm:h-[76px] rounded-full p-[2.5px] transition-transform duration-300 group-hover:scale-105 ${
                      isSeen
                        ? 'bg-theme-card border border-theme-strong'
                        : 'bg-gradient-to-tr from-[#9C7617] via-[#F2D67B] to-[#D4AF37] shadow-[0_0_16px_rgba(212,175,55,0.28)]'
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-theme-elevated border-2 border-[var(--bg-page)] flex items-center justify-center relative">
                      {story.visualType === 'unboxing' && (
                        <EditorialPhoto
                          src={STORY_UNBOXING_IMG}
                          alt={story.ringLabel[lang]}
                          className="w-full h-full object-cover"
                        />
                      )}
                      {story.visualType === 'extrait' && (
                        <div className="w-full h-full bg-gradient-to-br from-[#2C2008] via-[#120E05] to-[#060606] flex flex-col items-center justify-center text-[#F3D77D]">
                          <Droplets className="w-5 h-5 sm:w-6 sm:h-6" />
                          <span className="text-[9px] font-extrabold tracking-wider mt-0.5">
                            30%
                          </span>
                        </div>
                      )}
                      {story.visualType === 'sizes' && (
                        <SmartAssetImage
                          slotKey={getBottleSlotKey('black', theme)}
                          customAssets={customAssets}
                          alt={story.ringLabel[lang]}
                          className="w-full h-full object-cover object-center"
                          fallbackType="bottleBlack"
                          theme={theme}
                        />
                      )}
                      {story.visualType === 'reviews' && (
                        <div className="w-full h-full bg-gradient-to-br from-[#1C160A] to-[#090806] flex flex-col items-center justify-center text-[#D4AF37]">
                          <Star className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
                          <span className="text-[9px] font-extrabold mt-0.5">
                            COD
                          </span>
                        </div>
                      )}
                      {story.visualType === 'pack4' && (
                        <SmartAssetImage
                          slotKey={getBottleSlotKey('beige', theme)}
                          customAssets={customAssets}
                          alt={story.ringLabel[lang]}
                          className="w-full h-full object-cover object-center"
                          fallbackType="bottleBeige"
                          theme={theme}
                        />
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold text-theme-secondary group-hover:text-theme-gold transition-colors text-center leading-tight line-clamp-1 w-full">
                    {story.ringLabel[lang]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* FULLSCREEN STORY VIEWER MODAL */}
      <AnimatePresence>
        {activeStory && activeStoryIdx !== null && (
          <motion.div
            key="mh-story-viewer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeStory}
            className="fixed inset-0 z-50 bg-black/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              key={activeStory.id}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.26, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border border-[#D4AF37]/45 bg-[#0A0907] text-[#F5EFE6] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Top Progress Segments + Close */}
              <div className="p-4 pb-2 space-y-3 z-20">
                <div className="grid grid-cols-5 gap-1.5" dir="ltr">
                  {STORIES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={s.ringLabel[lang]}
                      onClick={() => openStory(idx)}
                      className="h-1 rounded-full bg-white/20 overflow-hidden cursor-pointer"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          idx < activeStoryIdx
                            ? 'w-full bg-[#D4AF37]'
                            : idx === activeStoryIdx
                              ? 'w-full bg-[#F3D77D]'
                              : 'w-0'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/60 text-[#D4AF37] text-[10px] font-serif-luxury font-bold flex items-center justify-center shrink-0">
                      MH
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F5EFE6] truncate">
                        Maison Harmane
                      </div>
                      <div className="text-[10px] text-[#D4AF37] truncate">
                        {activeStory.tag[lang]}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeStory}
                    aria-label="Close story"
                    className="w-8 h-8 rounded-full border border-white/15 bg-black/40 text-white/80 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Story Hero Visual Area */}
              <div className="relative mx-4 rounded-2xl overflow-hidden border border-[#D4AF37]/25 aspect-[16/10] bg-[#120F0A] flex items-center justify-center shrink-0">
                {activeStory.visualType === 'unboxing' && (
                  <EditorialPhoto
                    src={STORY_UNBOXING_IMG}
                    alt={activeStory.title[lang]}
                    className="w-full h-full object-cover"
                  />
                )}

                {activeStory.visualType === 'extrait' && (
                  <div className="w-full h-full p-5 flex flex-col justify-center gap-3 bg-gradient-to-br from-[#231907] via-[#0F0C06] to-[#060606]">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#F3D77D]">Maison Harmane Extrait</span>
                      <span className="text-[#D4AF37] tabular-nums">30% · 12–24h</span>
                    </div>
                    <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F5DC84]" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-white/60">
                      <span>Eau de Parfum (EDP)</span>
                      <span className="tabular-nums">12–15% · 6–8h</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full w-[52%] rounded-full bg-white/35" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-white/45">
                      <span>Eau de Toilette (EDT)</span>
                      <span className="tabular-nums">5–8% · 2–4h</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full w-[26%] rounded-full bg-white/20" />
                    </div>
                  </div>
                )}

                {activeStory.visualType === 'sizes' && (
                  <div className="w-full h-full p-4 bg-gradient-to-b from-[#17130A] to-[#080705] flex items-end justify-center gap-5">
                    {(['30ml', '50ml', '100ml'] as const).map((sz, i) => (
                      <div key={sz} className="flex flex-col items-center gap-1.5">
                        <div
                          className={`${
                            i === 0 ? 'h-16 w-12' : i === 1 ? 'h-22 w-16' : 'h-28 w-20'
                          } arch-niche border border-[#D4AF37]/55 overflow-hidden relative`}
                        >
                          <SmartAssetImage
                            slotKey={getBottleSlotKey(i === 1 ? 'beige' : 'black', 'dark')}
                            customAssets={customAssets}
                            alt={sz}
                            className="w-full h-full object-cover object-center"
                            fallbackType={i === 1 ? 'bottleBeige' : 'bottleBlack'}
                            theme="dark"
                          />
                        </div>
                        <div className="text-center leading-tight tabular-nums">
                          <div className="text-[11px] font-bold text-white">{sz}</div>
                          <div className="text-[10px] font-extrabold text-[#D4AF37]">
                            {STORE_CONFIG.prices[sz]} MAD
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeStory.visualType === 'reviews' && (
                  <div className="w-full h-full p-5 bg-gradient-to-br from-[#1C1509] to-[#090806] flex flex-col items-center justify-center text-center gap-2">
                    <div className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#F5EFE6]">
                      {lang === 'ar'
                        ? 'فحص قبل الأداء'
                        : lang === 'fr'
                          ? 'Vérifiez avant paiement'
                          : 'Inspect Before Pay'}
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs text-[#D4AF37] font-bold">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar'
                          ? 'الدار البيضاء · الرباط · مراكش · طنجة · أكادير · 91 مدينة'
                          : 'Casablanca · Rabat · Marrakech · Tanger · Agadir · 91 villes'}
                      </span>
                    </div>
                  </div>
                )}

                {activeStory.visualType === 'pack4' && (
                  <div className="w-full h-full p-4 bg-gradient-to-br from-[#211808] to-[#090806] flex items-center justify-center gap-2.5">
                    {[0, 1, 2, 3].map((slotIdx) => {
                      const sample = getPerfumeBySku(BEST_SELLER_SKUS[slotIdx] || '');
                      const col = slotIdx % 2 === 0 ? 'black' : 'beige';
                      return (
                        <div
                          key={slotIdx}
                          className="w-16 h-28 arch-niche border border-[#D4AF37]/60 overflow-hidden relative"
                        >
                          <SmartAssetImage
                            slotKey={getBottleSlotKey(col, 'dark')}
                            customAssets={customAssets}
                            alt={sample?.name || 'Maison Harmane'}
                            className="w-full h-full object-cover object-center"
                            fallbackType={col === 'beige' ? 'bottleBeige' : 'bottleBlack'}
                            theme="dark"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Prev / Next Navigation Buttons */}
                {activeStoryIdx > 0 && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous story"
                    className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 border border-white/15 text-white flex items-center justify-center hover:border-[#D4AF37] cursor-pointer"
                  >
                    {lang === 'ar' ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronLeft className="w-4 h-4" />
                    )}
                  </button>
                )}
                {activeStoryIdx < STORIES.length - 1 && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next story"
                    className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 border border-white/15 text-white flex items-center justify-center hover:border-[#D4AF37] cursor-pointer"
                  >
                    {lang === 'ar' ? (
                      <ChevronLeft className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>

              {/* Story Body & Action CTA */}
              <div className="p-5 space-y-4 overflow-y-auto">
                <div className="space-y-2">
                  <h3 className="font-serif-luxury text-xl sm:text-2xl font-bold text-[#F5EFE6]">
                    {activeStory.title[lang]}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#CFC5B4] leading-relaxed whitespace-pre-line">
                    {activeStory.body[lang]}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold text-[#D4AF37] pt-2 border-t border-white/10">
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>{activeStory.highlightStat[lang]}</span>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleStoryCta(activeStory)}
                    className="flex-1 btn-gold py-3 px-4 rounded-xl font-extrabold text-xs sm:text-sm text-center cursor-pointer"
                  >
                    {activeStory.ctaLabel[lang]}
                  </button>
                  {activeStoryIdx < STORIES.length - 1 && (
                    <button
                      type="button"
                      onClick={goNext}
                      className="px-4 py-3 rounded-xl border border-white/20 text-white/90 hover:border-[#D4AF37] text-xs font-bold cursor-pointer shrink-0"
                    >
                      {lang === 'ar' ? 'التالي' : lang === 'fr' ? 'Suivant' : 'Next'}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ============================================================================
 * 2. LUXURY INGREDIENTS GALLERY + EXTRAIT DE PARFUM COMPARISON
 * ========================================================================== */

interface IngredientsAndExtraitShowcaseProps {
  lang: Language;
  onSelectIngredientFamily: (family: ScentFamilyId) => void;
  onScrollToPacks: () => void;
}

export function IngredientsAndExtraitShowcase({
  lang,
  onSelectIngredientFamily,
  onScrollToPacks,
}: IngredientsAndExtraitShowcaseProps) {
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const getFamilyCount = (famId: Exclude<ScentFamilyId, 'all'>) =>
    SCENT_FAMILIES.find((f) => f.id === famId)?.skus.length || 0;

  const tiers = [
    {
      name:
        lang === 'ar'
          ? 'ميزون حرمن — Extrait de Parfum'
          : 'Maison Harmane — Extrait de Parfum',
      oil: '30% Extrait',
      hours: lang === 'ar' ? '12 إلى 24+ ساعة' : lang === 'fr' ? '12 à 24h+' : '12 to 24h+',
      pct: 95,
      highlighted: true,
      note:
        lang === 'ar'
          ? 'أعلى تركيز عطري نقي · فوحان ملكي وثبات استثنائي على البشرة والملابس'
          : lang === 'fr'
            ? 'Concentration maximale · Sillage royal et tenue exceptionnelle'
            : 'Peak pure oil density · Royal sillage on skin and fabrics',
    },
    {
      name: 'Eau de Parfum (EDP)',
      oil: '12% – 15%',
      hours: lang === 'ar' ? '6 إلى 8 ساعات' : lang === 'fr' ? '6 à 8h' : '6 to 8 hrs',
      pct: 54,
      highlighted: false,
      note:
        lang === 'ar'
          ? 'تركيز متوسط يحتاج إعادة الرش خلال المساء'
          : lang === 'fr'
            ? 'Concentration standard nécessitant une retouche'
            : 'Mid-tier concentration often needing afternoon reapplication',
    },
    {
      name: 'Eau de Toilette (EDT)',
      oil: '5% – 8%',
      hours: lang === 'ar' ? '2 إلى 4 ساعات' : lang === 'fr' ? '2 à 4h' : '2 to 4 hrs',
      pct: 28,
      highlighted: false,
      note:
        lang === 'ar'
          ? 'نسبة كحول عالية · يتبخر بسرعة'
          : lang === 'fr'
            ? 'Plus dilué · S’évapore rapidement'
            : 'Lighter alcohol-heavy dilution that fades quickly',
    },
  ];

  return (
    <>
      {/* LUXURY RAW INGREDIENTS GALLERY */}
      <section
        id="ingredientsSection"
        className="py-12 sm:py-16 border-b border-theme bg-theme-page scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <RevealSection className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                {lang === 'ar'
                  ? 'مختبر الزيوت العطرية النقية'
                  : lang === 'fr'
                    ? 'Matières Premières Nobles'
                    : 'Rare Raw Ingredients'}
              </span>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary mt-1 [text-wrap:balance]">
                  {lang === 'ar'
                    ? 'استكشف عطورنا حسب النوتة الفاخرة'
                    : lang === 'fr'
                      ? 'Explorez par Ingrédient d’Exception'
                      : 'Explore by Signature Raw Ingredient'}
                </h2>
              </MaskedEditorialReveal>
            </div>
            <p className="text-xs sm:text-sm text-theme-muted max-w-md">
              {lang === 'ar'
                ? 'اضغط على أي مكوّن نادر لتصفّح العطور المصمّمة منه مباشرة في الكتالوج.'
                : lang === 'fr'
                  ? 'Cliquez sur une matière noble pour filtrer immédiatement les parfums associés.'
                  : 'Tap any rare ingredient to immediately filter matching Extrait creations.'}
            </p>
          </RevealSection>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {INGREDIENT_CARDS.map((card, idx) => {
              const count = getFamilyCount(card.id);
              return (
                <motion.button
                  key={card.id}
                  type="button"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: LUXURY_EASE }}
                  onClick={() => onSelectIngredientFamily(card.id)}
                  className="group text-start arch-niche-soft border border-theme-strong bg-theme-card p-2 sm:p-2.5 hover:border-[#D4AF37] hover:-translate-y-1.5 hover:shadow-luxury transition-all duration-300 flex flex-col justify-between cursor-pointer overflow-hidden"
                >
                  <div className="space-y-3">
                    {/* Macro Editorial Photo inside Moroccan Arch */}
                    <div className="relative arch-niche mh-arch-sheen aspect-[4/4.3] w-full overflow-hidden border border-theme">
                      <EditorialPhoto
                        src={card.img}
                        alt={card.title[lang]}
                        fallbackGradient={card.accentGradient}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-[10px] sm:text-[11px] font-bold text-[#F5EFE6]">
                        <span className="truncate">{card.origin[lang]}</span>
                        <span className="text-[#F3D77D] tabular-nums shrink-0 ms-1">
                          {count}
                        </span>
                      </div>
                    </div>

                    <div className="px-1.5 space-y-1">
                      <h3 className="font-serif-luxury text-base sm:text-lg font-bold text-theme-primary group-hover:text-theme-gold transition-colors leading-snug">
                        {card.title[lang]}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-theme-secondary leading-relaxed line-clamp-2">
                        {card.subtitle[lang]}
                      </p>
                      <div className="text-[10px] sm:text-[11px] text-theme-muted pt-1 line-clamp-1">
                        {card.notesLine[lang]}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 mx-1.5 pt-2.5 border-t border-theme flex items-center justify-between text-[11px] sm:text-xs font-bold text-theme-gold">
                    <span>
                      {lang === 'ar'
                        ? 'عرض العطور'
                        : lang === 'fr'
                          ? 'Voir les parfums'
                          : 'View Scents'}
                    </span>
                    <ArrowIcon className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* EXTRAIT DE PARFUM CONCENTRATION & LONGEVITY COMPARISON */}
      <section
        id="extraitComparisonSection"
        className="py-12 sm:py-16 border-b border-theme bg-theme-elevated scroll-mt-24"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <GoldenSpotlightCard className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-8 lg:p-10 shadow-luxury grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Editorial Pitch */}
            <RevealSection className="relative z-10 lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
                <Layers className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'سرّ الثبات الملكي'
                    : lang === 'fr'
                      ? 'Le Secret de la Tenue Royale'
                      : 'The Secret of Royal Longevity'}
                </span>
              </div>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary leading-tight [text-wrap:balance]">
                  {lang === 'ar'
                    ? 'الفرق الحقيقي بين Extrait de Parfum والعطور العادية'
                    : lang === 'fr'
                      ? 'Extrait de Parfum vs Parfums Classiques'
                      : 'Why Extrait de Parfum Outperforms Standard Sprays'}
                </h2>
              </MaskedEditorialReveal>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? 'نعتمد في ميزون حرمن تركيزاً نقياً يصل إلى 30% من الزيوت العطرية الفاخرة مع فترة تعتيق مدروسة، لتمنحك رشتين فقط حضوراً أنيقاً يدوم من الصباح حتى آخر الليل.'
                  : lang === 'fr'
                    ? 'Chez Maison Harmane, chaque création est formulée en Extrait de Parfum jusqu’à 30% d’essences pures afin que deux pulvérisations suffisent toute la journée.'
                    : 'Every Maison Harmane bottle is macerated at up to 30% pure perfume oil concentration—so just two sprays carry an unmistakable presence from morning through midnight.'}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-theme-muted pt-1">
                <span className="inline-flex items-center gap-1.5 font-bold text-theme-primary">
                  <Clock className="w-3.5 h-3.5 text-theme-gold" />
                  {lang === 'ar' ? '12–24 ساعة ثبات' : '12–24h Wear'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-theme-primary">
                  <Droplets className="w-3.5 h-3.5 text-theme-gold" />
                  {lang === 'ar' ? '30% زيت عطري نقي' : '30% Pure Oil'}
                </span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onScrollToPacks}
                  className="btn-gold px-6 py-3 rounded-2xl font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <span>
                    {lang === 'ar'
                      ? 'جرّب 4 عطور Extrait في باقة واحدة'
                      : lang === 'fr'
                        ? 'Essayer 4 Extraits dans un Pack'
                        : 'Try 4 Extraits in One Pack'}
                  </span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
              </div>
            </RevealSection>

            {/* Animated Liquid Gold Concentration Flacons + Precision Bars */}
            <div className="relative z-10 lg:col-span-7 space-y-5">
              {/* Visual Animated Liquid Gold Glass Flacons (Scroll-triggered wave fill) */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                {[
                  {
                    id: 'edt',
                    short: 'EDT',
                    oil: '5–8%',
                    fillHeight: 24,
                    highlighted: false,
                  },
                  {
                    id: 'edp',
                    short: 'EDP',
                    oil: '12–15%',
                    fillHeight: 46,
                    highlighted: false,
                  },
                  {
                    id: 'extrait',
                    short: 'Extrait',
                    oil: '30%',
                    fillHeight: 82,
                    highlighted: true,
                  },
                ].map((flacon, idx) => (
                  <div
                    key={flacon.id}
                    className={`rounded-2xl border p-3 sm:p-4 flex flex-col items-center text-center gap-2.5 transition-colors ${
                      flacon.highlighted
                        ? 'border-[#D4AF37] bg-theme-badge/65 shadow-luxury'
                        : 'border-theme bg-theme-elevated'
                    }`}
                  >
                    {/* Animated Glass Flacon Silhouette */}
                    <div className="relative w-14 h-20 sm:w-16 sm:h-24 flex flex-col items-center">
                      {/* Metallic Cap */}
                      <div
                        className={`w-5 h-3 rounded-t-sm border ${
                          flacon.highlighted
                            ? 'bg-gradient-to-b from-[#F5DC84] to-[#A67C18] border-[#D4AF37]'
                            : 'bg-theme-input border-theme-strong'
                        }`}
                      />
                      {/* Neck */}
                      <div className="w-3 h-1.5 bg-theme-input border-x border-theme-strong" />
                      {/* Glass Body with Animated Waving Golden Liquid */}
                      <div
                        className={`relative w-full flex-1 rounded-t-xl rounded-b-lg border overflow-hidden ${
                          flacon.highlighted
                            ? 'border-[#D4AF37] bg-black/25'
                            : 'border-theme-strong bg-theme-input/70'
                        }`}
                      >
                        <motion.div
                          initial={{ height: '0%' }}
                          whileInView={{ height: `${flacon.fillHeight}%` }}
                          viewport={{ once: true, amount: 0.35 }}
                          transition={{
                            duration: 1.05,
                            delay: 0.1 + idx * 0.14,
                            ease: LUXURY_EASE,
                          }}
                          className="absolute inset-x-0 bottom-0 overflow-hidden"
                        >
                          {/* Subtle Dual Animated Liquid Gold Wave Surface */}
                          <svg
                            viewBox="0 0 120 20"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="mh-liquid-wave absolute -top-2 left-0 w-[200%] h-3.5"
                          >
                            <path
                              d="M0,10 Q15,2 30,10 T60,10 T90,10 T120,10 L120,20 L0,20 Z"
                              fill={flacon.highlighted ? '#F3D77D' : '#938675'}
                              fillOpacity={flacon.highlighted ? '0.92' : '0.45'}
                            />
                          </svg>
                          <svg
                            viewBox="0 0 120 20"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="mh-liquid-wave-slow absolute -top-1.5 left-0 w-[200%] h-3.5"
                          >
                            <path
                              d="M0,12 Q15,18 30,12 T60,12 T90,12 T120,12 L120,20 L0,20 Z"
                              fill={flacon.highlighted ? '#D4AF37' : '#706557'}
                              fillOpacity={flacon.highlighted ? '0.78' : '0.35'}
                            />
                          </svg>
                          <div
                            className={`absolute inset-x-0 top-1.5 bottom-0 ${
                              flacon.highlighted
                                ? 'bg-gradient-to-b from-[#E8CC75] via-[#D4AF37] to-[#9A7214]'
                                : 'bg-theme-muted/40'
                            }`}
                          />
                        </motion.div>
                        {/* Specular Vertical Glass Reflection */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-1 start-1.5 w-1.5 rounded-full bg-white/25"
                        />
                      </div>
                    </div>

                    <div className="space-y-0.5 tabular-nums">
                      <div
                        className={`text-xs sm:text-sm font-extrabold ${
                          flacon.highlighted ? 'text-theme-gold' : 'text-theme-primary'
                        }`}
                      >
                        {flacon.short}
                      </div>
                      <div className="text-[11px] font-bold text-theme-secondary">
                        {flacon.oil}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Detailed Longevity Breakdown */}
              <div className="space-y-3">
                {tiers.map((tier, idx) => (
                  <div
                    key={tier.name}
                    className={`rounded-2xl border p-4 space-y-2 transition-colors ${
                      tier.highlighted
                        ? 'border-[#D4AF37] bg-theme-badge/60 shadow-luxury'
                        : 'border-theme bg-theme-elevated'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          tier.highlighted ? 'text-theme-gold' : 'text-theme-primary'
                        }`}
                      >
                        {tier.name}
                      </span>
                      <div className="flex items-center gap-2 text-xs font-extrabold tabular-nums">
                        <span
                          className={
                            tier.highlighted ? 'text-theme-gold' : 'text-theme-secondary'
                          }
                        >
                          {tier.oil}
                        </span>
                        <span className="text-theme-muted">·</span>
                        <span className="text-theme-primary">{tier.hours}</span>
                      </div>
                    </div>

                    <div className="h-2.5 rounded-full bg-theme-input border border-theme overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${tier.pct}%` }}
                        viewport={{ once: true, amount: 0.4 }}
                        transition={{
                          duration: 0.85,
                          delay: idx * 0.12,
                          ease: LUXURY_EASE,
                        }}
                        className={`h-full rounded-full ${
                          tier.highlighted
                            ? 'bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F5DC84]'
                            : 'bg-theme-muted/40'
                        }`}
                      />
                    </div>

                    <p className="text-[11px] sm:text-xs text-theme-muted leading-relaxed">
                      {tier.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </GoldenSpotlightCard>
        </div>
      </section>
    </>
  );
}
