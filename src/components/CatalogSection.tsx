import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flame,
  Heart,
  LayoutGrid,
  List,
  Moon,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trees,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  NEW_ARRIVAL_SKUS,
  OCCASION_CURATIONS,
  PERFUMES,
  SCENT_FAMILIES,
  STORE_CONFIG,
  getBottleSlotKey,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeDisplayName,
  getPerfumePath,
  getPerfumeProfile,
  getPerfumeSizePrice,
  type OccasionCuration,
} from '../data/products';
import { translate } from '../data/translations';
import { withBuildVersion } from '../utils/assetVersion';
import {
  POPULAR_MATCH_CHIPS,
  matchPerfumesByQuery,
} from '../data/scentMatcher';
import type {
  BottleSize,
  CategoryId,
  CustomAssetsMap,
  Language,
  Perfume,
  ScentFamilyId,
  Theme,
} from '../types/store';
import { buildWhatsAppUrl } from '../utils/assetDb';
import { playSizeSwitchTone, playSoftTap } from '../utils/luxurySound';
import { recordMissingSearch } from '../utils/searchInsights';
import {
  getDefaultAvailableSize,
  isBottleSizeAvailable,
  resolveAvailableSize,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { HorizontalScrollRail } from './HorizontalScrollRail';
import { LuxuryStudioStage, PerfumeImage, SmartAssetImage } from './BrandVisuals';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  RAW_MATERIALS,
  perfumeMatchesRawMaterial,
} from '../data/momentsAndMaterials';
import {
  AnimatedPriceOdometer,
  GoldenSpotlightCard,
  LUXURY_EASE,
  MaskedEditorialReveal,
  RevealSection,
  ScrollDepthBottle,
} from './LuxuryMotion';

type SortOption = 'featured' | 'bestsellers' | 'night' | 'day' | 'az';
type ArchCollectionFilter = 'all' | 'men' | 'women' | 'unisex';
type DiscoveryTabId = 'family' | 'ritual' | 'occasion' | 'match';
type TimeRitualId = 'dawn' | 'noon' | 'evening' | 'night';

const TIME_RITUAL_CURATIONS: Array<{
  id: TimeRitualId;
  icon: typeof Sunrise;
  hoursLabel: Record<Language, string>;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  skus: string[];
}> = [
  {
    id: 'dawn',
    icon: Sunrise,
    hoursLabel: { ar: '05:00 – 11:00', fr: '05h – 11h', en: '05:00 – 11:00' },
    title: { ar: 'الفجر والصباح', fr: 'L’aube & Matin', en: 'Dawn & Morning' },
    subtitle: {
      ar: 'انتعاش خفيف ونظيف لبداية اليوم أو بعد الحمّام',
      fr: 'Fraîcheur lumineuse pour bien démarrer la journée',
      en: 'Crisp, luminous freshness to start your morning',
    },
    skus: ['MH-ACQ-07', 'MH-LIG-13', 'MH-BLE-01', 'MH-NIS-10', 'MH-ESC-14', 'MH-FLO-17'],
  },
  {
    id: 'noon',
    icon: Sun,
    hoursLabel: { ar: '11:00 – 16:00', fr: '11h – 16h', en: '11:00 – 16:00' },
    title: { ar: 'الظهيرة والعمل', fr: 'Midi & Bureau', en: 'Noon & Office' },
    subtitle: {
      ar: 'حضور واثق وأنيق للعمل والمواعيد تحت الشمس',
      fr: 'Présence élégante et maîtrisée pour vos rendez-vous',
      en: 'Confident, polished presence for work & daytime',
    },
    skus: ['MH-CRE-02', 'MH-COC-22', 'MH-PRA-23', 'MH-AMO-04', 'MH-DIO-19', 'MH-LIM-15'],
  },
  {
    id: 'evening',
    icon: Sunset,
    hoursLabel: { ar: '16:00 – 20:00', fr: '16h – 20h', en: '16:00 – 20:00' },
    title: { ar: 'المساء والغروب', fr: 'Soir & Crépuscule', en: 'Evening & Sunset' },
    subtitle: {
      ar: 'فانيليا وعنبر دافئ للخروج واللقاءات المسائية',
      fr: 'Ambre et vanille chaleureux pour vos sorties',
      en: 'Warm amber & vanilla for sunset outings & dinners',
    },
    skus: ['MH-YSL-18', 'MH-KAY-16', 'MH-AZZ-09', 'MH-STR-11', 'MH-DIO-08', 'MH-BOR-28', 'MH-BUR-25', 'MH-LIN-24'],
  },
  {
    id: 'night',
    icon: Moon,
    hoursLabel: { ar: '20:00 – 05:00', fr: '20h – 05h', en: '20:00 – 05:00' },
    title: { ar: 'الليل والسهرات', fr: 'Nuit & Soirées', en: 'Night & Soirées' },
    subtitle: {
      ar: 'عود وزعفران وإكسير ملكي بفوحان عميق للأعراس والسهرات',
      fr: 'Oud, safran et élixirs profonds pour les grandes nuits',
      en: 'Deep oud, saffron & royal elixirs for grand nights',
    },
    skus: ['MH-BAC-32', 'MH-KHA-12', 'MH-TOM-06', 'MH-DIO-03', 'MH-YSL-20', 'MH-IMP-27', 'MH-LAT-26', 'MH-VER-30', 'MH-SCA-33', 'MH-GHO-31', 'MH-BVL-05', 'MH-DIO-21', 'MH-MOD-29'],
  },
];

function getCurrentMoroccoRitual(): TimeRitualId {
  try {
    const hourStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Casablanca',
      hour: '2-digit',
      hour12: false,
    }).format(new Date());
    const h = Number(hourStr);
    if (!Number.isFinite(h)) return 'evening';
    if (h >= 5 && h < 11) return 'dawn';
    if (h >= 11 && h < 16) return 'noon';
    if (h >= 16 && h < 20) return 'evening';
    return 'night';
  } catch {
    return 'evening';
  }
}

function getThreeSignatureNotes(perfume: Perfume, lang: Language): string {
  const splitFirst = (raw: string) =>
    raw
      .split(/[،,·/|+]+/)
      .map((s) => s.trim())
      .filter(Boolean)[0] || '';
  const picked = [
    splitFirst(perfume.top[lang]),
    splitFirst(perfume.heart[lang]),
    splitFirst(perfume.base[lang]),
  ].filter(Boolean);
  const unique = Array.from(new Set(picked)).slice(0, 3);
  return unique.join(' · ') || perfume.top[lang];
}

interface CatalogSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  wishlistSkus: string[];
  compareSkus: string[];
  searchQuery: string;
  activeCategory: CategoryId;
  activeFamily: ScentFamilyId;
  activeOccasionId: OccasionCuration['id'] | null;
  isCatalogExpanded: boolean;
  onToggleCatalogExpanded: (expanded: boolean) => void;
  onSearchChange: (val: string) => void;
  onCategoryChange: (cat: CategoryId) => void;
  onFamilyChange: (family: ScentFamilyId, scrollToCatalog: boolean) => void;
  onSelectOccasion?: (occasion: OccasionCuration | null) => void;
  onClearOccasion: () => void;
  onResetFilters: () => void;
  onToggleWishlist: (sku: string) => void;
  onToggleCompare: (sku: string) => void;
  onQuickView: (perfume: Perfume) => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
  onOrderPerfumeNow?: (perfume: Perfume, size?: BottleSize) => void;
  catalogVersion?: number;
  activeCollectionSkus?: string[] | null;
  externalDiscoveryTab?: DiscoveryTabId | null;
}

