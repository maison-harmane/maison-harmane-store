import { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flame,
  Heart,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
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
import type {
  BottleSize,
  CategoryId,
  CustomAssetsMap,
  Language,
  Perfume,
  ScentFamilyId,
  Theme,
} from '../types/store';
import { playSoftTap } from '../utils/luxurySound';
import { LuxuryStudioStage, SmartAssetImage } from './BrandVisuals';
import {
  AnimatedPriceOdometer,
  GoldenSpotlightCard,
  LUXURY_EASE,
  MaskedEditorialReveal,
  RevealSection,
  ScrollDepthBottle,
} from './LuxuryMotion';

type SortOption = 'featured' | 'bestsellers' | 'night' | 'day' | 'az';
type ArchCollectionFilter = 'all' | 'bestSellers' | 'newArrivals' | 'men' | 'women' | 'unisex';
type DiscoveryTabId = 'family' | 'occasion';

const NOTE_DISCOVERY_CHIPS: Array<{
  id: string;
  label: Record<Language, string>;
  keywords: string[];
}> = [
  {
    id: 'oud',
    label: { ar: 'عود', fr: 'Oud', en: 'Oud' },
    keywords: ['عود', 'oud', 'agarwood'],
  },
  {
    id: 'vanilla',
    label: { ar: 'فانيليا', fr: 'Vanille', en: 'Vanilla' },
    keywords: ['فانيليا', 'فانيلا', 'vanille', 'vanilla', 'تونكا', 'tonka'],
  },
  {
    id: 'amber',
    label: { ar: 'عنبر', fr: 'Ambre', en: 'Amber' },
    keywords: ['عنبر', 'ambre', 'amber', 'أمبروكسان', 'ambroxan'],
  },
  {
    id: 'musk',
    label: { ar: 'مسك', fr: 'Musc', en: 'Musk' },
    keywords: ['مسك', 'musc', 'musk'],
  },
  {
    id: 'citrus',
    label: { ar: 'برغموت وحمضيات', fr: 'Agrumes', en: 'Citrus' },
    keywords: [
      'برغموت',
      'ليمون',
      'برتقال',
      'مندرين',
      'جريب',
      'bergamote',
      'bergamot',
      'citron',
      'lemon',
      'orange',
      'mandarin',
      'citrus',
    ],
  },
  {
    id: 'floral',
    label: { ar: 'ورد وياسمين', fr: 'Rose & Fleurs', en: 'Rose & Floral' },
    keywords: [
      'ورد',
      'ياسمين',
      'زهر',
      'سوسن',
      'خزامى',
      'rose',
      'jasmin',
      'jasmine',
      'fleur',
      'floral',
      'iris',
      'lavande',
      'lavender',
    ],
  },
  {
    id: 'woody',
    label: { ar: 'أخشاب وصندل', fr: 'Bois & Santal', en: 'Woods & Sandal' },
    keywords: [
      'خشب',
      'أخشاب',
      'صندل',
      'أرز',
      'نجيل',
      'باتشولي',
      'bois',
      'wood',
      'santal',
      'sandal',
      'cèdre',
      'cedar',
      'vetiver',
      'patchouli',
    ],
  },
  {
    id: 'spice',
    label: { ar: 'زعفران وتوابل', fr: 'Safran & Épices', en: 'Saffron & Spice' },
    keywords: [
      'زعفران',
      'قرفة',
      'هيل',
      'فلفل',
      'توابل',
      'safran',
      'saffron',
      'cannelle',
      'cinnamon',
      'cardamom',
      'cardamome',
      'poivre',
      'pepper',
      'épice',
      'spice',
    ],
  },
  {
    id: 'leather',
    label: { ar: 'جلد وبخور', fr: 'Cuir & Encens', en: 'Leather & Incense' },
    keywords: [
      'جلد',
      'بخور',
      'تبغ',
      'دخان',
      'cuir',
      'leather',
      'encens',
      'incense',
      'tabac',
      'tobacco',
    ],
  },
];

function perfumeMatchesNoteChip(perfume: Perfume, keywords: string[]): boolean {
  const haystack = [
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
  return keywords.some((kw) => haystack.includes(kw.toLowerCase()));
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
}

export function CatalogSection({
  lang,
  theme,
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
}: CatalogSectionProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [cardSizes, setCardSizes] = useState<Record<string, BottleSize>>({});
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [archSpotlight, setArchSpotlight] = useState<'bestSellers' | 'newArrivals' | null>(
    null
  );
  const [discoveryTab, setDiscoveryTab] = useState<DiscoveryTabId>('family');
  const catalogTrackRef = useRef<HTMLDivElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  const bestSellers = useMemo(
    () =>
      BEST_SELLER_SKUS.map((sku) => getPerfumeBySku(sku)).filter((p): p is Perfume =>
        Boolean(p)
      ),
    []
  );
  const newArrivals = useMemo(
    () =>
      NEW_ARRIVAL_SKUS.map((sku) => getPerfumeBySku(sku)).filter((p): p is Perfume =>
        Boolean(p)
      ),
    []
  );
  const menCount = useMemo(() => PERFUMES.filter((p) => p.category === 'men').length, []);
  const womenCount = useMemo(
    () => PERFUMES.filter((p) => p.category === 'women').length,
    []
  );
  const unisexCount = useMemo(
    () => PERFUMES.filter((p) => p.category === 'unisex').length,
    []
  );

  const activeArchId: ArchCollectionFilter =
    archSpotlight ?? (activeCategory !== 'all' ? activeCategory : 'all');

  const portalArches: Array<{
    id: Exclude<ArchCollectionFilter, 'all'>;
    label: string;
    sub?: string;
    count: number;
    bottle: 'black' | 'beige';
  }> = [
    {
      id: 'bestSellers',
      label: translate(lang, 'colBestSellers'),
      sub: translate(lang, 'bestSellerTag'),
      count: bestSellers.length,
      bottle: 'black',
    },
    {
      id: 'newArrivals',
      label: translate(lang, 'colNewArrivals'),
      sub: translate(lang, 'newArrivalTag'),
      count: newArrivals.length,
      bottle: 'black',
    },
    {
      id: 'men',
      label: translate(lang, 'colMen'),
      count: menCount,
      bottle: 'black',
    },
    {
      id: 'women',
      label: translate(lang, 'colWomen'),
      count: womenCount,
      bottle: 'beige',
    },
    {
      id: 'unisex',
      label: translate(lang, 'colUnisex'),
      count: unisexCount,
      bottle: 'black',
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
    if (activeArchId === id) {
      setArchSpotlight(null);
      onCategoryChange('all');
      return;
    }
    if (id === 'bestSellers' || id === 'newArrivals') {
      setArchSpotlight(id);
      onCategoryChange('all');
      onFamilyChange('all', false);
      onClearOccasion();
    } else {
      setArchSpotlight(null);
      onCategoryChange(id);
      onFamilyChange('all', false);
      onClearOccasion();
    }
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
  const activeNoteChip = NOTE_DISCOVERY_CHIPS.find((n) => n.id === activeNoteId);

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    activeCategory !== 'all' ||
    Boolean(archSpotlight) ||
    Boolean(activeFamilyObj) ||
    Boolean(activeOccasionObj) ||
    Boolean(activeNoteChip);

  const filteredPerfumes = PERFUMES.filter((perfume) => {
    if (archSpotlight === 'bestSellers' && !BEST_SELLER_SKUS.includes(perfume.sku)) {
      return false;
    }
    if (archSpotlight === 'newArrivals' && !NEW_ARRIVAL_SKUS.includes(perfume.sku)) {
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
    if (activeNoteChip && !perfumeMatchesNoteChip(perfume, activeNoteChip.keywords)) {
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
    if (sortBy === 'bestsellers' || archSpotlight === 'bestSellers') {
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
    setArchSpotlight(null);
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
                  : translate(lang, 'occasionEyebrow')}
              </span>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary mt-0.5 [text-wrap:balance]">
                  {lang === 'ar'
                    ? 'اكتشف عطرك حسب الذوق أو المناسبة'
                    : lang === 'fr'
                      ? 'Explorez par Famille Olfactive ou Occasion'
                      : 'Discover by Scent Family or Occasion'}
                </h2>
              </MaskedEditorialReveal>
            </div>

            {/* Clean 2-Tab Segmented Switch */}
            <div
              role="tablist"
              aria-label={lang === 'ar' ? 'طريقة الاكتشاف' : 'Discovery mode'}
              className="inline-flex items-center gap-1 p-1 rounded-2xl border border-theme bg-theme-card self-start md:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={discoveryTab === 'family'}
                onClick={() => {
                  playSoftTap();
                  setDiscoveryTab('family');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  discoveryTab === 'family'
                    ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {lang === 'ar'
                  ? 'حسب العائلة العطرية'
                  : lang === 'fr'
                    ? 'Par Famille'
                    : 'By Scent Family'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={discoveryTab === 'occasion'}
                onClick={() => {
                  playSoftTap();
                  setDiscoveryTab('occasion');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  discoveryTab === 'occasion'
                    ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {lang === 'ar'
                  ? 'حسب المناسبة والمزاج'
                  : lang === 'fr'
                    ? 'Par Occasion & Humeur'
                    : 'By Occasion & Mood'}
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
                className="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 py-1 lg:py-0"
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
                        setArchSpotlight(null);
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
              </motion.div>
            ) : (
              <motion.div
                key="tab-occasion"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: LUXURY_EASE }}
                className="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 py-1 lg:py-0"
              >
                {OCCASION_CURATIONS.map((occ) => {
                  const isSelected = activeOccasionId === occ.id;
                  return (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setArchSpotlight(null);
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

          {/* 5 MOROCCAN ARCH COLLECTION PORTALS (DIRECT VISUAL FILTERS FOR THE UNIFIED CATALOG) */}
          <div
            role="tablist"
            aria-label={translate(lang, 'portalTitle')}
            className="flex md:grid md:grid-cols-5 gap-2.5 sm:gap-3.5 overflow-x-auto md:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 py-1 md:py-0"
          >
            {portalArches.map((item) => {
              const isActive = activeArchId === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => handleSelectArchPortal(item.id)}
                  className={`group relative arch-niche mh-arch-sheen overflow-hidden border-2 w-[112px] sm:w-[134px] md:w-auto shrink-0 snap-start aspect-[4/4.85] transition-all duration-300 cursor-pointer text-center min-w-0 ${
                    isActive
                      ? 'mh-gold-rim border-[#D4AF37] -translate-y-1 shadow-[0_14px_30px_rgba(212,175,55,0.26)]'
                      : 'border-[#D4AF37]/40 shadow-luxury hover:border-[#D4AF37] hover:-translate-y-0.5'
                  }`}
                >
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
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-1.5 arch-niche border transition-colors z-10 ${
                      isActive
                        ? 'border-[#F3D77D]/75'
                        : 'border-[#D4AF37]/25 group-hover:border-[#D4AF37]/55'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/92 via-black/48 to-transparent z-10"
                  />
                  <div className="relative z-20 h-full flex flex-col justify-end items-center px-1.5 pb-2.5 sm:pb-3 space-y-0.5">
                    <div className="font-serif-luxury text-xs min-[400px]:text-sm md:text-base font-bold text-white group-hover:text-[#F3D77D] transition-colors leading-tight drop-shadow">
                      {item.label}
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-bold text-[#F3D77D] tabular-nums">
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

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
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
                    className="px-3 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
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
                    className="px-3 py-2.5 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {lang === 'ar'
                      ? `عرض الكل (${PERFUMES.length})`
                      : lang === 'fr'
                        ? `Tout (${PERFUMES.length})`
                        : `All (${PERFUMES.length})`}
                  </button>
                )}

                <div className="hidden sm:flex items-center gap-1.5" dir="ltr">
                  <button
                    type="button"
                    onClick={() => handleStepCatalog(-320)}
                    aria-label="Scroll catalog left"
                    className="w-9 h-9 rounded-full border border-theme bg-theme-elevated hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepCatalog(320)}
                    aria-label="Scroll catalog right"
                    className="w-9 h-9 rounded-full border border-theme bg-theme-elevated hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Badges (Only when filtered) + Ingredient Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-theme">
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
              {NOTE_DISCOVERY_CHIPS.map((chip) => {
                const active = activeNoteId === chip.id;
                const matchCount = PERFUMES.filter((p) =>
                  perfumeMatchesNoteChip(p, chip.keywords)
                ).length;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      const nextId = active ? null : chip.id;
                      setActiveNoteId(nextId);
                      scrollTrackToStart();
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                        : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-gold'
                    }`}
                  >
                    <span>{chip.label[lang]}</span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        active ? 'text-[#050505]/75' : 'text-theme-muted'
                      }`}
                    >
                      ({matchCount})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SINGLE FLAGSHIP HORIZONTAL PERFUME CAROUSEL */}
          {visiblePerfumes.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex sm:hidden items-center justify-between text-[11px] font-semibold text-theme-muted">
                <span>
                  {lang === 'ar'
                    ? `اسحب أفقياً لتصفّح العطور (${visiblePerfumes.length} عطر)`
                    : lang === 'fr'
                      ? `Glissez horizontalement (${visiblePerfumes.length} parfums)`
                      : `Swipe horizontally (${visiblePerfumes.length} scents)`}
                </span>
                <div className="flex items-center gap-1" dir="ltr">
                  <button
                    type="button"
                    onClick={() => handleStepCatalog(-250)}
                    aria-label="Scroll left"
                    className="w-7 h-7 rounded-full border border-theme bg-theme-card text-theme-gold flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepCatalog(250)}
                    aria-label="Scroll right"
                    className="w-7 h-7 rounded-full border border-theme bg-theme-card text-theme-gold flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div
                ref={catalogTrackRef}
                className="flex items-stretch gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 py-2"
              >
                {visiblePerfumes.map((perfume) => {
                  const selectedSize = cardSizes[perfume.sku] || '50ml';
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
                        {/* Clean Full Bottle Frame (Zero Artificial Overlays — Ready for Per-Perfume Photos) */}
                        <div className="relative z-10 arch-niche mh-arch-sheen aspect-[4/4.55] w-full overflow-hidden border-2 border-[#D4AF37]/45 group-hover:border-[#D4AF37] transition-colors duration-300">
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
                            className="relative z-[2] block w-full h-full px-[12%] pt-[8%] pb-[10%] cursor-pointer"
                          >
                            <ScrollDepthBottle distance={6} className="w-full h-full">
                              {perfume.customImageUrl ? (
                                <img
                                  src={perfume.customImageUrl}
                                  alt={seoImgAlt}
                                  title={seoImgTitle}
                                  loading="lazy"
                                  className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04] drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
                                />
                              ) : (
                                <SmartAssetImage
                                  slotKey={getBottleSlotKey(perfume.defaultBottle, theme)}
                                  customAssets={customAssets}
                                  alt={seoImgAlt}
                                  noBackdrop
                                  className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04]"
                                  fallbackType={
                                    perfume.defaultBottle === 'beige'
                                      ? 'bottleBeige'
                                      : 'bottleBlack'
                                  }
                                  theme={theme}
                                />
                              )}
                            </ScrollDepthBottle>
                          </a>

                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-1.5 arch-niche border border-[#D4AF37]/30 group-hover:border-[#F3D77D]/60 transition-colors z-10"
                          />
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
                              <span
                                className="inline-flex items-center gap-1 text-[10px] font-bold text-theme-secondary shrink-0 tabular-nums"
                                dir="ltr"
                              >
                                <Clock className="w-3 h-3 text-theme-gold shrink-0" />
                                <span>{profile.longevityHours}</span>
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
                          </div>

                          {/* Size Switcher + Price + Direct 1-Click COD Order & Add to Bag */}
                          <div className="pt-2.5 border-t border-theme space-y-2.5">
                            <div className="flex items-center justify-between gap-2 tabular-nums">
                              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-theme bg-theme-elevated">
                                {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                                  const active = selectedSize === sz;
                                  return (
                                    <button
                                      key={sz}
                                      type="button"
                                      onClick={() =>
                                        setCardSizes((prev) => ({
                                          ...prev,
                                          [perfume.sku]: sz,
                                        }))
                                      }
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

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onOrderPerfumeNow
                                    ? onOrderPerfumeNow(perfume, selectedSize)
                                    : onQuickAddPerfume(perfume, selectedSize)
                                }
                                className="flex-1 btn-gold py-2 px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 whitespace-nowrap truncate cursor-pointer"
                              >
                                <Zap className="w-3.5 h-3.5 shrink-0" />
                                <span>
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
                                className="h-[34px] px-2.5 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-gold inline-flex items-center justify-center gap-1 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                              >
                                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {lang === 'ar' ? '+ للسلة' : lang === 'fr' ? '+ Panier' : '+ Bag'}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </GoldenSpotlightCard>
                    </article>
                  );
                })}
              </div>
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
                {translate(lang, 'resetFiltersBtn')}
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
