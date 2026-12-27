import { useEffect, useId, useMemo, useState } from 'react';
import { Clock, Eye, Moon, ShoppingBag, Sparkles, Sun, Sunrise, Sunset } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  getPerfumeBySku,
  getPerfumeDisplayName,
  getPerfumeProfile,
  getPerfumeSizePrice,
} from '../data/products';
import {
  TIME_MOMENTS,
  getLiveClockDisplay,
  getLiveTimeMoment,
  getTimeMomentById,
  type TimeMomentId,
} from '../data/momentsAndMaterials';
import type { BottleSize, CustomAssetsMap, Language, Perfume, Theme } from '../types/store';
import { playSoftTap } from '../utils/luxurySound';
import { getDefaultAvailableSize, useStoreSizeAvailability } from '../utils/sizeAvailability';
import { LuxuryStudioStage, PerfumeImage } from './BrandVisuals';
import { LUXURY_EASE } from './LuxuryMotion';

/**
 * Self-Drawing Golden Moroccan Pointed-Horseshoe Arch Frame
 * Smoothly draws its golden SVG outline on scroll into view (respecting prefers-reduced-motion).
 * Supports both 'solid' (cards, portals, filled pack slots) and 'dashed' (empty 4-pack slots).
 */
interface MoroccanArchFrameProps {
  variant?: 'solid' | 'dashed';
  active?: boolean;
  animateOnView?: boolean;
  delay?: number;
  className?: string;
}

// Pointed Moroccan horseshoe arch contour designed to hug .arch-niche cleanly
const MOROCCAN_OUTER_ARCH_PATH =
  'M 10 256 L 10 112 C 10 56, 48 22, 100 6 C 152 22, 190 56, 190 112 L 190 256 Q 190 260, 186 260 L 14 260 Q 10 260, 10 256 Z';
const MOROCCAN_INNER_CROWN_PATH =
  'M 17 114 C 17 63, 52 31, 100 15 C 148 31, 183 63, 183 114';

export function MoroccanArchFrame({
  variant = 'solid',
  active = false,
  animateOnView = true,
  delay = 0,
  className = '',
}: MoroccanArchFrameProps) {
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const gradId = `mhArchGrad-${uid}`;

  const strokeWidth = active ? 2.1 : variant === 'dashed' ? 1.55 : 1.5;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 266"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5DE93" />
          <stop offset="48%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A67C18" />
        </linearGradient>
      </defs>

      {variant === 'dashed' ? (
        <>
          <path
            d={MOROCCAN_OUTER_ARCH_PATH}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeDasharray="4.5 5"
            strokeLinecap="round"
            opacity={active ? 0.92 : 0.62}
            className="transition-opacity duration-300 group-hover:opacity-95"
          />
          <circle cx="100" cy="6" r="2.1" fill="#D4AF37" opacity="0.65" />
        </>
      ) : (
        <>
          <motion.path
            d={MOROCCAN_OUTER_ARCH_PATH}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={
              prefersReducedMotion || !animateOnView
                ? { pathLength: 1, opacity: active ? 1 : 0.78 }
                : { pathLength: 0, opacity: 0.35 }
            }
            whileInView={{ pathLength: 1, opacity: active ? 1 : 0.85 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              pathLength: { duration: 1.05, delay, ease: LUXURY_EASE },
              opacity: { duration: 0.45, delay },
            }}
            style={
              active
                ? { filter: 'drop-shadow(0 0 5px rgba(212, 175, 55, 0.5))' }
                : undefined
            }
          />
          <motion.path
            d={MOROCCAN_INNER_CROWN_PATH}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={0.9}
            strokeLinecap="round"
            initial={
              prefersReducedMotion || !animateOnView
                ? { pathLength: 1, opacity: active ? 0.68 : 0.4 }
                : { pathLength: 0, opacity: 0 }
            }
            whileInView={{ pathLength: 1, opacity: active ? 0.68 : 0.4 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              pathLength: { duration: 0.9, delay: delay + 0.18, ease: LUXURY_EASE },
              opacity: { duration: 0.4, delay: delay + 0.18 },
            }}
          />
          <motion.circle
            cx="100"
            cy="6"
            r={active ? 2.4 : 1.8}
            fill="#F3D77D"
            initial={prefersReducedMotion || !animateOnView ? { scale: 1, opacity: 0.9 } : { scale: 0, opacity: 0 }}
            whileInView={{ scale: 1, opacity: active ? 1 : 0.8 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: delay + 0.55, ease: LUXURY_EASE }}
          />
        </>
      )}
    </svg>
  );
}

