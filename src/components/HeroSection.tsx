import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  Crown,
  Pause,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  MOROCCAN_CITIES,
  PERFUMES,
  STORE_CONFIG,
  getPerfumeBySku,
  getPerfumeDisplayName,
} from '../data/products';
import { translate } from '../data/translations';
import type {
  BottleSize,
  BrandLiveConfig,
  CustomAssetsMap,
  Language,
  Theme,
} from '../types/store';
import { SmartAssetImage } from './BrandVisuals';
import { LUXURY_EASE, MagneticButton } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  isBottleSizeAvailable,
  isSizeAvailableForAllPerfumes,
  resolveAvailableSize,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { playPerfumeSpritz } from '../utils/luxurySound';

interface HeroSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  brandConfig?: BrandLiveConfig;
  onScrollToPacks: () => void;
  onScrollToCatalog: () => void;
  onQuickAddPack?: (size: BottleSize, skus: string[]) => void;
  onOrderPackNow?: (size: BottleSize, skus: string[]) => void;
}

const HERO_BESTSELLER_PACK_SKUS = [
  'MH-CRE-02',
  'MH-BLE-01',
  'MH-DIO-03',
  'MH-AMO-04',
];

const AMBIENT_GOLD_MOTES = [
  { id: 1, left: '8%', top: '26%', size: 3, dur: '8.4s', delay: '0s' },
  { id: 2, left: '14%', top: '42%', size: 4, dur: '10.2s', delay: '1.1s' },
  { id: 3, left: '19%', top: '22%', size: 2.5, dur: '9.1s', delay: '2.4s' },
  { id: 4, left: '24%', top: '54%', size: 3.5, dur: '11.4s', delay: '0.6s' },
  { id: 5, left: '11%', top: '62%', size: 2.5, dur: '8.9s', delay: '3.2s' },
  { id: 6, left: '29%', top: '34%', size: 4, dur: '10.8s', delay: '1.8s' },
  { id: 7, left: '36%', top: '48%', size: 3, dur: '9.6s', delay: '2.9s' },
  { id: 8, left: '43%', top: '28%', size: 2.5, dur: '12.1s', delay: '0.9s' },
  { id: 9, left: '32%', top: '66%', size: 3, dur: '8.7s', delay: '4.1s' },
  { id: 10, left: '48%', top: '58%', size: 3.5, dur: '10.5s', delay: '2.1s' },
  { id: 11, left: '21%', top: '72%', size: 2.5, dur: '9.8s', delay: '3.6s' },
  { id: 12, left: '40%', top: '38%', size: 3, dur: '11.0s', delay: '4.8s' },
];

