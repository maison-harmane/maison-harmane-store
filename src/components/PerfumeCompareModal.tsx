import { Plus, Scale, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PERFUMES,
  getDisplaySku,
  getPerfumeAccords,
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
import {
  getDefaultAvailableSize,
  isBottleSizeAvailable,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { PerfumeImage } from './BrandVisuals';
import { LUXURY_EASE } from './LuxuryMotion';

/* ============================================================================
 * 1. COMPARE FLOATING TRAY (Appears cleanly when 1–3 perfumes selected)
 * ========================================================================== */

interface CompareFloatingBarProps {
  lang: Language;
  compareSkus: string[];
  hidden: boolean;
  onOpenModal: () => void;
  onRemoveSku: (sku: string) => void;
  onClearAll: () => void;
}

export function CompareFloatingBar({
  lang,
  compareSkus,
  hidden,
  onOpenModal,
  onRemoveSku,
  onClearAll,
}: CompareFloatingBarProps) {
  useStoreSizeAvailability();
  const perfumes = compareSkus
    .map((sku) => getPerfumeBySku(sku))
    .filter((p): p is Perfume => Boolean(p));

  const visible = !hidden && perfumes.length > 0;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="mh-compare-tray"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.22, ease: LUXURY_EASE }}
          className="fixed bottom-[68px] lg:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-lg rounded-2xl border border-[#D4AF37]/70 bg-theme-elevated/95 backdrop-blur-md px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2 min-w-0 overflow-x-auto no-scrollbar">
            <Scale className="w-4 h-4 text-theme-gold shrink-0" />
            <div className="flex items-center gap-1.5 min-w-0">
              {perfumes.map((p) => (
                <span
                  key={p.sku}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-theme bg-theme-card text-[11px] font-bold text-theme-primary shrink-0"
                >
                  <span className="max-w-[96px] truncate">
                    {getPerfumeDisplayName(p, lang)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveSku(p.sku)}
                    aria-label={`Remove ${getPerfumeDisplayName(p, lang)}`}
                    className="text-theme-muted hover:text-red-400 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenModal}
              className="btn-gold px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer"
            >
              {lang === 'ar'
                ? `قارن (${perfumes.length}/3)`
                : lang === 'fr'
                  ? `Comparer (${perfumes.length}/3)`
                  : `Compare (${perfumes.length}/3)`}
            </button>
            <button
              type="button"
              onClick={onClearAll}
              aria-label="Clear compare"
              className="p-1.5 rounded-lg border border-theme text-theme-muted hover:text-red-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
 * 2. SIDE-BY-SIDE PERFUME COMPARISON MODAL (Maison Harmane Atelier)
 * ========================================================================== */

interface PerfumeCompareModalProps {
  isOpen: boolean;
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  compareSkus: string[];
  onClose: () => void;
  onAddSku: (sku: string) => void;
  onRemoveSku: (sku: string) => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
}

export function PerfumeCompareModal({
  isOpen,
  lang,
  theme,
  customAssets,
  compareSkus,
  onClose,
  onAddSku,
  onRemoveSku,
  onOpenProduct,
  onQuickAddPerfume,
}: PerfumeCompareModalProps) {
  useStoreSizeAvailability();
  const perfumes = compareSkus
    .map((sku) => getPerfumeBySku(sku))
    .filter((p): p is Perfume => Boolean(p));

  const availableToAdd = PERFUMES.filter((p) => !compareSkus.includes(p.sku));

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="mh-compare-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <motion.div
            key="mh-compare-modal-card"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[90vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-theme flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Scale className="w-5 h-5 text-theme-gold shrink-0" />
                <div>
                  <h2 className="font-serif-luxury text-lg sm:text-2xl font-bold text-theme-primary">
                    {lang === 'ar'
                      ? 'مقارنة العطور جنباً إلى جنب'
                      : lang === 'fr'
                        ? 'Comparateur de Parfums'
                        : 'Side-by-Side Perfume Comparison'}
                  </h2>
                  <p className="text-[11px] text-theme-muted">
                    {lang === 'ar'
                      ? 'قارن بين حتى 3 عطور في النوتات، الثبات، والفوحان لاختيار الأنسب لك'
                      : lang === 'fr'
                        ? 'Comparez jusqu’à 3 parfums (accords, tenue, sillage) pour décider facilement'
                        : 'Compare up to 3 scents across accords, longevity, and notes'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {perfumes.length < 3 && availableToAdd.length > 0 && (
                  <select
                    aria-label="Add perfume to compare"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        onAddSku(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="px-3 py-2 rounded-xl border border-theme-strong bg-theme-card text-theme-gold text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer max-w-[190px]"
                  >
                    <option value="">
                      {lang === 'ar'
                        ? '+ أضف عطراً للمقارنة'
                        : lang === 'fr'
                          ? '+ Ajouter un parfum'
                          : '+ Add perfume'}
                    </option>
                    {availableToAdd.map((p) => (
                      <option key={p.sku} value={p.sku}>
                        {getPerfumeDisplayName(p, lang)}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close comparison"
                  className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Side-by-Side Columns */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {perfumes.length === 0 ? (
                <div className="py-14 text-center space-y-3">
                  <p className="text-sm font-bold text-theme-primary">
                    {lang === 'ar'
                      ? 'اختر عطراً أو أكثر من القائمة أعلاه لبدء المقارنة'
                      : 'Select perfumes above to start comparing'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {perfumes.map((perfume) => {
                    const prof = getPerfumeProfile(perfume);
                    const accords = getPerfumeAccords(perfume).slice(0, 4);
                    return (
                      <div
                        key={perfume.sku}
                        className="rounded-3xl border border-theme-strong bg-theme-card p-4 sm:p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-4">
                          {/* Top Bottle + Remove */}
                          <div className="relative flex flex-col items-center text-center gap-2">
                            <button
                              type="button"
                              onClick={() => onRemoveSku(perfume.sku)}
                              aria-label="Remove from comparison"
                              className="absolute top-0 end-0 p-1.5 rounded-lg border border-theme text-theme-muted hover:text-red-400 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(perfume.sku);
                              }}
                              className="w-24 h-30 arch-niche mh-arch-sheen border-2 border-[#D4AF37]/60 overflow-hidden relative cursor-pointer"
                            >
                              <PerfumeImage
                                perfume={perfume}
                                theme={theme}
                                customAssets={customAssets}
                                alt={perfume.imageAlt?.[lang] || perfume.name}
                                className="w-full h-full object-cover object-center"
                              />
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-1 arch-niche border border-[#D4AF37]/25 z-10"
                              />
                            </button>

                            <div>
                              <div className="text-[10px] text-theme-muted">
                                <span className="font-bold text-theme-gold">
                                  {getCategoryLabel(perfume.category)}
                                </span>{' '}
                                ·{' '}
                                <span className="font-mono" dir="ltr">
                                  {getDisplaySku(perfume)}
                                </span>
                              </div>
                              <h3 className="font-serif-luxury text-lg font-bold text-theme-primary mt-0.5">
                                {getPerfumeDisplayName(perfume, lang)}
                              </h3>
                            </div>
                          </div>

                          {/* Performance Metrics */}
                          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                            <div className="rounded-xl border border-theme bg-theme-elevated p-2.5 text-center">
                              <div className="text-[10px] text-theme-muted">
                                {translate(lang, 'longevityLabel')}
                              </div>
                              <div className="font-extrabold text-theme-gold mt-0.5">
                                {prof.longevityHours}
                              </div>
                            </div>
                            <div className="rounded-xl border border-theme bg-theme-elevated p-2.5 text-center">
                              <div className="text-[10px] text-theme-muted">
                                {translate(lang, 'timeLabel')}
                              </div>
                              <div className="font-bold text-theme-primary mt-0.5">
                                {prof.bestTime === 'day'
                                  ? translate(lang, 'timeDay')
                                  : prof.bestTime === 'night'
                                    ? translate(lang, 'timeNight')
                                    : translate(lang, 'timeBoth')}
                              </div>
                            </div>
                          </div>

                          {/* Main Accords Bars */}
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-bold text-theme-gold">
                              {lang === 'ar'
                                ? 'النغمات الرئيسية'
                                : lang === 'fr'
                                  ? 'Accords principaux'
                                  : 'Main Accords'}
                            </div>
                            {accords.map((acc) => (
                              <div key={acc.id} className="space-y-0.5">
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="font-semibold text-theme-primary">
                                    {acc.label[lang]}
                                  </span>
                                  <span className="text-theme-muted tabular-nums">
                                    {acc.pct}%
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-theme-input overflow-hidden">
                                  <div
                                    className={`h-full rounded-full bg-gradient-to-r ${acc.barClass}`}
                                    style={{ width: `${acc.pct}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Olfactory Pyramid */}
                          <dl className="space-y-2 text-[11px] pt-2 border-t border-theme">
                            <div>
                              <dt className="font-bold text-theme-gold">
                                {translate(lang, 'topNotes')}
                              </dt>
                              <dd className="text-theme-secondary leading-snug">
                                {perfume.top[lang]}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-bold text-theme-gold">
                                {translate(lang, 'heartNotes')}
                              </dt>
                              <dd className="text-theme-secondary leading-snug">
                                {perfume.heart[lang]}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-bold text-theme-gold">
                                {translate(lang, 'baseNotes')}
                              </dt>
                              <dd className="text-theme-secondary leading-snug">
                                {perfume.base[lang]}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        {/* Actions */}
                        <div className="pt-3 border-t border-theme space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-bold text-theme-muted tabular-nums">
                            {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                              const available = isBottleSizeAvailable(sz, perfume);
                              const szPrice = getPerfumeSizePrice(perfume, sz);
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  aria-disabled={!available}
                                  onClick={() =>
                                    available
                                      ? onQuickAddPerfume(perfume, sz)
                                      : triggerUnavailableSizeNotice(sz)
                                  }
                                  className={`transition-colors cursor-pointer ${
                                    available
                                      ? 'text-theme-gold hover:opacity-80'
                                      : 'text-theme-muted/55 opacity-60 hover:text-theme-muted'
                                  }`}
                                >
                                  {sz}: {szPrice}
                                  {sz === '100ml' ? ' MAD' : ''}
                                </button>
                              );
                            })}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(perfume.sku);
                              }}
                              className="py-2 px-2.5 rounded-xl border border-theme-strong text-theme-primary hover:text-theme-gold text-xs font-bold cursor-pointer"
                            >
                              {lang === 'ar' ? 'التفاصيل' : 'Details'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onQuickAddPerfume(perfume, getDefaultAvailableSize(perfume))
                              }
                              className="btn-gold py-2 px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                              <span>{lang === 'ar' ? 'أضف للسلة' : 'Add'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Empty Add Slot Card when < 3 */}
                  {perfumes.length < 3 && availableToAdd.length > 0 && (
                    <div className="rounded-3xl border border-dashed border-theme-strong bg-theme-card/50 p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[280px]">
                      <div className="w-12 h-12 rounded-2xl border border-theme-strong bg-theme-badge text-theme-gold flex items-center justify-center">
                        <Plus className="w-6 h-6" />
                      </div>
                      <div className="text-sm font-bold text-theme-primary">
                        {lang === 'ar'
                          ? 'أضف عطراً آخر للمقارنة'
                          : lang === 'fr'
                            ? 'Ajouter un autre parfum'
                            : 'Add another scent'}
                      </div>
                      <select
                        aria-label="Pick perfume to compare"
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            onAddSku(e.target.value);
                            e.target.value = '';
                          }
                        }}
                        className="w-full max-w-[220px] px-3 py-2.5 rounded-xl border border-theme-strong bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                      >
                        <option value="">
                          {lang === 'ar'
                            ? `اختر من ${PERFUMES.length} عطراً...`
                            : lang === 'fr'
                              ? `Choisir parmi ${PERFUMES.length} parfums...`
                              : `Pick from ${PERFUMES.length} scents...`}
                        </option>
                        {availableToAdd.map((p) => (
                          <option key={p.sku} value={p.sku}>
                            {getPerfumeDisplayName(p, lang)}
                          </option>
                        ))}
                      </select>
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
