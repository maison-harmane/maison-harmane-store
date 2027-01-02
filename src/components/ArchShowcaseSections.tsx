import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Eye,
  Gift,
  Heart,
  Pause,
  Play,
  Scale,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  NEW_ARRIVAL_SKUS,
  OCCASION_CURATIONS,
  PERFUMES,
  getBottleSlotKey,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeDisplayName,
  getPerfumePath,
  getPerfumeSizePrice,
  type OccasionCuration,
} from '../data/products';
import { translate } from '../data/translations';
import { withBuildVersion } from '../utils/assetVersion';
import type {
  BottleSize,
  CategoryId,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import {
  isBottleSizeAvailable,
  resolveAvailableSize,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { LuxuryStudioStage, PerfumeImage, SmartAssetImage } from './BrandVisuals';
import { HorizontalScrollRail } from './HorizontalScrollRail';
import {
  LUXURY_EASE,
  MaskedEditorialReveal,
  RevealSection,
  ScrollDepthBottle,
  TiltBottleCard,
} from './LuxuryMotion';
import { playSoftTap } from '../utils/luxurySound';

interface TrustAtelierStripProps {
  lang: Language;
}

export function TrustAtelierStrip({ lang }: TrustAtelierStripProps) {
  const pillars = [
    {
      id: 'extrait',
      icon: Droplets,
      title: translate(lang, 'trustExtraitTitle'),
      sub: translate(lang, 'trustExtraitSub'),
    },
    {
      id: 'cod',
      icon: ShieldCheck,
      title: translate(lang, 'trustCodTitle'),
      sub: translate(lang, 'trustCodSub'),
    },
    {
      id: 'delivery',
      icon: Truck,
      title: translate(lang, 'trustDeliveryTitle'),
      sub: translate(lang, 'trustDeliverySub'),
    },
    {
      id: 'freeship',
      icon: Gift,
      title: translate(lang, 'trustFreeShipTitle'),
      sub: translate(lang, 'trustFreeShipSub'),
    },
  ];

  return (
    <section
      aria-label="Maison Harmane Guarantees"
      className="border-b border-theme bg-theme-elevated"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-5">
        <HorizontalScrollRail
          variant="chips"
          fadeBg="elevated"
          wrapperClassName="-mx-4 lg:mx-0"
          scrollClassName="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-3.5 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory px-4 lg:px-0"
        >
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="min-w-[152px] sm:min-w-[180px] lg:min-w-0 shrink-0 snap-start rounded-2xl border border-theme bg-theme-card/90 px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center gap-2.5 sm:gap-3"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#D4AF37]/40 bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
                </div>
                <div className="min-w-0 text-start">
                  <div className="text-[11px] sm:text-xs font-extrabold text-theme-primary leading-tight truncate">
                    {item.title}
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-theme-muted leading-snug line-clamp-1 mt-0.5">
                    {item.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </HorizontalScrollRail>
      </div>
    </section>
  );
}

interface ArchCarouselRowProps {
  id: string;
  eyebrow: string;
  title: string;
  badgeText?: string;
  perfumes: Perfume[];
  direction?: 'forward' | 'reverse';
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  wishlistSkus: string[];
  compareSkus: string[];
  onToggleWishlist: (sku: string) => void;
  onToggleCompare: (sku: string) => void;
  onQuickView: (perfume: Perfume) => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
  onViewAll: () => void;
  viewAllCount?: number;
}

function ArchCarouselRow({
  id,
  eyebrow,
  title,
  badgeText,
  perfumes,
  direction = 'forward',
  lang,
  theme,
  customAssets,
  wishlistSkus,
  compareSkus = [],
  onToggleWishlist,
  onToggleCompare,
  onQuickView,
  onOpenProduct,
  onQuickAddPerfume,
  onViewAll,
  viewAllCount,
}: ArchCarouselRowProps) {
  useStoreSizeAvailability();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isInViewRef = useRef(true);
  const interactionPausedRef = useRef(false);
  const manualPauseUntilRef = useRef(0);
  const [userPaused, setUserPaused] = useState(false);
  const [cardSizes, setCardSizes] = useState<Record<string, BottleSize>>({});

  // Duplicate list for seamless infinite horizontal arch gliding
  const loopedPerfumes = perfumes.length > 0 ? [...perfumes, ...perfumes] : [];

  // Only animate auto-gliding when this specific row is visible in the viewport (saves mobile battery & FPS)
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        isInViewRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { rootMargin: '80px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || perfumes.length <= 1) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // Position reverse tracks cleanly at mid-point so they glide smoothly leftwards
    if (direction === 'reverse' && el.scrollLeft < 4) {
      const half = el.scrollWidth / 2;
      if (half > 0) {
        el.scrollLeft = half;
      }
    }

    let rafId = 0;
    let lastTs = performance.now();
    const speedPxPerSec = 26;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const isPaused =
        !isInViewRef.current ||
        userPaused ||
        interactionPausedRef.current ||
        now < manualPauseUntilRef.current;

      if (!isPaused && el) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0) {
          if (direction === 'forward') {
            el.scrollLeft += speedPxPerSec * dt;
            if (el.scrollLeft >= halfWidth) {
              el.scrollLeft -= halfWidth;
            }
          } else {
            el.scrollLeft -= speedPxPerSec * dt;
            if (el.scrollLeft <= 1) {
              el.scrollLeft += halfWidth;
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [direction, perfumes.length, userPaused]);

  const handleStep = (deltaPx: number) => {
    const el = trackRef.current;
    if (!el) return;
    manualPauseUntilRef.current = performance.now() + 900;
    const halfWidth = el.scrollWidth / 2;
    if (halfWidth > 0) {
      if (deltaPx > 0 && el.scrollLeft >= halfWidth - 20) {
        el.scrollLeft -= halfWidth;
      } else if (deltaPx < 0 && el.scrollLeft <= 20) {
        el.scrollLeft += halfWidth;
      }
    }
    el.scrollBy({ left: deltaPx, behavior: 'smooth' });
  };

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  const ViewAllArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div id={id} className="scroll-mt-24 space-y-5">
      {/* Row Header */}
      <RevealSection className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
            {eyebrow}
          </span>
          <h3 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary mt-0.5 [text-wrap:balance]">
            {title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-label={userPaused ? 'Resume carousel' : 'Pause carousel'}
            className="w-9 h-9 rounded-full border border-theme bg-theme-card hover:border-theme-strong text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
          >
            {userPaused ? (
              <Play className="w-3.5 h-3.5" />
            ) : (
              <Pause className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleStep(-270)}
            aria-label="Scroll left"
            className="w-9 h-9 rounded-full border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(270)}
            aria-label="Scroll right"
            className="w-9 h-9 rounded-full border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-theme-strong text-theme-gold hover:bg-theme-badge text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {translate(lang, 'viewSectionAllBtn')}
              {viewAllCount ? ` (${viewAllCount})` : ''}
            </span>
            <ViewAllArrow className="w-3.5 h-3.5" />
          </button>
        </div>
      </RevealSection>

      {/* Moving Moroccan Arch Track (dir="ltr" guarantees rock-solid cross-browser scrollLeft while cards honor RTL/LTR) */}
      <div
        className="relative -mx-4 px-4 sm:mx-0 sm:px-0"
        onPointerEnter={() => {
          interactionPausedRef.current = true;
        }}
        onPointerLeave={() => {
          interactionPausedRef.current = false;
        }}
        onFocusCapture={() => {
          interactionPausedRef.current = true;
        }}
        onBlurCapture={() => {
          interactionPausedRef.current = false;
        }}
      >
        <div
          ref={trackRef}
          dir="ltr"
          onTouchStart={() => {
            interactionPausedRef.current = true;
          }}
          onTouchEnd={() => {
            manualPauseUntilRef.current = performance.now() + 1800;
            interactionPausedRef.current = false;
          }}
          className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar py-2 snap-x snap-proximity"
        >
          {loopedPerfumes.map((perfume, idx) => {
            const selectedSize = resolveAvailableSize(cardSizes[perfume.sku], perfume);
            const price = getPerfumeSizePrice(perfume, selectedSize);
            const isFav = wishlistSkus.includes(perfume.sku);
            const isCmp = compareSkus.includes(perfume.sku);

            return (
              <article
                key={`${perfume.sku}-${idx}`}
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                className="group w-[224px] sm:w-[248px] shrink-0 snap-start flex flex-col transition-transform duration-300 hover:-translate-y-1.5"
              >
                {/* Full-Bleed Architectural Moroccan Arch Frame with Subtle Luxury 3D Tilt */}
                <TiltBottleCard maxTilt={3.5} className="arch-niche">
                  <div className="relative arch-niche mh-arch-sheen aspect-[3/4] w-full overflow-hidden border-2 border-[#D4AF37]/50 group-hover:border-[#D4AF37] bg-theme-card shadow-luxury transition-colors duration-300">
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
                      className="block w-full h-full cursor-pointer relative z-0"
                    >
                      <PerfumeImage
                        perfume={perfume}
                        theme={theme}
                        customAssets={customAssets}
                        alt={perfume.imageAlt?.[lang] || getPerfumeDisplayName(perfume, lang)}
                        className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.05]"
                      />
                    </a>

                    {/* Subtle Architectural Inner Gold Arch Hairline Over Full-Bleed Photo */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1.5 arch-niche border border-[#D4AF37]/30 transition-colors duration-300 group-hover:border-[#F3D77D]/65 z-10"
                    />

                    {/* Soft Bottom Vignette for Crisp Floating Controls */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 via-black/20 to-transparent z-10"
                    />

                    {/* Floating Compare, Wishlist & Quick View Controls */}
                    <div className="absolute bottom-2.5 end-2.5 z-20 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleCompare(perfume.sku)}
                        aria-label={lang === 'ar' ? 'قارن العطر' : 'Compare'}
                        title={lang === 'ar' ? 'قارن العطر' : 'Compare'}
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
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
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
                </TiltBottleCard>

                {/* Clean Editorial Card Info */}
                <div className="pt-3 px-1 flex-1 flex flex-col justify-between gap-2.5">
                  <div className="space-y-1 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-theme-muted">
                      {badgeText && (
                        <>
                          <span className="font-bold text-theme-gold">{badgeText}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{getCategoryLabel(perfume.category)}</span>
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
                      className="block w-full text-center font-serif-luxury text-lg font-bold text-theme-primary hover:text-theme-gold transition-colors truncate cursor-pointer"
                    >
                      {getPerfumeDisplayName(perfume, lang)}
                    </a>

                    <p className="text-[11px] text-theme-secondary line-clamp-1">
                      {perfume.top[lang]}
                    </p>
                  </div>

                  {/* Size Switcher + Price + Quick Add */}
                  <div className="space-y-2 pt-1.5 border-t border-theme">
                    <div className="flex items-center justify-between gap-1.5 tabular-nums">
                      <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-theme bg-theme-elevated">
                        {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                          const available = isBottleSizeAvailable(sz, perfume);
                          const active = available && selectedSize === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              aria-disabled={!available}
                              onClick={() => {
                                if (!available) {
                                  triggerUnavailableSizeNotice(sz);
                                  return;
                                }
                                setCardSizes((prev) => ({
                                  ...prev,
                                  [perfume.sku]: sz,
                                }));
                              }}
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#D4AF37] text-[#050505]'
                                  : available
                                    ? 'text-theme-secondary hover:text-theme-gold'
                                    : 'text-theme-muted/50 opacity-55 hover:text-theme-muted'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-sm font-extrabold text-theme-gold">
                        {price} MAD
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickAddPerfume(perfume, selectedSize)}
                      className="w-full btn-gold py-2 px-3 rounded-xl text-xs font-extrabold truncate cursor-pointer"
                    >
                      {translate(lang, 'quickAddBtn')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface ArchCollectionsShowcaseProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  wishlistSkus: string[];
  compareSkus: string[];
  onToggleWishlist: (sku: string) => void;
  onToggleCompare: (sku: string) => void;
  onQuickView: (perfume: Perfume) => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
  onExploreCategoryInCatalog: (category: CategoryId) => void;
  onExploreOccasionInCatalog: (occasion: OccasionCuration) => void;
}

type ArchTabId = 'bestSellers' | 'newArrivals' | 'men' | 'women' | 'unisex';

export function ArchCollectionsShowcase({
  lang,
  theme,
  customAssets,
  wishlistSkus,
  compareSkus = [],
  onToggleWishlist,
  onToggleCompare,
  onQuickView,
  onOpenProduct,
  onQuickAddPerfume,
  onExploreCategoryInCatalog,
  onExploreOccasionInCatalog,
}: ArchCollectionsShowcaseProps) {
  const [activeTab, setActiveTab] = useState<ArchTabId>('bestSellers');

  const bestSellers = BEST_SELLER_SKUS.map((sku) => getPerfumeBySku(sku)).filter(
    (p): p is Perfume => Boolean(p)
  );
  const newArrivals = NEW_ARRIVAL_SKUS.map((sku) => getPerfumeBySku(sku)).filter(
    (p): p is Perfume => Boolean(p)
  );
  const menPerfumes = PERFUMES.filter((p) => p.category === 'men');
  const womenPerfumes = PERFUMES.filter((p) => p.category === 'women');
  const unisexPerfumes = PERFUMES.filter((p) => p.category === 'unisex');

  const portalArches: Array<{
    id: ArchTabId;
    label: string;
    sub?: string;
    count: number;
    bottle: 'black' | 'beige';
    customPhotos?: {
      light: string;
      dark: string;
    };
    mobileSpanClass: string;
    mobileAspectClass: string;
  }> = [
    {
      id: 'bestSellers',
      label: translate(lang, 'colBestSellers'),
      sub: translate(lang, 'bestSellerTag'),
      count: bestSellers.length,
      bottle: 'black',
      mobileSpanClass: 'col-span-3 md:col-span-1',
      mobileAspectClass: 'aspect-[4/4.3] md:aspect-[4/4.85]',
    },
    {
      id: 'newArrivals',
      label: translate(lang, 'colNewArrivals'),
      sub: translate(lang, 'newArrivalTag'),
      count: newArrivals.length,
      bottle: 'black',
      mobileSpanClass: 'col-span-3 md:col-span-1',
      mobileAspectClass: 'aspect-[4/4.3] md:aspect-[4/4.85]',
    },
    {
      id: 'men',
      label: translate(lang, 'colMen'),
      count: menPerfumes.length,
      bottle: 'black',
      customPhotos: {
        light: withBuildVersion('/assets/aistudio/3_f38e83ec.webp'),
        dark: withBuildVersion('/assets/aistudio/4_e6184f40.webp'),
      },
      mobileSpanClass: 'col-span-2 md:col-span-1',
      mobileAspectClass: 'aspect-[4/4.9] md:aspect-[4/4.85]',
    },
    {
      id: 'women',
      label: translate(lang, 'colWomen'),
      count: womenPerfumes.length,
      bottle: 'beige',
      customPhotos: {
        light: withBuildVersion('/assets/aistudio/1_b7a392e3.webp'),
        dark: withBuildVersion('/assets/aistudio/2_a908051a.webp'),
      },
      mobileSpanClass: 'col-span-2 md:col-span-1',
      mobileAspectClass: 'aspect-[4/4.9] md:aspect-[4/4.85]',
    },
    {
      id: 'unisex',
      label: translate(lang, 'colUnisex'),
      count: unisexPerfumes.length,
      bottle: 'black',
      mobileSpanClass: 'col-span-2 md:col-span-1',
      mobileAspectClass: 'aspect-[4/4.9] md:aspect-[4/4.85]',
    },
  ];

  const tabConfig: Record<
    ArchTabId,
    {
      eyebrow: string;
      title: string;
      badgeText?: string;
      perfumes: Perfume[];
      direction: 'forward' | 'reverse';
      catalogCategory: CategoryId;
      viewAllCount: number;
    }
  > = {
    bestSellers: {
      eyebrow: translate(lang, 'bestSellersEyebrow'),
      title: translate(lang, 'bestSellersTitle'),
      badgeText: translate(lang, 'bestSellerTag'),
      perfumes: bestSellers,
      direction: 'forward',
      catalogCategory: 'all',
      viewAllCount: PERFUMES.length,
    },
    newArrivals: {
      eyebrow: translate(lang, 'newArrivalsEyebrow'),
      title: translate(lang, 'newArrivalsTitle'),
      badgeText: translate(lang, 'newArrivalTag'),
      perfumes: newArrivals,
      direction: 'reverse',
      catalogCategory: 'all',
      viewAllCount: PERFUMES.length,
    },
    men: {
      eyebrow: translate(lang, 'menRowEyebrow'),
      title: translate(lang, 'menRowTitle'),
      perfumes: menPerfumes,
      direction: 'forward',
      catalogCategory: 'men',
      viewAllCount: menPerfumes.length,
    },
    women: {
      eyebrow: translate(lang, 'womenRowEyebrow'),
      title: translate(lang, 'womenRowTitle'),
      perfumes: womenPerfumes,
      direction: 'reverse',
      catalogCategory: 'women',
      viewAllCount: womenPerfumes.length,
    },
    unisex: {
      eyebrow: translate(lang, 'unisexRowEyebrow'),
      title: translate(lang, 'unisexRowTitle'),
      perfumes: unisexPerfumes,
      direction: 'forward',
      catalogCategory: 'unisex',
      viewAllCount: unisexPerfumes.length,
    },
  };

  const currentTabData = tabConfig[activeTab];

  const handleSelectArchTab = (tabId: ArchTabId) => {
    playSoftTap();
    setActiveTab(tabId);
    window.setTimeout(() => {
      const stage = document.getElementById('activeCollectionStage');
      if (stage && window.innerWidth < 768) {
        const rect = stage.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.65) {
          stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }, 60);
  };

  return (
    <>
      {/* SMART TABBED 2+3 MOROCCAN ARCH COLLECTIONS SHOWCASE */}
      <section
        id="collectionsSection"
        className="py-10 sm:py-14 border-b border-theme bg-theme-page scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          {/* ARCHITECTURAL 2 + 3 MOROCCAN ARCH COLLECTION TABS */}
          <div className="space-y-5 pb-7 border-b border-theme">
            <RevealSection className="text-center space-y-1">
              <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                {translate(lang, 'portalEyebrow')}
              </span>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary [text-wrap:balance]">
                  {translate(lang, 'portalTitle')}
                </h2>
              </MaskedEditorialReveal>
              <p className="text-xs text-theme-muted">
                {lang === 'ar'
                  ? 'اختر أي قوس لعرض عطور المجموعة مباشرة بالأسفل دون إطالة التمرير'
                  : lang === 'fr'
                    ? 'Touchez une arche pour afficher sa collection ci-dessous'
                    : 'Tap any arch portal to switch the featured collection below'}
              </p>
            </RevealSection>

            {/* Desktop: All 5 Arches in One Single Row (md:grid-cols-5) | Mobile: Single Horizontal Swipeable Strip */}
            <div
              role="tablist"
              aria-label={translate(lang, 'portalTitle')}
              className="max-w-6xl mx-auto flex md:grid md:grid-cols-5 gap-2.5 sm:gap-3.5 lg:gap-4 overflow-x-auto md:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 py-1 md:py-0"
            >
              {portalArches.map((item, idx) => {
                const isActive = activeTab === item.id;
                return (
                  <motion.button
                    key={item.id}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.45,
                      delay: idx * 0.055,
                      ease: LUXURY_EASE,
                    }}
                    onClick={() => handleSelectArchTab(item.id)}
                    className={`group relative arch-niche mh-arch-sheen overflow-hidden border-2 w-[118px] sm:w-[138px] md:w-auto shrink-0 snap-start aspect-[4/5] md:aspect-[4/4.85] transition-all duration-300 cursor-pointer text-center min-w-0 ${
                      isActive
                        ? 'mh-gold-rim border-[#D4AF37] -translate-y-1 shadow-[0_16px_36px_rgba(212,175,55,0.28)]'
                        : 'border-[#D4AF37]/45 shadow-luxury hover:border-[#D4AF37] hover:-translate-y-0.5'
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
                        {/* Fixed Seamless Luxury Studio Backdrop (Never Moves, Zero Edges) */}
                        <LuxuryStudioStage shelfHeightClass="h-[30%]" />

                        {/* Single Signature Bottle Standing Cleanly on the Plinth */}
                        <ScrollDepthBottle
                          distance={6}
                          className="absolute inset-x-2 sm:inset-x-3 top-3 sm:top-4 bottom-12 sm:bottom-14 z-[2]"
                          innerClassName="w-full h-full flex items-end justify-center"
                        >
                          <div className="relative h-[94%] w-[68%] flex items-end justify-center transition-transform duration-700 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.05]">
                            <SmartAssetImage
                              slotKey={getBottleSlotKey(item.bottle, theme)}
                              customAssets={customAssets}
                              alt={item.label}
                              noBackdrop
                              className="w-full h-full object-contain object-bottom"
                              fallbackType={
                                item.bottle === 'beige' ? 'bottleBeige' : 'bottleBlack'
                              }
                              theme={theme}
                            />
                          </div>
                        </ScrollDepthBottle>
                      </>
                    )}

                    {/* Inner Gold Hairline Crest */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-1.5 arch-niche border transition-colors z-10 ${
                        isActive
                          ? 'border-[#F3D77D]/75'
                          : 'border-[#D4AF37]/28 group-hover:border-[#D4AF37]/58'
                      }`}
                    />

                    {/* Velvet Bottom Scrim so Typography Pops Effortlessly */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/92 via-black/48 to-transparent z-10"
                    />

                    <div className="relative z-20 h-full flex flex-col justify-end items-center px-1.5 pb-2.5 sm:pb-3.5 space-y-0.5">
                      <div className="font-serif-luxury text-xs min-[400px]:text-sm md:text-base lg:text-lg font-bold text-white group-hover:text-[#F3D77D] transition-colors leading-tight drop-shadow">
                        {item.label}
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-bold text-[#F3D77D] tabular-nums">
                        {item.sub ? (
                          <>
                            <span className="hidden lg:inline">{item.sub} · </span>
                            <span>
                              {item.count} {translate(lang, 'familyCountSuffix')}
                            </span>
                          </>
                        ) : (
                          <>
                            {item.count} {translate(lang, 'familyCountSuffix')}
                          </>
                        )}
                      </div>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="mt-1 w-8 h-1 rounded-full bg-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.85)]"
                        />
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* ACTIVE TABBED MOVING ARCH CAROUSEL */}
          <div id="activeCollectionStage" className="scroll-mt-24">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: LUXURY_EASE }}
              >
                <ArchCarouselRow
                  id={`${activeTab}Section`}
                  eyebrow={currentTabData.eyebrow}
                  title={currentTabData.title}
                  badgeText={currentTabData.badgeText}
                  perfumes={currentTabData.perfumes}
                  direction={currentTabData.direction}
                  lang={lang}
                  theme={theme}
                  customAssets={customAssets}
                  wishlistSkus={wishlistSkus}
                  compareSkus={compareSkus}
                  onToggleWishlist={onToggleWishlist}
                  onToggleCompare={onToggleCompare}
                  onQuickView={onQuickView}
                  onOpenProduct={onOpenProduct}
                  onQuickAddPerfume={onQuickAddPerfume}
                  onViewAll={() =>
                    onExploreCategoryInCatalog(currentTabData.catalogCategory)
                  }
                  viewAllCount={currentTabData.viewAllCount}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* SHOP BY OCCASION & MOOD (ARCHITECTURAL ARCH CARDS) */}
      <section
        id="occasionSection"
        className="py-12 sm:py-16 border-b border-theme bg-theme-elevated"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <RevealSection className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold tracking-widest uppercase text-theme-gold">
                {translate(lang, 'occasionEyebrow')}
              </span>
              <MaskedEditorialReveal>
                <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary mt-1 [text-wrap:balance]">
                  {translate(lang, 'occasionTitle')}
                </h2>
              </MaskedEditorialReveal>
            </div>
            <p className="text-xs sm:text-sm text-theme-muted max-w-md">
              {translate(lang, 'occasionSub')}
            </p>
          </RevealSection>

          <div className="flex lg:grid lg:grid-cols-4 gap-3.5 sm:gap-5 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 py-1 lg:py-0">
            {OCCASION_CURATIONS.map((occ, idx) => (
              <motion.button
                key={occ.id}
                type="button"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: LUXURY_EASE }}
                onClick={() => onExploreOccasionInCatalog(occ)}
                className="group w-[220px] sm:w-[248px] lg:w-auto shrink-0 snap-start text-center arch-niche-soft border border-theme hover:border-[#D4AF37] bg-theme-card p-4 pt-5 sm:p-5 sm:pt-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-luxury flex flex-col items-center justify-between gap-3.5 sm:gap-4 cursor-pointer"
              >
                <div className="relative w-24 h-28 sm:w-32 sm:h-36 arch-niche mh-arch-sheen border-2 border-[#D4AF37]/50 group-hover:border-[#D4AF37] overflow-hidden shadow-md transition-colors">
                  <SmartAssetImage
                    slotKey={getBottleSlotKey(occ.bottlePreview, theme)}
                    customAssets={customAssets}
                    alt={occ.title[lang]}
                    className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.05]"
                    fallbackType={
                      occ.bottlePreview === 'beige' ? 'bottleBeige' : 'bottleBlack'
                    }
                    theme={theme}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 arch-niche border border-[#D4AF37]/30"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary group-hover:text-theme-gold transition-colors">
                    {occ.title[lang]}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-theme-secondary leading-relaxed line-clamp-2">
                    {occ.subtitle[lang]}
                  </p>
                </div>

                <div className="w-full pt-2.5 sm:pt-3 border-t border-theme flex items-center justify-between text-xs font-bold">
                  <span className="text-theme-muted tabular-nums">
                    {occ.skus.length} {translate(lang, 'familyCountSuffix')}
                  </span>
                  <span className="text-theme-gold">
                    {translate(lang, 'occasionExploreBtn')}
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