/**
 * Poetic Word-by-Word Editorial Reveal
 * Gently reveals luxury editorial lines word-by-word on scroll, preserving natural RTL Arabic rhythm.
 */
interface PoeticWordRevealProps {
  text: string;
  className?: string;
  as?: 'p' | 'h2' | 'h3' | 'blockquote';
  delay?: number;
}

export function PoeticWordReveal({
  text,
  className = '',
  as = 'p',
  delay = 0,
}: PoeticWordRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const words = useMemo(() => text.trim().split(/\s+/), [text]);

  if (prefersReducedMotion) {
    const Tag = as;
    return <Tag className={className}>{text}</Tag>;
  }

  const MotionTag =
    as === 'h2'
      ? motion.h2
      : as === 'h3'
        ? motion.h3
        : as === 'blockquote'
          ? motion.blockquote
          : motion.p;

  return (
    <MotionTag
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.35 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: delay,
            staggerChildren: 0.048,
          },
        },
      }}
      className={className}
    >
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.45, ease: LUXURY_EASE },
            },
          }}
          className="inline-block"
        >
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </MotionTag>
  );
}

/**
 * Animated Golden Celestial Sky Arc SVG (Dawn · Noon · Evening · Night)
 */
interface CelestialSkyArcProps {
  activeMoment: TimeMomentId;
  liveMoment: TimeMomentId;
  lang: Language;
  onSelectMoment: (id: TimeMomentId) => void;
}

export function CelestialSkyArc({
  activeMoment,
  liveMoment,
  lang,
  onSelectMoment,
}: CelestialSkyArcProps) {
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const current = getTimeMomentById(activeMoment);

  return (
    <div className="w-full max-w-xl mx-auto select-none">
      <svg
        viewBox="0 0 420 136"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={
          lang === 'ar'
            ? 'قوس السماء الذهبي لأوقات اليوم الأربعة'
            : lang === 'fr'
              ? 'Arc céleste doré des quatre moments de la journée'
              : 'Golden celestial sky arc for the four moments of the day'
        }
      >
        <defs>
          <linearGradient id={`skyArcStroke-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#F3D77D" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.22" />
          </linearGradient>
          <radialGradient id={`orbGlow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F8E29B" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Horizon line */}
        <line
          x1="22"
          y1="112"
          x2="398"
          y2="112"
          stroke={`url(#skyArcStroke-${uid})`}
          strokeWidth="1"
        />

        {/* Delicate outer Moroccan architectural celestial arch */}
        <motion.path
          d="M 36 112 Q 210 -8 384 112"
          fill="none"
          stroke={`url(#skyArcStroke-${uid})`}
          strokeWidth="1.25"
          strokeDasharray="3.5 5.5"
          initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 1.15, ease: LUXURY_EASE }}
        />

        {/* Subtle inner solid golden arc */}
        <motion.path
          d="M 52 112 Q 210 10 368 112"
          fill="none"
          stroke="#D4AF37"
          strokeOpacity="0.24"
          strokeWidth="1"
          initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 1.0, delay: 0.12, ease: LUXURY_EASE }}
        />

        {/* Twinkling stars on night side */}
        {[
          { x: 312, y: 28, r: 1.5, d: 0 },
          { x: 344, y: 40, r: 1.9, d: 0.4 },
          { x: 374, y: 54, r: 1.3, d: 0.8 },
          { x: 288, y: 20, r: 1.2, d: 1.1 },
        ].map((star, idx) => (
          <motion.circle
            key={idx}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill="#F3D77D"
            animate={{
              opacity:
                activeMoment === 'night'
                  ? prefersReducedMotion
                    ? 0.9
                    : [0.35, 1, 0.45]
                  : activeMoment === 'evening'
                    ? 0.45
                    : 0.14,
            }}
            transition={{
              duration: 2.6,
              repeat: activeMoment === 'night' && !prefersReducedMotion ? Infinity : 0,
              delay: star.d,
              ease: 'easeInOut',
            }}
          />
        ))}

        {/* 4 Interactive Milestone Nodes along the Arc */}
        {TIME_MOMENTS.map((m) => {
          const isSelected = m.id === activeMoment;
          const isLive = m.id === liveMoment;
          return (
            <g
              key={m.id}
              onClick={() => {
                playSoftTap();
                onSelectMoment(m.id);
              }}
              className="cursor-pointer"
            >
              <circle cx={m.arcX} cy={m.arcY} r="14" fill="transparent" />
              <circle
                cx={m.arcX}
                cy={m.arcY}
                r={isSelected ? 4.2 : 3}
                fill={isSelected ? '#F5DE93' : '#D4AF37'}
                fillOpacity={isSelected ? 1 : 0.48}
              />
              {isLive && !isSelected && (
                <circle
                  cx={m.arcX}
                  cy={m.arcY}
                  r="7"
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="1"
                  strokeOpacity="0.55"
                />
              )}
              <text
                x={m.arcX}
                y={128}
                textAnchor="middle"
                fill="currentColor"
                className={`text-[10.5px] font-bold transition-colors ${
                  isSelected ? 'text-theme-gold' : 'text-theme-muted'
                }`}
              >
                {m.shortLabel[lang]}
              </text>
            </g>
          );
        })}

        {/* Animated Active Celestial Body (Sun or Crescent Moon) */}
        <motion.g
          initial={false}
          animate={{ x: current.arcX, y: current.arcY }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 135, damping: 20, mass: 0.9 }
          }
        >
          <circle cx="0" cy="0" r="24" fill={`url(#orbGlow-${uid})`} />

          {current.isNightCelestial ? (
            <g>
              {/* Golden Crescent Moon */}
              <path
                d="M 3 -9 A 9.5 9.5 0 1 0 9.2 6.8 A 7.4 7.4 0 1 1 3 -9 Z"
                fill="#F5DE93"
                stroke="#D4AF37"
                strokeWidth="0.8"
              />
              {/* Companion star */}
              <path
                d="M 8 -7 L 9.1 -4.6 L 11.5 -3.5 L 9.1 -2.4 L 8 0 L 6.9 -2.4 L 4.5 -3.5 L 6.9 -4.6 Z"
                fill="#F5DE93"
              />
            </g>
          ) : (
            <g>
              {/* Radiant Sun Rays */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="-11.5"
                  x2="0"
                  y2={activeMoment === 'noon' ? '-16.5' : '-14.5'}
                  stroke="#F3D77D"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  transform={`rotate(${deg})`}
                  opacity={activeMoment === 'noon' ? 0.95 : 0.78}
                />
              ))}
              <circle
                cx="0"
                cy="0"
                r={activeMoment === 'noon' ? 8.5 : 7.5}
                fill="#F5DE93"
                stroke="#D4AF37"
                strokeWidth="1.2"
              />
            </g>
          )}
        </motion.g>
      </svg>
    </div>
  );
}