export function HeroSection({
  lang,
  theme,
  customAssets,
  brandConfig,
  onScrollToPacks,
  onScrollToCatalog,
  onQuickAddPack,
  onOrderPackNow,
}: HeroSectionProps) {
  useStoreSizeAvailability();
  const [heroPlaqueOpen, setHeroPlaqueOpen] = useState(false);
  const [heroPackSize, setHeroPackSize] = useState<BottleSize>('30ml');
  const [heroPackSkus, setHeroPackSkus] = useState<string[]>(HERO_BESTSELLER_PACK_SKUS);
  const [heroPlaqueTouchTick, setHeroPlaqueTouchTick] = useState(0);
  const [isPickingHeroScent, setIsPickingHeroScent] = useState(false);

  const heroPackPerfumes = heroPackSkus
    .map((sku) => getPerfumeBySku(sku))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const activeHeroPackSize: BottleSize = isSizeAvailableForAllPerfumes(
    heroPackSize,
    heroPackPerfumes
  )
    ? heroPackSize
    : (['30ml', '50ml', '100ml'] as BottleSize[]).find((sz) =>
        isSizeAvailableForAllPerfumes(sz, heroPackPerfumes)
      ) || resolveAvailableSize(heroPackSize);
  const heroPackPricing = STORE_CONFIG.pack4Prices[activeHeroPackSize];
  const menPerfumes = PERFUMES.filter((p) => p.category === 'men');
  const womenPerfumes = PERFUMES.filter((p) => p.category === 'women');
  const unisexPerfumes = PERFUMES.filter((p) => p.category === 'unisex');

  const handleSwapHeroScent = (slotIndex: number, nextSku: string) => {
    setHeroPackSkus((prev) =>
      prev.map((sku, i) => (i === slotIndex ? nextSku : sku))
    );
    setHeroPlaqueTouchTick((t) => t + 1);
    setIsPickingHeroScent(false);
  };

  // Auto-collapse hero pack drawer back to its resting state after 18s of inactivity
  useEffect(() => {
    if (!heroPlaqueOpen || isPickingHeroScent) return;
    const timer = window.setTimeout(() => {
      setHeroPlaqueOpen(false);
    }, 18000);
    return () => window.clearTimeout(timer);
  }, [heroPlaqueOpen, heroPackSize, heroPackSkus, heroPlaqueTouchTick, isPickingHeroScent]);
  const liveTagline =
    brandConfig?.tagline?.trim() || 'BORN IN MOROCCO · CRAFTED FOR THE WORLD';
  const liveHeadline =
    (lang === 'ar'
      ? brandConfig?.heroHeadlineAr?.trim()
      : lang === 'fr'
        ? brandConfig?.heroHeadlineFr?.trim()
        : brandConfig?.heroHeadlineEn?.trim()) || translate(lang, 'heroTitle');
  const liveSubheadline =
    (lang === 'ar'
      ? brandConfig?.heroSubheadlineAr?.trim()
      : lang === 'fr'
        ? brandConfig?.heroSubheadlineFr?.trim()
        : brandConfig?.heroSubheadlineEn?.trim()) || translate(lang, 'heroDesc');
  const waNumber = brandConfig?.whatsappNumber?.trim() || STORE_CONFIG.whatsappPrimary;
  const waDisplay = brandConfig?.whatsappDisplay?.trim() || STORE_CONFIG.whatsappPrimaryDisplay;
  const sectionRef = useRef<HTMLElement | null>(null);
  const osReducedMotion = useReducedMotion();
  const [userCalmMotion, setUserCalmMotion] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mh_calm_motion') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('mh_calm_motion', userCalmMotion ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [userCalmMotion]);

  const motionReduced = Boolean(osReducedMotion || userCalmMotion);

  const handleToggleHeroPlaque = () => {
    if (heroPlaqueOpen) {
      setHeroPlaqueOpen(false);
      return;
    }
    playPerfumeSpritz();
    setHeroPlaqueOpen(true);
  };

  const liquidGoldBeamStyle: CSSProperties = {
    background:
      theme === 'dark'
        ? 'conic-gradient(from 0deg, transparent 0deg, transparent 225deg, rgba(212, 175, 55, 0.42) 268deg, rgba(255, 248, 214, 0.98) 298deg, rgba(212, 175, 55, 0.48) 328deg, transparent 360deg)'
        : 'conic-gradient(from 0deg, transparent 0deg, transparent 225deg, rgba(166, 124, 24, 0.4) 268deg, rgba(246, 218, 124, 0.96) 298deg, rgba(166, 124, 24, 0.45) 328deg, transparent 360deg)',
  };

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const bgParallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '8%']);

  // Smooth desktop pointer depth parallax (zero React re-renders)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPx = useSpring(pointerX, { stiffness: 70, damping: 20, mass: 0.5 });
  const smoothPy = useSpring(pointerY, { stiffness: 70, damping: 20, mass: 0.5 });

  const photoShiftX = useTransform(smoothPx, [-0.5, 0.5], [7, -7]);
  const photoShiftY = useTransform(smoothPy, [-0.5, 0.5], [5, -5]);
  const glowShiftX = useTransform(smoothPx, [-0.5, 0.5], [-11, 11]);
  const glowShiftY = useTransform(smoothPy, [-0.5, 0.5], [-8, 8]);
  const dustShiftX = useTransform(smoothPx, [-0.5, 0.5], [-18, 18]);
  const dustShiftY = useTransform(smoothPy, [-0.5, 0.5], [-14, 14]);

  const handleHeroPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (motionReduced || e.pointerType !== 'mouse' || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX.set((e.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleHeroPointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const toggleMotionLabel =
    lang === 'ar'
      ? motionReduced
        ? 'تفعيل الضوء الهادئ'
        : 'تخفيف الحركة'
      : lang === 'fr'
        ? motionReduced
          ? 'Activer la lueur douce'
          : 'Calmer le mouvement'
        : motionReduced
          ? 'Enable Gentle Glow'
          : 'Calm Motion';

  return (
    <section
      ref={sectionRef}
      onPointerMove={handleHeroPointerMove}
      onPointerLeave={handleHeroPointerLeave}
      className={`relative overflow-hidden border-b border-theme bg-theme-page ${
        motionReduced ? 'mh-calm-motion' : ''
      }`}
    >
      <div className="relative flex flex-col lg:block lg:min-h-[540px] xl:min-h-[590px]">
        {/* VISUAL STAGE: Mobile Best-Selling 4-Pack Card Over Empty Right Space + Full-Bleed Cinema on Desktop */}
        <div className="relative w-full min-h-[268px] sm:min-h-[310px] aspect-[16/11.5] sm:aspect-[16/9] lg:min-h-0 lg:aspect-auto lg:absolute lg:inset-0 lg:h-full overflow-hidden">
          <motion.div
            initial={motionReduced ? false : { scale: 1.03, opacity: 0.92 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: LUXURY_EASE }}
            style={
              motionReduced
                ? undefined
                : { y: bgParallaxY, x: photoShiftX, translateY: photoShiftY }
            }
            className="w-full h-full will-change-transform"
          >
            <div className={`w-full h-full relative ${motionReduced ? '' : 'mh-ken-burns'}`}>
              <SmartAssetImage
                slotKey={theme === 'dark' ? 'heroDark' : 'heroLight'}
                customAssets={customAssets}
                alt={
                  lang === 'ar'
                    ? 'مجموعة عطور دار حرمن الفاخرة — 4 قنينات Extrait de Parfum بحجم 30ml مع الفانوس المغربي'
                    : 'Maison Harmane Extrait de Parfum 30ml 4-bottle collection with Moroccan lantern'
                }
                className="w-full h-full object-cover object-[14%_center] sm:object-[16%_center] lg:object-left transition-opacity duration-300"
                eager
                fallbackType="hero"
                theme={theme}
              />
              {customAssets.heroVideo && !motionReduced && (
                <video
                  key={customAssets.heroVideo}
                  src={customAssets.heroVideo}
                  autoPlay
                  loop
                  muted
                  playsInline
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
                />
              )}
            </div>
          </motion.div>

          {/* Cinematic Ambient Layers: Breathing Lantern Glow + Soft Fragrance Mist + Floating Gold Dust */}
          {!motionReduced && (
            <>
              <motion.div
                aria-hidden="true"
                style={{ x: glowShiftX, y: glowShiftY }}
                className="pointer-events-none absolute inset-0"
              >
                <div
                  className="mh-lantern-glow absolute -top-6 left-[6%] sm:left-[9%] lg:left-[8%] w-52 h-52 sm:w-72 sm:h-72 lg:w-96 lg:h-96 rounded-full"
                  style={{
                    background:
                      theme === 'dark'
                        ? 'radial-gradient(circle, rgba(235, 191, 88, 0.36) 0%, rgba(212, 175, 55, 0.12) 45%, transparent 74%)'
                        : 'radial-gradient(circle, rgba(255, 241, 206, 0.55) 0%, rgba(212, 175, 55, 0.14) 48%, transparent 74%)',
                  }}
                />
                {/* Soft Translucent Fragrance Vapor Mist Behind Bottles */}
                <div
                  className="mh-mist-wave absolute bottom-[4%] left-[4%] w-[62%] lg:w-[46%] h-[52%] rounded-full blur-3xl"
                  style={{
                    background:
                      theme === 'dark'
                        ? 'radial-gradient(ellipse at center, rgba(242, 214, 132, 0.24) 0%, rgba(212, 175, 55, 0.08) 48%, transparent 76%)'
                        : 'radial-gradient(ellipse at center, rgba(255, 248, 232, 0.52) 0%, rgba(212, 175, 55, 0.1) 52%, transparent 76%)',
                  }}
                />
              </motion.div>

              <div
                aria-hidden="true"
                className="mh-glass-sheen pointer-events-none absolute inset-y-0 left-0 w-[56%]"
                style={{
                  background:
                    theme === 'dark'
                      ? 'linear-gradient(108deg, transparent 30%, rgba(246, 224, 152, 0.14) 50%, transparent 70%)'
                      : 'linear-gradient(108deg, transparent 30%, rgba(255, 255, 255, 0.42) 50%, transparent 70%)',
                }}
              />

              {/* Subtle Volumetric Diagonal Champagne-Gold Light Rays */}
              <div
                aria-hidden="true"
                className="mh-hero-ray pointer-events-none absolute -top-16 left-[12%] w-24 sm:w-36 h-[140%] blur-xl origin-top"
                style={
                  {
                    '--ray-dur': '11.5s',
                    '--ray-delay': '0s',
                    background:
                      theme === 'dark'
                        ? 'linear-gradient(180deg, rgba(246, 224, 152, 0.24) 0%, rgba(212, 175, 55, 0.08) 48%, transparent 88%)'
                        : 'linear-gradient(180deg, rgba(255, 248, 226, 0.45) 0%, rgba(212, 175, 55, 0.08) 48%, transparent 88%)',
                  } as CSSProperties
                }
              />
              <div
                aria-hidden="true"
                className="mh-hero-ray pointer-events-none absolute -top-20 left-[30%] w-16 sm:w-28 h-[135%] blur-2xl origin-top"
                style={
                  {
                    '--ray-dur': '14.5s',
                    '--ray-delay': '2.4s',
                    background:
                      theme === 'dark'
                        ? 'linear-gradient(180deg, rgba(246, 224, 152, 0.18) 0%, rgba(212, 175, 55, 0.05) 45%, transparent 84%)'
                        : 'linear-gradient(180deg, rgba(255, 252, 240, 0.36) 0%, rgba(212, 175, 55, 0.06) 45%, transparent 84%)',
                  } as CSSProperties
                }
              />

              {/* Floating Ambient Gold Dust Motes Around the Lantern & Bottles */}
              <motion.div
                aria-hidden="true"
                style={{ x: dustShiftX, y: dustShiftY }}
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                {AMBIENT_GOLD_MOTES.map((mote) => (
                  <span
                    key={mote.id}
                    className="mh-gold-mote absolute rounded-full"
                    style={
                      {
                        left: mote.left,
                        top: mote.top,
                        width: mote.size,
                        height: mote.size,
                        '--mote-dur': mote.dur,
                        '--mote-delay': mote.delay,
                        background:
                          theme === 'dark'
                            ? 'radial-gradient(circle, #FFF4C8 0%, #D4AF37 65%, transparent 100%)'
                            : 'radial-gradient(circle, #FFFDF5 0%, #C69725 70%, transparent 100%)',
                        boxShadow:
                          theme === 'dark'
                            ? '0 0 8px rgba(245, 217, 128, 0.65)'
                            : '0 0 6px rgba(198, 151, 37, 0.45)',
                      } as CSSProperties
                    }
                  />
                ))}
              </motion.div>
            </>
          )}

          {/* Mobile Right-Edge Contrast Scrim (Light when Tab Closed so Bottles Shine, Deeper when Expanded) */}
          <div
            aria-hidden="true"
            className="lg:hidden pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
            style={{
              background: heroPlaqueOpen
                ? theme === 'dark'
                  ? 'linear-gradient(270deg, rgba(5, 5, 5, 0.88) 0%, rgba(5, 5, 5, 0.65) 55%, rgba(5, 5, 5, 0.14) 80%, transparent 100%)'
                  : 'linear-gradient(270deg, rgba(247, 241, 232, 0.92) 0%, rgba(247, 241, 232, 0.7) 55%, rgba(247, 241, 232, 0.14) 80%, transparent 100%)'
                : theme === 'dark'
                  ? 'linear-gradient(270deg, rgba(5, 5, 5, 0.56) 0%, rgba(5, 5, 5, 0.18) 26%, transparent 50%)'
                  : 'linear-gradient(270deg, rgba(247, 241, 232, 0.62) 0%, rgba(247, 241, 232, 0.2) 26%, transparent 50%)',
            }}
          />

          {/* Mobile Vertical Best-Selling 4-Pack Tab on Right Edge — Liquid Gold Border + Arrow Beckon + Spritz Mist Open */}
          {heroPackPerfumes.length === 4 && (
            <div
              dir="ltr"
              className="lg:hidden absolute inset-y-0 right-0 z-20 flex items-center justify-end py-3 pointer-events-none"
            >
              <div
                className={`pointer-events-auto relative rounded-l-2xl p-[1.5px] pr-0 shadow-2xl overflow-hidden max-w-[92vw] ${
                  theme === 'dark' ? 'bg-[#D4AF37]/34' : 'bg-[#A67C18]/30'
                }`}
              >
                {/* Rotating Liquid Gold Perimeter Light Trace */}
                {!motionReduced && (
                  <div
                    aria-hidden="true"
                    style={liquidGoldBeamStyle}
                    className="mh-liquid-gold-beam pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px]"
                  />
                )}

                <div
                  onClick={() => {
                    if (heroPlaqueOpen) {
                      setHeroPlaqueTouchTick((t) => t + 1);
                    }
                  }}
                  className={`relative z-10 flex items-stretch rounded-l-[14.5px] backdrop-blur-md overflow-hidden ${
                    theme === 'dark'
                      ? 'bg-[#090806]/90 text-[#FAF5EC]'
                      : 'bg-[#FBF8F3]/95 text-[#141210]'
                  }`}
                >
                  {/* Subtle Periodic Diagonal Glass Shimmer When Closed */}
                  {!heroPlaqueOpen && !motionReduced && (
                    <div
                      aria-hidden="true"
                      className="mh-pack-shimmer pointer-events-none absolute inset-y-0 left-0 w-10 z-20"
                      style={{
                        background:
                          theme === 'dark'
                            ? 'linear-gradient(90deg, transparent 0%, rgba(255, 246, 206, 0.28) 50%, transparent 100%)'
                            : 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.62) 50%, transparent 100%)',
                      }}
                    />
                  )}

                  {/* Horizontally Expanding Pack Details Panel (Unfolds Inside Soft Golden Spritz Mist) */}
                  <AnimatePresence initial={false}>
                    {heroPlaqueOpen && (
                      <motion.div
                        key="mobile-hero-pack-drawer"
                        initial={motionReduced ? { opacity: 0 } : { width: 0, opacity: 0 }}
                        animate={motionReduced ? { opacity: 1 } : { width: 'auto', opacity: 1 }}
                        exit={motionReduced ? { opacity: 0 } : { width: 0, opacity: 0 }}
                        transition={{ duration: 0.44, ease: LUXURY_EASE }}
                        className="relative overflow-hidden"
                      >
                        {/* Dissolving Golden Perfume Mist Veil Inside the Unfolding Pack */}
                        {!motionReduced && (
                          <motion.div
                            aria-hidden="true"
                            initial={{ opacity: 0.85, scale: 0.92 }}
                            animate={{ opacity: 0, scale: 1.1 }}
                            transition={{ duration: 0.92, ease: 'easeOut' }}
                            className="pointer-events-none absolute inset-0 z-20"
                            style={{
                              background:
                                theme === 'dark'
                                  ? 'radial-gradient(ellipse at 82% 45%, rgba(255, 248, 214, 0.72) 0%, rgba(235, 198, 96, 0.36) 44%, rgba(212, 175, 55, 0.1) 76%, transparent 100%)'
                                  : 'radial-gradient(ellipse at 82% 45%, rgba(255, 246, 204, 0.82) 0%, rgba(212, 175, 55, 0.34) 46%, transparent 88%)',
                            }}
                          />
                        )}
                        <div
                          dir={lang === 'ar' ? 'rtl' : 'ltr'}
                          className="w-[228px] min-[380px]:w-[244px] sm:w-[276px] p-2.5 min-[380px]:p-3 sm:p-3.5 space-y-2"
                        >
                        {/* Header: Eyebrow + Price */}
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1 text-[9.5px] min-[380px]:text-[10px] sm:text-xs font-extrabold text-theme-gold">
                            <Crown className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {lang === 'ar'
                                ? 'الباقة الأكثر طلباً · توصيل مجاني'
                                : lang === 'fr'
                                  ? 'Pack Best-Seller · Livraison offerte'
                                  : 'Best-Seller Pack · Free Shipping'}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-1.5 tabular-nums">
                            <span className="font-serif-luxury text-xs min-[380px]:text-sm sm:text-base font-bold truncate">
                              {lang === 'ar'
                                ? `4 عطور × ${heroPackSize}`
                                : `4 × ${heroPackSize}`}
                            </span>
                            <span className="text-xs min-[380px]:text-sm sm:text-base font-extrabold text-theme-gold whitespace-nowrap shrink-0">
                              {heroPackPricing.price} MAD
                            </span>
                          </div>
                        </div>

                        {/* 4 Customizable Perfumes (Tap Any Scent to Swap Directly) */}
                        <div className="space-y-1">
                          <div className="text-[9px] sm:text-[10px] font-semibold text-theme-muted">
                            {lang === 'ar'
                              ? 'اضغط على أي عطر لتبديله مباشرة:'
                              : lang === 'fr'
                                ? 'Touchez un parfum pour le changer :'
                                : 'Tap any scent to swap instantly:'}
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            {heroPackPerfumes.map((p, idx) => (
                              <label
                                key={`m-slot-${idx}`}
                                onClick={(e) => e.stopPropagation()}
                                className={`relative flex items-center gap-0.5 px-1.5 py-1 rounded-lg border text-[9.5px] min-[380px]:text-[10.5px] sm:text-xs font-semibold cursor-pointer transition-colors ${
                                  theme === 'dark'
                                    ? 'border-[#D4AF37]/30 bg-white/6 hover:border-[#D4AF37] text-[#F4ECDC]'
                                    : 'border-[#A67C18]/30 bg-white/85 hover:border-[#A67C18] text-[#231F1A]'
                                }`}
                              >
                                <span className="text-theme-gold font-bold shrink-0">
                                  {idx + 1}.
                                </span>
                                <span className="truncate flex-1">
                                  {getPerfumeDisplayName(p, lang)}
                                </span>
                                <ChevronDown
                                  aria-hidden="true"
                                  className="w-2.5 h-2.5 text-theme-gold shrink-0 pointer-events-none"
                                />
                                <select
                                  aria-label={
                                    lang === 'ar'
                                      ? `تغيير العطر رقم ${idx + 1}`
                                      : `Change perfume ${idx + 1}`
                                  }
                                  value={heroPackSkus[idx]}
                                  onFocus={() => setIsPickingHeroScent(true)}
                                  onBlur={() => setIsPickingHeroScent(false)}
                                  onChange={(e) => handleSwapHeroScent(idx, e.target.value)}
                                  className={`absolute inset-0 w-full h-full opacity-0 cursor-pointer ${
                                    theme === 'dark'
                                      ? 'bg-[#11100D] text-[#FAF5EC]'
                                      : 'bg-[#FBF8F3] text-[#141210]'
                                  }`}
                                >
                                  <optgroup
                                    label={
                                      lang === 'ar'
                                        ? 'عطور رجالية'
                                        : lang === 'fr'
                                          ? 'Homme'
                                          : 'Men'
                                    }
                                  >
                                    {menPerfumes.map((opt) => (
                                      <option key={opt.sku} value={opt.sku}>
                                        {getPerfumeDisplayName(opt, lang)}
                                      </option>
                                    ))}
                                  </optgroup>
                                  <optgroup
                                    label={
                                      lang === 'ar'
                                        ? 'عطور نسائية'
                                        : lang === 'fr'
                                          ? 'Femme'
                                          : 'Women'
                                    }
                                  >
                                    {womenPerfumes.map((opt) => (
                                      <option key={opt.sku} value={opt.sku}>
                                        {getPerfumeDisplayName(opt, lang)}
                                      </option>
                                    ))}
                                  </optgroup>
                                  <optgroup
                                    label={
                                      lang === 'ar'
                                        ? 'نيش وللجنسين'
                                        : lang === 'fr'
                                          ? 'Niche & Unisexe'
                                          : 'Niche & Unisex'
                                    }
                                  >
                                    {unisexPerfumes.map((opt) => (
                                      <option key={opt.sku} value={opt.sku}>
                                        {getPerfumeDisplayName(opt, lang)}
                                      </option>
                                    ))}
                                  </optgroup>
                                </select>
                              </label>
                            ))}
                          </div>
                        </div>

                        {/* Compact Size Switcher */}
                        <div className="grid grid-cols-3 gap-1 tabular-nums">
                          {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                            const available = isSizeAvailableForAllPerfumes(
                              sz,
                              heroPackPerfumes
                            );
                            const isSelected = available && activeHeroPackSize === sz;
                            return (
                              <button
                                key={sz}
                                type="button"
                                aria-disabled={!available}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setHeroPlaqueTouchTick((t) => t + 1);
                                  if (!available) {
                                    triggerUnavailableSizeNotice(sz);
                                    return;
                                  }
                                  setHeroPackSize(sz);
                                }}
                                className={`py-1 rounded-lg border text-[9.5px] min-[380px]:text-[10px] sm:text-[11px] font-extrabold text-center transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                                    : theme === 'dark'
                                      ? available
                                        ? 'border-[#D4AF37]/30 bg-black/40 text-[#E6D9C2]'
                                        : 'border-[#D4AF37]/20 bg-black/30 text-[#E6D9C2]/55 opacity-60 hover:border-[#D4AF37]/45'
                                      : available
                                        ? 'border-[#A67C18]/30 bg-white/70 text-[#2C251D]'
                                        : 'border-[#A67C18]/20 bg-white/50 text-[#2C251D]/55 opacity-60 hover:border-[#A67C18]/45'
                                }`}
                              >
                                {sz}
                              </button>
                            );
                          })}
                        </div>

                        {/* Action Row — "اطلب الباقة الآن" Emerges Crisp & Golden Out of the Mist */}
                        <motion.div
                          initial={motionReduced ? false : { opacity: 0, scale: 0.9, y: 6 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{ delay: 0.14, duration: 0.38, ease: LUXURY_EASE }}
                          className="flex items-center gap-1.5 pt-0.5"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setHeroPlaqueOpen(false);
                              if (onOrderPackNow) {
                                onOrderPackNow(activeHeroPackSize, heroPackSkus);
                              } else {
                                onScrollToPacks();
                              }
                            }}
                            className="relative overflow-hidden flex-1 btn-gold py-1.5 sm:py-2 px-2 rounded-xl text-[10.5px] min-[380px]:text-[11px] sm:text-xs font-extrabold text-center whitespace-nowrap cursor-pointer"
                          >
                            {!motionReduced && (
                              <motion.span
                                aria-hidden="true"
                                initial={{ x: '-130%', opacity: 0 }}
                                animate={{ x: '160%', opacity: [0, 0.9, 0] }}
                                transition={{ delay: 0.24, duration: 0.65, ease: LUXURY_EASE }}
                                className="pointer-events-none absolute inset-y-0 -inset-x-4 skew-x-[-20deg]"
                                style={{
                                  background:
                                    'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.55) 50%, transparent 100%)',
                                }}
                              />
                            )}
                            <span className="relative z-10">
                              {lang === 'ar'
                                ? 'اطلب الباقة الآن'
                                : lang === 'fr'
                                  ? 'Commander le pack'
                                  : 'Order Pack Now'}
                            </span>
                          </button>
                          {onQuickAddPack && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHeroPlaqueOpen(false);
                                onQuickAddPack(heroPackSize, heroPackSkus);
                              }}
                              aria-label={
                                lang === 'ar'
                                  ? 'أضف الباقة للسلة'
                                  : lang === 'fr'
                                    ? 'Ajouter au panier'
                                    : 'Add pack to bag'
                              }
                              className={`p-1.5 sm:p-2 rounded-xl border shrink-0 transition-colors cursor-pointer ${
                                theme === 'dark'
                                  ? 'border-[#D4AF37]/45 bg-black/45 text-[#F3D77D]'
                                  : 'border-[#A67C18]/40 bg-white/80 text-[#8C650D]'
                              }`}
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </motion.div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Vertical Right-Edge Handle with Gentle Beckoning Arrow */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleHeroPlaque();
                  }}
                  aria-expanded={heroPlaqueOpen}
                  aria-label={
                    heroPlaqueOpen
                      ? lang === 'ar'
                        ? 'إغلاق بطاقة الباقة الأكثر طلباً'
                        : 'Close best-selling pack'
                      : lang === 'ar'
                        ? 'فتح بطاقة الباقة الأكثر طلباً'
                        : 'Open best-selling pack'
                  }
                  className={`w-[54px] min-[380px]:w-[58px] shrink-0 px-1.5 py-3 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors hover:bg-[#D4AF37]/10 ${
                    heroPlaqueOpen ? 'border-l border-[#D4AF37]/25' : ''
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 text-theme-gold shrink-0" />

                  <div
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    className="flex flex-col items-center gap-0.5 leading-tight"
                  >
                    <span className="text-[9px] font-bold text-theme-gold">
                      {lang === 'ar'
                        ? 'الأكثر طلباً'
                        : lang === 'fr'
                          ? 'Top Pack'
                          : 'Top Pack'}
                    </span>
                    <span className="text-[10.5px] font-extrabold whitespace-nowrap">
                      {lang === 'ar' ? '4 عطور' : '4 Scents'}
                    </span>
                    <span className="text-[10px] font-extrabold text-theme-gold tabular-nums whitespace-nowrap">
                      {heroPackPricing.price} DH
                    </span>
                  </div>

                  <span
                    className={`w-6 h-6 rounded-full border flex items-center justify-center text-theme-gold transition-colors ${
                      !heroPlaqueOpen && !motionReduced ? 'mh-arrow-halo' : ''
                    } ${
                      theme === 'dark'
                        ? 'border-[#D4AF37]/55 bg-[#D4AF37]/15'
                        : 'border-[#A67C18]/50 bg-[#D4AF37]/20'
                    }`}
                  >
                    <ChevronLeft
                      className={`w-3.5 h-3.5 transition-transform duration-300 ${
                        heroPlaqueOpen
                          ? 'rotate-180'
                          : !motionReduced
                            ? 'mh-arrow-beckon-left'
                            : ''
                      }`}
                    />
                  </span>
                </button>

                {/* Subtle Auto-Close Countdown Hairline Along Bottom Edge (18s, Pauses While Picking) */}
                {heroPlaqueOpen && !motionReduced && !isPickingHeroScent && (
                  <motion.div
                    key={`auto-close-${heroPackSize}-${heroPackSkus.join('-')}-${heroPlaqueTouchTick}`}
                    aria-hidden="true"
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: 18, ease: 'linear' }}
                    className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] origin-right bg-gradient-to-l from-[#D4AF37] via-[#F3D77D] to-transparent"
                  />
                )}
                </div>
              </div>
            </div>
          )}

          {/* Soft Bottom Feather on Mobile so Photo Blends Naturally into Copy */}
          <div
            aria-hidden="true"
            className="lg:hidden pointer-events-none absolute inset-x-0 bottom-0 h-10 z-20"
            style={{
              background:
                'linear-gradient(to top, var(--bg-page) 0%, transparent 100%)',
            }}
          />

          {/* Desktop Right-Side Contrast Scrim (Bottles Stay Vivid & Clear on the Left) */}
          <div
            aria-hidden="true"
            className="hidden lg:block hero-scrim-layer absolute inset-0 pointer-events-none"
          />

          {/* Discreet Calm-Motion Accessibility Toggle (Desktop only so mobile bottle photo stays pure) */}
          {!osReducedMotion && (
            <button
              type="button"
              onClick={() => setUserCalmMotion((prev) => !prev)}
              aria-pressed={motionReduced}
              title={toggleMotionLabel}
              className={`hidden lg:inline-flex absolute bottom-4 left-5 z-20 items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border backdrop-blur-md transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-black/45 border-white/15 text-[#e8dcc8] hover:border-[#D4AF37]/60'
                  : 'bg-white/75 border-[#a67c18]/25 text-[#3b332a] hover:border-[#a67c18]/60'
              }`}
            >
              {motionReduced ? (
                <Sparkles className="w-3 h-3 text-theme-gold shrink-0" />
              ) : (
                <Pause className="w-3 h-3 text-theme-gold shrink-0" />
              )}
              <span className="whitespace-nowrap">{toggleMotionLabel}</span>
            </button>
          )}

          {/* Desktop Expandable Best-Selling 4-Perfume Pack Plaque — Liquid Gold Border + Glass Shimmer + Spritz Mist Open */}
          {heroPackPerfumes.length === 4 && (onQuickAddPack || onOrderPackNow) && (
            <div
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
              className="hidden lg:block absolute top-6 left-6 z-20 w-[296px]"
            >
              <div
                className={`relative rounded-2xl p-[1.5px] shadow-2xl overflow-hidden ${
                  theme === 'dark' ? 'bg-[#D4AF37]/34' : 'bg-[#A67C18]/30'
                }`}
              >
                {/* Rotating Liquid Gold Perimeter Light Trace */}
                {!motionReduced && (
                  <div
                    aria-hidden="true"
                    style={liquidGoldBeamStyle}
                    className="mh-liquid-gold-beam pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px]"
                  />
                )}

                <div
                  className={`relative z-10 rounded-[14.5px] backdrop-blur-md overflow-hidden transition-colors ${
                    theme === 'dark'
                      ? 'bg-[#090806]/90 text-[#FAF5EC]'
                      : 'bg-[#FBF8F3]/95 text-[#141210]'
                  }`}
                >
                  {/* Subtle Periodic Diagonal Glass Shimmer When Closed */}
                  {!heroPlaqueOpen && !motionReduced && (
                    <div
                      aria-hidden="true"
                      className="mh-pack-shimmer pointer-events-none absolute inset-y-0 left-0 w-24 z-20"
                      style={{
                        background:
                          theme === 'dark'
                            ? 'linear-gradient(90deg, transparent 0%, rgba(255, 246, 206, 0.22) 50%, transparent 100%)'
                            : 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.65) 50%, transparent 100%)',
                      }}
                    />
                  )}

                  <button
                    type="button"
                    onClick={handleToggleHeroPlaque}
                    aria-expanded={heroPlaqueOpen}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-start cursor-pointer hover:bg-[#D4AF37]/8 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-theme-gold">
                        <Crown className="w-3 h-3 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'الباقة الأكثر طلباً · توصيل مجاني'
                            : lang === 'fr'
                              ? 'Pack Best-Seller · Livraison offerte'
                              : 'Best-Selling Pack · Free Shipping'}
                        </span>
                      </div>
                      <div className="font-serif-luxury text-sm font-bold truncate mt-0.5">
                        {lang === 'ar'
                          ? `باقة 4 عطور فاخرة × ${heroPackSize}`
                          : lang === 'fr'
                            ? `Pack 4 Parfums × ${heroPackSize}`
                            : `4 Luxury Perfumes × ${heroPackSize}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                      <span className="text-xs font-extrabold text-theme-gold whitespace-nowrap">
                        {heroPackPricing.price} MAD
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-theme-gold transition-transform duration-200 ${
                          heroPlaqueOpen
                            ? 'rotate-180'
                            : !motionReduced
                              ? 'mh-arrow-beckon-down'
                              : ''
                        }`}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {heroPlaqueOpen && (
                      <motion.div
                        key="desktop-hero-pack-body"
                        initial={motionReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        animate={motionReduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                        exit={motionReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.36, ease: LUXURY_EASE }}
                        className="relative overflow-hidden"
                      >
                        {/* Soft Dissolving Golden Perfume Mist Veil on Open */}
                        {!motionReduced && (
                          <motion.div
                            aria-hidden="true"
                            initial={{ opacity: 0.78, scale: 0.94 }}
                            animate={{ opacity: 0, scale: 1.08 }}
                            transition={{ duration: 0.86, ease: 'easeOut' }}
                            className="pointer-events-none absolute inset-0 z-20"
                            style={{
                              background:
                                theme === 'dark'
                                  ? 'radial-gradient(ellipse at 50% 25%, rgba(255, 248, 214, 0.58) 0%, rgba(235, 198, 96, 0.28) 46%, transparent 86%)'
                                  : 'radial-gradient(ellipse at 50% 25%, rgba(255, 246, 204, 0.72) 0%, rgba(212, 175, 55, 0.26) 48%, transparent 88%)',
                            }}
                          />
                        )}
                      <div
                        onClick={() => setHeroPlaqueTouchTick((t) => t + 1)}
                        className="px-3.5 pb-3.5 pt-2.5 border-t border-[#D4AF37]/25 space-y-2.5"
                      >
                    {/* 4 Customizable Iconic Scents (Click Any Slot to Swap Directly) */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-semibold text-theme-muted">
                        {lang === 'ar'
                          ? 'اضغط على أي عطر لتبديله مباشرة:'
                          : lang === 'fr'
                            ? 'Cliquez sur un parfum pour le changer :'
                            : 'Click any scent to swap instantly:'}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {heroPackPerfumes.map((p, idx) => (
                          <label
                            key={`d-slot-${idx}`}
                            className="relative flex items-center gap-1 px-2 py-1.5 rounded-lg border border-theme hover:border-[#D4AF37] bg-theme-elevated/75 text-[11px] font-semibold text-theme-primary cursor-pointer transition-colors"
                          >
                            <span className="text-theme-gold font-bold shrink-0">
                              0{idx + 1}.
                            </span>
                            <span className="truncate flex-1">
                              {getPerfumeDisplayName(p, lang)}
                            </span>
                            <ChevronDown
                              aria-hidden="true"
                              className="w-3 h-3 text-theme-gold shrink-0 pointer-events-none"
                            />
                            <select
                              aria-label={
                                lang === 'ar'
                                  ? `تغيير العطر رقم ${idx + 1}`
                                  : `Change perfume ${idx + 1}`
                              }
                              value={heroPackSkus[idx]}
                              onFocus={() => setIsPickingHeroScent(true)}
                              onBlur={() => setIsPickingHeroScent(false)}
                              onChange={(e) => handleSwapHeroScent(idx, e.target.value)}
                              className={`absolute inset-0 w-full h-full opacity-0 cursor-pointer ${
                                theme === 'dark'
                                  ? 'bg-[#11100D] text-[#FAF5EC]'
                                  : 'bg-[#FBF8F3] text-[#141210]'
                              }`}
                            >
                              <optgroup
                                label={
                                  lang === 'ar'
                                    ? 'عطور رجالية'
                                    : lang === 'fr'
                                      ? 'Homme'
                                      : 'Men'
                                }
                              >
                                {menPerfumes.map((opt) => (
                                  <option key={opt.sku} value={opt.sku}>
                                    {getPerfumeDisplayName(opt, lang)}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup
                                label={
                                  lang === 'ar'
                                    ? 'عطور نسائية'
                                    : lang === 'fr'
                                      ? 'Femme'
                                      : 'Women'
                                }
                              >
                                {womenPerfumes.map((opt) => (
                                  <option key={opt.sku} value={opt.sku}>
                                    {getPerfumeDisplayName(opt, lang)}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup
                                label={
                                  lang === 'ar'
                                    ? 'نيش وللجنسين'
                                    : lang === 'fr'
                                      ? 'Niche & Unisexe'
                                      : 'Niche & Unisex'
                                }
                              >
                                {unisexPerfumes.map((opt) => (
                                  <option key={opt.sku} value={opt.sku}>
                                    {getPerfumeDisplayName(opt, lang)}
                                  </option>
                                ))}
                              </optgroup>
                            </select>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Pack Size Selector */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                        const available = isSizeAvailableForAllPerfumes(
                          sz,
                          heroPackPerfumes
                        );
                        const isSelected = available && activeHeroPackSize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            aria-disabled={!available}
                            onClick={() => {
                              setHeroPlaqueTouchTick((t) => t + 1);
                              if (!available) {
                                triggerUnavailableSizeNotice(sz);
                                return;
                              }
                              setHeroPackSize(sz);
                            }}
                            className={`py-1.5 px-1.5 rounded-xl border text-center transition-colors cursor-pointer tabular-nums ${
                              isSelected
                                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                                : available
                                  ? 'border-[#D4AF37]/35 bg-theme-elevated/75 hover:border-[#D4AF37]'
                                  : 'border-[#D4AF37]/20 bg-theme-elevated/45 text-theme-muted/65 opacity-60 hover:border-[#D4AF37]/50'
                            }`}
                          >
                            <div className="text-[10px] font-bold opacity-85">4 × {sz}</div>
                            <div className="text-[11px] font-extrabold">
                              {STORE_CONFIG.pack4Prices[sz].price} MAD
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Direct Actions */}
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      {onOrderPackNow && (
                        <button
                          type="button"
                          onClick={() => {
                            setHeroPlaqueOpen(false);
                            onOrderPackNow(activeHeroPackSize, heroPackSkus);
                          }}
                          className="btn-gold py-2 px-2.5 rounded-xl text-[11px] font-extrabold text-center cursor-pointer"
                        >
                          {lang === 'ar'
                            ? 'اطلب الباقة الآن'
                            : lang === 'fr'
                              ? 'Commander'
                              : 'Order Pack'}
                        </button>
                      )}
                      {onQuickAddPack && (
                        <button
                          type="button"
                          onClick={() => {
                            setHeroPlaqueOpen(false);
                            onQuickAddPack(activeHeroPackSize, heroPackSkus);
                          }}
                          className="py-2 px-2.5 rounded-xl border border-[#D4AF37]/45 bg-theme-elevated/80 hover:border-[#D4AF37] text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                          <span>
                            {lang === 'ar' ? 'أضف للسلة' : lang === 'fr' ? 'Panier' : 'Add'}
                          </span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={onScrollToPacks}
                      className="w-full pt-0.5 text-[11px] font-bold text-theme-gold hover:underline text-center cursor-pointer"
                    >
                      {lang === 'ar'
                        ? 'أو خصّص عطورك الأربعة بنفسك ↓'
                        : lang === 'fr'
                          ? 'Ou composer vos 4 parfums sur-mesure ↓'
                          : 'Or customize your own 4 scents ↓'}
                    </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* EDITORIAL COPY ZONE (Clean Compact Stack Below Image on Mobile, Above-the-Fold Frame on Desktop) */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-7 lg:py-12 xl:py-14 flex items-center lg:min-h-[540px] xl:min-h-[590px]">
          <div
            className={`w-full max-w-xl space-y-3 sm:space-y-4 text-start ${
              lang === 'ar' ? 'lg:me-auto' : 'lg:ms-auto'
            }`}
          >
            {/* Refined Single-Line Heritage Eyebrow (Desktop only; mobile already shows brand mark on hero visual) */}
            <motion.div
              initial={motionReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.04, ease: LUXURY_EASE }}
              className="hidden lg:flex items-center gap-2.5 text-xs font-bold tracking-[0.14em] text-theme-gold"
            >
              <span className="h-px w-6 bg-[#D4AF37]/70 shrink-0" aria-hidden="true" />
              <span dir="ltr">{liveTagline}</span>
            </motion.div>

            {/* Primary Display Headline */}
            <motion.h1
              initial={motionReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: LUXURY_EASE }}
              className="font-serif-luxury font-bold leading-[1.16] text-theme-primary [text-wrap:balance]"
              style={{ fontSize: 'clamp(1.6rem, 4.1vw, 3.6rem)' }}
            >
              <span>{liveHeadline}</span>
              <span className="block text-theme-gold mt-0.5 sm:mt-1">Extrait de Parfum</span>
            </motion.h1>

            {/* Editorial Subtitle */}
            <motion.p
              initial={motionReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16, ease: LUXURY_EASE }}
              className="text-sm sm:text-base text-theme-secondary leading-relaxed max-w-lg"
            >
              {liveSubheadline}
            </motion.p>

            {/* Clean Unboxed Transparent Pricing Line */}
            <motion.div
              initial={motionReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.22, ease: LUXURY_EASE }}
              className="flex flex-wrap items-center gap-x-3.5 sm:gap-x-4 gap-y-1 py-2.5 border-y border-theme/80 text-xs sm:text-sm font-bold tabular-nums"
            >
              {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz, idx) => {
                const available = isBottleSizeAvailable(sz);
                const price = STORE_CONFIG.prices[sz];
                return (
                  <span key={sz} className="inline-flex items-center gap-x-3.5 sm:gap-x-4">
                    {idx > 0 && (
                      <span className="text-theme-muted" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {available ? (
                      <span>
                        <span className="text-theme-muted">{sz}</span>{' '}
                        <span className="text-theme-gold">{price} MAD</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-disabled="true"
                        onClick={() => triggerUnavailableSizeNotice(sz)}
                        className="inline-flex items-center gap-1 hover:opacity-100 opacity-55 transition-opacity cursor-pointer"
                      >
                        <span className="text-theme-muted line-through">{sz}</span>{' '}
                        <span className="text-theme-muted">{price} MAD</span>
                      </button>
                    )}
                  </span>
                );
              })}
            </motion.div>

            {/* Focused Two-Button Action Row + Subtle Direct WhatsApp Link */}
            <motion.div
              initial={motionReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.28, ease: LUXURY_EASE }}
              className="space-y-2.5 pt-1"
            >
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5">
                <MagneticButton className="w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onScrollToPacks}
                    className="w-full btn-gold btn-gold-shimmer min-h-[48px] px-5 sm:px-7 py-3 rounded-2xl font-extrabold text-sm sm:text-base shadow-lg text-center cursor-pointer"
                  >
                    {translate(lang, 'heroCtaPacks')}
                  </button>
                </MagneticButton>
                <button
                  type="button"
                  onClick={onScrollToCatalog}
                  className="min-h-[48px] px-5 sm:px-6 py-3 rounded-2xl border border-theme-strong bg-theme-card/85 backdrop-blur-md hover:border-[#D4AF37] text-theme-primary font-bold text-sm sm:text-base transition-colors text-center cursor-pointer"
                >
                  {translate(lang, 'heroCtaExplore')}
                </button>
              </div>

              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-500 hover:underline underline-offset-4 transition-colors pt-0.5"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'أو تواصل واطلب مباشرة عبر واتساب'
                    : lang === 'fr'
                      ? 'Ou commandez directement sur WhatsApp'
                      : 'Or order directly on WhatsApp'}
                </span>
                <span dir="ltr" className="inline-block tabular-nums font-extrabold">
                  ({waDisplay})
                </span>
              </a>
            </motion.div>

            {/* Honest Factual Proof Metadata (Clean Unboxed Text) */}
            <motion.div
              initial={motionReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.34, ease: LUXURY_EASE }}
              className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs font-semibold text-theme-secondary tabular-nums"
            >
              <span>
                <strong className="text-theme-gold font-extrabold">
                  {PERFUMES.length}
                </strong>{' '}
                {lang === 'ar'
                  ? 'عطر Extrait'
                  : lang === 'fr'
                    ? 'Extraits de Parfum'
                    : 'Extrait Perfumes'}
              </span>
              <span className="text-theme-muted" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-theme-gold font-extrabold">
                  {MOROCCAN_CITIES.length}
                </strong>{' '}
                {lang === 'ar'
                  ? 'مدينة مغربية'
                  : lang === 'fr'
                    ? 'villes au Maroc'
                    : 'Moroccan Cities'}
              </span>
              <span className="text-theme-muted" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-theme-gold font-extrabold">30%</strong>{' '}
                Extrait
              </span>
              <span className="text-theme-muted" aria-hidden="true">
                ·
              </span>
              <span>
                {lang === 'ar'
                  ? 'فحص الطرد قبل الأداء'
                  : lang === 'fr'
                    ? 'Vérification avant paiement'
                    : 'Inspect Before Paying'}
              </span>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
