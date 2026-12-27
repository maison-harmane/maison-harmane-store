import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Moon, Search, ShoppingBag, Sparkles, Sun, Sunrise, Sunset, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  PERFUMES,
  STORE_CONFIG,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeDisplayName,
  getPerfumeSizePrice,
} from '../data/products';
import {
  TIME_MOMENTS,
  getLiveTimeMoment,
  getTimeMomentById,
  type TimeMomentId,
} from '../data/momentsAndMaterials';
import { translate } from '../data/translations';
import { matchPerfumesByQuery, type ScentMatchResult } from '../data/scentMatcher';
import type {
  BottleSize,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import { buildWhatsAppUrl } from '../utils/assetDb';
import { triggerHaptic } from '../utils/luxurySound';
import { recordMissingSearch } from '../utils/searchInsights';
import {
  getAvailableSizesForPerfume,
  getDefaultAvailableSize,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { PerfumeImage } from './BrandVisuals';
import { LUXURY_EASE } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface InstantSearchOverlayProps {
  isOpen: boolean;
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onClose: () => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
  onExploreMoment?: (momentId: TimeMomentId) => void;
}

const QUICK_CHIPS: Record<Language, string[]> = {
  ar: ['عود', 'فانيلا', 'عنبر', 'مسك', 'برغموت', 'خشبي', 'زهري'],
  fr: ['Oud', 'Vanille', 'Ambre', 'Musc', 'Bergamote', 'Boisé', 'Floral'],
  en: ['Oud', 'Vanilla', 'Amber', 'Musk', 'Bergamot', 'Woody', 'Floral'],
};

const MOMENT_SHORTCUT_ICONS: Record<TimeMomentId, typeof Sunrise> = {
  dawn: Sunrise,
  noon: Sun,
  evening: Sunset,
  night: Moon,
};

export function InstantSearchOverlay({
  isOpen,
  lang,
  theme,
  customAssets,
  onClose,
  onOpenProduct,
  onQuickAddPerfume,
  onExploreMoment,
}: InstantSearchOverlayProps) {
  useStoreSizeAvailability();
  const [query, setQuery] = useState('');
  const [selectedMomentId, setSelectedMomentId] = useState<TimeMomentId | null>(null);
  const liveMomentId = useMemo(() => getLiveTimeMoment(), [isOpen]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const swipeStartYRef = useRef<number | null>(null);
  const storeAvailableSizesLabel = getAvailableSizesForPerfume().join(' · ') || '30ml';

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const trimmed = query.trim().toLowerCase();

  const { results, matchMap } = useMemo(() => {
    const map = new Map<string, ScentMatchResult>();
    if (!trimmed && selectedMomentId) {
      const moment = getTimeMomentById(selectedMomentId);
      return {
        results: moment.skus
          .map((sku) => getPerfumeBySku(sku))
          .filter((p): p is Perfume => Boolean(p)),
        matchMap: map,
      };
    }
    if (!trimmed) {
      return {
        results: BEST_SELLER_SKUS.map((sku) => getPerfumeBySku(sku)).filter(
          (p): p is Perfume => Boolean(p)
        ),
        matchMap: map,
      };
    }

    const smartMatches = matchPerfumesByQuery(query, PERFUMES);
    smartMatches.forEach((m) => map.set(m.perfume.sku, m));

    const scored = new Map<string, { perfume: Perfume; score: number }>();

    for (const p of PERFUMES) {
      const nameFields = [
        p.name,
        p.localizedName?.ar || '',
        p.localizedName?.fr || '',
        p.localizedName?.en || '',
        p.sku,
        getDisplaySku(p),
      ]
        .join(' ')
        .toLowerCase();

      const noteFields = [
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

      let score = 0;
      if (nameFields.includes(trimmed)) {
        score += 120;
      }
      if (noteFields.includes(trimmed)) {
        score += 95;
      }
      if (score > 0) {
        scored.set(p.sku, { perfume: p, score });
      }
    }

    for (const m of smartMatches) {
      const existing = scored.get(m.perfume.sku);
      if (existing) {
        existing.score += 30;
      } else {
        scored.set(m.perfume.sku, { perfume: m.perfume, score: 50 });
      }
    }

    const merged = Array.from(scored.values())
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.perfume);

    return { results: merged, matchMap: map };
  }, [query, trimmed, selectedMomentId]);

  useEffect(() => {
    if (!isOpen || trimmed.length < 3 || results.length > 0) return;
    const timer = window.setTimeout(() => {
      recordMissingSearch(query, 'search');
    }, 950);
    return () => window.clearTimeout(timer);
  }, [isOpen, query, trimmed, results.length]);

  const missingRequestWaUrl = useMemo(() => {
    if (!query.trim()) return '';
    const msg =
      lang === 'ar'
        ? `السلام عليكم دار حرمن، بحثت عن «${query.trim()}» وأود استشارة لاختيار أقرب تركيبة من مجموعتكم (${PERFUMES.length} عطراً Extrait 30%).`
        : lang === 'fr'
          ? `Bonjour Maison Harmane, j’ai recherché « ${query.trim()} ». Quelle création de votre collection (${PERFUMES.length} Extraits 30%) me conseillez-vous ?`
          : `Hello Maison Harmane, I searched for "${query.trim()}". Which fragrance from your ${PERFUMES.length}-scent 30% Extrait collection would you recommend?`;
    return buildWhatsAppUrl(STORE_CONFIG.whatsappPrimary, msg);
  }, [query, lang]);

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
            role="dialog"
            aria-modal="true"
            aria-label={
              lang === 'ar'
                ? 'البحث الفوري في العطور'
                : lang === 'fr'
                  ? 'Recherche instantanée de parfums'
                  : 'Instant perfume search'
            }
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[84vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Search Bar Input + Mobile Swipe-Down Handle */}
            <div
              onTouchStart={(e) => {
                if (e.touches.length === 1) {
                  swipeStartYRef.current = e.touches[0].clientY;
                }
              }}
              onTouchEnd={(e) => {
                const startY = swipeStartYRef.current;
                swipeStartYRef.current = null;
                const endY = e.changedTouches[0]?.clientY;
                if (startY !== null && endY !== undefined && endY - startY > 70) {
                  triggerHaptic('dismiss');
                  onClose();
                }
              }}
              className="p-4 sm:p-5 border-b border-theme space-y-3"
            >
              <div className="sm:hidden flex justify-center -mt-1.5 pb-0.5" aria-hidden="true">
                <span className="w-10 h-1 rounded-full bg-theme-muted/35" />
              </div>
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (e.target.value.trim()) setSelectedMomentId(null);
                    }}
                    placeholder={
                      lang === 'ar'
                        ? 'ابحث باسم عطر من دار حرمن أو بنوتة (عود، فانيلا، عنبر، برغموت...)'
                        : lang === 'fr'
                          ? 'Rechercher un parfum Maison Harmane ou une note (Oud, Vanille, Ambre…)'
                          : 'Search a Maison Harmane scent or note (Oud, Vanilla, Amber, Bergamot…)'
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

              {/* 4-Moments Day & Night Quick Shortcuts */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <span className="text-[11px] font-bold text-theme-muted shrink-0">
                  {lang === 'ar' ? 'حسب الوقت:' : lang === 'fr' ? 'Par moment :' : 'By time:'}
                </span>
                {TIME_MOMENTS.map((moment) => {
                  const Icon = MOMENT_SHORTCUT_ICONS[moment.id];
                  const isActive = !trimmed && selectedMomentId === moment.id;
                  const isLive = moment.id === liveMomentId;
                  return (
                    <button
                      key={moment.id}
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setSelectedMomentId(isActive ? null : moment.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                          : isLive
                            ? 'border-[#D4AF37]/60 bg-theme-badge text-theme-gold hover:border-[#D4AF37]'
                            : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong hover:text-theme-gold'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{moment.shortLabel[lang]}</span>
                      {isLive && !isActive && (
                        <span className="text-[9.5px] opacity-80">
                          · {lang === 'ar' ? 'الآن' : lang === 'fr' ? 'Actuel' : 'Now'}
                        </span>
                      )}
                    </button>
                  );
                })}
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
                      onClick={() => {
                        setSelectedMomentId(null);
                        setQuery(active ? '' : chip);
                      }}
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
              <div className="flex items-center justify-between gap-2 text-xs text-theme-muted">
                <span className="font-bold text-theme-gold">
                  {trimmed
                    ? lang === 'ar'
                      ? `نتائج البحث (${results.length})`
                      : lang === 'fr'
                        ? `Résultats (${results.length})`
                        : `Results (${results.length})`
                    : selectedMomentId
                      ? `${getTimeMomentById(selectedMomentId).title[lang]} (${results.length})`
                      : lang === 'ar'
                        ? 'الأكثر طلباً في دار حرمن'
                        : lang === 'fr'
                          ? 'Nos Best-Sellers'
                          : 'Maison Harmane Best Sellers'}
                </span>
                {selectedMomentId && onExploreMoment ? (
                  <button
                    type="button"
                    onClick={() => onExploreMoment(selectedMomentId)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-theme-gold hover:underline whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {lang === 'ar'
                        ? 'عرض تجربة النهار والليل'
                        : lang === 'fr'
                          ? 'Voir la section complète'
                          : 'View full showcase'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ) : (
                  <span className="tabular-nums text-[11px]">
                    {storeAvailableSizesLabel}
                  </span>
                )}
              </div>

              {results.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm font-bold text-theme-primary">
                    {lang === 'ar'
                      ? 'لم نجد عطراً مطابقاً لهذا البحث'
                      : lang === 'fr'
                        ? 'Aucun parfum ne correspond à cette recherche'
                        : 'No matching perfume found'}
                  </p>
                  <p className="text-xs text-theme-muted max-w-md mx-auto">
                    {lang === 'ar'
                      ? `جرّب البحث بنوتة مثل: عود، فانيلا، عنبر، مسك أو برغموت، أو اسأل عطار الدار عبر واتساب لاقتراح أقرب عطر من مجموعتنا (${PERFUMES.length}).`
                      : lang === 'fr'
                        ? `Essayez une note (Oud, Vanille, Ambre, Bergamote) ou demandez conseil sur WhatsApp parmi nos ${PERFUMES.length} créations.`
                        : `Try searching a note (Oud, Vanilla, Amber, Bergamot) or ask our perfumer on WhatsApp for the closest match in our ${PERFUMES.length}-scent catalog.`}
                  </p>
                  {missingRequestWaUrl && (
                    <div className="pt-1">
                      <a
                        href={missingRequestWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white text-xs font-extrabold shadow-md transition-colors"
                      >
                        <WhatsAppIcon className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'استشرنا عبر واتساب لأقرب بديل من مجموعتنا'
                            : lang === 'fr'
                              ? 'Demander notre meilleur équivalent sur WhatsApp'
                              : 'Ask WhatsApp for our closest match'}
                        </span>
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {results.slice(0, 12).map((perfume) => {
                    const defaultSz = getDefaultAvailableSize(perfume);
                    const startPrice = getPerfumeSizePrice(perfume, defaultSz);
                    const smartMatch = matchMap.get(perfume.sku);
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
                            {smartMatch ? smartMatch.vibe[lang] : perfume.top[lang]}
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
