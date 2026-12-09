import { useMemo, useState, type CSSProperties } from 'react';
import {
  Check,
  CheckCircle2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  NEW_ARRIVAL_SKUS,
  PERFUMES,
  STORE_CONFIG,
  getBottleSlotKey,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeDisplayName,
} from '../data/products';
import { translate } from '../data/translations';
import type {
  BottleSize,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import { buildWhatsAppUrl } from '../utils/assetDb';
import { playSoftTap } from '../utils/luxurySound';
import { LuxuryStudioStage, SmartAssetImage } from './BrandVisuals';
import {
  AnimatedPriceOdometer,
  LUXURY_EASE,
  MagneticButton,
  RevealSection,
} from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

type PickerFilter = 'all' | 'bestsellers' | 'new' | 'men' | 'women' | 'unisex';

interface PacksSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onAddCustomPack: (size: BottleSize, skus: string[]) => void;
  onOrderCustomPackNow: (size: BottleSize, skus: string[]) => void;
  onNotifyIncomplete: () => void;
}

export function PacksSection({
  lang,
  theme,
  customAssets,
  onAddCustomPack,
  onOrderCustomPackNow,
  onNotifyIncomplete,
}: PacksSectionProps) {
  const [builderSize, setBuilderSize] = useState<BottleSize>('30ml');
  const [slots, setSlots] = useState<Array<string | null>>([null, null, null, null]);
  const [pickerSlotIndex, setPickerSlotIndex] = useState<number | null>(null);
  const [pickerFilter, setPickerFilter] = useState<PickerFilter>('bestsellers');
  const [pickerSearch, setPickerSearch] = useState('');

  const builderPricing = STORE_CONFIG.pack4Prices[builderSize];
  const filledCount = slots.filter((sku): sku is string => Boolean(sku)).length;
  const isComplete = filledCount === 4;

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  const openPickerForSlot = (index: number) => {
    setPickerSlotIndex(index);
    setPickerSearch('');
  };

  const handleSelectPerfumeForSlot = (sku: string) => {
    if (pickerSlotIndex === null) return;
    setSlots((prev) => {
      const next = [...prev];
      next[pickerSlotIndex] = sku;
      return next;
    });
    setPickerSlotIndex(null);
  };

  const handleClearSlot = (index: number) => {
    setSlots((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const handleClearAll = () => {
    setSlots([null, null, null, null]);
  };

  const quickPackPresets = useMemo(() => {
    const best4 = BEST_SELLER_SKUS.slice(0, 4);
    const men4 = PERFUMES.filter((p) => p.category === 'men')
      .slice(0, 4)
      .map((p) => p.sku);
    const women4 = PERFUMES.filter((p) => p.category === 'women')
      .slice(0, 4)
      .map((p) => p.sku);

    return [
      {
        id: 'bestsellers',
        label: {
          ar: 'الأكثر مبيعاً (4 جاهزة)',
          fr: 'Top 4 Best-sellers',
          en: 'Top 4 Bestsellers',
        },
        skus: best4,
      },
      {
        id: 'men',
        label: {
          ar: 'باقة رجالية فاخرة',
          fr: 'Pack Homme Prestige',
          en: 'Luxury Men Pack',
        },
        skus: men4,
      },
      {
        id: 'women',
        label: {
          ar: 'باقة نسائية راقية',
          fr: 'Pack Femme Élégance',
          en: 'Elegant Women Pack',
        },
        skus: women4,
      },
    ];
  }, []);

  const handleApplyPreset = (presetSkus: string[]) => {
    playSoftTap();
    setSlots([
      presetSkus[0] ?? null,
      presetSkus[1] ?? null,
      presetSkus[2] ?? null,
      presetSkus[3] ?? null,
    ]);
  };

  const ensurePackCompleteOrPrompt = (): boolean => {
    if (!isComplete) {
      onNotifyIncomplete();
      const firstEmpty = slots.findIndex((s) => s === null);
      if (firstEmpty !== -1) {
        openPickerForSlot(firstEmpty);
      }
      return false;
    }
    return true;
  };

  const handleAddPackClick = () => {
    if (!ensurePackCompleteOrPrompt()) return;
    onAddCustomPack(builderSize, slots as string[]);
  };

  const handleOrderNowClick = () => {
    if (!ensurePackCompleteOrPrompt()) return;
    onOrderCustomPackNow(builderSize, slots as string[]);
  };

  const filteredPickerPerfumes = useMemo(() => {
    let base: Perfume[] = PERFUMES;
    if (pickerFilter === 'bestsellers') {
      base = BEST_SELLER_SKUS.map((sku) => getPerfumeBySku(sku)).filter(
        (p): p is Perfume => Boolean(p)
      );
    } else if (pickerFilter === 'new') {
      base = NEW_ARRIVAL_SKUS.map((sku) => getPerfumeBySku(sku)).filter(
        (p): p is Perfume => Boolean(p)
      );
    } else if (
      pickerFilter === 'men' ||
      pickerFilter === 'women' ||
      pickerFilter === 'unisex'
    ) {
      base = PERFUMES.filter((p) => p.category === pickerFilter);
    }

    const q = pickerSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((p) =>
      [
        p.name,
        p.localizedName?.ar || '',
        p.localizedName?.fr || '',
        p.localizedName?.en || '',
        p.sku,
        p.displaySku || '',
        p.top.ar,
        p.top.fr,
        p.top.en,
        p.heart.ar,
        p.base.ar,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [pickerFilter, pickerSearch]);

  const packWhatsAppUrl = useMemo(() => {
    const picked = slots.filter((s): s is string => Boolean(s));
    const names =
      picked.length > 0
        ? picked
            .map((sku, idx) => {
              const p = getPerfumeBySku(sku);
              return `${idx + 1}. ${p ? getPerfumeDisplayName(p, lang) : sku} (${p ? getDisplaySku(p) : sku})`;
            })
            .join('\n')
        : 'سأختار العطور الأربعة معكم عبر الواتساب';
    const msg = `السلام عليكم Maison Harmane / ميزون حرمن\nأرغب في طلب: باقة 4 عطور من اختياري\nالحجم: 4 × ${builderSize}\nالسعر: ${builderPricing.price} MAD (توصيل مجاني)\nالعطور المختارة:\n${names}`;
    return buildWhatsAppUrl(STORE_CONFIG.whatsappPrimary, msg);
  }, [slots, builderSize, builderPricing.price, lang]);

  const filterTabs: Array<{ id: PickerFilter; label: string }> = [
    { id: 'bestsellers', label: translate(lang, 'packFilterBest') },
    { id: 'new', label: translate(lang, 'packFilterNew') },
    { id: 'men', label: translate(lang, 'packFilterMen') },
    { id: 'women', label: translate(lang, 'packFilterWomen') },
    { id: 'unisex', label: translate(lang, 'packFilterUnisex') },
    { id: 'all', label: translate(lang, 'packFilterAll') },
  ];

  const progressLabel = translate(lang, 'packProgressText').replace(
    '{count}',
    String(filledCount)
  );

  return (
    <section
      id="packsSection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-elevated moroccan-pattern scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <RevealSection className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-bold tracking-widest uppercase text-theme-gold">
            {translate(lang, 'packsBadge')}
          </p>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary [text-wrap:balance]">
            {translate(lang, 'packArchTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
            {translate(lang, 'packArchSubtitle')}
          </p>
        </RevealSection>

        {/* INTERACTIVE 4-ARCH CUSTOM PACK BUILDER */}
        <div className="rounded-3xl border border-theme-strong bg-theme-card p-4 sm:p-7 lg:p-8 shadow-luxury pack-highlight space-y-6">
          {/* Size Segmented Control (Mobile-Safe 3-Column Grid) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-theme">
            <div className="flex items-center justify-between lg:justify-start gap-3">
              <div className="space-y-1">
                <div className="text-sm sm:text-base font-bold text-theme-primary">
                  {progressLabel}
                </div>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3].map((i) => {
                    const filled = Boolean(slots[i]);
                    return (
                      <span
                        key={i}
                        className="relative h-1.5 w-8 sm:w-10 rounded-full overflow-hidden bg-theme-input border border-theme"
                      >
                        <motion.span
                          initial={false}
                          animate={{
                            scaleX: filled ? 1 : 0,
                            opacity: filled ? 1 : 0,
                          }}
                          transition={{ duration: 0.34, ease: LUXURY_EASE }}
                          style={{ transformOrigin: lang === 'ar' ? '100% 50%' : '0% 50%' }}
                          className={`absolute inset-0 rounded-full bg-gradient-to-r from-[#C89B2B] via-[#F3D77D] to-[#D4AF37] ${
                            isComplete ? 'shadow-[0_0_10px_rgba(212,175,55,0.85)]' : ''
                          }`}
                        />
                      </span>
                    );
                  })}
                </div>
              </div>

              {filledCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-theme hover:border-theme-strong text-[11px] font-bold text-theme-muted hover:text-theme-gold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{translate(lang, 'packClearAll')}</span>
                </button>
              )}
            </div>

            {/* 3 Size Options — fits 360px cleanly without overflow */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1 rounded-2xl border border-theme bg-theme-elevated w-full lg:w-auto">
              {(['30ml', '50ml', '100ml'] as BottleSize[]).map((size) => {
                const active = builderSize === size;
                const info = STORE_CONFIG.pack4Prices[size];
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setBuilderSize(size)}
                    className={`px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-colors tabular-nums text-center cursor-pointer ${
                      active
                        ? 'bg-[#D4AF37] text-[#050505] shadow'
                        : 'text-theme-secondary hover:text-theme-gold'
                    }`}
                  >
                    <div className="font-extrabold">4 × {size}</div>
                    <div className={active ? 'text-[#050505]/85' : 'text-theme-gold'}>
                      {info.price} MAD
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1-CLICK READY PACK PRESETS (Auto-fills all 4 slots while remaining fully customizable) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-theme-secondary">
              <Sparkles className="w-3.5 h-3.5 text-theme-gold shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'تعبئة سريعة بضغطة واحدة (يمكنك تغيير أي عطر بعدها):'
                  : lang === 'fr'
                    ? 'Remplissage express en 1 clic (modifiable ensuite) :'
                    : '1-click ready packs (swap any bottle anytime):'}
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {quickPackPresets.map((preset) => {
                const isPresetActive =
                  preset.skus.length === 4 &&
                  preset.skus.every((sku, i) => slots[i] === sku);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.skus)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      isPresetActive
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-sm'
                        : 'border-theme-strong bg-theme-elevated text-theme-gold hover:border-[#D4AF37] hover:bg-theme-badge'
                    }`}
                  >
                    {isPresetActive && <Check className="w-3 h-3 shrink-0" />}
                    <span>{preset.label[lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 ARCHITECTURAL MOROCCAN ARCH SLOTS WITH (+) PICKER BUTTONS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {slots.map((sku, idx) => {
              const perfume = sku ? getPerfumeBySku(sku) : undefined;
              const slotNum = idx + 1;

              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.06, ease: LUXURY_EASE }}
                  className="flex flex-col"
                >
                  <AnimatePresence mode="wait">
                    {perfume ? (
                      <motion.div
                        key={`filled-${idx}-${perfume.sku}`}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ duration: 0.28, ease: LUXURY_EASE }}
                        className={`group relative arch-niche mh-gold-rim border-2 border-[#D4AF37] bg-theme-elevated p-1.5 sm:p-2 shadow-luxury flex flex-col h-full transition-shadow duration-500 ${
                          isComplete
                            ? 'shadow-[0_0_26px_rgba(212,175,55,0.28)]'
                            : ''
                        }`}
                      >
                        <div className="relative arch-niche mh-arch-sheen aspect-[4/5] w-full overflow-hidden border border-[#D4AF37]/60">
                          <LuxuryStudioStage shelfHeightClass="h-[24%]" />
                          <motion.div
                            key={`bottle-drop-${perfume.sku}-${builderSize}`}
                            initial={{ opacity: 0, y: -26, scale: 0.86 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{
                              type: 'spring',
                              stiffness: 320,
                              damping: 22,
                              mass: 0.8,
                            }}
                            className="relative z-[2] w-full h-full px-[12%] pt-[8%] pb-[10%]"
                          >
                            <div
                              className="mh-arch-cinema w-full h-full"
                              style={{ '--cinema-delay': `${idx * 1.4}s` } as CSSProperties}
                            >
                              <SmartAssetImage
                                slotKey={getBottleSlotKey(perfume.defaultBottle, theme)}
                                customAssets={customAssets}
                                alt={perfume.name}
                                noBackdrop
                                className="w-full h-full object-contain object-bottom transition-transform duration-700 group-hover:scale-106"
                                fallbackType={
                                  perfume.defaultBottle === 'beige'
                                    ? 'bottleBeige'
                                    : 'bottleBlack'
                                }
                                theme={theme}
                                sizeLabel={builderSize}
                              />
                            </div>
                          </motion.div>
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-1.5 arch-niche border border-[#F3D77D]/40 z-10"
                          />
                          <button
                            type="button"
                            onClick={() => handleClearSlot(idx)}
                            aria-label={translate(lang, 'packSlotRemove')}
                            className="absolute bottom-3 end-3 z-20 w-7 h-7 rounded-full border border-[#D4AF37]/55 bg-black/75 backdrop-blur-md text-white hover:text-red-400 hover:border-red-500/70 flex items-center justify-center transition-colors shadow-lg cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="pt-2.5 pb-1.5 px-1.5 text-center space-y-1.5 flex-1 flex flex-col justify-between">
                          <div className="min-w-0">
                            <div className="text-[10px] sm:text-[11px] font-bold text-theme-gold">
                              {translate(lang, 'builderPickLabel')} {slotNum} ·{' '}
                              {getCategoryLabel(perfume.category)}
                            </div>
                            <div className="font-serif-luxury text-sm sm:text-base font-bold text-theme-primary leading-snug line-clamp-2 mt-0.5">
                              {getPerfumeDisplayName(perfume, lang)}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => openPickerForSlot(idx)}
                            className="w-full py-1.5 px-2 rounded-xl border border-theme-strong bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3 shrink-0" />
                            <span>{translate(lang, 'packSlotChange')}</span>
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.button
                        key={`empty-${idx}`}
                        type="button"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.22, ease: LUXURY_EASE }}
                        onClick={() => openPickerForSlot(idx)}
                        className="group relative arch-niche border-2 border-dashed border-theme-strong hover:border-[#D4AF37] bg-theme-elevated/70 hover:bg-theme-badge p-1.5 sm:p-2 transition-all duration-300 hover:-translate-y-1 flex flex-col h-full cursor-pointer text-center"
                      >
                        <div className="relative arch-niche aspect-[4/5] w-full bottle-stage-bg border border-theme p-3 flex flex-col items-center justify-center gap-3 overflow-hidden">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-1.5 arch-niche border border-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors"
                          />
                          <div className="relative z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-[#D4AF37] bg-[#D4AF37]/15 group-hover:bg-[#D4AF37] text-theme-gold group-hover:text-[#050505] flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110">
                            <Plus className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.5]" />
                          </div>
                          <div className="relative z-10 space-y-0.5 px-1">
                            <div className="font-serif-luxury text-sm sm:text-base font-bold text-theme-primary group-hover:text-theme-gold transition-colors">
                              {translate(lang, 'packSlotEmptyTitle')} {slotNum}
                            </div>
                            <div className="text-[10px] sm:text-xs text-theme-muted">
                              {translate(lang, 'packSlotEmptySub')}
                            </div>
                          </div>
                        </div>

                        <div className="pt-2.5 pb-1.5 px-1 text-[11px] font-bold text-theme-gold tabular-nums">
                          {builderSize} · Extrait
                        </div>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          {/* Builder Footer Summary & 3 Equal-Length Stacked Order Buttons */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pt-5 border-t border-theme">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 tabular-nums">
                <span className="text-2xl sm:text-3xl font-extrabold text-theme-gold">
                  <AnimatedPriceOdometer value={builderPricing.price} />
                </span>
                {builderPricing.regular > builderPricing.price && (
                  <span className="text-sm text-theme-muted line-through">
                    {builderPricing.regular} MAD
                  </span>
                )}
                <span className="text-xs font-bold text-theme-secondary">
                  · {builderPricing.badge[lang]}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{translate(lang, 'builderFreeShipTag')}</span>
              </div>
            </div>

            <div className="w-full md:w-[410px] lg:w-[440px] flex flex-col gap-2.5 shrink-0">
              {/* Top Hero CTA: Larger, Placed Above the Other Two, Equal Full Width */}
              <MagneticButton className="w-full" strength={5}>
                <button
                  type="button"
                  onClick={handleOrderNowClick}
                  className="w-full min-h-[60px] py-3.5 px-5 rounded-2xl btn-gold font-extrabold shadow-xl flex flex-col items-center justify-center gap-0.5 text-center cursor-pointer"
                >
                  <span className="inline-flex items-center justify-center gap-2 text-sm sm:text-base leading-snug">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'أضف باقتك الرباعية — تأكيد الطلب الآن'
                        : lang === 'fr'
                          ? 'Valider Mon Pack 4 Parfums — Commander'
                          : 'Confirm My 4-Perfume Pack — Order Now'}
                      {!isComplete ? ` (${filledCount}/4)` : ''}
                    </span>
                  </span>
                  <span className="text-[11px] font-bold opacity-85">
                    {lang === 'ar'
                      ? 'الدفع عند الاستلام · توصيل مجاني'
                      : lang === 'fr'
                        ? 'Paiement à la livraison · Livraison gratuite'
                        : 'Cash on Delivery · Free Shipping'}
                  </span>
                </button>
              </MagneticButton>

              {/* Middle CTA: Add to Cart — Exact Same Height & Width as WhatsApp Button */}
              <button
                type="button"
                onClick={handleAddPackClick}
                className="w-full h-12 px-4 rounded-2xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] hover:text-theme-gold text-theme-primary font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0 text-theme-gold" />
                <span>
                  {lang === 'ar'
                    ? 'أضف إلى السلة — الدفع عند الاستلام'
                    : lang === 'fr'
                      ? 'Ajouter au panier — Paiement à la livraison'
                      : 'Add to Cart — Cash on Delivery'}
                </span>
              </button>

              {/* Bottom CTA: WhatsApp Order — Exact Same Height & Width as Add to Cart */}
              <a
                href={packWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-4 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'اطلب الآن عبر الواتساب — الدفع عند الاستلام'
                    : lang === 'fr'
                      ? 'Commander sur WhatsApp — Paiement à la livraison'
                      : 'Order Now on WhatsApp — Cash on Delivery'}
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ANIMATED FRAGRANCE PICKER MODAL FOR THE ACTIVE ARCH */}
      <AnimatePresence>
        {pickerSlotIndex !== null && (
          <motion.div
            key="pack-picker-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setPickerSlotIndex(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          >
            <motion.div
              key="pack-picker-sheet"
              initial={{ opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.28, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-3xl max-h-[88vh] rounded-t-3xl sm:rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Picker Header */}
              <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-theme bg-theme-card">
                <div className="min-w-0">
                  <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-gold truncate">
                    {translate(lang, 'packPickerTitle')} {pickerSlotIndex + 1}
                  </h3>
                  <p className="text-[11px] text-theme-muted">
                    4 × {builderSize} · {builderPricing.price} MAD
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerSlotIndex(null)}
                  aria-label="Close picker"
                  className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filter Tabs (Best Sellers, New, Men, Women, Unisex, All) + Search */}
              <div className="px-4 sm:px-6 py-3.5 border-b border-theme space-y-3 bg-theme-elevated">
                <div className="flex flex-wrap items-center gap-1.5">
                  {filterTabs.map((tab) => {
                    const active = pickerFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPickerFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                            : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder={translate(lang, 'packPickerSearch')}
                    className="w-full ps-10 pe-9 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                  {pickerSearch && (
                    <button
                      type="button"
                      onClick={() => setPickerSearch('')}
                      aria-label="Clear search"
                      className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-theme-muted hover:text-theme-gold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Perfumes Selection Grid */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                {filteredPickerPerfumes.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {filteredPickerPerfumes.map((perfume) => {
                      const alreadyInSlotsCount = slots.filter(
                        (s) => s === perfume.sku
                      ).length;

                      return (
                        <button
                          key={perfume.sku}
                          type="button"
                          onClick={() => handleSelectPerfumeForSlot(perfume.sku)}
                          className={`group text-start rounded-2xl border p-2.5 transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col gap-2 ${
                            alreadyInSlotsCount > 0
                              ? 'border-[#D4AF37] bg-theme-badge'
                              : 'border-theme bg-theme-card hover:border-theme-strong'
                          }`}
                        >
                          <div className="relative arch-niche mh-arch-sheen aspect-[4/5] w-full overflow-hidden border border-[#D4AF37]/45">
                            <LuxuryStudioStage shelfHeightClass="h-[24%]" />
                            <div className="relative z-[2] w-full h-full px-[12%] pt-[8%] pb-[10%]">
                              <SmartAssetImage
                                slotKey={getBottleSlotKey(perfume.defaultBottle, theme)}
                                customAssets={customAssets}
                                alt={perfume.name}
                                noBackdrop
                                className="w-full h-full object-contain object-bottom group-hover:scale-106 transition-transform duration-500"
                                fallbackType={
                                  perfume.defaultBottle === 'beige'
                                    ? 'bottleBeige'
                                    : 'bottleBlack'
                                }
                                theme={theme}
                              />
                            </div>
                            {alreadyInSlotsCount > 0 && (
                              <span className="absolute top-2 end-2 z-20 w-6 h-6 rounded-full bg-[#D4AF37] text-[#050505] text-[10px] font-extrabold flex items-center justify-center shadow">
                                ×{alreadyInSlotsCount}
                              </span>
                            )}
                          </div>

                          <div className="space-y-0.5 min-w-0">
                            <div className="text-[10px] font-bold text-theme-gold truncate">
                              {getCategoryLabel(perfume.category)}
                            </div>
                            <div className="font-serif-luxury text-sm font-bold text-theme-primary leading-snug line-clamp-1">
                              {getPerfumeDisplayName(perfume, lang)}
                            </div>
                            <div className="text-[10px] text-theme-muted line-clamp-1">
                              {perfume.top[lang]}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-xs sm:text-sm text-theme-muted">
                    {translate(lang, 'emptySearchTitle')}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
