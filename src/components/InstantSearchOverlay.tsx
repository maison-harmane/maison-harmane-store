import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ShoppingBag, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  PERFUMES,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeDisplayName,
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
import {
  getAvailableSizesForPerfume,
  getDefaultAvailableSize,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { PerfumeImage } from './BrandVisuals';
import { LUXURY_EASE } from './LuxuryMotion';

interface InstantSearchOverlayProps {
  isOpen: boolean;
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onClose: () => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
}

const QUICK_CHIPS: Record<Language, string[]> = {
  ar: ['عود', 'فانيلا', 'عنبر', 'برغموت', 'أفينتوس', 'سوفاج', 'روج 540'],
  fr: ['Oud', 'Vanille', 'Ambre', 'Bergamote', 'Aventus', 'Sauvage', 'Rouge 540'],
  en: ['Oud', 'Vanilla', 'Amber', 'Bergamot', 'Aventus', 'Sauvage', 'Rouge 540'],
};

export function InstantSearchOverlay({
  isOpen,
  lang,
  theme,
  customAssets,
  onClose,
  onOpenProduct,
  onQuickAddPerfume,
}: InstantSearchOverlayProps) {
  useStoreSizeAvailability();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const storeAvailableSizesLabel = getAvailableSizesForPerfume().join(' · ') || '30ml';

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const trimmed = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!trimmed) {
      return BEST_SELLER_SKUS.map((sku) => getPerfumeBySku(sku)).filter(
        (p): p is Perfume => Boolean(p)
      );
    }
    return PERFUMES.filter((p) => {
      const haystack = [
        p.name,
        p.localizedName?.ar || '',
        p.localizedName?.fr || '',
        p.localizedName?.en || '',
        p.sku,
        getDisplaySku(p),
        p.top.ar,
        p.top.fr,
        p.top.en,
        p.heart.ar,
        p.heart.fr,
        p.heart.en,
        p.base.ar,
        p.base.fr,
        p.base.en,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [trimmed]);

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="mh-instant-search-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 pt-6 sm:pt-14"
        >
          <motion.div
            key="mh-instant-search-panel"
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[84vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Search Bar Input */}
            <div className="p-4 sm:p-5 border-b border-theme space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'ابحث باسم العطر، الرمز، أو النوتة (عود، فانيلا، زعفران...)'
                        : lang === 'fr'
                          ? 'Rechercher un parfum, un code ou une note (Oud, Vanille...)'
                          : 'Search by perfume name, SKU, or note (Oud, Vanilla...)'
                    }
                    className="w-full ps-10 pe-9 py-3 rounded-2xl border border-theme-strong bg-theme-input text-theme-primary text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-theme-muted hover:text-theme-primary cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="w-11 h-11 rounded-2xl border border-theme bg-theme-card text-theme-muted hover:text-theme-primary flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Suggestion Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <span className="text-[11px] font-bold text-theme-muted shrink-0 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-theme-gold" />
                  {lang === 'ar' ? 'بحث سريع:' : lang === 'fr' ? 'Suggestions :' : 'Popular:'}
                </span>
                {QUICK_CHIPS[lang].map((chip) => {
                  const active = query.trim().toLowerCase() === chip.toLowerCase();
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setQuery(active ? '' : chip)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                          : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong hover:text-theme-gold'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Results List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-theme-muted">
                <span className="font-bold text-theme-gold">
                  {trimmed
                    ? lang === 'ar'
                      ? `نتائج البحث (${results.length})`
                      : lang === 'fr'
                        ? `Résultats (${results.length})`
                        : `Results (${results.length})`
                    : lang === 'ar'
                      ? 'الأكثر طلباً في دار حرمن'
                      : lang === 'fr'
                        ? 'Nos Best-Sellers'
                        : 'Maison Harmane Best Sellers'}
                </span>
                <span className="tabular-nums text-[11px]">
                  {storeAvailableSizesLabel}
                </span>
              </div>

              {results.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm font-bold text-theme-primary">
                    {lang === 'ar'
                      ? 'لم نجد عطراً مطابقاً لهذا البحث'
                      : lang === 'fr'
                        ? 'Aucun parfum ne correspond à cette recherche'
                        : 'No matching perfume found'}
                  </p>
                  <p className="text-xs text-theme-muted">
                    {lang === 'ar'
                      ? 'جرّب البحث بنوتة مثل: عود، فانيلا، عنبر، مسك أو برغموت.'
                      : lang === 'fr'
                        ? 'Essayez une note : Oud, Vanille, Ambre ou Bergamote.'
                        : 'Try searching a note like Oud, Vanilla, Amber, or Bergamot.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {results.slice(0, 12).map((perfume) => {
                    const defaultSz = getDefaultAvailableSize(perfume);
                    const startPrice = getPerfumeSizePrice(perfume, defaultSz);
                    return (
                      <div
                        key={perfume.sku}
                        className="rounded-2xl border border-theme hover:border-theme-strong bg-theme-card p-3 flex items-center gap-3 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenProduct(perfume.sku);
                          }}
                          className="w-15 h-19 arch-niche border border-[#D4AF37]/50 overflow-hidden shrink-0 cursor-pointer relative"
                        >
                          <PerfumeImage
                            perfume={perfume}
                            theme={theme}
                            customAssets={customAssets}
                            alt={perfume.imageAlt?.[lang] || perfume.name}
                            className="w-full h-full object-cover object-center"
                          />
                        </button>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="text-[10px] text-theme-muted flex items-center gap-1.5">
                            <span className="text-theme-gold font-bold">
                              {getCategoryLabel(perfume.category)}
                            </span>
                            <span>·</span>
                            <span className="font-mono" dir="ltr">
                              {getDisplaySku(perfume)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenProduct(perfume.sku);
                            }}
                            className="block text-start font-serif-luxury text-sm sm:text-base font-bold text-theme-primary hover:text-theme-gold truncate w-full cursor-pointer"
                          >
                            {getPerfumeDisplayName(perfume, lang)}
                          </button>
                          <p className="text-[11px] text-theme-secondary truncate">
                            {perfume.top[lang]}
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-xs font-extrabold text-theme-gold tabular-nums">
                              {startPrice} MAD
                            </span>
                            <button
                              type="button"
                              onClick={() => onQuickAddPerfume(perfume, defaultSz)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg btn-gold text-[11px] font-extrabold cursor-pointer"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              <span>
                                {lang === 'ar'
                                  ? '+ للسلة'
                                  : lang === 'fr'
                                    ? '+ Panier'
                                    : '+ Bag'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
