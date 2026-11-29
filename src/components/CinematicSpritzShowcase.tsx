import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Droplets, ShoppingBag, Sparkles, Wind } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  PERFUMES,
  STORE_CONFIG,
  getBottleSlotKey,
  getPerfumeBySku,
} from '../data/products';
import type {
  BottleSize,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import { SmartAssetImage } from './BrandVisuals';
import {
  GoldenSpotlightCard,
  LUXURY_EASE,
  MaskedEditorialReveal,
} from './LuxuryMotion';

interface CinematicSpritzShowcaseProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
}

const SPRAY_DROPLETS = [
  { id: 1, x: -88, y: -96, size: 6, delay: 0.02 },
  { id: 2, x: -64, y: -124, size: 8, delay: 0.04 },
  { id: 3, x: -38, y: -108, size: 5, delay: 0.01 },
  { id: 4, x: -12, y: -138, size: 7, delay: 0.05 },
  { id: 5, x: 14, y: -134, size: 6, delay: 0.03 },
  { id: 6, x: 40, y: -116, size: 8, delay: 0.06 },
  { id: 7, x: 68, y: -122, size: 5, delay: 0.02 },
  { id: 8, x: 92, y: -94, size: 6, delay: 0.05 },
  { id: 9, x: -108, y: -66, size: 4, delay: 0.08 },
  { id: 10, x: -76, y: -74, size: 5, delay: 0.03 },
  { id: 11, x: -48, y: -78, size: 4, delay: 0.07 },
  { id: 12, x: -18, y: -88, size: 6, delay: 0.01 },
  { id: 13, x: 22, y: -86, size: 5, delay: 0.04 },
  { id: 14, x: 52, y: -76, size: 4, delay: 0.08 },
  { id: 15, x: 80, y: -70, size: 6, delay: 0.03 },
  { id: 16, x: 110, y: -62, size: 4, delay: 0.09 },
  { id: 17, x: -30, y: -152, size: 4, delay: 0.09 },
  { id: 18, x: 4, y: -158, size: 5, delay: 0.08 },
  { id: 19, x: 34, y: -150, size: 4, delay: 0.1 },
  { id: 20, x: -58, y: -46, size: 3.5, delay: 0.06 },
  { id: 21, x: 62, y: -44, size: 3.5, delay: 0.06 },
  { id: 22, x: 0, y: -62, size: 9, delay: 0.01 },
];