/**
 * Flagship "للنهار، وللمساء" Interactive 4-Moments Fragrance Experience
 * Live clock-aware showcase with animated sky arc, poetic word reveal, and Moroccan arch cards.
 */
interface DayNightMomentsSectionProps {
  lang: Language;
  theme: Theme;
  catalogVersion?: number;
  customAssets: CustomAssetsMap;
  externalMomentRequest?: { id: TimeMomentId; seq: number } | null;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size: BottleSize) => void;
}

const MOMENT_ICONS: Record<TimeMomentId, typeof Sunrise> = {
  dawn: Sunrise,
  noon: Sun,
  evening: Sunset,
  night: Moon,
};

export function DayNightMomentsSection({
  lang,
  theme,
  catalogVersion = 0,
  customAssets,
  externalMomentRequest,
  onOpenProduct,
  onQuickAddPerfume,
}: DayNightMomentsSectionProps) {
  useStoreSizeAvailability();
  const [liveMoment, setLiveMoment] = useState<TimeMomentId>(() => getLiveTimeMoment());
  const [liveTimeText, setLiveTimeText] = useState<string>(() => getLiveClockDisplay(lang));
  const [activeMoment, setActiveMoment] = useState<TimeMomentId>(() => getLiveTimeMoment());

  useEffect(() => {
    const refreshClock = () => {
      setLiveMoment(getLiveTimeMoment());
      setLiveTimeText(getLiveClockDisplay(lang));
    };
    refreshClock();
    const timer = window.setInterval(refreshClock, 60_000);
    return () => window.clearInterval(timer);
  }, [lang]);

  useEffect(() => {
    if (externalMomentRequest?.id) {
      setActiveMoment(externalMomentRequest.id);
    }
  }, [externalMomentRequest]);

  const currentMomentConfig = getTimeMomentById(activeMoment);
  const liveMomentConfig = getTimeMomentById(liveMoment);
  const momentPerfumes = useMemo(() => {
    void catalogVersion;
    return currentMomentConfig.skus
      .map((sku) => getPerfumeBySku(sku))
      .filter((p): p is Perfume => Boolean(p))
      .slice(0, 4);
  }, [currentMomentConfig, catalogVersion]);

  const poeticStatement =
    lang === 'ar'
      ? 'يُلبَس الصباحُ خفيفًا، ويُلبَس الليلُ عميقًا. وبينهما، لكلّ ساعةٍ عطرُها.'
      : lang === 'fr'
        ? 'Le matin se porte léger, la nuit se porte profonde. Entre les deux, chaque heure a son parfum.'
        : 'Morning is worn light, night is worn deep. Between them, every hour has its own scent.';

  const isViewingLiveHour = activeMoment === liveMoment;

  return (
    <section
      id="dayNightMomentsSection"
      className="py-12 sm:py-18 border-b border-theme bg-theme-elevated moroccan-pattern scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7 sm:space-y-9">
        {/* Editorial Heading + Poetic Word-by-Word Reveal + Live Hour Shortcut */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 text-theme-gold tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'إيقاع العطر المغربي'
                  : lang === 'fr'
                    ? 'Rythme Olfactif'
                    : 'Olfactory Rhythm'}
              </span>
            </span>
            <span className="text-theme-muted" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setActiveMoment(liveMoment);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                isViewingLiveHour
                  ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                  : 'border-theme-strong bg-theme-card text-theme-primary hover:border-[#D4AF37] hover:text-theme-gold'
              }`}
            >
              <Clock className="w-3 h-3 text-theme-gold shrink-0" />
              <span>
                {lang === 'ar'
                  ? `عطر هذه الساعة (${liveMomentConfig.shortLabel.ar} · ${liveTimeText})`
                  : lang === 'fr'
                    ? `Parfum de cette heure (${liveMomentConfig.shortLabel.fr} · ${liveTimeText})`
                    : `Scent of This Hour (${liveMomentConfig.shortLabel.en} · ${liveTimeText})`}
              </span>
            </button>
          </div>

          <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary [text-wrap:balance]">
            {lang === 'ar'
              ? 'للنهار، وللمساء'
              : lang === 'fr'
                ? 'Pour le Jour, Pour la Nuit'
                : 'For Day, For Night'}
          </h2>

          <PoeticWordReveal
            text={poeticStatement}
            as="p"
            className="font-serif-luxury text-base sm:text-xl text-theme-secondary leading-relaxed max-w-2xl mx-auto"
          />
        </div>

        {/* Golden Celestial Sky Arc + 4-Moment Interactive Selector */}
        <div className="rounded-3xl border border-theme-strong bg-theme-card/95 p-4 sm:p-6 lg:p-7 shadow-luxury space-y-6">
          <div className="space-y-4">
            <CelestialSkyArc
              activeMoment={activeMoment}
              liveMoment={liveMoment}
              lang={lang}
              onSelectMoment={setActiveMoment}
            />

            {/* 4-Moment Tactile Dial */}
            <div
              role="tablist"
              aria-label={lang === 'ar' ? 'أوقات اليوم العطرية' : 'Four moments of the day'}
              className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3"
            >
              {TIME_MOMENTS.map((moment) => {
                const Icon = MOMENT_ICONS[moment.id];
                const isSelected = activeMoment === moment.id;
                const isLive = liveMoment === moment.id;
                return (
                  <button
                    key={moment.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      playSoftTap();
                      setActiveMoment(moment.id);
                    }}
                    className={`relative rounded-2xl border px-3 py-2.5 sm:px-4 sm:py-3 text-start transition-all duration-300 cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-[0_10px_24px_rgba(212,175,55,0.28)]'
                        : 'border-theme bg-theme-elevated text-theme-primary hover:border-theme-strong'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-[#050505]' : 'text-theme-gold'
                          }`}
                        />
                        <span className="font-serif-luxury text-sm sm:text-base font-bold truncate">
                          {moment.shortLabel[lang]}
                        </span>
                      </div>
                      <div
                        dir="ltr"
                        className={`text-[10.5px] font-semibold tabular-nums mt-0.5 ${
                          isSelected ? 'text-[#050505]/80' : 'text-theme-muted'
                        }`}
                      >
                        {moment.hoursLabel[lang]}
                      </div>
                    </div>

                    {isLive && (
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#050505]/15 text-[#050505]'
                            : 'bg-theme-badge text-theme-gold border border-[#D4AF37]/40'
                        }`}
                      >
                        {lang === 'ar' ? 'الآن' : lang === 'fr' ? 'Maintenant' : 'Now'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Moment Poetic Header + 4 Moroccan-Arch Curated Perfume Cards */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeMoment}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: LUXURY_EASE }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-theme">
                <div className="space-y-1">
                  <div className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary">
                    {currentMomentConfig.title[lang]}
                  </div>
                  <p className="text-xs sm:text-sm text-theme-secondary">
                    {currentMomentConfig.poeticLine[lang]}
                  </p>
                </div>
                <div className="text-[11px] sm:text-xs font-semibold text-theme-gold">
                  {currentMomentConfig.wearNote[lang]}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {momentPerfumes.map((perfume, idx) => {
                  const defaultSize = getDefaultAvailableSize(perfume);
                  const price = getPerfumeSizePrice(perfume, defaultSize);
                  const profile = getPerfumeProfile(perfume);
                  const displayName = getPerfumeDisplayName(perfume, lang);
                  return (
                    <article
                      key={perfume.sku}
                      className="group rounded-3xl border border-theme hover:border-theme-strong bg-theme-elevated p-2.5 sm:p-3 flex flex-col justify-between gap-2.5 transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-luxury"
                    >
                      {/* Clean Moroccan Arch Outer Frame */}
                      <div
                        className={`relative arch-niche mh-arch-sheen aspect-[3/4] w-full overflow-hidden border transition-colors duration-300 ${
                          idx === 0 && isViewingLiveHour
                            ? 'border-[#D4AF37]/80 group-hover:border-[#D4AF37]'
                            : 'border-[#D4AF37]/40 group-hover:border-[#D4AF37]/75'
                        }`}
                      >
                        <LuxuryStudioStage shelfHeightClass="h-[24%]" />
                        <button
                          type="button"
                          onClick={() => onOpenProduct(perfume.sku)}
                          aria-label={displayName}
                          className="relative z-[2] w-full h-full block cursor-pointer"
                        >
                          <PerfumeImage
                            perfume={perfume}
                            theme={theme}
                            customAssets={customAssets}
                            alt={perfume.imageAlt?.[lang] || perfume.name}
                            noBackdrop
                            padWhenNoBackdrop
                            bottlePaddingClass="px-[13%] pt-[9%] pb-[10%]"
                            className="w-full h-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04]"
                            sizeLabel={defaultSize}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenProduct(perfume.sku)}
                          aria-label={
                            lang === 'ar'
                              ? 'عرض تفاصيل العطر'
                              : lang === 'fr'
                                ? 'Voir le parfum'
                                : 'View perfume'
                          }
                          className="absolute bottom-2.5 end-2.5 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-theme bg-theme-card/85 backdrop-blur-md text-theme-secondary hover:text-theme-gold hover:border-theme-strong flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Card Details + 1-Tap Bag Action */}
                      <div className="px-0.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between gap-1 text-[10px] text-theme-muted">
                            <span className="font-bold text-theme-gold truncate">
                              {perfume.category === 'men'
                                ? lang === 'ar'
                                  ? 'رجالي'
                                  : lang === 'fr'
                                    ? 'Homme'
                                    : 'Men'
                                : perfume.category === 'women'
                                  ? lang === 'ar'
                                    ? 'نسائي'
                                    : lang === 'fr'
                                      ? 'Femme'
                                      : 'Women'
                                  : lang === 'ar'
                                    ? 'للجنسين'
                                    : lang === 'fr'
                                      ? 'Mixte'
                                      : 'Unisex'}
                            </span>
                            <span dir="ltr" className="tabular-nums shrink-0">
                              {profile.longevityHours}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenProduct(perfume.sku)}
                            className="block text-start font-serif-luxury text-sm sm:text-base font-bold text-theme-primary hover:text-theme-gold truncate w-full cursor-pointer"
                          >
                            {displayName}
                          </button>
                          <p className="text-[11px] text-theme-secondary line-clamp-1">
                            {perfume.top[lang]}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-theme/60">
                          <div className="text-xs sm:text-sm font-extrabold text-theme-gold tabular-nums">
                            {price} <span className="text-[10px] font-semibold">MAD</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onQuickAddPerfume(perfume, defaultSize)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl btn-gold text-[11px] font-extrabold whitespace-nowrap cursor-pointer"
                          >
                            <ShoppingBag className="w-3 h-3 shrink-0" />
                            <span>
                              {lang === 'ar' ? 'أضف' : lang === 'fr' ? 'Ajouter' : 'Add'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
