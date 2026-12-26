import { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  NEW_ARRIVAL_SKUS,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeDisplayName,
  getPerfumeProfile,
  getPerfumeSizePrice,
} from '../data/products';
import { translate } from '../data/translations';
import type {
  BottleSize,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import { playSoftTap } from '../utils/luxurySound';
import {
  getDefaultAvailableSize,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { LuxuryStudioStage, PerfumeImage } from './BrandVisuals';
import {
  GoldenSpotlightCard,
  LUXURY_EASE,
  MaskedEditorialReveal,
  RevealSection,
} from './LuxuryMotion';
import { MoroccanArchFrame } from './MoroccanArchAtelier';

interface HouseSpotlightsSectionProps {
  lang: Language;
  theme: Theme;
  catalogVersion?: number;
  customAssets: CustomAssetsMap;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
  onOrderPerfumeNow?: (perfume: Perfume, size?: BottleSize) => void;
}

export function HouseSpotlightsSection({
  lang,
  theme,
  catalogVersion = 0,
  customAssets,
  onOpenProduct,
  onQuickAddPerfume,
  onOrderPerfumeNow,
}: HouseSpotlightsSectionProps) {
  useStoreSizeAvailability();
  const [activeTab, setActiveTab] = useState<'bestSellers' | 'newArrivals'>('bestSellers');
  const railRef = useRef<HTMLDivElement | null>(null);

  const bestSellers = useMemo(
    () =>
      BEST_SELLER_SKUS.map((sku) => getPerfumeBySku(sku)).filter((p): p is Perfume =>
        Boolean(p)
      ),
    [catalogVersion]
  );

  const newArrivals = useMemo(
    () =>
      NEW_ARRIVAL_SKUS.map((sku) => getPerfumeBySku(sku)).filter((p): p is Perfume =>
        Boolean(p)
      ),
    [catalogVersion]
  );

  const items = activeTab === 'bestSellers' ? bestSellers : newArrivals;
  if (bestSellers.length === 0 && newArrivals.length === 0) return null;

  const isRtl = lang === 'ar';

  const scrollRail = (direction: 'prev' | 'next') => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(260, el.clientWidth * 0.72);
    const delta =
      direction === 'next' ? (isRtl ? -step : step) : isRtl ? step : -step;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  const getFirstNoteSummary = (perfume: Perfume) => {
    const splitFirst = (raw: string) =>
      raw
        .split(/[،,·/|+]+/)
        .map((s) => s.trim())
        .filter(Boolean)[0] || '';
    return Array.from(
      new Set([
        splitFirst(perfume.top[lang]),
        splitFirst(perfume.heart[lang]),
        splitFirst(perfume.base[lang]),
      ].filter(Boolean))
    )
      .slice(0, 3)
      .join(' · ');
  };

  return (
    <section
      id="houseSpotlightsSection"
      aria-label={
        lang === 'ar'
          ? 'الأكثر طلباً والإصدارات الجديدة في دار حرمن'
          : lang === 'fr'
            ? 'Les Plus Demandés & Nouveautés Maison Harmane'
            : 'Best Sellers & New Releases at Maison Harmane'
      }
      className="py-10 sm:py-14 border-b border-theme bg-theme-page scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Editorial Header + Clean Segmented Switch */}
        <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
              {activeTab === 'bestSellers' ? (
                <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {lang === 'ar'
                  ? 'مختارات دار حرمن المميّزة'
                  : lang === 'fr'
                    ? 'Sélections Phares de la Maison'
                    : 'Maison Harmane Highlights'}
              </span>
            </span>
            <MaskedEditorialReveal>
              <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
                {activeTab === 'bestSellers'
                  ? lang === 'ar'
                    ? 'الأكثر طلباً في المغرب'
                    : lang === 'fr'
                      ? 'Les Plus Demandés au Maroc'
                      : 'Most Loved in Morocco'
                  : translate(lang, 'newArrivalsTitle')}
              </h2>
            </MaskedEditorialReveal>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
              {activeTab === 'bestSellers'
                ? lang === 'ar'
                  ? 'العطور الأكثر مبيعاً وإعادة للطلب لدى زبائن دار حرمن — اختيارات مضمونة لمن يبحث عن حضور راقٍ.'
                  : lang === 'fr'
                    ? 'Nos créations les plus plébiscitées et recommandées par nos clients partout au Maroc.'
                    : 'Our top-selling, most reordered Extraits trusted by fragrance lovers across Morocco.'
                : lang === 'ar'
                  ? 'أحدث الإصدارات المضافة حديثاً إلى مكتبة دار حرمن بتركيز Extrait de Parfum بنسبة 30%.'
                  : lang === 'fr'
                    ? 'Les dernières créations récemment ajoutées à la collection Maison Harmane en Extrait 30%.'
                    : 'The newest creations freshly added to the Maison Harmane 30% Extrait library.'}
            </p>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
            {/* Segmented Tab Switch: Best Sellers / New Arrivals */}
            <div
              role="tablist"
              aria-label={
                lang === 'ar'
                  ? 'التبديل بين الأكثر طلباً والجديد'
                  : lang === 'fr'
                    ? 'Basculer entre Plus Demandés et Nouveautés'
                    : 'Switch between Best Sellers and New Arrivals'
              }
              className="inline-flex items-center gap-1 p-1 rounded-2xl border border-theme bg-theme-card shadow-sm"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bestSellers'}
                onClick={() => {
                  playSoftTap();
                  setActiveTab('bestSellers');
                  if (railRef.current) railRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                }}
                className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'bestSellers'
                    ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{translate(lang, 'colBestSellers')}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                    activeTab === 'bestSellers'
                      ? 'bg-black/15 text-[#050505]'
                      : 'bg-theme-elevated text-theme-muted'
                  }`}
                >
                  {bestSellers.length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'newArrivals'}
                onClick={() => {
                  playSoftTap();
                  setActiveTab('newArrivals');
                  if (railRef.current) railRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                }}
                className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'newArrivals'
                    ? 'bg-[#D4AF37] text-[#050505] shadow-sm'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{translate(lang, 'colNewArrivals')}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                    activeTab === 'newArrivals'
                      ? 'bg-black/15 text-[#050505]'
                      : 'bg-theme-elevated text-theme-muted'
                  }`}
                >
                  {newArrivals.length}
                </span>
              </button>
            </div>

            {/* Desktop Prev/Next Arrows */}
            <div className="hidden md:inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollRail('prev')}
                aria-label={lang === 'ar' ? 'السابق' : 'Previous'}
                className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
              >
                {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => scrollRail('next')}
                aria-label={lang === 'ar' ? 'التالي' : 'Next'}
                className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
              >
                {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </RevealSection>

        {/* Dedicated Horizontal Luxury Spotlight Cards */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
          >
            <div
              ref={railRef}
              className="flex gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0"
            >
              {items.map((perfume) => {
                const defaultSize = getDefaultAvailableSize(perfume);
                const price = getPerfumeSizePrice(perfume, defaultSize);
                const profile = getPerfumeProfile(perfume);
                const displayName = getPerfumeDisplayName(perfume, lang);
                const notesLine = getFirstNoteSummary(perfume);

                return (
                  <GoldenSpotlightCard
                    key={`${activeTab}-${perfume.sku}`}
                    className="w-[238px] sm:w-[264px] shrink-0 snap-start rounded-3xl border border-theme bg-theme-card overflow-hidden shadow-luxury flex flex-col justify-between transition-all duration-300 hover:border-[#D4AF37]/65"
                  >
                    {/* Clean Unobstructed Moroccan Arch Bottle Stage */}
                    <div className="p-3 pb-0">
                      <button
                        type="button"
                        onClick={() => onOpenProduct(perfume.sku)}
                        aria-label={displayName}
                        className="group relative block w-full aspect-[3/4] arch-niche mh-arch-sheen overflow-hidden border border-[#D4AF37]/40 hover:border-[#D4AF37]/75 transition-colors duration-300 cursor-pointer"
                      >
                        <LuxuryStudioStage shelfHeightClass="h-[24%]" />
                        <MoroccanArchFrame
                          variant="solid"
                          active={activeTab === 'bestSellers'}
                        />
                        <div className="relative z-[2] w-full h-full">
                          <PerfumeImage
                            perfume={perfume}
                            theme={theme}
                            customAssets={customAssets}
                            alt={displayName}
                            sizeLabel={defaultSize}
                            noBackdrop
                            padWhenNoBackdrop
                            bottlePaddingClass="px-[12%] pt-[8%] pb-[10%]"
                            className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04]"
                          />
                        </div>
                      </button>
                    </div>

                    {/* Details + Direct Actions */}
                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        {/* Clear, Unclipped Category & Spotlight Metadata Row */}
                        <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                          <span className="text-theme-gold truncate">
                            {activeTab === 'bestSellers'
                              ? translate(lang, 'bestSellerTag')
                              : translate(lang, 'newArrivalTag')}
                          </span>
                          <span className="text-theme-muted shrink-0">
                            {getCategoryLabel(perfume.category)}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenProduct(perfume.sku)}
                            className="font-serif-luxury text-base sm:text-lg font-bold text-theme-primary hover:text-theme-gold transition-colors text-start leading-tight line-clamp-1 cursor-pointer"
                          >
                            {displayName}
                          </button>
                          <span className="text-[10px] font-mono text-theme-muted shrink-0 mt-0.5">
                            {getDisplaySku(perfume)}
                          </span>
                        </div>

                        <p className="text-[11px] text-theme-secondary line-clamp-1">
                          {notesLine}
                        </p>

                        {/* Compact 5-point Longevity & Price Row */}
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-theme-muted">
                            <span>
                              {lang === 'ar'
                                ? 'الثبات'
                                : lang === 'fr'
                                  ? 'Tenue'
                                  : 'Wear'}
                            </span>
                            <span
                              className="inline-flex items-center gap-0.5"
                              aria-label={`${profile.longevityScore}/5`}
                            >
                              {[1, 2, 3, 4, 5].map((dot) => (
                                <span
                                  key={dot}
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    dot <= profile.longevityScore
                                      ? 'bg-[#D4AF37]'
                                      : 'bg-theme-input border border-theme'
                                  }`}
                                />
                              ))}
                            </span>
                            <span className="text-theme-gold tabular-nums">
                              {profile.longevityScore}/5
                            </span>
                          </div>

                          <div className="text-sm sm:text-base font-extrabold text-theme-gold tabular-nums">
                            {price} MAD
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onQuickAddPerfume(perfume, defaultSize)}
                            className="h-9 px-2.5 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                            <span className="truncate">
                              {lang === 'ar'
                                ? 'للسلة'
                                : lang === 'fr'
                                  ? 'Panier'
                                  : 'Add'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOrderPerfumeNow
                                ? onOrderPerfumeNow(perfume, defaultSize)
                                : onQuickAddPerfume(perfume, defaultSize)
                            }
                            className="h-9 px-2.5 rounded-xl btn-gold text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {lang === 'ar'
                                ? 'اطلب الآن'
                                : lang === 'fr'
                                  ? 'Commander'
                                  : 'Order'}
                            </span>
                          </button>
                        </div>
                        <div className="text-center text-[10px] text-theme-muted tabular-nums">
                          {defaultSize} · Extrait 30%
                        </div>
                      </div>
                    </div>
                  </GoldenSpotlightCard>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