export function CinematicSpritzShowcase({
  lang,
  theme,
  customAssets,
  onOpenProduct,
  onQuickAddPerfume,
}: CinematicSpritzShowcaseProps) {
  const prefersReduced = useReducedMotion();

  const featuredPerfumes = useMemo(() => {
    const preferredNames = [
      'Baccarat Rouge 540',
      'Oud Wood',
      'Bleu de Chanel',
      'Khamrah',
    ];
    const picked: Perfume[] = [];
    for (const targetName of preferredNames) {
      const found = PERFUMES.find((p) =>
        p.name.toLowerCase().includes(targetName.toLowerCase())
      );
      if (found && !picked.some((item) => item.sku === found.sku)) {
        picked.push(found);
      }
    }
    if (picked.length < 4) {
      for (const sku of BEST_SELLER_SKUS) {
        const p = getPerfumeBySku(sku);
        if (p && !picked.some((item) => item.sku === p.sku)) {
          picked.push(p);
        }
        if (picked.length >= 4) break;
      }
    }
    return picked.slice(0, 4);
  }, []);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [spritzCount, setSpritzCount] = useState(0);
  const [hasSpritzed, setHasSpritzed] = useState(false);

  const activePerfume = featuredPerfumes[selectedIdx] || PERFUMES[0];
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const triggerSpritz = () => {
    setSpritzCount((c) => c + 1);
    setHasSpritzed(true);
  };

  const handleSelectPerfume = (idx: number) => {
    setSelectedIdx(idx);
    setSpritzCount((c) => c + 1);
    setHasSpritzed(true);
  };

  const stages = [
    {
      key: 'top',
      step: '01',
      timing: lang === 'ar' ? '0 – 30 دقيقة' : lang === 'fr' ? '0 – 30 min' : '0 – 30 min',
      label:
        lang === 'ar'
          ? 'النفحة الافتتاحية (Top Notes)'
          : lang === 'fr'
            ? 'Notes de Tête'
            : 'Opening Top Notes',
      notes: activePerfume.top[lang],
      delay: 0.12,
    },
    {
      key: 'heart',
      step: '02',
      timing: lang === 'ar' ? '1 – 4 ساعات' : lang === 'fr' ? '1 – 4 heures' : '1 – 4 hours',
      label:
        lang === 'ar'
          ? 'قلب العطر (Heart Notes)'
          : lang === 'fr'
            ? 'Notes de Cœur'
            : 'Radiant Heart Notes',
      notes: activePerfume.heart[lang],
      delay: 0.28,
    },
    {
      key: 'base',
      step: '03',
      timing: lang === 'ar' ? '6 – 24+ ساعة' : lang === 'fr' ? '6 – 24h+' : '6 – 24h+',
      label:
        lang === 'ar'
          ? 'قاعدة الثبات الملكي (Base Notes)'
          : lang === 'fr'
            ? 'Notes de Fond · Sillage'
            : 'Royal Base & Longevity',
      notes: activePerfume.base[lang],
      delay: 0.44,
    },
  ];

  return (
    <section
      id="virtualSpritzSection"
      className="py-12 sm:py-16 border-b border-theme bg-theme-elevated overflow-hidden scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <GoldenSpotlightCard className="rounded-3xl border border-theme-strong bg-theme-card shadow-luxury overflow-hidden">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 p-5 sm:p-8 lg:p-10 items-center">
            {/* LEFT/TOP: CINEMATIC INTERACTIVE PERFUME SPRITZ STAGE */}
            <div className="lg:col-span-5 flex flex-col items-center space-y-4">
              <div className="relative w-full max-w-[330px] arch-niche border border-theme-strong bottle-stage-bg p-6 pt-10 pb-8 flex flex-col items-center justify-end aspect-[4/4.7] overflow-hidden shadow-luxury">
                {/* Inner Architectural Moroccan Arch Hairline */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2 arch-niche border border-[#D4AF37]/30"
                />

                {/* Soft Ambient Fragrance Vapor Mist */}
                {!prefersReduced && (
                  <div
                    aria-hidden="true"
                    className="mh-mist-wave pointer-events-none absolute -top-10 inset-x-0 h-56 rounded-full blur-2xl"
                    style={{
                      background:
                        theme === 'dark'
                          ? 'radial-gradient(circle, rgba(235, 191, 88, 0.28) 0%, rgba(212, 175, 55, 0.08) 55%, transparent 78%)'
                          : 'radial-gradient(circle, rgba(212, 175, 55, 0.24) 0%, rgba(246, 224, 152, 0.14) 55%, transparent 78%)',
                    }}
                  />
                )}

                {/* LIVE GOLDEN ATOMIZER SPRAY CONE + MICRO-DROPLETS */}
                <AnimatePresence>
                  {spritzCount > 0 && !prefersReduced && (
                    <div
                      key={`spritz-fx-${spritzCount}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[30%] left-1/2 -translate-x-1/2 z-20"
                    >
                      {/* Expanding Mist Cloud Cone */}
                      <motion.div
                        initial={{ opacity: 0.85, scale: 0.15, y: 12 }}
                        animate={{ opacity: 0, scale: 2.65, y: -64 }}
                        transition={{ duration: 1.05, ease: LUXURY_EASE }}
                        className="absolute -left-16 -top-16 w-32 h-32 rounded-full"
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255, 241, 194, 0.62) 0%, rgba(212, 175, 55, 0.24) 48%, transparent 74%)',
                        }}
                      />
                      {/* Secondary Soft Perfume Halo Ring */}
                      <motion.div
                        initial={{ opacity: 0.7, scale: 0.2, y: 6 }}
                        animate={{ opacity: 0, scale: 3.2, y: -74 }}
                        transition={{ duration: 1.2, delay: 0.05, ease: LUXURY_EASE }}
                        className="absolute -left-14 -top-14 w-28 h-28 rounded-full border border-[#F3D77D]/60"
                      />
                      {/* 22 Dispersing Golden Micro-Droplets */}
                      {SPRAY_DROPLETS.map((d) => (
                        <motion.span
                          key={d.id}
                          initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.3 }}
                          animate={{ opacity: 0, x: d.x, y: d.y, scale: 1.25 }}
                          transition={{
                            duration: 1.15,
                            delay: d.delay,
                            ease: LUXURY_EASE,
                          }}
                          style={{ width: d.size, height: d.size }}
                          className="absolute rounded-full bg-gradient-to-br from-[#FFF6D6] via-[#D4AF37] to-[#9E771A] shadow-[0_0_12px_rgba(212,175,55,0.85)]"
                        />
                      ))}
                    </div>
                  )}
                </AnimatePresence>

                {/* Levitating Interactive Bottle */}
                <button
                  type="button"
                  onClick={triggerSpritz}
                  aria-label={
                    lang === 'ar'
                      ? `جرّب رشة افتراضية لعطر ${activePerfume.name}`
                      : `Try virtual spritz of ${activePerfume.name}`
                  }
                  className="group relative z-10 w-[68%] h-[76%] flex items-center justify-center cursor-pointer focus:outline-none"
                >
                  <motion.div
                    key={`bottle-recoil-${activePerfume.sku}-${spritzCount}`}
                    initial={prefersReduced ? false : { y: 4, scale: 0.97 }}
                    animate={{ y: 0, scale: 1 }}
                    transition={{ duration: 0.45, ease: LUXURY_EASE }}
                    className="mh-levitate w-full h-full flex items-center justify-center"
                  >
                    <SmartAssetImage
                      slotKey={getBottleSlotKey(activePerfume.defaultBottle, theme)}
                      customAssets={customAssets}
                      alt={activePerfume.name}
                      className="w-full h-full object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.45)] transition-transform duration-500 group-hover:scale-105"
                      fallbackType={
                        activePerfume.defaultBottle === 'beige'
                          ? 'bottleBeige'
                          : 'bottleBlack'
                      }
                      theme={theme}
                      sizeLabel="50ml"
                    />
                  </motion.div>
                </button>

                {/* Synchronized Breathing Ground Shadow */}
                <div
                  aria-hidden="true"
                  className="mh-levitate-shadow w-28 h-3 rounded-full bg-black/55 dark:bg-[#D4AF37]/25 blur-md mt-2"
                />

                {/* Interactive Virtual Spritz Trigger Inside Stage */}
                <button
                  type="button"
                  onClick={triggerSpritz}
                  className="relative z-20 mt-4 btn-gold btn-gold-shimmer px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Wind className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'جرّب رشة افتراضية'
                      : lang === 'fr'
                        ? 'Vaporiser la Fragrance'
                        : 'Try Virtual Spritz'}
                  </span>
                </button>
              </div>

              {/* 4 Signature Scents Quick Switcher */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                {featuredPerfumes.map((p, idx) => {
                  const active = idx === selectedIdx;
                  return (
                    <button
                      key={p.sku}
                      type="button"
                      onClick={() => handleSelectPerfume(idx)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-sm'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT/BOTTOM: EDITORIAL COPY + ANIMATED 3-LAYER OLFACTORY UNVEILING */}
            <div className="lg:col-span-7 space-y-5 text-start">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'تجربة نفحة العطر التفاعلية · 30% Extrait'
                      : lang === 'fr'
                        ? 'Expérience Olfactive Interactive · 30% Extrait'
                        : 'Interactive Olfactory Spritz · 30% Extrait'}
                  </span>
                </div>

                <MaskedEditorialReveal>
                  <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary leading-tight [text-wrap:balance]">
                    {lang === 'ar'
                      ? `اكتشف تطوّر نفحات ${activePerfume.name}`
                      : lang === 'fr'
                        ? `Découvrez l’évolution de ${activePerfume.name}`
                        : `Experience How ${activePerfume.name} Evolves`}
                  </h2>
                </MaskedEditorialReveal>

                <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed max-w-2xl">
                  {lang === 'ar'
                    ? 'اضغط على «جرّب رشة افتراضية» أو اختر أي عطر لمشاهدة تفتّح طبقاته الثلاث من أول رشة حتى آخر الليل.'
                    : lang === 'fr'
                      ? 'Touchez « Vaporiser » ou choisissez une création pour révéler l’évolution des trois facettes de la pyramide olfactive.'
                      : 'Tap “Try Virtual Spritz” or switch signature creations to watch the three olfactory layers unfold from first mist to drydown.'}
                </p>
              </div>

              {/* 3 Animated Olfactory Pyramid Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {stages.map((stage) => (
                  <motion.div
                    key={`${activePerfume.sku}-${stage.key}-${spritzCount}`}
                    initial={
                      prefersReduced
                        ? false
                        : { opacity: hasSpritzed ? 0 : 0.9, y: hasSpritzed ? 14 : 0 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.55,
                      delay: hasSpritzed ? stage.delay : 0,
                      ease: LUXURY_EASE,
                    }}
                    className={`rounded-2xl border p-4 space-y-2 transition-colors ${
                      hasSpritzed
                        ? 'border-[#D4AF37]/65 bg-theme-badge/55'
                        : 'border-theme bg-theme-elevated'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="font-serif-luxury text-theme-gold tracking-widest">
                        {stage.step}
                      </span>
                      <span className="text-theme-muted tabular-nums">
                        {stage.timing}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-theme-primary">
                      {stage.label}
                    </div>
                    <p className="text-xs text-theme-secondary leading-relaxed">
                      {stage.notes}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Direct Commercial Actions */}
              <div className="pt-2 border-t border-theme flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-theme-secondary tabular-nums">
                  <Droplets className="w-4 h-4 text-theme-gold shrink-0" />
                  <span>
                    50ml ·{' '}
                    <strong className="text-theme-gold text-sm">
                      {STORE_CONFIG.prices['50ml']} MAD
                    </strong>
                  </span>
                  <span className="text-theme-muted">·</span>
                  <span>
                    100ml ·{' '}
                    <strong className="text-theme-primary">
                      {STORE_CONFIG.prices['100ml']} MAD
                    </strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onQuickAddPerfume(activePerfume, '50ml')}
                    className="btn-gold px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'أضف 50ml للسلة'
                        : lang === 'fr'
                          ? 'Ajouter 50ml'
                          : 'Add 50ml to Bag'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProduct(activePerfume.sku)}
                    className="px-4 py-2.5 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>
                      {lang === 'ar'
                        ? 'تفاصيل العطر'
                        : lang === 'fr'
                          ? 'Voir le parfum'
                          : 'View Details'}
                    </span>
                    <ArrowIcon className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </GoldenSpotlightCard>
      </div>
    </section>
  );
}
