import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Pause, Sparkles } from 'lucide-react';
import { MOROCCAN_CITIES, PERFUMES, STORE_CONFIG } from '../data/products';
import { translate } from '../data/translations';
import type { BrandLiveConfig, CustomAssetsMap, Language, Theme } from '../types/store';
import { SmartAssetImage } from './BrandVisuals';
import { LUXURY_EASE, MagneticButton } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface HeroSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  brandConfig?: BrandLiveConfig;
  onScrollToPacks: () => void;
  onScrollToCatalog: () => void;
}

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
}: HeroSectionProps) {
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
        {/* VISUAL STAGE: Prominent Mobile Side Typography Over Empty Right Space + Full-Bleed Cinema on Desktop */}
        <div className="relative w-full aspect-[16/10.5] sm:aspect-[16/9] lg:aspect-auto lg:absolute lg:inset-0 lg:h-full overflow-hidden">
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
                    ? 'مجموعة عطور ميزون حرمن الفاخرة — 4 قنينات Extrait de Parfum بحجم 30ml مع الفانوس المغربي'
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

          {/* Mobile Right-Side Contrast Scrim (Keeps Bottles on Left Clear while Framing Prominent Copy on Right) */}
          <div
            aria-hidden="true"
            className="lg:hidden pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                theme === 'dark'
                  ? 'linear-gradient(270deg, rgba(5, 5, 5, 0.9) 0%, rgba(5, 5, 5, 0.62) 44%, rgba(5, 5, 5, 0.1) 68%, transparent 100%)'
                  : 'linear-gradient(270deg, rgba(247, 241, 232, 0.94) 0%, rgba(247, 241, 232, 0.72) 44%, rgba(247, 241, 232, 0.12) 68%, transparent 100%)',
            }}
          />

          {/* Prominent Mobile Side Typography Over Empty Right Space of Hero Visual */}
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="lg:hidden absolute inset-y-0 right-0 z-20 w-[56%] sm:w-[50%] flex flex-col justify-center items-start text-start px-3.5 min-[380px]:px-4 sm:px-6 pb-5"
          >
            <div className="space-y-1.5 sm:space-y-2 max-w-full">
              <div className="flex items-center gap-1.5 text-[10px] min-[380px]:text-[11px] font-extrabold tracking-[0.16em] uppercase text-theme-gold">
                <span className="h-px w-4 bg-[#D4AF37] shrink-0" aria-hidden="true" />
                <span dir="ltr">MAISON HARMANE</span>
              </div>

              <div
                className={`font-serif-luxury font-bold leading-[1.12] text-xl min-[380px]:text-2xl sm:text-3xl [text-wrap:balance] ${
                  theme === 'dark'
                    ? 'text-[#FAF5EC] drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]'
                    : 'text-[#141210]'
                }`}
              >
                {lang === 'ar'
                  ? 'فخامة العطر الملكي'
                  : lang === 'fr'
                    ? 'Haute Parfumerie'
                    : 'Royal Luxury Scents'}
                <span className="block text-theme-gold text-base min-[380px]:text-lg sm:text-2xl mt-0.5 font-extrabold">
                  Extrait de Parfum 30%
                </span>
              </div>

              <div className="pt-0.5 space-y-0.5 tabular-nums">
                <div
                  className={`text-xs min-[380px]:text-sm sm:text-base font-extrabold ${
                    theme === 'dark' ? 'text-[#F3D77D]' : 'text-[#8C650D]'
                  }`}
                >
                  {lang === 'ar'
                    ? 'ابتداءً من 50 درهم فقط'
                    : lang === 'fr'
                      ? 'Dès 50 MAD seulement'
                      : 'Starting from 50 MAD'}
                </div>
                <div
                  className={`text-[10px] min-[380px]:text-[11px] sm:text-xs font-bold ${
                    theme === 'dark' ? 'text-[#E5DAC8]' : 'text-[#4A4238]'
                  }`}
                >
                  {lang === 'ar'
                    ? '4 عطور بـ 200 درهم · توصيل مجاني'
                    : lang === 'fr'
                      ? 'Pack 4 · 200 MAD · Livraison offerte'
                      : '4-Pack · 200 MAD · Free Delivery'}
                </div>
              </div>
            </div>
          </div>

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
              <span className="hidden lg:block text-theme-gold mt-1">Extrait de Parfum</span>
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
              <span>
                <span className="text-theme-muted">30ml</span>{' '}
                <span className="text-theme-gold">50 MAD</span>
              </span>
              <span className="text-theme-muted" aria-hidden="true">
                ·
              </span>
              <span>
                <span className="text-theme-muted">50ml</span>{' '}
                <span className="text-theme-gold">80 MAD</span>
              </span>
              <span className="text-theme-muted" aria-hidden="true">
                ·
              </span>
              <span>
                <span className="text-theme-muted">100ml</span>{' '}
                <span className="text-theme-gold">120 MAD</span>
              </span>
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