export function CatalogSection({
  lang,
  theme,
  catalogVersion = 0,
  customAssets,
  wishlistSkus,
  compareSkus = [],
  searchQuery,
  activeCategory,
  activeFamily,
  activeOccasionId,
  isCatalogExpanded,
  onToggleCatalogExpanded,
  onSearchChange,
  onCategoryChange,
  onFamilyChange,
  onSelectOccasion,
  onClearOccasion,
  onResetFilters,
  onToggleWishlist,
  onToggleCompare,
  onQuickView,
  onOpenProduct,
  onQuickAddPerfume,
  onOrderPerfumeNow,
  activeCollectionSkus = null,
  externalDiscoveryTab = null,
}: CatalogSectionProps) {
  useStoreSizeAvailability();
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [cardSizes, setCardSizes] = useState<Record<string, BottleSize>>({});
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [activeRitualId, setActiveRitualId] = useState<TimeRitualId | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'carte'>('cards');
  const [discoveryTab, setDiscoveryTab] = useState<DiscoveryTabId>('family');
  const [matcherQuery, setMatcherQuery] = useState('');
  const [catalogScrollEdges, setCatalogScrollEdges] = useState({
    canLeft: false,
    canRight: false,
  });

  useEffect(() => {
    if (externalDiscoveryTab) {
      setDiscoveryTab(externalDiscoveryTab);
    }
  }, [externalDiscoveryTab]);

  const scentMatches = useMemo(
    () => matchPerfumesByQuery(matcherQuery, PERFUMES),
    [matcherQuery]
  );

  useEffect(() => {
    const trimmed = matcherQuery.trim();
    if (discoveryTab !== 'match' || trimmed.length < 3 || scentMatches.length > 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      recordMissingSearch(trimmed, 'matcher');
    }, 950);
    return () => window.clearTimeout(timer);
  }, [discoveryTab, matcherQuery, scentMatches.length]);

  const liveMoroccoRitual = useMemo(() => getCurrentMoroccoRitual(), []);
  const catalogTrackRef = useRef<HTMLDivElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  const menCount = useMemo(
    () => PERFUMES.filter((p) => p.category === 'men').length,
    [catalogVersion]
  );
  const womenCount = useMemo(
    () => PERFUMES.filter((p) => p.category === 'women').length,
    [catalogVersion]
  );
  const unisexCount = useMemo(
    () => PERFUMES.filter((p) => p.category === 'unisex').length,
    [catalogVersion]
  );

  const activeArchId: ArchCollectionFilter =
    activeCategory !== 'all' ? activeCategory : 'all';

  const portalArches: Array<{
    id: Exclude<ArchCollectionFilter, 'all'>;
    label: string;
    sub?: string;
    count: number;
    bottle: 'black' | 'beige';
    customPhotos?: {
      light: string;
      dark: string;
    };
  }> = [
    {
      id: 'men',
      label: translate(lang, 'colMen'),
      count: menCount,
      bottle: 'black',
      customPhotos: {
        light: withBuildVersion('/assets/aistudio/3_f38e83ec.webp'),
        dark: withBuildVersion('/assets/aistudio/4_e6184f40.webp'),
      },
    },
    {
      id: 'women',
      label: translate(lang, 'colWomen'),
      count: womenCount,
      bottle: 'beige',
      customPhotos: {
        light: withBuildVersion('/assets/aistudio/1_b7a392e3.webp'),
        dark: withBuildVersion('/assets/aistudio/2_a908051a.webp'),
      },
    },
    {
      id: 'unisex',
      label: translate(lang, 'colUnisex'),
      count: unisexCount,
      bottle: 'black',
      customPhotos: {
        light: withBuildVersion('/assets/aistudio/maison_harmane____11__334aa6ff.webp'),
        dark: withBuildVersion('/assets/aistudio/maison_harmane____12__bcefb4fd.webp'),
      },
    },
  ];

  const scrollTrackToStart = () => {
    if (catalogTrackRef.current) {
      catalogTrackRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  const scrollToResultsOnMobile = () => {
    window.setTimeout(() => {
      if (resultsAnchorRef.current) {
        const rect = resultsAnchorRef.current.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.55 || rect.top < 0) {
          resultsAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }, 60);
  };

  const handleSelectArchPortal = (id: Exclude<ArchCollectionFilter, 'all'>) => {
    playSoftTap();
    scrollTrackToStart();
    setActiveRitualId(null);
    if (activeArchId === id) {
      onCategoryChange('all');
      return;
    }
    onCategoryChange(id);
    onFamilyChange('all', false);
    onClearOccasion();
    onToggleCatalogExpanded(true);
    scrollToResultsOnMobile();
  };

  const handleStepCatalog = (deltaPx: number) => {
    const el = catalogTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: deltaPx, behavior: 'smooth' });
  };

  const activeFamilyObj = SCENT_FAMILIES.find((f) => f.id === activeFamily);
  const activeOccasionObj = OCCASION_CURATIONS.find((o) => o.id === activeOccasionId);
  const activeNoteChip = RAW_MATERIALS.find((n) => n.id === activeNoteId);
  const activeRitualObj = TIME_RITUAL_CURATIONS.find((r) => r.id === activeRitualId);

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    activeCategory !== 'all' ||
    Boolean(activeFamilyObj) ||
    Boolean(activeOccasionObj) ||
    Boolean(activeNoteChip) ||
    Boolean(activeRitualObj) ||
    Boolean(activeCollectionSkus && activeCollectionSkus.length > 0);

  const filteredPerfumes = PERFUMES.filter((perfume) => {
    if (
      activeCollectionSkus &&
      activeCollectionSkus.length > 0 &&
      !activeCollectionSkus.includes(perfume.sku)
    ) {
      return false;
    }
    if (activeCategory !== 'all' && perfume.category !== activeCategory) {
      return false;
    }
    if (activeFamilyObj && !activeFamilyObj.skus.includes(perfume.sku)) {
      return false;
    }
    if (activeOccasionObj && !activeOccasionObj.skus.includes(perfume.sku)) {
      return false;
    }
    if (activeRitualObj && !activeRitualObj.skus.includes(perfume.sku)) {
      return false;
    }
    if (activeNoteChip && !perfumeMatchesRawMaterial(perfume, activeNoteChip.keywords)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const haystack = [
        perfume.name,
        perfume.localizedName?.ar || '',
        perfume.localizedName?.fr || '',
        perfume.localizedName?.en || '',
        perfume.sku,
        perfume.displaySku || '',
        perfume.top.ar,
        perfume.top.fr,
        perfume.top.en,
        perfume.heart.ar,
        perfume.heart.fr,
        perfume.heart.en,
        perfume.base.ar,
        perfume.base.fr,
        perfume.base.en,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    }
    return true;
  });

  const sortedPerfumes = [...filteredPerfumes].sort((a, b) => {
    if (sortBy === 'bestsellers') {
      const ia = BEST_SELLER_SKUS.indexOf(a.sku);
      const ib = BEST_SELLER_SKUS.indexOf(b.sku);
      const ra = ia === -1 ? 999 : ia;
      const rb = ib === -1 ? 999 : ib;
      return ra - rb;
    }
    if (sortBy === 'night') {
      const pa = getPerfumeProfile(a);
      const pb = getPerfumeProfile(b);
      const sa = pa.bestTime === 'night' ? 0 : pa.bestTime === 'both' ? 1 : 2;
      const sb = pb.bestTime === 'night' ? 0 : pb.bestTime === 'both' ? 1 : 2;
      return sa - sb;
    }
    if (sortBy === 'day') {
      const pa = getPerfumeProfile(a);
      const pb = getPerfumeProfile(b);
      const sa = pa.bestTime === 'day' ? 0 : pa.bestTime === 'both' ? 1 : 2;
      const sb = pb.bestTime === 'day' ? 0 : pb.bestTime === 'both' ? 1 : 2;
      return sa - sb;
    }
    if (sortBy === 'az') {
      return a.name.localeCompare(b.name);
    }
    return 0;
  });

  const visiblePerfumes = sortedPerfumes;

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  const showingText = translate(lang, 'showingCount')
    .replace('{shown}', String(visiblePerfumes.length))
    .replace('{total}', String(PERFUMES.length));

  const handleResetAll = () => {
    setSortBy('featured');
    setActiveNoteId(null);
    setActiveRitualId(null);
    onResetFilters();
    scrollTrackToStart();
  };

  return (
    <>
      {/* UNIFIED COMPACT DISCOVERY STRIP: SCENT FAMILIES + OCCASIONS IN ONE TABBED BAR */}
      <section
        id="scentFamilySection"
        className="py-8 sm:py-11 border-b border-theme bg-theme-elevated scroll-mt-20"
      >
        <div id="occasionSection" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-3.5">
            <div>
              <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                {discoveryTab === 'family'
                  ? translate(lang, 'familyEyebrow')
                  : discoveryTab === 'ritual'
                    ? lang === 'ar'
                      ? 'للنهار، وللمساء · توقيت المغرب المباشر'
                      : lang === 'fr'
                        ? 'Du Jour à la Nuit · Heure du Maroc'
                        : 'From Dawn to Night · Morocco Time'
                    : translate(lang, 'occasionEyebrow')}
              </span>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary mt-0.5 [text-wrap:balance]">
                  {discoveryTab === 'ritual'
                    ? lang === 'ar'
                      ? 'لكل ساعة من يومك عطرُها'
                      : lang === 'fr'
                        ? 'À Chaque Heure Son Parfum'
                        : 'A Signature Scent for Every Hour'
                    : lang === 'ar'
                      ? 'اكتشف عطرك حسب الذوق، الوقت أو المناسبة'
                      : lang === 'fr'
                        ? 'Explorez par Famille, Heure ou Occasion'
                        : 'Discover by Family, Time of Day, or Occasion'}
                </h2>
              </MaskedEditorialReveal>
            </div>

            {/* Clean 3-Tab Segmented Switch (Horizontally Scrollable on Narrow Phones) */}
            <div
              role="tablist"
              aria-label={lang === 'ar' ? 'طريقة الاكتشاف' : 'Discovery mode'}
              className="inline-flex items-center gap-1 p-1 rounded-2xl border border-theme bg-theme-card self-start md:self-auto max-w-full overflow-x-auto no-scrollbar"
            >
              <button
                type="button"
                role="tab"
                aria-selected={discoveryTab === 'family'}
                onClick={() => {
                  playSoftTap();
                  setDiscoveryTab('family');
                }}
                className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  discoveryTab === 'family'
                    ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {lang === 'ar'
                  ? 'حسب العائلة'
                  : lang === 'fr'
                    ? 'Par Famille'
                    : 'By Family'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={discoveryTab === 'ritual'}
                onClick={() => {
                  playSoftTap();
                  setDiscoveryTab('ritual');
                }}
                className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  discoveryTab === 'ritual'
                    ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {lang === 'ar'
                  ? 'حسب وقت اليوم'
                  : lang === 'fr'
                    ? 'Selon l’Heure'
                    : 'By Time of Day'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={discoveryTab === 'occasion'}
                onClick={() => {
                  playSoftTap();
                  setDiscoveryTab('occasion');
                }}
                className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  discoveryTab === 'occasion'
                    ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {lang === 'ar'
                  ? 'حسب المناسبة'
                  : lang === 'fr'
                    ? 'Par Occasion'
                    : 'By Occasion'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={discoveryTab === 'match'}
                onClick={() => {
                  playSoftTap();
                  setDiscoveryTab('match');
                }}
                className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                  discoveryTab === 'match'
                    ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                    : 'text-theme-gold hover:text-theme-primary'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'أخبرني بعطرك المفضّل'
                    : lang === 'fr'
                      ? 'Votre Parfum Préféré'
                      : 'Match Your Favorite'}
                </span>
              </button>
            </div>
          </RevealSection>

          <AnimatePresence mode="wait">
            {discoveryTab === 'family' ? (
              <motion.div
                key="tab-family"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
              >
                <HorizontalScrollRail
                  variant="cards"
                  fadeBg="page"
                  wrapperClassName="-mx-4 lg:mx-0"
                  scrollClassName="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory px-4 lg:px-0 py-1 lg:py-0"
                >
                {SCENT_FAMILIES.map((family) => {
                  const isSelected = activeFamily === family.id;
                  const FamilyIcon =
                    family.id === 'oud'
                      ? Flame
                      : family.id === 'vanilla'
                        ? Sparkles
                        : family.id === 'fresh'
                          ? Wind
                          : Trees;

                  return (
                    <button
                      key={family.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        onFamilyChange(isSelected ? 'all' : family.id, true);
                        scrollTrackToStart();
                      }}
                      className={`min-w-[148px] sm:min-w-[176px] lg:min-w-0 shrink-0 snap-start rounded-2xl border p-3 sm:p-4 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col items-center lg:items-start text-center lg:text-start justify-between gap-2 ${
                        isSelected
                          ? 'border-[#D4AF37] bg-theme-badge shadow-luxury'
                          : 'border-theme bg-theme-card hover:border-theme-strong'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row items-center gap-2 lg:gap-3 w-full">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                              : 'border-[#D4AF37]/40 bg-theme-badge text-theme-gold'
                          }`}
                        >
                          <FamilyIcon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-serif-luxury text-sm sm:text-base font-bold text-theme-primary leading-tight">
                            {family.title[lang]}
                          </h3>
                          <div className="text-[10px] sm:text-[11px] text-theme-gold font-semibold mt-0.5 truncate">
                            {family.season[lang]}
                          </div>
                        </div>
                      </div>

                      <div className="w-full text-[11px] font-bold text-theme-muted pt-2 border-t border-theme tabular-nums">
                        {family.skus.length} {translate(lang, 'familyCountSuffix')}
                      </div>
                    </button>
                  );
                })}
                </HorizontalScrollRail>
              </motion.div>
            ) : discoveryTab === 'ritual' ? (
              <motion.div
                key="tab-ritual"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
              >
                <HorizontalScrollRail
                  variant="cards"
                  fadeBg="page"
                  wrapperClassName="-mx-4 lg:mx-0"
                  scrollClassName="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory px-4 lg:px-0 py-1 lg:py-0"
                >
                {TIME_RITUAL_CURATIONS.map((ritual) => {
                  const Icon = ritual.icon;
                  const isSelected = activeRitualId === ritual.id;
                  const isNow = liveMoroccoRitual === ritual.id;

                  return (
                    <button
                      key={ritual.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        onCategoryChange('all');
                        onFamilyChange('all', false);
                        onClearOccasion();
                        setActiveRitualId(isSelected ? null : ritual.id);
                        onToggleCatalogExpanded(true);
                        scrollTrackToStart();
                        scrollToResultsOnMobile();
                      }}
                      className={`min-w-[186px] sm:min-w-[214px] lg:min-w-0 shrink-0 snap-start text-start rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isSelected
                          ? 'border-[#D4AF37] bg-theme-badge shadow-luxury'
                          : isNow
                            ? 'border-[#D4AF37]/60 bg-theme-card hover:border-[#D4AF37]'
                            : 'border-theme bg-theme-card hover:border-theme-strong'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                                : 'border-[#D4AF37]/40 bg-theme-badge text-theme-gold'
                            }`}
                          >
                            <Icon className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <span className="text-[10px] font-bold text-theme-muted tabular-nums" dir="ltr">
                            {ritual.hoursLabel[lang]}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          <h3 className="font-serif-luxury text-sm sm:text-base font-bold text-theme-primary leading-tight">
                            {ritual.title[lang]}
                          </h3>
                          <p className="text-[11px] text-theme-secondary line-clamp-2 leading-snug">
                            {ritual.subtitle[lang]}
                          </p>
                        </div>
                      </div>

                      <div className="w-full pt-2 border-t border-theme flex items-center justify-between text-[11px] font-bold">
                        <span className="text-theme-muted tabular-nums">
                          {ritual.skus.length} {translate(lang, 'familyCountSuffix')}
                        </span>
                        <span className="text-theme-gold">
                          {isNow
                            ? lang === 'ar'
                              ? 'وقتك الآن'
                              : lang === 'fr'
                                ? 'En ce moment'
                                : 'Right now'
                            : translate(lang, 'occasionExploreBtn')}
                        </span>
                      </div>
                    </button>
                  );
                })}
                </HorizontalScrollRail>
              </motion.div>
            ) : discoveryTab === 'occasion' ? (
              <motion.div
                key="tab-occasion"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
              >
                <HorizontalScrollRail
                  variant="cards"
                  fadeBg="page"
                  wrapperClassName="-mx-4 lg:mx-0"
                  scrollClassName="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory px-4 lg:px-0 py-1 lg:py-0"
                >
                {OCCASION_CURATIONS.map((occ) => {
                  const isSelected = activeOccasionId === occ.id;
                  return (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        if (onSelectOccasion) {
                          onSelectOccasion(isSelected ? null : occ);
                        }
                        scrollTrackToStart();
                        scrollToResultsOnMobile();
                      }}
                      className={`min-w-[188px] sm:min-w-[216px] lg:min-w-0 shrink-0 snap-start text-start rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isSelected
                          ? 'border-[#D4AF37] bg-theme-badge shadow-luxury'
                          : 'border-theme bg-theme-card hover:border-theme-strong'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-14 arch-niche border border-[#D4AF37]/50 overflow-hidden shrink-0 bg-theme-elevated">
                          <SmartAssetImage
                            slotKey={getBottleSlotKey(occ.bottlePreview, theme)}
                            customAssets={customAssets}
                            alt={occ.title[lang]}
                            className="w-full h-full object-contain object-bottom"
                            fallbackType={
                              occ.bottlePreview === 'beige' ? 'bottleBeige' : 'bottleBlack'
                            }
                            theme={theme}
                          />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <h3 className="font-serif-luxury text-sm sm:text-base font-bold text-theme-primary leading-tight line-clamp-1">
                            {occ.title[lang]}
                          </h3>
                          <p className="text-[11px] text-theme-secondary line-clamp-2 leading-snug">
                            {occ.subtitle[lang]}
                          </p>
                        </div>
                      </div>

                      <div className="w-full pt-2 border-t border-theme flex items-center justify-between text-[11px] font-bold">
                        <span className="text-theme-muted tabular-nums">
                          {occ.skus.length} {translate(lang, 'familyCountSuffix')}
                        </span>
                        <span className="text-theme-gold">
                          {translate(lang, 'occasionExploreBtn')}
                        </span>
                      </div>
                    </button>
                  );
                })}
                </HorizontalScrollRail>
              </motion.div>
            ) : (
              <motion.div
                key="tab-match"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
                className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-6 space-y-4 shadow-sm"
              >
                <div className="space-y-1">
                  <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary">
                    {lang === 'ar'
                      ? 'أخبرني بأي عطر تحبه وسأرشّح لك إبداعنا الأنسب'
                      : lang === 'fr'
                        ? 'Dites-nous quel parfum vous aimez, nous vous guidons'
                        : 'Tell Us Which Scent You Love — We’ll Match Your Ideal Creation'}
                  </h3>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    {lang === 'ar'
                      ? 'اكتب اسم عطر عالمي تفضّله أو رائحة تحبها (مثل بلو شانيل، كريد أفينتوس، ديور سوفاج، ريفليكسيون، عود، فانيليا...) لنرشّح لك أقرب إبداع مستقل من دار حرمن بتركيز 30%.'
                      : lang === 'fr'
                        ? 'Saisissez un parfum connu ou une note aimée (Bleu de Chanel, Aventus, Sauvage, Reflection, Oud, Vanille…) pour découvrir la création indépendante Maison Harmane 30% la plus proche.'
                        : 'Type a well-known fragrance or note you love (Bleu de Chanel, Aventus, Sauvage, Reflection, Oud, Vanilla…) to find our closest independent 30% Extrait creation.'}
                  </p>
                </div>

                {/* Matcher Input */}
                <div className="relative max-w-2xl">
                  <Search className="w-4 h-4 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    type="search"
                    value={matcherQuery}
                    onChange={(e) => setMatcherQuery(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'مثال: بلو شانيل، كريد أفينتوس، ديور سوفاج، بكرات روج، ليبر، عود وود...'
                        : lang === 'fr'
                          ? 'Ex. : Bleu de Chanel, Creed Aventus, Dior Sauvage, Baccarat Rouge, Libre…'
                          : 'e.g. Bleu de Chanel, Creed Aventus, Dior Sauvage, Baccarat Rouge, Libre…'
                    }
                    className="w-full ps-10 pe-9 py-3 rounded-xl border border-theme-strong bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                  {matcherQuery && (
                    <button
                      type="button"
                      onClick={() => setMatcherQuery('')}
                      aria-label="Clear match query"
                      className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-theme-muted hover:text-theme-primary cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Quick Popular Moroccan Search Chips */}
                <HorizontalScrollRail
                  variant="chips"
                  fadeBg="card"
                  scrollClassName="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
                >
                  {POPULAR_MATCH_CHIPS.map((chip) => {
                    const active =
                      matcherQuery.trim().toLowerCase() === chip.query.toLowerCase();
                    return (
                      <button
                        key={chip.query}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setMatcherQuery(chip.query);
                        }}
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-theme bg-theme-elevated text-theme-secondary hover:border-[#D4AF37]/60 hover:text-theme-gold'
                        }`}
                      >
                        {chip.label[lang]}
                      </button>
                    );
                  })}
                </HorizontalScrollRail>

                {/* Instant Olfactory Match Results */}
                {matcherQuery.trim() ? (
                  scentMatches.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                      {scentMatches.map((match) => {
                        const defaultSize = getDefaultAvailableSize(match.perfume);
                        const price = getPerfumeSizePrice(match.perfume, defaultSize);
                        return (
                          <div
                            key={match.perfume.sku}
                            className="rounded-2xl border border-[#D4AF37]/45 bg-theme-elevated p-3.5 sm:p-4 flex gap-3.5 items-start"
                          >
                            <button
                              type="button"
                              onClick={() => onOpenProduct(match.perfume.sku)}
                              className="w-20 sm:w-24 aspect-[3/4] arch-niche overflow-hidden border border-[#D4AF37]/60 shrink-0 cursor-pointer"
                            >
                              <PerfumeImage
                                perfume={match.perfume}
                                theme={theme}
                                customAssets={customAssets}
                                alt={getPerfumeDisplayName(match.perfume, lang)}
                                className="w-full h-full object-cover object-center"
                                sizeLabel={defaultSize}
                              />
                            </button>

                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => onOpenProduct(match.perfume.sku)}
                                    className="font-serif-luxury text-base sm:text-lg font-bold text-theme-primary hover:text-theme-gold transition-colors text-start truncate block w-full cursor-pointer"
                                  >
                                    {getPerfumeDisplayName(match.perfume, lang)}
                                  </button>
                                  <div className="text-[11px] font-bold text-theme-gold">
                                    {match.vibe[lang]}
                                  </div>
                                </div>
                                <span className="text-xs sm:text-sm font-extrabold text-theme-gold tabular-nums whitespace-nowrap shrink-0">
                                  {price} MAD
                                </span>
                              </div>

                              <p className="text-xs text-theme-secondary leading-relaxed">
                                {match.reason[lang]}
                              </p>

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => onOpenProduct(match.perfume.sku)}
                                  className="px-3 py-2 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-primary text-xs font-bold transition-colors cursor-pointer"
                                >
                                  {lang === 'ar'
                                    ? 'اكتشف العطر'
                                    : lang === 'fr'
                                      ? 'Découvrir'
                                      : 'View Scent'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onQuickAddPerfume(match.perfume, defaultSize)}
                                  className="btn-gold px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {lang === 'ar'
                                      ? `أضف (${defaultSize})`
                                      : lang === 'fr'
                                        ? `Ajouter (${defaultSize})`
                                        : `Add (${defaultSize})`}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-theme-strong bg-theme-elevated/70 p-4 text-center space-y-3 text-xs text-theme-secondary">
                      <p>
                        {lang === 'ar'
                          ? 'لم نجد تطابقاً مباشراً لهذا الاسم — جرّب كتابة نوتة تحبها مثل: عود، فانيليا، حمضيات، قهوة، مسك، عنبر، أو اطلب من خبيرنا ترشيح البديل الأنسب عبر واتساب.'
                          : lang === 'fr'
                            ? 'Aucune correspondance directe — essayez une note (Oud, Vanille, Agrumes, Café, Musc, Ambre) ou demandez-nous conseil sur WhatsApp.'
                            : 'No direct match yet — try a note (Oud, Vanilla, Citrus, Coffee, Musk, Amber) or ask our fragrance advisor on WhatsApp.'}
                      </p>
                      <a
                        href={buildWhatsAppUrl(
                          STORE_CONFIG.whatsappPrimary,
                          lang === 'ar'
                            ? `السلام عليكم دار حرمن، أبحث عن عطر بطابع «${matcherQuery.trim()}». هل يمكنكم توفيره أو ترشيح أقرب تركيبة Extrait 30%؟`
                            : lang === 'fr'
                              ? `Bonjour Maison Harmane, je cherche un parfum proche de « ${matcherQuery.trim()} ». Quelle création Extrait 30% me conseillez-vous ?`
                              : `Hello Maison Harmane, I am looking for a scent like "${matcherQuery.trim()}". Can you recommend your closest 30% Extrait?`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white text-xs font-extrabold shadow-sm transition-colors"
                      >
                        <WhatsAppIcon className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? `اطلب توفير «${matcherQuery.trim().slice(0, 26)}» عبر واتساب`
                            : lang === 'fr'
                              ? `Demander « ${matcherQuery.trim().slice(0, 22)} » sur WhatsApp`
                              : `Request "${matcherQuery.trim().slice(0, 22)}" on WhatsApp`}
                        </span>
                      </a>
                    </div>
                  )
                ) : (
                  <p className="text-[11px] text-theme-muted">
                    {lang === 'ar'
                      ? 'اضغط على أي اسم شائع أعلاه أو اكتب عطرك المفضّل ليظهر لك إبداع دار حرمن الأنسب فوراً. جميع تركيبات دار حرمن مستقلة بتركيز 30% والتوجيه العطري لتسهيل الاختيار.'
                      : lang === 'fr'
                        ? 'Cliquez sur un profil ci-dessus ou saisissez votre parfum favori pour voir la création indépendante Maison Harmane 30% correspondante.'
                        : 'Tap a scent profile above or type your favorite fragrance to reveal the closest independent Maison Harmane 30% Extrait creation.'}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* UNIFIED FLAGSHIP COLLECTIONS + 33-PERFUME HORIZONTAL CATALOG */}
      <section
        id="catalogSection"
        className="py-10 sm:py-14 moroccan-pattern border-b border-theme scroll-mt-20"
      >
        <div id="collectionsSection" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Header */}
          <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                {translate(lang, 'portalEyebrow')}
              </span>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary mt-0.5 [text-wrap:balance]">
                  {translate(lang, 'catalogTitle')}
                </h2>
              </MaskedEditorialReveal>
            </div>
            <div className="text-xs sm:text-sm font-semibold text-theme-muted tabular-nums">
              {showingText}
            </div>
          </RevealSection>

          {/* 3 MOROCCAN ARCH COLLECTION PORTALS (MEN · WOMEN · UNISEX) */}
          <div
            role="tablist"
            aria-label={translate(lang, 'portalTitle')}
            className="grid grid-cols-3 gap-2.5 sm:gap-4 md:gap-5 max-w-4xl mx-auto"
          >
            {portalArches.map((item, portalIdx) => {
              const isActive = activeArchId === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => handleSelectArchPortal(item.id)}
                  className={`group relative arch-niche mh-arch-sheen overflow-hidden border-2 w-full aspect-[4/4.85] transition-all duration-300 cursor-pointer text-center min-w-0 ${
                    isActive
                      ? 'mh-gold-rim border-[#D4AF37] -translate-y-1 shadow-[0_14px_30px_rgba(212,175,55,0.26)]'
                      : 'border-[#D4AF37]/35 shadow-luxury hover:border-[#D4AF37] hover:-translate-y-0.5'
                  }`}
                >
                  {item.customPhotos ? (
                    <img
                      src={theme === 'dark' ? item.customPhotos.dark : item.customPhotos.light}
                      alt={item.label}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 z-[1] w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06] select-none"
                    />
                  ) : (
                    <>
                      <LuxuryStudioStage shelfHeightClass="h-[30%]" />
                      <div className="absolute inset-x-2 sm:inset-x-3 top-3 bottom-12 z-[2] flex items-end justify-center">
                        <div className="relative h-[92%] w-[68%] flex items-end justify-center transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04]">
                          <SmartAssetImage
                            slotKey={getBottleSlotKey(item.bottle, theme)}
                            customAssets={customAssets}
                            alt={item.label}
                            noBackdrop
                            className="w-full h-full object-contain object-bottom"
                            fallbackType={item.bottle === 'beige' ? 'bottleBeige' : 'bottleBlack'}
                            theme={theme}
                          />
                        </div>
                      </div>
                    </>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 sm:h-28 bg-gradient-to-t from-black/92 via-black/48 to-transparent z-10"
                  />
                  <div className="relative z-20 h-full flex flex-col justify-end items-center px-1.5 sm:px-3 pb-2.5 sm:pb-4 space-y-0.5">
                    <div className="font-serif-luxury text-xs min-[400px]:text-sm sm:text-base md:text-lg font-bold text-white group-hover:text-[#F3D77D] transition-colors leading-tight drop-shadow">
                      {item.label}
                    </div>
                    <div className="text-[10px] sm:text-xs font-bold text-[#F3D77D] tabular-nums">
                      {item.count} {translate(lang, 'familyCountSuffix')}
                    </div>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="mt-0.5 w-8 h-1 rounded-full bg-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.85)]"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Compact Search, Category & Ingredient Controls */}
          <div
            ref={resultsAnchorRef}
            className="scroll-mt-24 rounded-3xl border border-theme bg-theme-card/95 backdrop-blur-md p-3.5 sm:p-5 shadow-luxury space-y-3"
          >
            <div className="flex flex-col md:flex-row md:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <span className="absolute inset-y-0 start-3.5 flex items-center text-theme-gold pointer-events-none">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    if (e.target.value.trim() && !isCatalogExpanded) {
                      onToggleCatalogExpanded(true);
                    }
                  }}
                  placeholder={translate(lang, 'searchPlaceholder')}
                  className="w-full ps-10 pe-9 py-2.5 sm:py-3 rounded-2xl border border-theme bg-theme-input text-theme-primary placeholder:text-theme-muted text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute inset-y-0 end-2.5 flex items-center px-1.5 text-theme-muted hover:text-theme-gold cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                {/* Visual Cards vs La Carte Fast Raw-Material Menu Switcher */}
                <div
                  role="tablist"
                  aria-label={lang === 'ar' ? 'طريقة عرض العطور' : 'Catalog display mode'}
                  className="inline-flex items-center gap-0.5 p-1 rounded-xl border border-theme bg-theme-elevated"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'cards'}
                    onClick={() => {
                      playSoftTap();
                      setViewMode('cards');
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      viewMode === 'cards'
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'text-theme-secondary hover:text-theme-gold'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'ar' ? 'الكتالوج' : lang === 'fr' ? 'Galerie' : 'Cards'}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'carte'}
                    onClick={() => {
                      playSoftTap();
                      setViewMode('carte');
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      viewMode === 'carte'
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'text-theme-secondary hover:text-theme-gold'
                    }`}
                  >
                    <List className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'قائمة الدار (لاكارط)'
                        : lang === 'fr'
                          ? 'La Carte'
                          : 'La Carte Menu'}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <select
                    id="catalog-sort-select"
                    aria-label={translate(lang, 'sortLabel')}
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as SortOption);
                      onToggleCatalogExpanded(true);
                    }}
                    className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                  >
                    <option value="featured">{translate(lang, 'sortFeatured')}</option>
                    <option value="bestsellers">{translate(lang, 'sortBestSellers')}</option>
                    <option value="night">{translate(lang, 'sortNight')}</option>
                    <option value="day">{translate(lang, 'sortDay')}</option>
                    <option value="az">{translate(lang, 'sortAZ')}</option>
                  </select>
                </div>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="px-3 py-2 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {lang === 'ar'
                      ? `عرض الكل (${PERFUMES.length})`
                      : lang === 'fr'
                        ? `Tout (${PERFUMES.length})`
                        : `All (${PERFUMES.length})`}
                  </button>
                )}

                {viewMode === 'cards' &&
                  visiblePerfumes.length > 0 &&
                  (catalogScrollEdges.canLeft || catalogScrollEdges.canRight) && (
                    <div className="hidden sm:flex items-center gap-1.5" dir="ltr">
                      {catalogScrollEdges.canLeft && (
                        <button
                          type="button"
                          onClick={() => handleStepCatalog(-320)}
                          aria-label="Scroll catalog left"
                          className="w-9 h-9 rounded-full border border-theme bg-theme-elevated hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      )}
                      {catalogScrollEdges.canRight && (
                        <button
                          type="button"
                          onClick={() => handleStepCatalog(320)}
                          aria-label="Scroll catalog right"
                          className="w-9 h-9 rounded-full border border-theme bg-theme-elevated hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
              </div>
            </div>

            {/* Guided Recipient Chooser ("لمن هذا العطر؟") + Filter by Raw Material ("اختاروا حسب المادة") */}
            <div className="pt-2.5 border-t border-theme space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-theme-gold">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'اختاروا حسب المادة'
                      : lang === 'fr'
                        ? 'Choisissez par matière'
                        : 'Choose by Raw Material'}
                  </span>
                </div>

                {/* Guided "لمن هذا العطر؟" quick toggle */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-theme-muted">
                    {lang === 'ar'
                      ? 'لمن هذا العطر؟'
                      : lang === 'fr'
                        ? 'Pour qui ?'
                        : 'For whom?'}
                  </span>
                  {(
                    [
                      {
                        id: 'men' as CategoryId,
                        label: lang === 'ar' ? 'له' : lang === 'fr' ? 'Pour lui' : 'For Him',
                      },
                      {
                        id: 'women' as CategoryId,
                        label: lang === 'ar' ? 'لها' : lang === 'fr' ? 'Pour elle' : 'For Her',
                      },
                      {
                        id: 'unisex' as CategoryId,
                        label:
                          lang === 'ar'
                            ? 'للمشاركة'
                            : lang === 'fr'
                              ? 'À partager'
                              : 'To Share',
                      },
                    ]
                  ).map((recipient) => {
                    const isPicked = activeCategory === recipient.id;
                    return (
                      <button
                        key={recipient.id}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          onCategoryChange(isPicked ? 'all' : recipient.id);
                          scrollTrackToStart();
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                          isPicked
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-gold'
                        }`}
                      >
                        {recipient.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <HorizontalScrollRail
                variant="chips"
                fadeBg="card"
                scrollClassName="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
              >
                {activeFamilyObj && (
                  <button
                    type="button"
                    onClick={() => onFamilyChange('all', false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#D4AF37] bg-theme-badge text-theme-gold text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{activeFamilyObj.title[lang]}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {activeOccasionObj && (
                  <button
                    type="button"
                    onClick={onClearOccasion}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#D4AF37] bg-theme-badge text-theme-gold text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{activeOccasionObj.title[lang]}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {activeRitualObj && (
                  <button
                    type="button"
                    onClick={() => setActiveRitualId(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#D4AF37] bg-theme-badge text-theme-gold text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{activeRitualObj.title[lang]}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {RAW_MATERIALS.map((material) => {
                  const active = activeNoteId === material.id;
                  const matchCount = PERFUMES.filter((p) =>
                    perfumeMatchesRawMaterial(p, material.keywords)
                  ).length;
                  return (
                    <button
                      key={material.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        const nextId = active ? null : material.id;
                        setActiveNoteId(nextId);
                        scrollTrackToStart();
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-gold'
                      }`}
                    >
                      <span>{material.label[lang]}</span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          active ? 'text-[#050505]/75' : 'text-theme-muted'
                        }`}
                      >
                        ({matchCount})
                      </span>
                    </button>
                  );
                })}
              </HorizontalScrollRail>
            </div>
          </div>

          {/* SINGLE FLAGSHIP HORIZONTAL PERFUME CAROUSEL OR LA CARTE FAST RAW-MATERIAL MENU */}
          {visiblePerfumes.length > 0 ? viewMode === 'carte' ? (
            <div className="rounded-3xl border border-theme-strong bg-theme-card overflow-hidden shadow-luxury">
              <div className="px-4 sm:px-6 py-3.5 border-b border-theme bg-theme-elevated flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-bold text-theme-gold">
                  {lang === 'ar'
                    ? 'قائمة الدار السريعة — المس أي حجم للإضافة الفورية أو اضغط اطلب الآن'
                    : lang === 'fr'
                      ? 'La Carte de la Maison — Touchez une taille pour ajouter immédiatement'
                      : 'Maison La Carte — Tap any size for instant 1-tap bag add'}
                </div>
                <div className="text-[11px] font-semibold text-theme-muted tabular-nums">
                  30ml · 50 MAD · 50ml · 80 MAD · 100ml · 120 MAD
                </div>
              </div>

              <div className="divide-y divide-theme max-h-[540px] overflow-y-auto">
                {visiblePerfumes.map((perfume) => {
                  const profile = getPerfumeProfile(perfume);
                  const threeNotes = getThreeSignatureNotes(perfume, lang);
                  return (
                    <div
                      key={perfume.sku}
                      className="px-4 sm:px-6 py-3.5 hover:bg-theme-elevated/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-theme-muted">
                          <span dir="ltr" className="font-mono font-bold text-theme-gold">
                            {getDisplaySku(perfume)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-theme-secondary">
                            {getCategoryLabel(perfume.category)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums text-theme-secondary">
                            <span>
                              {lang === 'ar'
                                ? `الثبات ${profile.longevityScore}/5`
                                : lang === 'fr'
                                  ? `Tenue ${profile.longevityScore}/5`
                                  : `Wear ${profile.longevityScore}/5`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {lang === 'ar'
                                ? `الفوحان ${profile.sillageScore}/5`
                                : lang === 'fr'
                                  ? `Sillage ${profile.sillageScore}/5`
                                  : `Trail ${profile.sillageScore}/5`}
                            </span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenProduct(perfume.sku)}
                          className="text-start font-serif-luxury text-base sm:text-lg font-bold text-theme-primary hover:text-theme-gold transition-colors cursor-pointer"
                        >
                          {getPerfumeDisplayName(perfume, lang)}
                        </button>
                        <p className="text-xs text-theme-secondary line-clamp-1">
                          {threeNotes}
                        </p>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0 tabular-nums">
                        {(['30ml', '50ml', '100ml'] as BottleSize[])
                          .filter((sz) => isBottleSizeAvailable(sz, perfume))
                          .map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => onQuickAddPerfume(perfume, sz)}
                              className="px-2.5 py-1.5 rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#050505] text-theme-primary text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <span className="opacity-75">{sz}</span>{' '}
                              <span className="font-extrabold">
                                {getPerfumeSizePrice(perfume, sz)} MAD
                              </span>
                            </button>
                          ))}
                        <button
                          type="button"
                          onClick={() => {
                            const defaultSz = getDefaultAvailableSize(perfume);
                            if (onOrderPerfumeNow) {
                              onOrderPerfumeNow(perfume, defaultSz);
                            } else {
                              onQuickAddPerfume(perfume, defaultSz);
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl btn-gold text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <Zap className="w-3 h-3 shrink-0" />
                          <span>
                            {lang === 'ar'
                              ? 'اطلب'
                              : lang === 'fr'
                                ? 'Commander'
                                : 'Order'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex sm:hidden items-center justify-between text-[11px] font-semibold text-theme-muted">
                <span>
                  {lang === 'ar'
                    ? `اسحب أفقياً لتصفّح العطور (${visiblePerfumes.length} عطر)`
                    : lang === 'fr'
                      ? `Glissez horizontalement (${visiblePerfumes.length} parfums)`
                      : `Swipe horizontally (${visiblePerfumes.length} scents)`}
                </span>
                {(catalogScrollEdges.canLeft || catalogScrollEdges.canRight) && (
                  <div className="flex items-center gap-1" dir="ltr">
                    {catalogScrollEdges.canLeft && (
                      <button
                        type="button"
                        onClick={() => handleStepCatalog(-250)}
                        aria-label="Scroll left"
                        className="w-7 h-7 rounded-full border border-theme bg-theme-card text-theme-gold flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {catalogScrollEdges.canRight && (
                      <button
                        type="button"
                        onClick={() => handleStepCatalog(250)}
                        aria-label="Scroll right"
                        className="w-7 h-7 rounded-full border border-theme bg-theme-card text-theme-gold flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <HorizontalScrollRail
                scrollRef={catalogTrackRef}
                variant="cards"
                fadeBg="page"
                wrapperClassName="-mx-4 sm:mx-0"
                scrollClassName="flex items-stretch gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4 sm:scroll-px-0 px-4 sm:px-0 py-2"
                onScrollEdgesChange={setCatalogScrollEdges}
              >
                {visiblePerfumes.map((perfume) => {
                  const selectedSize = resolveAvailableSize(cardSizes[perfume.sku], perfume);
                  const price = getPerfumeSizePrice(perfume, selectedSize);
                  const showCompare =
                    selectedSize === '50ml' &&
                    Boolean(perfume.compareAt50Mad && perfume.compareAt50Mad > price);
                  const isFav = wishlistSkus.includes(perfume.sku);
                  const isCmp = compareSkus.includes(perfume.sku);
                  const profile = getPerfumeProfile(perfume);
                  const threeNotes = getThreeSignatureNotes(perfume, lang);
                  const isBestSeller = BEST_SELLER_SKUS.includes(perfume.sku);
                  const seoImgAlt =
                    perfume.imageAlt?.[lang] || perfume.imageAlt?.ar || perfume.name;
                  const seoImgTitle =
                    perfume.imageTitle?.[lang] || perfume.imageTitle?.ar || undefined;

                  return (
                    <article
                      key={perfume.sku}
                      className="w-[244px] sm:w-[272px] lg:w-[286px] shrink-0 snap-start flex flex-col"
                    >
                      <GoldenSpotlightCard className="group h-full rounded-3xl border border-theme bg-theme-card overflow-hidden p-3 transition-all duration-300 hover:-translate-y-1 hover:border-theme-strong hover:shadow-luxury flex flex-col">
                        {/* Clean Full Bottle Frame with Outer Golden Moroccan Arch */}
                        <div
                          className={`relative z-10 arch-niche mh-arch-sheen aspect-[3/4] w-full overflow-hidden border transition-colors duration-300 ${
                            isBestSeller
                              ? 'border-[#D4AF37]/75 group-hover:border-[#D4AF37]'
                              : 'border-[#D4AF37]/40 group-hover:border-[#D4AF37]/80'
                          }`}
                        >
                          <LuxuryStudioStage shelfHeightClass="h-[24%]" />
                          <a
                            href={getPerfumePath(perfume)}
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
                              onOpenProduct(perfume.sku);
                            }}
                            aria-label={getPerfumeDisplayName(perfume, lang)}
                            className="relative z-[2] block w-full h-full cursor-pointer"
                          >
                            <ScrollDepthBottle distance={6} className="w-full h-full">
                              <PerfumeImage
                                perfume={perfume}
                                theme={theme}
                                customAssets={customAssets}
                                alt={seoImgAlt}
                                title={seoImgTitle}
                                noBackdrop
                                padWhenNoBackdrop
                                bottlePaddingClass="px-[12%] pt-[8%] pb-[10%]"
                                className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04]"
                              />
                            </ScrollDepthBottle>
                          </a>

                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 via-black/15 to-transparent z-10"
                          />

                          <div className="absolute bottom-2.5 end-2.5 z-20 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleCompare(perfume.sku)}
                              aria-label={
                                lang === 'ar'
                                  ? 'مقارنة العطر'
                                  : lang === 'fr'
                                    ? 'Comparer'
                                    : 'Compare perfume'
                              }
                              title={
                                lang === 'ar'
                                  ? 'قارن العطر'
                                  : lang === 'fr'
                                    ? 'Comparer'
                                    : 'Compare'
                              }
                              className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${
                                isCmp
                                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                                  : 'border-theme bg-theme-card/85 text-theme-secondary hover:text-theme-gold hover:border-theme-strong'
                              }`}
                            >
                              <Scale className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleWishlist(perfume.sku)}
                              aria-label={translate(lang, 'wishlistTitle')}
                              className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${
                                isFav
                                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                                  : 'border-theme bg-theme-card/85 text-theme-secondary hover:text-theme-gold hover:border-theme-strong'
                              }`}
                            >
                              <Heart
                                className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => onQuickView(perfume)}
                              aria-label={translate(lang, 'quickViewBtn')}
                              title={translate(lang, 'quickViewBtn')}
                              className="w-8 h-8 rounded-full border border-theme bg-theme-card/85 backdrop-blur-md text-theme-secondary hover:text-theme-gold hover:border-theme-strong flex items-center justify-center transition-all cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Clean Editorial Card Info: Metadata + Title + 3 Key Notes + Longevity */}
                        <div className="relative z-10 pt-3 px-1 pb-1 flex-1 flex flex-col justify-between gap-2.5">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-1.5 text-[11px] text-theme-muted">
                              <span className="truncate">
                                <span className="font-semibold text-theme-gold">
                                  {getCategoryLabel(perfume.category)}
                                </span>
                                {isBestSeller && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span className="font-semibold text-theme-primary">
                                      {lang === 'ar'
                                        ? 'الأكثر مبيعاً'
                                        : lang === 'fr'
                                          ? 'Best-seller'
                                          : 'Bestseller'}
                                    </span>
                                  </>
                                )}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-theme-muted shrink-0">
                                <span>
                                  {profile.bestTime === 'day'
                                    ? lang === 'ar'
                                      ? 'نهار'
                                      : lang === 'fr'
                                        ? 'Jour'
                                        : 'Day'
                                    : profile.bestTime === 'night'
                                      ? lang === 'ar'
                                        ? 'ليل'
                                        : lang === 'fr'
                                          ? 'Nuit'
                                          : 'Night'
                                      : lang === 'ar'
                                        ? 'نهار/ليل'
                                        : lang === 'fr'
                                          ? 'Jour/Nuit'
                                          : 'All Day'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {profile.bestSeason === 'summer'
                                    ? lang === 'ar'
                                      ? 'صيف'
                                      : lang === 'fr'
                                        ? 'Été'
                                        : 'Summer'
                                    : profile.bestSeason === 'winter'
                                      ? lang === 'ar'
                                        ? 'شتاء'
                                        : lang === 'fr'
                                          ? 'Hiver'
                                          : 'Winter'
                                      : lang === 'ar'
                                        ? 'كل الفصول'
                                        : lang === 'fr'
                                          ? '4 saisons'
                                          : 'All-season'}
                                </span>
                              </span>
                            </div>

                            <a
                              href={getPerfumePath(perfume)}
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
                                onOpenProduct(perfume.sku);
                              }}
                              className="block text-start font-serif-luxury text-lg font-bold text-theme-primary hover:text-theme-gold transition-colors truncate cursor-pointer"
                            >
                              {getPerfumeDisplayName(perfume, lang)}
                            </a>

                            {/* Concise 3 Signature Notes Line */}
                            <p className="text-[11px] sm:text-xs font-medium text-theme-secondary line-clamp-1">
                              {threeNotes}
                            </p>

                            {/* Unified 1-5 Longevity & Sillage Indicator (Zero Fixed-Hour Claims) */}
                            <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-theme-muted tabular-nums">
                              <span className="inline-flex items-center gap-1.5">
                                <span>
                                  {lang === 'ar' ? 'الثبات' : lang === 'fr' ? 'Tenue' : 'Wear'}
                                </span>
                                <span
                                  className="inline-flex items-center gap-0.5"
                                  aria-label={`${profile.longevityScore}/5`}
                                >
                                  {[1, 2, 3, 4, 5].map((lvl) => (
                                    <span
                                      key={lvl}
                                      className={`w-2 h-1 rounded-full ${
                                        lvl <= profile.longevityScore
                                          ? 'bg-[#D4AF37]'
                                          : 'bg-theme-input'
                                      }`}
                                    />
                                  ))}
                                </span>
                                <span className="font-bold text-theme-primary">
                                  {profile.longevityScore}/5
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span>
                                  {lang === 'ar' ? 'الفوحان' : lang === 'fr' ? 'Sillage' : 'Trail'}
                                </span>
                                <span className="font-bold text-theme-primary">
                                  {profile.sillageScore}/5
                                </span>
                              </span>
                            </div>
                          </div>

                          {/* Available Size(s) + Price + Direct 1-Click COD Order & Add to Bag */}
                          <div className="pt-2.5 border-t border-theme space-y-2">
                            {(() => {
                              const availableCardSizes = (
                                ['30ml', '50ml', '100ml'] as BottleSize[]
                              ).filter((sz) => isBottleSizeAvailable(sz, perfume));
                              return (
                                <div className="flex items-center justify-between gap-2 tabular-nums">
                                  {availableCardSizes.length > 1 ? (
                                    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-theme bg-theme-elevated">
                                      {availableCardSizes.map((sz) => {
                                        const active = selectedSize === sz;
                                        return (
                                          <button
                                            key={sz}
                                            type="button"
                                            onClick={() => {
                                              playSizeSwitchTone(sz);
                                              setCardSizes((prev) => ({
                                                ...prev,
                                                [perfume.sku]: sz,
                                              }));
                                            }}
                                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                                              active
                                                ? 'bg-[#D4AF37] text-[#050505]'
                                                : 'text-theme-secondary hover:text-theme-gold'
                                            }`}
                                          >
                                            {sz}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <span className="text-[11px] font-bold text-theme-secondary">
                                      {selectedSize} · Extrait 30%
                                    </span>
                                  )}
                                  <div className="inline-flex items-baseline gap-1.5">
                                    {showCompare && (
                                      <span className="text-[11px] text-theme-muted line-through">
                                        {perfume.compareAt50Mad}
                                      </span>
                                    )}
                                    <span className="text-sm font-extrabold text-theme-gold">
                                      <AnimatedPriceOdometer value={price} />
                                    </span>
                                  </div>
                                </div>
                              );
                            })()}

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onOrderPerfumeNow
                                    ? onOrderPerfumeNow(perfume, selectedSize)
                                    : onQuickAddPerfume(perfume, selectedSize)
                                }
                                className="flex-1 min-w-0 btn-gold py-2 px-2 sm:px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 whitespace-nowrap truncate cursor-pointer"
                              >
                                <Zap className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">
                                  {lang === 'ar'
                                    ? 'اطلب الآن'
                                    : lang === 'fr'
                                      ? 'Commander'
                                      : 'Order Now'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onQuickAddPerfume(perfume, selectedSize)}
                                aria-label={translate(lang, 'quickAddBtn')}
                                title={translate(lang, 'quickAddBtn')}
                                className="h-[34px] px-2 sm:px-2.5 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-gold inline-flex items-center justify-center gap-1 text-[10.5px] sm:text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                              >
                                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {lang === 'ar' ? '+ للسلة' : lang === 'fr' ? '+ Panier' : '+ Bag'}
                                </span>
                              </button>
                            </div>
                            <p className="text-[10px] text-theme-muted text-center truncate">
                              {lang === 'ar'
                                ? 'الدفع عند الاستلام · فحص الطرد قبل الأداء'
                                : lang === 'fr'
                                  ? 'Paiement à la livraison · Vérification incluse'
                                  : 'Cash on Delivery · Inspect before paying'}
                            </p>
                          </div>
                        </div>
                      </GoldenSpotlightCard>
                    </article>
                  );
                })}
              </HorizontalScrollRail>
            </div>
          ) : (
            <div className="text-center py-14 rounded-3xl border border-theme bg-theme-card space-y-3">
              <p className="text-base font-bold text-theme-primary">
                {translate(lang, 'emptySearchTitle')}
              </p>
              <button
                type="button"
                onClick={handleResetAll}
                className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                {lang === 'ar'
                  ? `عرض جميع العطور (${PERFUMES.length})`
                  : lang === 'fr'
                    ? `Afficher les ${PERFUMES.length} parfums`
                    : `Show all ${PERFUMES.length} fragrances`}
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
