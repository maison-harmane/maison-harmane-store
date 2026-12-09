import { useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  Heart,
  Scale,
  Search,
  Sparkles,
  Trees,
  Wind,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  OCCASION_CURATIONS,
  PERFUMES,
  SCENT_FAMILIES,
  STORE_CONFIG,
  getBottleSlotKey,
  getDisplaySku,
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
    keywords: ['برغموت', 'ليمون', 'برتقال', 'مندرين', 'جريب', 'bergamote', 'bergamot', 'citron', 'lemon', 'orange', 'mandarin', 'citrus'],
  },
  {
    id: 'floral',
    label: { ar: 'ورد وياسمين', fr: 'Rose & Fleurs', en: 'Rose & Floral' },
    keywords: ['ورد', 'ياسمين', 'زهر', 'سوسن', 'خزامى', 'rose', 'jasmin', 'jasmine', 'fleur', 'floral', 'iris', 'lavande', 'lavender'],
  },
  {
    id: 'woody',
    label: { ar: 'أخشاب وصندل', fr: 'Bois & Santal', en: 'Woods & Sandal' },
    keywords: ['خشب', 'أخشاب', 'صندل', 'أرز', 'نجيل', 'باتشولي', 'bois', 'wood', 'santal', 'sandal', 'cèdre', 'cedar', 'vetiver', 'patchouli'],
  },
  {
    id: 'spice',
    label: { ar: 'زعفران وتوابل', fr: 'Safran & Épices', en: 'Saffron & Spice' },
    keywords: ['زعفران', 'قرفة', 'هيل', 'فلفل', 'توابل', 'safran', 'saffron', 'cannelle', 'cinnamon', 'cardamom', 'cardamome', 'poivre', 'pepper', 'épice', 'spice'],
  },
  {
    id: 'leather',
    label: { ar: 'جلد وبخور', fr: 'Cuir & Encens', en: 'Leather & Incense' },
    keywords: ['جلد', 'بخور', 'تبغ', 'دخان', 'cuir', 'leather', 'encens', 'incense', 'tabac', 'tobacco'],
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
  onClearOccasion: () => void;
  onResetFilters: () => void;
  onToggleWishlist: (sku: string) => void;
  onToggleCompare: (sku: string) => void;
  onQuickView: (perfume: Perfume) => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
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
  onClearOccasion,
  onResetFilters,
  onToggleWishlist,
  onToggleCompare,
  onQuickView,
  onOpenProduct,
  onQuickAddPerfume,
}: CatalogSectionProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [cardSizes, setCardSizes] = useState<Record<string, BottleSize>>({});
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  const activeFamilyObj = SCENT_FAMILIES.find((f) => f.id === activeFamily);
  const activeOccasionObj = OCCASION_CURATIONS.find(
    (o) => o.id === activeOccasionId
  );
  const activeNoteChip = NOTE_DISCOVERY_CHIPS.find((n) => n.id === activeNoteId);

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    activeCategory !== 'all' ||
    Boolean(activeFamilyObj) ||
    Boolean(activeOccasionObj) ||
    Boolean(activeNoteChip);

  const showAllCatalog = isCatalogExpanded || hasActiveFilter;

  const filteredPerfumes = PERFUMES.filter((perfume) => {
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

  // When collapsed without active filters, show Top 8 Best-Sellers immediately so shoppers never hit an empty catalog
  const visiblePerfumes = showAllCatalog
    ? sortedPerfumes
    : [...sortedPerfumes]
        .sort((a, b) => {
          const ia = BEST_SELLER_SKUS.indexOf(a.sku);
          const ib = BEST_SELLER_SKUS.indexOf(b.sku);
          return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        })
        .slice(0, 8);
  const hiddenRemainingCount = Math.max(0, sortedPerfumes.length - visiblePerfumes.length);

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  const showingText = translate(lang, 'showingCount')
    .replace('{shown}', String(visiblePerfumes.length))
    .replace('{total}', String(PERFUMES.length));

  return (
    <>
      {/* SCENT FAMILIES SECTION (Horizontal Icon Strip on Mobile, 4-Column Grid on Desktop) */}
      <section
        id="scentFamilySection"
        className="py-8 sm:py-12 border-b border-theme bg-theme-page"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
          <RevealSection className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                {translate(lang, 'familyEyebrow')}
              </span>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-2xl sm:text-3xl lg:text-4xl font-bold text-theme-primary mt-0.5">
                  {translate(lang, 'familyTitle')}
                </h2>
              </MaskedEditorialReveal>
            </div>
            <p className="text-xs text-theme-muted max-w-md">
              {translate(lang, 'familyHint')}
            </p>
          </RevealSection>

          <div className="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 py-1 lg:py-0">
            {SCENT_FAMILIES.map((family, idx) => {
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
                <motion.button
                  key={family.id}
                  type="button"
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.05, ease: LUXURY_EASE }}
                  onClick={() => onFamilyChange(isSelected ? 'all' : family.id, true)}
                  className={`min-w-[144px] sm:min-w-[172px] lg:min-w-0 shrink-0 snap-start rounded-2xl border p-3 sm:p-4 lg:p-5 transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col items-center lg:items-start text-center lg:text-start justify-between gap-2.5 ${
                    isSelected
                      ? 'border-[#D4AF37] bg-theme-badge shadow-luxury'
                      : 'border-theme bg-theme-card hover:border-theme-strong'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row items-center gap-2 lg:gap-3 w-full">
                    <div
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                          : 'border-[#D4AF37]/40 bg-theme-badge text-theme-gold'
                      }`}
                    >
                      <FamilyIcon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-serif-luxury text-sm sm:text-base lg:text-lg font-bold text-theme-primary leading-tight">
                        {family.title[lang]}
                      </h3>
                      <div className="text-[10px] sm:text-[11px] text-theme-gold font-semibold mt-0.5 truncate">
                        {family.season[lang]}
                      </div>
                    </div>
                  </div>

                  <p className="hidden lg:block text-xs text-theme-secondary leading-relaxed">
                    {family.desc[lang]}
                  </p>

                  <div className="w-full text-[11px] font-bold text-theme-muted pt-2 border-t border-theme tabular-nums">
                    {family.skus.length} {translate(lang, 'familyCountSuffix')}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ON-DEMAND FULL 33-PERFUME CATALOG SECTION (COLLAPSIBLE TO KEEP HOMEPAGE EFFORTLESS) */}
      <section
        id="catalogSection"
        className="py-12 sm:py-16 moroccan-pattern scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold tracking-widest uppercase text-theme-gold">
                {translate(lang, 'catalogEyebrow')}
              </span>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary mt-1">
                  {translate(lang, 'catalogTitle')}
                </h2>
              </MaskedEditorialReveal>
            </div>
            <div className="text-xs sm:text-sm font-semibold text-theme-muted tabular-nums">
              {showingText}
            </div>
          </RevealSection>

          {/* Sticky Search, Category & Sort Controls (sticks smoothly while browsing all 33 perfumes) */}
          <div
            className={`rounded-3xl border border-theme bg-theme-card/95 backdrop-blur-md p-4 sm:p-5 shadow-luxury mb-6 space-y-4 transition-all ${
              showAllCatalog ? 'lg:sticky lg:top-[82px] lg:z-20' : ''
            }`}
          >
            <div className="relative">
              <span className="absolute inset-y-0 start-4 flex items-center text-theme-gold pointer-events-none">
                <Search className="w-4 h-4 sm:w-5 sm:h-5" />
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
                className="w-full ps-11 pe-10 py-3.5 rounded-2xl border border-theme bg-theme-input text-theme-primary placeholder:text-theme-muted text-sm focus:outline-none focus:border-[#D4AF37] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute inset-y-0 end-3 flex items-center px-2 text-theme-muted hover:text-theme-gold cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {(
                  [
                    { id: 'all', labelKey: 'filterAll' },
                    { id: 'men', labelKey: 'filterMen' },
                    { id: 'women', labelKey: 'filterWomen' },
                    { id: 'unisex', labelKey: 'filterUnisex' },
                  ] as Array<{ id: CategoryId; labelKey: string }>
                ).map((tab) => {
                  const active = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        onCategoryChange(tab.id);
                        onToggleCatalogExpanded(true);
                      }}
                      className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                      }`}
                    >
                      {translate(lang, tab.labelKey)}
                    </button>
                  );
                })}

                {activeFamilyObj && (
                  <button
                    type="button"
                    onClick={() => onFamilyChange('all', false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D4AF37] bg-theme-badge text-theme-gold text-xs font-bold cursor-pointer"
                  >
                    <span>{activeFamilyObj.title[lang]}</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {activeOccasionObj && (
                  <button
                    type="button"
                    onClick={onClearOccasion}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D4AF37] bg-theme-badge text-theme-gold text-xs font-bold cursor-pointer"
                  >
                    <span>{activeOccasionObj.title[lang]}</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort Dropdown + Expand/Collapse Button */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <label
                    htmlFor="catalog-sort-select"
                    className="text-xs font-bold text-theme-muted whitespace-nowrap"
                  >
                    {translate(lang, 'sortLabel')}
                  </label>
                  <select
                    id="catalog-sort-select"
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

                <button
                  type="button"
                  onClick={() => {
                    if (showAllCatalog) {
                      setActiveNoteId(null);
                      onResetFilters();
                      onToggleCatalogExpanded(false);
                    } else {
                      onToggleCatalogExpanded(true);
                    }
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-bold transition-colors text-center cursor-pointer"
                >
                  <span>
                    {showAllCatalog
                      ? translate(lang, 'catalogToggleCollapse')
                      : translate(lang, 'catalogToggleExpand')}
                  </span>
                  {showAllCatalog ? (
                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              </div>
            </div>

            {/* Interactive Ingredient / Note Discovery Bar (مكتشف المكونات) */}
            <div className="pt-3 border-t border-theme space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-theme-muted">
                  {lang === 'ar'
                    ? 'ابحث حسب المكوّن العطري المفضل:'
                    : lang === 'fr'
                      ? 'Filtrer par note olfactive :'
                      : 'Filter by signature ingredient:'}
                </span>
                {activeNoteChip && (
                  <button
                    type="button"
                    onClick={() => setActiveNoteId(null)}
                    className="text-[11px] font-bold text-theme-gold hover:underline cursor-pointer"
                  >
                    {lang === 'ar' ? 'إلغاء المكوّن' : lang === 'fr' ? 'Effacer' : 'Clear note'}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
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
                        if (nextId) onToggleCatalogExpanded(true);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

            {/* Always-Visible Top 8 Preview / Expandable Full 33-Perfume Arch Grid */}
          </div>

          <motion.div
            key="full-catalog-grid"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
          >
            {visiblePerfumes.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                  <AnimatePresence mode="popLayout">
                  {visiblePerfumes.map((perfume) => {
                      const selectedSize = cardSizes[perfume.sku] || '50ml';
                      const price = getPerfumeSizePrice(perfume, selectedSize);
                      const showCompare =
                        selectedSize === '50ml' &&
                        Boolean(perfume.compareAt50Mad && perfume.compareAt50Mad > price);
                      const isFav = wishlistSkus.includes(perfume.sku);
                      const isCmp = compareSkus.includes(perfume.sku);
                      const seoImgAlt =
                        perfume.imageAlt?.[lang] || perfume.imageAlt?.ar || perfume.name;
                      const seoImgTitle =
                        perfume.imageTitle?.[lang] || perfume.imageTitle?.ar || undefined;

                      return (
                        <motion.div
                          key={perfume.sku}
                          layout
                          initial={{ opacity: 0, y: 14, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          transition={{ duration: 0.3, ease: LUXURY_EASE }}
                          className="h-full"
                        >
                        <GoldenSpotlightCard
                          className="group h-full rounded-3xl border border-theme bg-theme-card overflow-hidden p-3 transition-all duration-300 hover:-translate-y-1.5 hover:border-theme-strong hover:shadow-luxury flex flex-col"
                        >
                          <div className="relative z-10 arch-niche mh-arch-sheen aspect-[4/4.65] w-full overflow-hidden border-2 border-[#D4AF37]/45 group-hover:border-[#D4AF37] transition-colors duration-300">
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
                                    className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.05] drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
                                  />
                                ) : (
                                  <SmartAssetImage
                                    slotKey={getBottleSlotKey(perfume.defaultBottle, theme)}
                                    customAssets={customAssets}
                                    alt={seoImgAlt}
                                    noBackdrop
                                    className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.05]"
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
                              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 via-black/20 to-transparent z-10"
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

                          <div className="relative z-10 pt-3.5 px-1 pb-1 flex-1 flex flex-col justify-between gap-3">
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5 text-[11px] text-theme-muted">
                                <span className="font-semibold text-theme-gold">
                                  {getCategoryLabel(perfume.category)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono" dir="ltr">
                                  {getDisplaySku(perfume)}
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
                                className="block text-start font-serif-luxury text-lg font-bold text-theme-primary hover:text-theme-gold transition-colors cursor-pointer"
                              >
                                {getPerfumeDisplayName(perfume, lang)}
                              </a>

                              <p className="text-xs text-theme-secondary line-clamp-2 leading-relaxed">
                                {perfume.marketingHook?.[lang] || perfume.top[lang]}
                              </p>
                            </div>

                            <div className="pt-3 border-t border-theme space-y-2.5">
                              <div className="flex items-center justify-between gap-2 tabular-nums">
                                <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-theme bg-theme-elevated">
                                  {(['30ml', '50ml', '100ml'] as BottleSize[]).map(
                                    (sz) => {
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
                                    }
                                  )}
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

                              <div className="grid grid-cols-2 gap-2">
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
                                  className="py-2 px-2.5 rounded-xl border border-theme hover:border-theme-strong text-xs font-bold text-theme-primary text-center transition-colors truncate cursor-pointer"
                                >
                                  {translate(lang, 'viewDetailsBtn')}
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onQuickAddPerfume(perfume, selectedSize)
                                  }
                                  className="btn-gold py-2 px-2.5 rounded-xl text-xs font-extrabold truncate cursor-pointer"
                                >
                                  {translate(lang, 'quickAddBtn')}
                                </button>
                              </div>
                            </div>
                          </div>
                        </GoldenSpotlightCard>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {!showAllCatalog && hiddenRemainingCount > 0 && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={() => onToggleCatalogExpanded(true)}
                      className="btn-gold px-7 py-3.5 rounded-2xl text-sm font-extrabold inline-flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <span>
                        {lang === 'ar'
                          ? `عرض جميع العطور (${PERFUMES.length} عطر — +${hiddenRemainingCount} عطر إضافي)`
                          : lang === 'fr'
                            ? `Voir tous les parfums (${PERFUMES.length} créations · +${hiddenRemainingCount})`
                            : `View All ${PERFUMES.length} Perfumes (+${hiddenRemainingCount} more)`}
                      </span>
                      <ChevronDown className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-16 rounded-3xl border border-theme bg-theme-card space-y-3">
                <p className="text-base font-bold text-theme-primary">
                  {translate(lang, 'emptySearchTitle')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSortBy('featured');
                    setActiveNoteId(null);
                    onResetFilters();
                  }}
                  className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  {translate(lang, 'resetFiltersBtn')}
                </button>
              </div>
            )}
          </motion.div>
        </div>
      </section>
    </>
  );
}
