import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Heart,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Sun,
  Moon,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  STORE_CONFIG,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeDisplayName,
  getPerfumeProfile,
  getPerfumeSizePrice,
} from '../data/products';
import { translate } from '../data/translations';
import type {
  BottleColor,
  BottleSize,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import { buildWhatsAppUrl } from '../utils/assetDb';
import { playSizeSwitchTone, triggerHaptic } from '../utils/luxurySound';
import {
  getAvailableSizesForPerfume,
  getDefaultAvailableSize,
  isBottleSizeAvailable,
  resolveAvailableSize,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { PerfumeImage } from './BrandVisuals';
import { LUXURY_EASE } from './LuxuryMotion';

interface QuickViewAndWishlistModalsProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  quickViewPerfume: Perfume | null;
  isWishlistOpen: boolean;
  wishlistSkus: string[];
  onCloseQuickView: () => void;
  onCloseWishlist: () => void;
  onToggleWishlist: (sku: string) => void;
  onOpenProduct: (sku: string) => void;
  onAddToCart: (
    perfume: Perfume,
    size: BottleSize,
    bottleColor?: BottleColor,
    qty?: number
  ) => void;
}

export function QuickViewAndWishlistModals({
  lang,
  theme,
  customAssets,
  quickViewPerfume,
  isWishlistOpen,
  wishlistSkus,
  onCloseQuickView,
  onCloseWishlist,
  onToggleWishlist,
  onOpenProduct,
  onAddToCart,
}: QuickViewAndWishlistModalsProps) {
  const storeSizes = useStoreSizeAvailability();
  const [size, setSize] = useState<BottleSize>(() => getDefaultAvailableSize(quickViewPerfume));
  const [bottleColor, setBottleColor] = useState<BottleColor>('black');
  const qvTouchRef = useRef<{ x: number; y: number } | null>(null);
  const wlTouchRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (quickViewPerfume) {
      setSize(getDefaultAvailableSize(quickViewPerfume));
      setBottleColor(quickViewPerfume.defaultBottle);
    }
  }, [quickViewPerfume, storeSizes]);

  const wishlistPerfumes = wishlistSkus
    .map((sku) => getPerfumeBySku(sku))
    .filter((p): p is Perfume => Boolean(p));

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  const getSillageText = (level: 'strong' | 'veryStrong' | 'moderateStrong') => {
    if (level === 'veryStrong') return translate(lang, 'sillageVeryStrong');
    if (level === 'moderateStrong') return translate(lang, 'sillageModerateStrong');
    return translate(lang, 'sillageStrong');
  };

  const getTimeText = (time: 'day' | 'night' | 'both') => {
    if (time === 'day') return translate(lang, 'timeDay');
    if (time === 'night') return translate(lang, 'timeNight');
    return translate(lang, 'timeBoth');
  };

  const getSeasonText = (season: 'summer' | 'winter' | 'all') => {
    if (season === 'summer') return translate(lang, 'seasonSummer');
    if (season === 'winter') return translate(lang, 'seasonWinter');
    return translate(lang, 'seasonAll');
  };

  return (
    <>
      {/* ANIMATED QUICK VIEW MODAL */}
      <AnimatePresence>
        {quickViewPerfume && (
          <motion.div
            key="quick-view-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onCloseQuickView}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            {(() => {
              const profile = getPerfumeProfile(quickViewPerfume);
              const isFav = wishlistSkus.includes(quickViewPerfume.sku);
              const activeSize = resolveAvailableSize(size, quickViewPerfume);
              const defaultPerfumeSize = getDefaultAvailableSize(quickViewPerfume);
              const price = getPerfumeSizePrice(quickViewPerfume, activeSize);
              const waUrl = buildWhatsAppUrl(
                STORE_CONFIG.whatsappPrimary,
                `السلام عليكم Maison Harmane / دار حرمن\nأرغب في طلب عطر: ${quickViewPerfume.name} (${getDisplaySku(
                  quickViewPerfume
                )})\nالحجم: ${activeSize}\nالسعر: ${price} MAD`
              );

              return (
                <motion.div
                  key="quick-view-card"
                  role="dialog"
                  aria-modal="true"
                  aria-label={getPerfumeDisplayName(quickViewPerfume, lang)}
                  initial={{ opacity: 0, scale: 0.94, y: 18 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  transition={{ duration: 0.28, ease: LUXURY_EASE }}
                  onClick={(e) => e.stopPropagation()}
                  onTouchStart={(e) => {
                    if (e.touches.length === 1) {
                      qvTouchRef.current = {
                        x: e.touches[0].clientX,
                        y: e.touches[0].clientY,
                      };
                    }
                  }}
                  onTouchEnd={(e) => {
                    const start = qvTouchRef.current;
                    qvTouchRef.current = null;
                    const end = e.changedTouches[0];
                    if (!start || !end) return;
                    const dy = end.clientY - start.y;
                    const dx = Math.abs(end.clientX - start.x);
                    if (dy > 85 && dy > dx * 1.3) {
                      triggerHaptic('dismiss');
                      onCloseQuickView();
                    }
                  }}
                  className="w-full max-w-3xl rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl overflow-hidden my-6"
                >
                  <div className="md:hidden flex justify-center pt-2.5 pb-1 bg-theme-card/40" aria-hidden="true">
                    <span className="w-10 h-1 rounded-full bg-theme-muted/35" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-12">
                    {/* Left: Seamless Full-Bleed Golden Moroccan Arch */}
                    <div className="md:col-span-5 bg-theme-card/40 p-5 sm:p-6 flex items-center justify-center relative min-h-[260px] sm:min-h-[300px]">
                      <div className="w-full max-w-[220px] sm:max-w-[240px] aspect-[3/4] arch-niche mh-gold-rim mh-arch-sheen border-2 border-[#D4AF37]/65 overflow-hidden relative shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
                        <PerfumeImage
                          perfume={quickViewPerfume}
                          bottleColor={bottleColor}
                          theme={theme}
                          customAssets={customAssets}
                          alt={quickViewPerfume.imageAlt?.[lang] || quickViewPerfume.name}
                          className="w-full h-full object-cover object-center mh-arch-cinema"
                          sizeLabel={activeSize}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-1.5 arch-niche border border-[#D4AF37]/30 z-10"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleWishlist(quickViewPerfume.sku)}
                        aria-label={translate(lang, 'wishlistTitle')}
                        className={`absolute top-4 start-4 z-20 w-10 h-10 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                          isFav
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-[#D4AF37]/40 bg-black/55 backdrop-blur-md text-white hover:text-[#F3D77D]'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {/* Right: Details, Notes, Performance & Purchase */}
                    <div className="md:col-span-7 p-6 space-y-4 relative">
                      <button
                        type="button"
                        onClick={onCloseQuickView}
                        aria-label="Close quick view"
                        className="absolute top-4 end-4 p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      <div className="pe-10 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-theme-muted">
                          <span className="font-bold text-theme-gold">
                            {getCategoryLabel(quickViewPerfume.category)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono" dir="ltr">
                            {getDisplaySku(quickViewPerfume)}
                          </span>
                        </div>
                        <h3 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary">
                          {getPerfumeDisplayName(quickViewPerfume, lang)}
                        </h3>
                        <div className="text-xl font-extrabold text-theme-gold tabular-nums">
                          {price} MAD{' '}
                          <span className="text-xs font-semibold text-theme-muted">
                            ({activeSize} · Extrait de Parfum)
                          </span>
                        </div>
                      </div>

                      {/* Compact Olfactory Pyramid */}
                      <div className="rounded-2xl border border-theme bg-theme-card p-3.5 space-y-1.5 text-xs">
                        <div>
                          <span className="font-bold text-theme-gold">
                            {translate(lang, 'topNotes')}:
                          </span>{' '}
                          <span className="text-theme-secondary">
                            {quickViewPerfume.top[lang]}
                          </span>
                        </div>
                        <div>
                          <span className="font-bold text-theme-gold">
                            {translate(lang, 'heartNotes')}:
                          </span>{' '}
                          <span className="text-theme-secondary">
                            {quickViewPerfume.heart[lang]}
                          </span>
                        </div>
                        <div>
                          <span className="font-bold text-theme-gold">
                            {translate(lang, 'baseNotes')}:
                          </span>{' '}
                          <span className="text-theme-secondary">
                            {quickViewPerfume.base[lang]}
                          </span>
                        </div>
                      </div>

                      {/* Longevity & Sillage Mini Performance Strip */}
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl border border-theme bg-theme-card p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-theme-muted flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-theme-gold" />
                              {translate(lang, 'longevityLabel')}
                            </span>
                            <span className="font-bold text-theme-gold tabular-nums">
                              {profile.longevityHours}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-theme-input overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#AE8625] to-[#F1D57A]"
                              style={{ width: `${profile.longevityPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="rounded-xl border border-theme bg-theme-card p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-theme-muted flex items-center gap-1 shrink-0">
                              <Sparkles className="w-3.5 h-3.5 text-theme-gold" />
                              {translate(lang, 'sillageLabel')}
                            </span>
                            <span className="font-bold text-theme-primary truncate">
                              {getSillageText(profile.sillageLevel)}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-theme-input overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#AE8625] to-[#F1D57A]"
                              style={{ width: `${profile.sillagePct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-theme-secondary">
                        <span className="inline-flex items-center gap-1">
                          {profile.bestTime === 'day' ? (
                            <Sun className="w-3.5 h-3.5 text-theme-gold" />
                          ) : (
                            <Moon className="w-3.5 h-3.5 text-theme-gold" />
                          )}
                          {getTimeText(profile.bestTime)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getSeasonText(profile.bestSeason)}</span>
                      </div>

                      {/* Size Picker */}
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                        {(['30ml', '50ml', '100ml'] as BottleSize[]).map((s) => {
                          const available = isBottleSizeAvailable(s, quickViewPerfume);
                          const active = available && activeSize === s;
                          const sizePrice = getPerfumeSizePrice(quickViewPerfume, s);
                          return (
                            <button
                              key={s}
                              type="button"
                              aria-disabled={!available}
                              onClick={() => {
                                if (!available) {
                                  triggerUnavailableSizeNotice(s);
                                  return;
                                }
                                playSizeSwitchTone(s);
                                setSize(s);
                              }}
                              className={`min-w-0 py-2 px-1.5 sm:px-2 rounded-xl border text-center tabular-nums flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                                  : available
                                    ? 'border-theme bg-theme-card text-theme-primary hover:border-theme-strong'
                                    : 'border-theme/60 bg-theme-card/45 text-theme-muted opacity-55 hover:border-[#D4AF37]/40'
                              }`}
                            >
                              <span
                                className={`text-[9px] font-extrabold leading-tight ${
                                  available && s === defaultPerfumeSize
                                    ? active
                                      ? 'text-[#050505]/90'
                                      : 'text-theme-gold'
                                    : available
                                      ? active
                                        ? 'text-[#050505]/80'
                                        : 'text-theme-secondary'
                                      : 'text-theme-muted'
                                }`}
                              >
                                {!available
                                  ? lang === 'ar'
                                    ? 'قريباً'
                                    : lang === 'fr'
                                      ? 'Bientôt'
                                      : 'Soon'
                                  : s === defaultPerfumeSize
                                    ? lang === 'ar'
                                      ? 'الأكثر طلباً'
                                      : 'Best-Seller'
                                    : lang === 'ar'
                                      ? 'متوفر'
                                      : lang === 'fr'
                                        ? 'Dispo'
                                        : 'Available'}
                              </span>
                              <span className="text-xs font-extrabold leading-tight">{s}</span>
                              <span className="text-[10.5px] font-bold leading-tight opacity-85">
                                {sizePrice} MAD
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Unisex Color Picker */}
                      {quickViewPerfume.category === 'unisex' && (
                        <div className="grid grid-cols-2 gap-2">
                          {(['black', 'beige'] as BottleColor[]).map((color) => {
                            const active = bottleColor === color;
                            return (
                              <button
                                key={color}
                                type="button"
                                onClick={() => setBottleColor(color)}
                                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                                  active
                                    ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                                    : 'border-theme bg-theme-card text-theme-secondary'
                                }`}
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border border-[#D4AF37]/60 ${
                                    color === 'black' ? 'bg-[#090909]' : 'bg-[#F4EAD7]'
                                  }`}
                                />
                                <span>
                                  {color === 'black'
                                    ? translate(lang, 'bottleBlack')
                                    : translate(lang, 'bottleBeige')}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onAddToCart(quickViewPerfume, activeSize, bottleColor, 1);
                            onCloseQuickView();
                          }}
                          className="flex-1 btn-gold py-3 px-4 rounded-xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          <span>
                            {translate(lang, 'addToCartBtn')} · {price} MAD
                          </span>
                        </button>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-3 px-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>{translate(lang, 'floatingWa')}</span>
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const sku = quickViewPerfume.sku;
                          onCloseQuickView();
                          onOpenProduct(sku);
                        }}
                        className="w-full py-2 text-xs font-bold text-theme-gold hover:opacity-80 inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>{translate(lang, 'openFullPageBtn')}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ANIMATED WISHLIST SLIDE-OVER DRAWER */}
      <AnimatePresence>
        {isWishlistOpen && (
          <motion.div
            key="wishlist-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onCloseWishlist}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end"
          >
            <motion.div
              key="wishlist-panel"
              role="dialog"
              aria-modal="true"
              aria-label={translate(lang, 'wishlistTitle')}
              initial={{ x: lang === 'ar' ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? '-100%' : '100%' }}
              transition={{ duration: 0.3, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              onTouchStart={(e) => {
                if (e.touches.length === 1) {
                  wlTouchRef.current = {
                    x: e.touches[0].clientX,
                    y: e.touches[0].clientY,
                  };
                }
              }}
              onTouchEnd={(e) => {
                const start = wlTouchRef.current;
                wlTouchRef.current = null;
                const end = e.changedTouches[0];
                if (!start || !end) return;
                const dx = end.clientX - start.x;
                const dy = Math.abs(end.clientY - start.y);
                const swipedDismiss = lang === 'ar' ? dx < -75 : dx > 75;
                if (swipedDismiss && Math.abs(dx) > dy * 1.3) {
                  triggerHaptic('dismiss');
                  onCloseWishlist();
                }
              }}
              className="w-full max-w-md h-full bg-theme-elevated border-s border-theme shadow-2xl flex flex-col"
            >
              <div
                onTouchStart={(e) => {
                  if (e.touches.length === 1) {
                    wlTouchRef.current = {
                      x: e.touches[0].clientX,
                      y: e.touches[0].clientY,
                    };
                  }
                }}
                onTouchEnd={(e) => {
                  const start = wlTouchRef.current;
                  wlTouchRef.current = null;
                  const end = e.changedTouches[0];
                  if (start && end && end.clientY - start.y > 70) {
                    triggerHaptic('dismiss');
                    onCloseWishlist();
                  }
                }}
                className="flex items-center justify-between px-5 py-4 border-b border-theme"
              >
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-theme-gold fill-current" />
                  <h2 className="text-lg font-bold text-theme-primary">
                    {translate(lang, 'wishlistTitle')} ({wishlistPerfumes.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onCloseWishlist}
                  aria-label="Close wishlist"
                  className="p-2 rounded-xl border border-theme hover:border-theme-strong text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {wishlistPerfumes.length === 0 ? (
                  <div className="text-center py-14 space-y-3">
                    <Heart className="w-10 h-10 mx-auto text-theme-muted opacity-50" />
                    <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                      {translate(lang, 'wishlistEmpty')}
                    </p>
                  </div>
                ) : (
                  wishlistPerfumes.map((item) => {
                    const availableSizes = getAvailableSizesForPerfume(item);
                    const minPrice =
                      availableSizes.length > 0
                        ? Math.min(...availableSizes.map((s) => getPerfumeSizePrice(item, s)))
                        : getPerfumeSizePrice(item, getDefaultAvailableSize(item));
                    const maxPrice =
                      availableSizes.length > 0
                        ? Math.max(...availableSizes.map((s) => getPerfumeSizePrice(item, s)))
                        : minPrice;
                    const priceRangeLabel =
                      minPrice === maxPrice ? `${minPrice} MAD` : `${minPrice}–${maxPrice} MAD`;

                    return (
                      <div
                        key={item.sku}
                        className="rounded-2xl border border-theme bg-theme-card p-3.5 flex gap-3.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onCloseWishlist();
                            onOpenProduct(item.sku);
                          }}
                          className="w-16 h-20 arch-niche overflow-hidden border border-[#D4AF37]/50 shrink-0 cursor-pointer relative"
                        >
                          <PerfumeImage
                            perfume={item}
                            theme={theme}
                            customAssets={customAssets}
                            alt={item.imageAlt?.[lang] || item.name}
                            className="w-full h-full object-cover object-center"
                          />
                        </button>

                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onCloseWishlist();
                                onOpenProduct(item.sku);
                              }}
                              className="text-start min-w-0 cursor-pointer"
                            >
                              <div className="font-serif-luxury text-base font-bold text-theme-primary hover:text-theme-gold truncate">
                                {getPerfumeDisplayName(item, lang)}
                              </div>
                              <div className="text-[11px] text-theme-muted tabular-nums">
                                {getCategoryLabel(item.category)} · {priceRangeLabel}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleWishlist(item.sku)}
                              aria-label="Remove from wishlist"
                              className="p-1 text-theme-muted hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                              const available = isBottleSizeAvailable(sz, item);
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  aria-disabled={!available}
                                  onClick={() =>
                                    available
                                      ? onAddToCart(item, sz)
                                      : triggerUnavailableSizeNotice(sz)
                                  }
                                  className={`flex-1 py-1.5 px-2 rounded-lg border text-[11px] font-bold transition-colors tabular-nums cursor-pointer ${
                                    available
                                      ? 'border-theme hover:border-[#D4AF37] hover:text-theme-gold text-theme-primary'
                                      : 'border-theme/50 text-theme-muted/60 opacity-55 hover:border-[#D4AF37]/40'
                                  }`}
                                >
                                  + {sz}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
