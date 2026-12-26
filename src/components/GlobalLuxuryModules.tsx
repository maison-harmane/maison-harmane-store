import { useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Gift,
  History,
  Plus,
  ShoppingBag,
  Sparkles,
  TicketPercent,
  Wand2,
  X,
} from 'lucide-react';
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
import type {
  CategoryId,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import { trackWhatsAppClick } from '../utils/adPixels';
import { buildWhatsAppUrl } from '../utils/assetDb';
import {
  getDefaultAvailableSize,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { LuxuryStudioStage, PerfumeImage } from './BrandVisuals';
import { HorizontalScrollRail } from './HorizontalScrollRail';
import { LUXURY_EASE, MaskedEditorialReveal, RevealSection } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

/* ============================================================================
 * 1. RECENTLY VIEWED PERFUMES RAIL (like Creed & Sephora)
 * ========================================================================== */

interface RecentlyViewedRailProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  skus: string[];
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume) => void;
}

export function RecentlyViewedRail({
  lang,
  theme,
  customAssets,
  skus,
  onOpenProduct,
  onQuickAddPerfume,
}: RecentlyViewedRailProps) {
  useStoreSizeAvailability();
  const items = skus
    .map((sku) => getPerfumeBySku(sku))
    .filter((p): p is Perfume => Boolean(p))
    .slice(0, 6);

  if (items.length === 0) return null;

  return (
    <section
      aria-label="Recently viewed perfumes"
      className="py-8 sm:py-10 border-b border-theme bg-theme-elevated"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-theme-gold shrink-0" />
            <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary">
              {lang === 'ar'
                ? 'عطور شاهدتها مؤخراً'
                : lang === 'fr'
                  ? 'Consultés récemment'
                  : 'Recently Viewed'}
            </h2>
          </div>
          <span className="text-[11px] text-theme-muted tabular-nums">
            {items.length}
          </span>
        </div>

        <HorizontalScrollRail
          variant="cards"
          fadeBg="page"
          scrollClassName="flex gap-3.5 overflow-x-auto no-scrollbar pb-1"
        >
          {items.map((perfume) => (
            <div
              key={perfume.sku}
              className="w-[170px] sm:w-[190px] shrink-0 rounded-2xl border border-theme hover:border-theme-strong bg-theme-card p-2.5 flex flex-col justify-between gap-2.5 transition-colors"
            >
              <button
                type="button"
                onClick={() => onOpenProduct(perfume.sku)}
                className="group text-center space-y-2 cursor-pointer"
              >
                <div className="relative arch-niche mh-arch-sheen aspect-[3/4] border-2 border-[#D4AF37]/45 group-hover:border-[#D4AF37] overflow-hidden transition-colors">
                  <PerfumeImage
                    perfume={perfume}
                    theme={theme}
                    customAssets={customAssets}
                    alt={perfume.imageAlt?.[lang] || perfume.name}
                    className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 arch-niche border border-[#D4AF37]/25"
                  />
                </div>
                <div className="font-serif-luxury text-sm font-bold text-theme-primary group-hover:text-theme-gold truncate">
                  {getPerfumeDisplayName(perfume, lang)}
                </div>
              </button>

              <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-theme tabular-nums">
                <span className="text-xs font-extrabold text-theme-gold">
                  {getPerfumeSizePrice(perfume, getDefaultAvailableSize(perfume))} MAD
                </span>
                <button
                  type="button"
                  onClick={() => onQuickAddPerfume(perfume)}
                  className="px-2.5 py-1 rounded-lg btn-gold text-[10px] font-extrabold cursor-pointer"
                >
                  {lang === 'ar'
                    ? '+ السلة'
                    : lang === 'fr'
                      ? '+ Panier'
                      : '+ Bag'}
                </button>
              </div>
            </div>
          ))}
        </HorizontalScrollRail>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. DISCOVERY SAMPLE SET BUILDER (5 × 10ml — MFK / Byredo Secret Weapon)
 * ========================================================================== */

interface DiscoverySampleBoxSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onAddDiscoveryBox: (skus: string[]) => void;
  onOrderDiscoveryBoxNow: (skus: string[]) => void;
  onNotifyIncomplete: () => void;
}

export function DiscoverySampleBoxSection({
  lang,
  theme,
  customAssets,
  onAddDiscoveryBox,
  onOrderDiscoveryBoxNow,
  onNotifyIncomplete,
}: DiscoverySampleBoxSectionProps) {
  const cfg = STORE_CONFIG.discoveryBox;
  const [selectedSkus, setSelectedSkus] = useState<string[]>(() => {
    const unique = Array.from(
      new Set([...BEST_SELLER_SKUS, ...PERFUMES.map((p) => p.sku)])
    );
    return unique.slice(0, cfg.count);
  });
  const [pickerSlotIdx, setPickerSlotIdx] = useState<number | null>(null);
  const [pickerFilter, setPickerFilter] = useState<CategoryId>('all');
  const [multiPickerOpen, setMultiPickerOpen] = useState(false);
  const [multiPickerDraft, setMultiPickerDraft] = useState<string[]>([]);
  const [activePreset, setActivePreset] = useState<
    'house' | 'men' | 'women' | 'mixed' | 'custom'
  >('house');

  const isComplete = selectedSkus.length === cfg.count;

  const filteredPickerPerfumes =
    pickerFilter === 'all'
      ? PERFUMES
      : PERFUMES.filter((p) => p.category === pickerFilter);

  const applyCuratedPreset = (preset: 'house' | 'men' | 'women' | 'mixed') => {
    setActivePreset(preset);
    if (preset === 'house') {
      const unique = Array.from(
        new Set([...BEST_SELLER_SKUS, ...PERFUMES.map((p) => p.sku)])
      );
      setSelectedSkus(unique.slice(0, cfg.count));
      return;
    }
    if (preset === 'men') {
      const men = PERFUMES.filter((p) => p.category === 'men').map((p) => p.sku);
      const unisex = PERFUMES.filter((p) => p.category === 'unisex').map((p) => p.sku);
      setSelectedSkus([...men, ...unisex].slice(0, cfg.count));
      return;
    }
    if (preset === 'women') {
      const women = PERFUMES.filter((p) => p.category === 'women').map((p) => p.sku);
      setSelectedSkus(women.slice(0, cfg.count));
      return;
    }
    // Balanced mix: 4 men + 4 women + 2 unisex
    const men = PERFUMES.filter((p) => p.category === 'men').slice(0, 4).map((p) => p.sku);
    const women = PERFUMES.filter((p) => p.category === 'women').slice(0, 4).map((p) => p.sku);
    const unisex = PERFUMES.filter((p) => p.category === 'unisex').slice(0, 2).map((p) => p.sku);
    setSelectedSkus([...men, ...women, ...unisex].slice(0, cfg.count));
  };

  const openCustomMultiPicker = () => {
    setMultiPickerDraft([...selectedSkus]);
    setPickerFilter('all');
    setMultiPickerOpen(true);
  };

  const toggleDraftSku = (sku: string) => {
    setMultiPickerDraft((prev) => {
      if (prev.includes(sku)) {
        return prev.filter((item) => item !== sku);
      }
      if (prev.length >= cfg.count) {
        return prev;
      }
      return [...prev, sku];
    });
  };

  const saveMultiPickerDraft = () => {
    if (multiPickerDraft.length !== cfg.count) return;
    setSelectedSkus(multiPickerDraft);
    setActivePreset('custom');
    setMultiPickerOpen(false);
  };

  const handleAssignSlot = (sku: string) => {
    if (pickerSlotIdx === null) return;
    setSelectedSkus((prev) => {
      const next = [...prev];
      next[pickerSlotIdx] = sku;
      return next;
    });
    setActivePreset('custom');
    setPickerSlotIdx(null);
  };

  const handleAutoPick = () => {
    const shuffled = [...PERFUMES].sort(() => 0.5 - Math.random());
    setSelectedSkus(shuffled.slice(0, cfg.count).map((p) => p.sku));
    setActivePreset('custom');
  };

  const summaryNames = selectedSkus
    .map((sku) => getPerfumeBySku(sku)?.name || sku)
    .join(' · ');

  const waDiscoveryUrl = buildWhatsAppUrl(
    STORE_CONFIG.whatsappPrimary,
    `السلام عليكم Maison Harmane / دار حرمن\nأرغب في طلب صندوق التجربة الملكي (${cfg.count} × ${cfg.vialSize}) بسعر ${cfg.price} درهم (التوصيل حسب المدينة: ${cfg.casablancaShippingFee} درهم للدار البيضاء / ${cfg.shippingFee} درهم لباقي المدن — الدفع عند الاستلام):\n${selectedSkus
      .map((sku, idx) => `${idx + 1}. ${getPerfumeBySku(sku)?.name || sku}`)
      .join('\n')}`
  );

  return (
    <section
      id="discoveryBoxSection"
      className="py-12 sm:py-16 border-b border-theme bg-theme-elevated scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-8 lg:p-10 shadow-luxury space-y-7">
          {/* Header Row */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
                <TicketPercent className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'جرّب قبل الحجم الكبير · Discovery Box'
                    : lang === 'fr'
                      ? 'Coffret Découverte · Essayez avant le 100ml'
                      : 'Discovery Set · Try Before You Commit'}
                </span>
              </div>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
                  {lang === 'ar'
                    ? `صندوق التجربة الملكي (${cfg.count} عطور × ${cfg.vialSize})`
                    : lang === 'fr'
                      ? `Coffret Découverte Royal (${cfg.count} × ${cfg.vialSize})`
                      : `Royal Discovery Sample Box (${cfg.count} × ${cfg.vialSize})`}
                </h2>
              </MaskedEditorialReveal>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? `متردد في اختيار عطرك؟ جرّب ${cfg.count} عطور Extrait مختلفة (${cfg.count} × ${cfg.vialSize}) في منزلك بسعر ${cfg.price} درهم فقط قبل اختيار الحجم الكبير.`
                  : lang === 'fr'
                    ? `Hésitez-vous entre plusieurs parfums ? Testez ${cfg.count} Extraits (${cfg.count} × ${cfg.vialSize}) chez vous pour ${cfg.price} MAD avant de choisir votre grand format.`
                    : `Unsure which signature suits you best? Sample ${cfg.count} Extraits (${cfg.count} × ${cfg.vialSize}) at home for ${cfg.price} MAD before choosing a full bottle.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="tabular-nums text-start lg:text-end">
                {cfg.regular > cfg.price && (
                  <div className="text-xs text-theme-muted line-through">
                    {cfg.regular} MAD
                  </div>
                )}
                <div className="text-2xl sm:text-3xl font-extrabold text-theme-gold">
                  {cfg.price} MAD
                </div>
                <div className="text-[11px] font-bold text-theme-secondary leading-snug">
                  {lang === 'ar'
                    ? `التوصيل: ${cfg.casablancaShippingFee} درهم للدار البيضاء / ${cfg.shippingFee} درهم لباقي المدن · الدفع عند الاستلام`
                    : lang === 'fr'
                      ? `Livraison : ${cfg.casablancaShippingFee} MAD Casablanca / ${cfg.shippingFee} MAD autres villes · Paiement à la livraison`
                      : `Shipping: ${cfg.casablancaShippingFee} MAD Casablanca / ${cfg.shippingFee} MAD other cities · Cash on Delivery`}
                </div>
              </div>
              <button
                type="button"
                onClick={handleAutoPick}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-xs font-bold text-theme-gold transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? 'اقتراح عشوائي'
                    : lang === 'fr'
                      ? 'Sélection auto'
                      : 'Surprise Me'}
                </span>
              </button>
            </div>
          </div>

          {/* Curated 1-Click Presets + Custom 10-Perfume Picker Bar */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 pt-1 pb-2.5 border-y border-theme/70">
            <HorizontalScrollRail
              variant="chips"
              fadeBg="card"
              wrapperClassName="min-w-0 max-w-full"
              scrollClassName="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 px-1"
            >
              {(
                [
                  {
                    id: 'house',
                    label: {
                      ar: 'تشكيلة الدار المختارة',
                      fr: 'Sélection de la Maison',
                      en: 'House Curated Mix',
                    },
                  },
                  {
                    id: 'men',
                    label: {
                      ar: 'تشكيلة رجالية (10)',
                      fr: '10 Parfums Homme',
                      en: '10 Men Scents',
                    },
                  },
                  {
                    id: 'women',
                    label: {
                      ar: 'تشكيلة نسائية (10)',
                      fr: '10 Parfums Femme',
                      en: '10 Women Scents',
                    },
                  },
                  {
                    id: 'mixed',
                    label: {
                      ar: 'تشكيلة متوازنة (رجال + نساء)',
                      fr: 'Mixte Équilibré',
                      en: 'Balanced Mix',
                    },
                  },
                ] as const
              ).map((preset) => {
                const isSelected = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyCuratedPreset(preset.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                        : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                    }`}
                  >
                    {preset.label[lang]}
                  </button>
                );
              })}
            </HorizontalScrollRail>

            <button
              type="button"
              onClick={openCustomMultiPicker}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4AF37]/60 bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-xs font-extrabold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar'
                  ? `اختر الـ ${cfg.count} عطور بنفسك`
                  : lang === 'fr'
                    ? `Choisir mes ${cfg.count} parfums`
                    : `Pick Your Own ${cfg.count} Scents`}
              </span>
            </button>
          </div>

          {/* 10 Interactive Full-Bleed Moroccan Arch Sample Slots (Horizontal Rail on Mobile/Tablet, 5-Col Grid on Desktop) */}
          <div className="space-y-2">
            <div className="flex lg:hidden items-center justify-between text-[11px] font-semibold text-theme-muted">
              <span>
                {lang === 'ar'
                  ? `اسحب أفقياً لتصفّح وتغيير العينات (${cfg.count} عطور)`
                  : lang === 'fr'
                    ? `Glissez horizontalement pour voir les ${cfg.count} échantillons`
                    : `Swipe horizontally to browse all ${cfg.count} samples`}
              </span>
              <span className="text-theme-gold font-bold tabular-nums">
                {cfg.count} × {cfg.vialSize}
              </span>
            </div>

            <HorizontalScrollRail
              variant="cards"
              fadeBg="card"
              wrapperClassName="-mx-2 lg:mx-0"
              scrollClassName="flex lg:grid lg:grid-cols-5 gap-3 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory px-2 lg:px-0 py-1 lg:py-0"
            >
              {Array.from({ length: cfg.count }).map((_, idx) => {
                const sku = selectedSkus[idx];
                const perfume = sku ? getPerfumeBySku(sku) : undefined;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPickerSlotIdx(idx)}
                    className="group relative w-[132px] sm:w-[148px] lg:w-auto shrink-0 snap-start arch-niche mh-arch-sheen border-2 border-[#D4AF37]/50 hover:border-[#D4AF37] aspect-[3/4] overflow-hidden text-center flex flex-col justify-between transition-all hover:-translate-y-1 shadow-md cursor-pointer"
                  >
                  <LuxuryStudioStage shelfHeightClass="h-[30%]" />
                  {perfume ? (
                    <div className="absolute inset-0 z-[2]">
                      <PerfumeImage
                        perfume={perfume}
                        theme={theme}
                        customAssets={customAssets}
                        alt={perfume.imageAlt?.[lang] || perfume.name}
                        noBackdrop
                        padWhenNoBackdrop
                        bottlePaddingClass="px-[14%] pt-[18%] pb-[27%]"
                        shadowClassName="bottom-[25%] w-[52%] h-[6%]"
                        className="w-full h-full object-contain object-bottom group-hover:scale-106 transition-transform duration-500"
                      />
                    </div>
                  ) : (
                    <div className="absolute inset-0 z-[2] flex items-center justify-center">
                      <Plus className="w-6 h-6 text-theme-gold" />
                    </div>
                  )}

                  {/* Inner Gold Arch Hairline */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 arch-niche border border-[#F3D77D]/30 z-10"
                  />
                  {/* Top & Bottom Velvet Scrims */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-transparent via-40% to-black/95 z-10"
                  />

                  <span className="relative z-20 pt-3 px-2 text-[10px] font-bold text-[#F3D77D] tabular-nums drop-shadow">
                    {lang === 'ar' ? `عينة ${idx + 1}` : `Sample ${idx + 1}`} ·{' '}
                    {cfg.vialSize}
                  </span>

                  <div className="relative z-20 w-full px-2 pb-2.5 space-y-0.5">
                    <div className="font-serif-luxury text-xs sm:text-sm font-bold text-white group-hover:text-[#F3D77D] truncate drop-shadow">
                      {perfume
                        ? getPerfumeDisplayName(perfume, lang)
                        : lang === 'ar'
                          ? 'اختر عطراً'
                          : 'Choose'}
                    </div>
                    <div className="text-[10px] text-[#E8DCC8]/85">
                      {lang === 'ar' ? 'اضغط للتغيير' : lang === 'fr' ? 'Changer' : 'Tap to swap'}
                    </div>
                  </div>
                  </button>
                );
              })}
            </HorizontalScrollRail>
          </div>

          {/* Voucher Highlight + Equal-Width Action Buttons */}
          <div className="pt-2 border-t border-theme flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 text-xs text-theme-secondary">
              <div className="font-bold text-theme-primary">
                {lang === 'ar'
                  ? `السعر ${cfg.price} درهم · يُحسب التوصيل عند اختيار المدينة (${cfg.casablancaShippingFee} درهم الدار البيضاء / ${cfg.shippingFee} درهم باقي المدن)`
                  : lang === 'fr'
                    ? `Prix ${cfg.price} MAD · Livraison calculée selon votre ville (${cfg.casablancaShippingFee} MAD Casablanca / ${cfg.shippingFee} MAD autres villes)`
                    : `Price ${cfg.price} MAD · Shipping calculated by city (${cfg.casablancaShippingFee} MAD Casablanca / ${cfg.shippingFee} MAD other cities)`}
              </div>
              <div className="text-[11px] text-theme-muted line-clamp-1">
                {summaryNames}
              </div>
            </div>

            <div className="w-full lg:w-[440px] shrink-0 space-y-2">
              <button
                type="button"
                onClick={() => {
                  if (!isComplete) onNotifyIncomplete();
                  else onOrderDiscoveryBoxNow(selectedSkus);
                }}
                className="w-full py-3.5 px-5 rounded-2xl btn-gold font-extrabold text-xs sm:text-sm shadow-lg cursor-pointer leading-snug"
              >
                {lang === 'ar'
                  ? `تأكيد طلب صندوق التجربة الملكي (${cfg.price} درهم) — الدفع عند الاستلام`
                  : lang === 'fr'
                    ? `Confirmer le Coffret Découverte Royal (${cfg.price} MAD) — Paiement à la livraison`
                    : `Order Royal Discovery Box (${cfg.price} MAD) — Cash on Delivery`}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isComplete) onNotifyIncomplete();
                    else onAddDiscoveryBox(selectedSkus);
                  }}
                  className="h-11 px-3 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <span className="truncate">
                    {lang === 'ar' ? 'أضف إلى السلة' : lang === 'fr' ? 'Ajouter au panier' : 'Add to Bag'}
                  </span>
                </button>
                <a
                  href={waDiscoveryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppClick('discovery')}
                  className="h-11 px-3 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {lang === 'ar' ? 'طلب عبر الواتساب' : 'WhatsApp'}
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Discovery Slot Picker Modal */}
      <AnimatePresence>
        {pickerSlotIdx !== null && (
          <motion.div
            key="discovery-picker-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPickerSlotIdx(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          >
            <motion.div
              key="discovery-picker-modal"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[85vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-4 sm:p-5 border-b border-theme flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-gold">
                    {lang === 'ar'
                      ? `اختر العينة رقم ${pickerSlotIdx + 1}`
                      : `Choose Sample #${pickerSlotIdx + 1}`}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {(['all', 'men', 'women', 'unisex'] as CategoryId[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPickerFilter(cat)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          pickerFilter === cat
                            ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                            : 'border-theme bg-theme-card text-theme-secondary'
                        }`}
                      >
                        {cat === 'all'
                          ? lang === 'ar'
                            ? 'الكل'
                            : 'All'
                          : cat === 'men'
                            ? lang === 'ar'
                              ? 'رجال'
                              : 'Men'
                            : cat === 'women'
                              ? lang === 'ar'
                                ? 'نساء'
                                : 'Women'
                              : lang === 'ar'
                                ? 'للجنسين'
                                : 'Unisex'}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerSlotIdx(null)}
                  aria-label="Close"
                  className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {filteredPickerPerfumes.map((p) => {
                  const isSelectedHere = selectedSkus[pickerSlotIdx] === p.sku;
                  return (
                    <button
                      key={p.sku}
                      type="button"
                      onClick={() => handleAssignSlot(p.sku)}
                      className={`p-2.5 rounded-2xl border text-start flex items-center gap-2.5 transition-colors cursor-pointer ${
                        isSelectedHere
                          ? 'border-[#D4AF37] bg-theme-badge'
                          : 'border-theme bg-theme-card hover:border-theme-strong'
                      }`}
                    >
                      <div className="w-10 h-13 shrink-0 arch-niche overflow-hidden border border-[#D4AF37]/45 relative">
                        <PerfumeImage
                          perfume={p}
                          theme={theme}
                          customAssets={customAssets}
                          alt={p.imageAlt?.[lang] || p.name}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-theme-primary truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] font-mono text-theme-muted" dir="ltr">
                          {getDisplaySku(p)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Full 10-Perfume Custom Multi-Select Modal */}
      <AnimatePresence>
        {multiPickerOpen && (
          <motion.div
            key="discovery-multipicker-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMultiPickerOpen(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          >
            <motion.div
              key="discovery-multipicker-modal"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[88vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-4 sm:p-5 border-b border-theme flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-gold">
                      {lang === 'ar'
                        ? `خصّص صندوق التجربة الملكي (${multiPickerDraft.length} / ${cfg.count})`
                        : lang === 'fr'
                          ? `Composez vos ${cfg.count} échantillons (${multiPickerDraft.length} / ${cfg.count})`
                          : `Pick Your ${cfg.count} Discovery Scents (${multiPickerDraft.length} / ${cfg.count})`}
                    </h3>
                    {multiPickerDraft.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setMultiPickerDraft([])}
                        className="text-[11px] font-bold text-theme-muted hover:text-red-400 underline cursor-pointer"
                      >
                        {lang === 'ar'
                          ? 'مسح الاختيار'
                          : lang === 'fr'
                            ? 'Tout effacer'
                            : 'Clear all'}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'men', 'women', 'unisex'] as CategoryId[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPickerFilter(cat)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          pickerFilter === cat
                            ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                            : 'border-theme bg-theme-card text-theme-secondary'
                        }`}
                      >
                        {cat === 'all'
                          ? lang === 'ar'
                            ? 'الكل'
                            : 'All'
                          : cat === 'men'
                            ? lang === 'ar'
                              ? 'رجال'
                              : 'Men'
                            : cat === 'women'
                              ? lang === 'ar'
                                ? 'نساء'
                                : 'Women'
                              : lang === 'ar'
                                ? 'للجنسين'
                                : 'Unisex'}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMultiPickerOpen(false)}
                  aria-label="Close"
                  className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {filteredPickerPerfumes.map((p) => {
                  const selIdx = multiPickerDraft.indexOf(p.sku);
                  const isPicked = selIdx !== -1;
                  const disabled = !isPicked && multiPickerDraft.length >= cfg.count;
                  return (
                    <button
                      key={p.sku}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleDraftSku(p.sku)}
                      className={`relative p-2.5 rounded-2xl border text-start flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        isPicked
                          ? 'border-[#D4AF37] bg-theme-badge ring-1 ring-[#D4AF37]/50'
                          : 'border-theme bg-theme-card hover:border-theme-strong'
                      }`}
                    >
                      <div className="w-10 h-13 shrink-0 arch-niche overflow-hidden border border-[#D4AF37]/45 relative">
                        <PerfumeImage
                          perfume={p}
                          theme={theme}
                          customAssets={customAssets}
                          alt={p.imageAlt?.[lang] || p.name}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-theme-primary truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] font-mono text-theme-muted" dir="ltr">
                          {getDisplaySku(p)}
                        </div>
                      </div>
                      {isPicked && (
                        <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#050505] text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                          {selIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="p-4 border-t border-theme bg-theme-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs font-bold text-theme-secondary tabular-nums">
                  {multiPickerDraft.length === cfg.count
                    ? lang === 'ar'
                      ? `ممتاز! اخترت ${cfg.count} عطور جاهزة للحفظ ✓`
                      : lang === 'fr'
                        ? `Parfait ! Vos ${cfg.count} parfums sont prêts ✓`
                        : `Ready! All ${cfg.count} scents selected ✓`
                    : lang === 'ar'
                      ? `يتبقى اختيار ${cfg.count - multiPickerDraft.length} عطور لإكمال الصندوق`
                      : lang === 'fr'
                        ? `Sélectionnez encore ${cfg.count - multiPickerDraft.length} parfum(s)`
                        : `Select ${cfg.count - multiPickerDraft.length} more scent(s)`}
                </div>
                <button
                  type="button"
                  disabled={multiPickerDraft.length !== cfg.count}
                  onClick={saveMultiPickerDraft}
                  className="px-6 py-2.5 rounded-xl btn-gold font-extrabold text-xs sm:text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {lang === 'ar'
                    ? 'حفظ تشكيلتي المخصصة'
                    : lang === 'fr'
                      ? 'Valider ma sélection'
                      : 'Save My 10 Scents'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ============================================================================
 * 3. BESPOKE GIFT & LIVE GOLD MONOGRAM STUDIO (Jo Malone / Dior Style)
 * ========================================================================== */

interface BespokeGiftAtelierSectionProps {
  lang: Language;
  giftNote: string;
  onSaveGiftNote: (formattedNote: string) => void;
}

type RibbonColor = 'gold' | 'obsidian' | 'ivory';

export function BespokeGiftAtelierSection({
  lang,
  giftNote,
  onSaveGiftNote,
}: BespokeGiftAtelierSectionProps) {
  const [recipientName, setRecipientName] = useState('');
  const [engravedInitials, setEngravedInitials] = useState('M · H');
  const [message, setMessage] = useState(giftNote);
  const [ribbon, setRibbon] = useState<RibbonColor>('gold');
  const [savedFlag, setSavedFlag] = useState(false);

  const ribbonMeta: Record<
    RibbonColor,
    { label: Record<Language, string>; barClass: string; swatchClass: string }
  > = {
    gold: {
      label: { ar: 'شريط ذهبي ملكي', fr: 'Ruban Or Royal', en: 'Royal Gold Ribbon' },
      barClass: 'bg-gradient-to-r from-[#9F7819] via-[#F2D67B] to-[#B88B22]',
      swatchClass: 'bg-[#D4AF37]',
    },
    obsidian: {
      label: { ar: 'شريط أسود مخملي', fr: 'Ruban Velours Noir', en: 'Obsidian Velvet' },
      barClass: 'bg-gradient-to-r from-[#111] via-[#3A352A] to-[#111]',
      swatchClass: 'bg-[#171717]',
    },
    ivory: {
      label: { ar: 'شريط عاجي كريمي', fr: 'Ruban Ivoire', en: 'Warm Ivory Silk' },
      barClass: 'bg-gradient-to-r from-[#DDD0B6] via-[#FAF5EA] to-[#D4C3A3]',
      swatchClass: 'bg-[#F3E9D6]',
    },
  };

  const handleSavePersonalization = () => {
    const parts = [
      recipientName.trim() ? `إهداء إلى: ${recipientName.trim()}` : null,
      engravedInitials.trim() ? `نقش البطاقة: ${engravedInitials.trim()}` : null,
      `الشريط: ${ribbonMeta[ribbon].label.ar}`,
      message.trim() ? `الرسالة: ${message.trim()}` : null,
    ].filter(Boolean);
    onSaveGiftNote(parts.join(' | '));
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2600);
  };

  return (
    <section
      id="giftAtelierSection"
      className="py-12 sm:py-16 border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-8 lg:p-10 shadow-luxury grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Controls */}
          <div className="lg:col-span-6 space-y-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
                <Gift className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'خدمة الإهداء الملكي المجانية'
                    : lang === 'fr'
                      ? 'Atelier Cadeau & Gravure Carte Offert'
                      : 'Complimentary Bespoke Gift Studio'}
                </span>
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary [text-wrap:balance]">
                {lang === 'ar'
                  ? 'خصّص بطاقة الإهداء وشاهدها بالذهبي مباشرة'
                  : lang === 'fr'
                    ? 'Personnalisez votre Carte Cadeau Or en Direct'
                    : 'Personalize Your Gold-Foil Gift Card Live'}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? 'اكتب اسم المُهدى إليه، الأحرف الذهبية، واختر لون الشريط لتُرفق تلقائياً مع طلبك مجاناً.'
                  : lang === 'fr'
                    ? 'Saisissez le prénom, les initiales dorées et la couleur du ruban : tout est inclus gratuitement avec votre commande.'
                    : 'Enter the recipient name, monogram initials, and ribbon finish — saved automatically to your order at zero extra cost.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-theme-secondary mb-1">
                  {lang === 'ar'
                    ? 'اسم الشخص المُهدى إليه'
                    : lang === 'fr'
                      ? 'Prénom du destinataire'
                      : 'Recipient Name'}
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder={lang === 'ar' ? 'مثال: سلمى / أمين' : 'e.g. Salma / Amine'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-theme-secondary mb-1">
                  {lang === 'ar'
                    ? 'أحرف النقش الذهبي (Monogram)'
                    : lang === 'fr'
                      ? 'Initiales Dorées (Monogramme)'
                      : 'Gold Monogram Initials'}
                </label>
                <input
                  type="text"
                  maxLength={10}
                  dir="ltr"
                  value={engravedInitials}
                  onChange={(e) => setEngravedInitials(e.target.value.toUpperCase())}
                  placeholder="S · A"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-gold font-serif-luxury font-bold tracking-widest text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-theme-secondary mb-1">
                {lang === 'ar'
                  ? 'رسالة الإهداء الخاصة بك'
                  : lang === 'fr'
                    ? 'Votre message personnalisé'
                    : 'Your Personal Message'}
              </label>
              <textarea
                rows={2}
                maxLength={140}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'كل عام وأنت بألف خير، اخترت لك هذا العطر الملكي...'
                    : lang === 'fr'
                      ? 'Une fragrance d’exception pour une personne unique...'
                      : 'A signature Extrait de Parfum chosen especially for you...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37] resize-none"
              />
            </div>

            {/* Ribbon Selector */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-theme-secondary">
                {lang === 'ar'
                  ? 'لون شريط التغليف الملكي:'
                  : lang === 'fr'
                    ? 'Couleur du ruban :'
                    : 'Gift Ribbon Finish:'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['gold', 'obsidian', 'ivory'] as RibbonColor[]).map((col) => {
                  const active = ribbon === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setRibbon(col)}
                      className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                      }`}
                    >
                      <span
                        className={`w-3 h-3 rounded-full border border-[#D4AF37]/60 shrink-0 ${ribbonMeta[col].swatchClass}`}
                      />
                      <span className="truncate">{ribbonMeta[col].label[lang]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSavePersonalization}
              className="w-full btn-gold py-3 rounded-2xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              {savedFlag ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'تم حفظ تخصيص الهدية لطلبك مجاناً ✓'
                      : lang === 'fr'
                        ? 'Personnalisation enregistrée gratuitement ✓'
                        : 'Gift Personalization Saved Free ✓'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'حفظ بطاقة الإهداء مجاناً مع طلبي'
                      : lang === 'fr'
                        ? 'Enregistrer gratuitement pour ma commande'
                        : 'Save Complimentary Gift Card to My Order'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* LIVE GOLD FOIL EMBOSSED CARD PREVIEW */}
          <div className="lg:col-span-6 flex items-center justify-center">
            <div className="relative w-full max-w-md rounded-3xl border border-[#D4AF37]/60 bg-gradient-to-br from-[#16120B] via-[#0B0907] to-[#1A1409] p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.55)] overflow-hidden text-center">
              {/* Top Luxury Ribbon Band */}
              <div
                aria-hidden="true"
                className={`absolute top-0 inset-x-0 h-2.5 ${ribbonMeta[ribbon].barClass}`}
              />
              {/* Inner Gold Double Hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-2xl border border-[#D4AF37]/30"
              />

              <div className="relative z-10 space-y-4 py-2">
                <div className="text-[10px] tracking-[0.26em] uppercase font-bold text-[#D4AF37]/80">
                  MAISON HARMANE · MOROCCO
                </div>

                {/* Engraved Monogram Crest */}
                <div className="w-16 h-18 mx-auto arch-niche border border-[#D4AF37]/70 bg-[#D4AF37]/10 flex items-center justify-center px-2">
                  <span
                    dir="ltr"
                    className="font-serif-luxury text-lg font-bold tracking-widest text-[#F5DC84] truncate"
                  >
                    {engravedInitials.trim() || 'M · H'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#B9AC96]">
                    {lang === 'ar'
                      ? 'إهداء خاص إلى'
                      : lang === 'fr'
                        ? 'Offert spécialement à'
                        : 'Specially Crafted For'}
                  </div>
                  <div className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#F5DC84] min-h-[1.3em] [text-wrap:balance]">
                    {recipientName.trim() ||
                      (lang === 'ar' ? 'اسمك أو اسم من تحب' : 'Your Loved One')}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#E5DAC8] italic leading-relaxed max-w-xs mx-auto min-h-[2.8em]">
                  “
                  {message.trim() ||
                    (lang === 'ar'
                      ? 'عطر فاخر يليق بحضورك الاستثنائي — من دار حرمن.'
                      : lang === 'fr'
                        ? 'Un Extrait de Parfum d’exception pour un moment inoubliable.'
                        : 'A rare Extrait de Parfum for someone truly unforgettable.')}
                  ”
                </p>

                <div className="pt-3 border-t border-[#D4AF37]/25 flex items-center justify-center gap-2 text-[10px] text-[#C8B99D]">
                  <span>Extrait de Parfum</span>
                  <span>·</span>
                  <span>{ribbonMeta[ribbon].label[lang]}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. THE HARMANE JOURNAL (Byredo / Diptyque Editorial Fragrance Essays)
 * ========================================================================== */

interface JournalArticle {
  id: string;
  readTime: Record<Language, string>;
  category: Record<Language, string>;
  title: Record<Language, string>;
  excerpt: Record<Language, string>;
  paragraphs: Record<Language, string[]>;
  tipHighlight: Record<Language, string>;
}

const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    id: 'pulse-points',
    readTime: { ar: 'دقيقتان قراءة', fr: '2 min de lecture', en: '2 min read' },
    category: { ar: 'فن الثبات', fr: 'Art de la Tenue', en: 'Longevity Craft' },
    title: {
      ar: 'الطريقة الصحيحة لرش عطور Extrait de Parfum (5 إلى 6 رشات) لثبات وفوحان قوي',
      fr: 'Comment bien vaporiser (5 à 6 sprays) pour une longue tenue',
      en: 'How to Apply 5–6 Sprays for Strong, Long-Lasting Projection',
    },
    excerpt: {
      ar: 'لماذا يثبت العطر عند البعض طوال اليوم؟ السر في عدد الرشات الكافي (5 إلى 6 رشات) وتوزيعها الذكي على نقاط النبض والملابس.',
      fr: 'Découvrez la répartition idéale de 5 à 6 pulvérisations entre peau et vêtements pour maximiser votre sillage.',
      en: 'Learn the ideal 5–6 spray placement across pulse points and clothing to maximize longevity.',
    },
    paragraphs: {
      ar: [
        'للحصول على أفضل ثبات وفوحان من عطور Extrait de Parfum عالية التركيز، لا تكتفِ برشة واحدة خفيفة؛ بل يُنصح بتوزيع 5 إلى 6 رشات متوازنة حتى تبني هالة عطرية واضحة تدوم معك ساعات طويلة.',
        'وزّع 3 إلى 4 رشات على نقاط النبض الدافئة (جانبي العنق، خلف الأذنين، وداخل المعصمين دون فركهما حتى لا تتكسر النوتات الافتتاحية)، وأضف رشتين من مسافة 20 سم على ياقة الملابس أو الصدر لأن الأقمشة تحفظ العطر لفترة أطول.',
        'ترطيب البشرة بكريم غير معطّر قبل الرش يساعد الزيوت العطرية على الالتصاق بالبشرة ويزيد من مدة الثبات بشكل ملحوظ خصوصاً في الأجواء الدافئة.',
      ],
      fr: [
        'Pour profiter d’un sillage puissant et durable avec nos Extraits de Parfum haute concentration, privilégiez 5 à 6 pulvérisations bien réparties plutôt qu’un seul spray léger.',
        'Appliquez 3 à 4 sprays sur les points de pulsation chauds (côtés du cou, derrière les oreilles, poignets sans jamais frotter) puis 2 sprays à 20 cm sur le col ou les vêtements qui retiennent le parfum plus longtemps.',
        'Hydrater la peau avec une crème neutre avant la vaporisation aide également à fixer les essences plus durablement.',
      ],
      en: [
        'To get strong projection and all-day wear from high-concentration Extrait de Parfum creations, apply 5 to 6 well-placed sprays rather than a single light mist.',
        'Place 3–4 sprays on warm pulse points (sides of the neck, behind the ears, and inner wrists without rubbing) plus 2 sprays from 20cm onto your collar or clothes, which hold fragrance longer.',
        'Applying an unscented moisturizer beforehand helps perfume oils bind to skin for noticeably longer wear.',
      ],
    },
    tipHighlight: {
      ar: 'نصيحة العطّار: 5 إلى 6 رشات موزّعة بين نقاط النبض والملابس تمنح عطرك ثباتاً وفوحاناً قوياً طوال اليوم.',
      fr: 'Conseil du parfumeur : 5 à 6 pulvérisations réparties peau + vêtements assurent une excellente tenue.',
      en: 'Perfumer Tip: 5–6 sprays balanced across pulse points and clothes give strong, long-lasting wear.',
    },
  },
  {
    id: 'layering-art',
    readTime: { ar: '3 دقائق قراءة', fr: '3 min de lecture', en: '3 min read' },
    category: { ar: 'التوقيع الشخصي', fr: 'Art du Layering', en: 'Signature Layering' },
    title: {
      ar: 'فن تمزيج العطور (Layering): كيف تصنع رائحة لا يملكها غيرك؟',
      fr: 'L’art du Layering : créez votre propre signature olfactive',
      en: 'The Art of Fragrance Layering: Craft a Scent Uniquely Yours',
    },
    excerpt: {
      ar: 'اكتشف القاعدة التي تعتمدها دور النيش العالمية لمزج عطر عودي دافئ مع لمسة حمضية أو فانيلا حريرية.',
      fr: 'La méthode des maisons de niche pour associer un boisé intense avec une touche fraîche ou vanillée.',
      en: 'The niche perfumery method for pairing deep oud and amber with crisp citrus or vanilla.',
    },
    paragraphs: {
      ar: [
        'التمزيج (Layering) يعني رش عطرين متكاملين فوق بعضهما لخلق هالة عطرية فريدة تجعل الجميع يسألك عن اسم عطرك.',
        'القاعدة بسيطة: ابدأ دائماً بالعطر الأثقل قاعدةً (مثل العود أو العنبر أو الأخشاب) كطبقة أولى، وانتظر 30 ثانية ثم أضف رشة من العطر الأخف (مثل الفانيلا أو البرغموت أو المسك).',
        'ستجد داخل صفحة كل عطر في دار حرمن اقتراحنا المدروس لأفضل عطر يليق بتمزيجه معه بضغطة واحدة.',
      ],
      fr: [
        'Le layering consiste à superposer deux créations complémentaires pour obtenir un sillage exclusif qui suscite les compliments.',
        'La règle d’or : vaporisez d’abord la fragrance la plus riche (oud, ambre ou cuir), patientez 30 secondes puis ajoutez la note la plus lumineuse (vanille ou agrumes).',
        'Sur chaque fiche produit Maison Harmane, découvrez notre recommandation de Duo Layering dédiée.',
      ],
      en: [
        'Layering combines two complementary fragrances to create a personal signature no one else in the room is wearing.',
        'Always apply the heavier base scent first (oud, amber, or woods), wait 30 seconds, then mist the brighter top accent (vanilla, musk, or citrus).',
        'Every Maison Harmane product page automatically recommends its ideal Royal Layering Duo.',
      ],
    },
    tipHighlight: {
      ar: 'ثنائي محبوب في المغرب: عطر عودي شرقي + لمسة فانيلا أو زعفران عنبري للسهرات والأعراس.',
      fr: 'Duo favori au Maroc : Oud oriental + Vanille ou Safran ambré pour les soirées.',
      en: 'Moroccan Favorite Duo: Oriental Oud layered with golden Saffron or Madagascar Vanilla.',
    },
  },
  {
    id: 'storage-secrets',
    readTime: { ar: 'دقيقتان قراءة', fr: '2 min de lecture', en: '2 min read' },
    category: { ar: 'العناية بالعطر', fr: 'Conservation', en: 'Fragrance Care' },
    title: {
      ar: 'كيف تحفظ عطرك من الحرارة والضوء ليبقى بنفس القوة لسنوات؟',
      fr: 'Comment préserver la puissance de vos parfums pendant des années ?',
      en: 'How to Store Your Extrait So Every Drop Stays Potent',
    },
    excerpt: {
      ar: 'أخطاء شائعة مثل ترك العطر في السيارة أو الحمّام تُضعف الزيوت العطرية — إليك الطريقة الصحيحة.',
      fr: 'Les erreurs fréquentes (salle de bain, voiture) qui altèrent les essences nobles — et comment les éviter.',
      en: 'Common mistakes like bathroom steam or sunlit shelves degrade perfume oils — here is the right way.',
    },
    paragraphs: {
      ar: [
        'الزيوت العطرية الطبيعية حسّاسة لثلاثة عوامل: أشعة الشمس المباشرة، الحرارة المرتفعة، والرطوبة المستمرة.',
        'تجنّب وضع قارورتك في الحمّام أو داخل السيارة في الصيف، واحتفظ بها داخل خزانة الملابس أو في علبتها الأصلية في مكان معتدل ومظلم.',
        'وللتنقل اليومي في الحقيبة أو السيارة، يُفضّل دائماً حمل قارورة 30ml (50 MAD) وترك قارورة 100ml محفوظة في المنزل.',
      ],
      fr: [
        'Les essences nobles craignent trois éléments : les rayons UV directs, les variations thermiques et l’humidité.',
        'Évitez la salle de bain ou la boîte à gants en été ; rangez vos flacons dans un tiroir ou leur écrin d’origine à l’abri de la lumière.',
        'Pour vos déplacements quotidiens, emportez un format 30ml (50 MAD) et gardez votre 100ml bien protégé chez vous.',
      ],
      en: [
        'Fine perfume oils are sensitive to direct UV light, sudden heat swings, and humidity.',
        'Avoid storing bottles in a steamy bathroom or sunny car; keep them in a cool drawer or their original Maison Harmane box.',
        'For daily travel, carry a pocket-friendly 30ml bottle (50 MAD) and keep your 100ml preserved at home.',
      ],
    },
    tipHighlight: {
      ar: 'نصيحة ذكية: اطلب 100ml للبيت و30ml للجيب لتستمتع بثبات نقي دائماً.',
      fr: 'Astuce : gardez le 100ml à la maison et le 30ml dans votre sac.',
      en: 'Smart Habit: Keep your 100ml at home and carry a 30ml for on-the-go refresh.',
    },
  },
];

interface HarmaneJournalSectionProps {
  lang: Language;
  onScrollToPacks: () => void;
}

export function HarmaneJournalSection({
  lang,
  onScrollToPacks,
}: HarmaneJournalSectionProps) {
  const [activeArticle, setActiveArticle] = useState<JournalArticle | null>(null);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <>
      <section
        id="journalSection"
        className="py-12 sm:py-16 border-b border-theme bg-theme-elevated scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <RevealSection className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                {lang === 'ar'
                  ? 'مجلة دار حرمن · The Harmane Journal'
                  : lang === 'fr'
                    ? 'Le Journal Maison Harmane'
                    : 'The Harmane Journal'}
              </span>
              <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary mt-1 [text-wrap:balance]">
                {lang === 'ar'
                  ? 'أسرار العطّارين لثبات وفوحان لا يُنسى'
                  : lang === 'fr'
                    ? 'Secrets de Parfumeurs & Art du Sillage'
                    : 'Perfumer Notes & Fragrance Rituals'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-theme-muted max-w-md">
              {lang === 'ar'
                ? 'أدلة قصيرة ومختصرة تساعدك على الاستفادة القصوى من كل قطرة Extrait de Parfum.'
                : lang === 'fr'
                  ? 'Des guides courts pour sublimer chaque goutte de votre Extrait de Parfum.'
                  : 'Concise guides to help you get the most out of every drop of Extrait de Parfum.'}
            </p>
          </RevealSection>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {JOURNAL_ARTICLES.map((art, idx) => (
              <motion.button
                key={art.id}
                type="button"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.07, ease: LUXURY_EASE }}
                onClick={() => setActiveArticle(art)}
                className="group text-start rounded-3xl border border-theme hover:border-[#D4AF37] bg-theme-card p-6 flex flex-col justify-between gap-5 transition-all hover:-translate-y-1 hover:shadow-luxury cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[11px] text-theme-muted">
                    <span className="font-bold text-theme-gold">
                      0{idx + 1}. {art.category[lang]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {art.readTime[lang]}
                    </span>
                  </div>
                  <h3 className="font-serif-luxury text-xl font-bold text-theme-primary group-hover:text-theme-gold transition-colors leading-snug">
                    {art.title[lang]}
                  </h3>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {art.excerpt[lang]}
                  </p>
                </div>

                <div className="pt-3 border-t border-theme flex items-center justify-between text-xs font-bold text-theme-gold">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar'
                        ? 'اقرأ المقال'
                        : lang === 'fr'
                          ? 'Lire l’article'
                          : 'Read Guide'}
                    </span>
                  </span>
                  <ArrowIcon className="w-4 h-4" />
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Journal Reader Modal */}
      <AnimatePresence>
        {activeArticle && (
          <motion.div
            key="journal-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveArticle(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.article
              key={activeArticle.id}
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.25, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl max-h-[86vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-5 sm:p-6 border-b border-theme flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-theme-gold">
                    {activeArticle.category[lang]} · {activeArticle.readTime[lang]}
                  </div>
                  <h3 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary leading-snug">
                    {activeArticle.title[lang]}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  aria-label="Close article"
                  className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-sm text-theme-secondary leading-relaxed">
                {activeArticle.paragraphs[lang].map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
                <div className="rounded-2xl border border-[#D4AF37]/45 bg-theme-badge p-4 text-xs sm:text-sm font-bold text-theme-gold">
                  {activeArticle.tipHighlight[lang]}
                </div>
              </div>

              <div className="p-4 sm:p-5 border-t border-theme bg-theme-card flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-4 py-2.5 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-primary cursor-pointer"
                >
                  {lang === 'ar' ? 'إغلاق' : lang === 'fr' ? 'Fermer' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveArticle(null);
                    onScrollToPacks();
                  }}
                  className="btn-gold px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  {lang === 'ar'
                    ? 'صمّم باقتك الآن'
                    : lang === 'fr'
                      ? 'Composer mon Pack'
                      : 'Build Your Pack'}
                </button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
