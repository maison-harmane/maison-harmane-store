import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Droplets, ShoppingBag, Sparkles, Wind } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  PERFUMES,
  getPerfumeBySku,
  getPerfumeSizePrice,
} from '../data/products';
import type {
  BottleSize,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import { PerfumeImage } from './BrandVisuals';
import {
  GoldenSpotlightCard,
  LUXURY_EASE,
  MaskedEditorialReveal,
  TiltBottleCard,
} from './LuxuryMotion';
import { playPerfumeSpritz } from '../utils/luxurySound';
import {
  getDefaultAvailableSize,
  isBottleSizeAvailable,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';

interface CinematicSpritzShowcaseProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
}

const SPRAY_DROPLETS = [
  { id: 1, x: -94, y: -104, size: 6, delay: 0.02 },
  { id: 2, x: -68, y: -132, size: 8, delay: 0.04 },
  { id: 3, x: -40, y: -116, size: 5, delay: 0.01 },
  { id: 4, x: -12, y: -146, size: 7, delay: 0.05 },
  { id: 5, x: 16, y: -142, size: 6, delay: 0.03 },
  { id: 6, x: 44, y: -124, size: 8, delay: 0.06 },
  { id: 7, x: 72, y: -130, size: 5, delay: 0.02 },
  { id: 8, x: 96, y: -98, size: 6, delay: 0.05 },
  { id: 9, x: -114, y: -70, size: 4, delay: 0.08 },
  { id: 10, x: -80, y: -78, size: 5, delay: 0.03 },
  { id: 11, x: -50, y: -82, size: 4, delay: 0.07 },
  { id: 12, x: -20, y: -92, size: 6, delay: 0.01 },
  { id: 13, x: 24, y: -90, size: 5, delay: 0.04 },
  { id: 14, x: 56, y: -80, size: 4, delay: 0.08 },
  { id: 15, x: 84, y: -74, size: 6, delay: 0.03 },
  { id: 16, x: 116, y: -64, size: 4, delay: 0.09 },
  { id: 17, x: -32, y: -162, size: 4, delay: 0.09 },
  { id: 18, x: 4, y: -168, size: 5, delay: 0.08 },
  { id: 19, x: 36, y: -158, size: 4, delay: 0.1 },
  { id: 20, x: -62, y: -48, size: 3.5, delay: 0.06 },
  { id: 21, x: 66, y: -46, size: 3.5, delay: 0.06 },
  { id: 22, x: 0, y: -66, size: 9, delay: 0.01 },
  { id: 23, x: -104, y: -126, size: 3.5, delay: 0.11 },
  { id: 24, x: 106, y: -122, size: 3.5, delay: 0.11 },
];

export function CinematicSpritzShowcase({
  lang,
  theme,
  customAssets,
  onOpenProduct,
  onQuickAddPerfume,
}: CinematicSpritzShowcaseProps) {
  useStoreSizeAvailability();
  const prefersReduced = useReducedMotion();

  const featuredPerfumes = useMemo(() => {
    const preferredNames = [
      'Harmane Rouge 540',
      'Harmane Oud Wood',
      'Harmane Bleu',
      'Harmane Khamrah',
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
  const activeSize = getDefaultAvailableSize(activePerfume);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const triggerSpritz = () => {
    playPerfumeSpritz();
    setSpritzCount((c) => c + 1);
    setHasSpritzed(true);
  };

  const handleSelectPerfume = (idx: number) => {
    playPerfumeSpritz();
    setSelectedIdx(idx);
    setSpritzCount((c) => c + 1);
    setHasSpritzed(true);
  };

  const stages = [
    {
      key: 'top',
      step: '01',
      intensity: 92,
      timing: lang === 'ar' ? '0 – 30 دقيقة' : lang === 'fr' ? '0 – 30 min' : '0 – 30 min',
      label:
        lang === 'ar'
          ? 'النفحة الافتتاحية (Top Notes)'
          : lang === 'fr'
            ? 'Notes de Tête'
            : 'Opening Top Notes',
      notes: activePerfume.top[lang],
      delay: 0.1,
    },
    {
      key: 'heart',
      step: '02',
      intensity: 88,
      timing: lang === 'ar' ? '1 – 4 ساعات' : lang === 'fr' ? '1 – 4 heures' : '1 – 4 hours',
      label:
        lang === 'ar'
          ? 'قلب العطر (Heart Notes)'
          : lang === 'fr'
            ? 'Notes de Cœur'
            : 'Radiant Heart Notes',
      notes: activePerfume.heart[lang],
      delay: 0.24,
    },
    {
      key: 'base',
      step: '03',
      intensity: 98,
      timing: lang === 'ar' ? '6 – 24+ ساعة' : lang === 'fr' ? '6 – 24h+' : '6 – 24h+',
      label:
        lang === 'ar'
          ? 'قاعدة الثبات الملكي (Base Notes)'
          : lang === 'fr'
            ? 'Notes de Fond · Sillage'
            : 'Royal Base & Longevity',
      notes: activePerfume.base[lang],
      delay: 0.38,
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
            {/* LEFT/TOP: FULL-BLEED CINEMATIC GOLDEN ARCH SPRITZ STAGE */}
            <div className="lg:col-span-5 flex flex-col items-center space-y-4">
              <TiltBottleCard maxTilt={5} className="w-full max-w-[340px] arch-niche">
                <div className="group relative w-full arch-niche mh-gold-rim mh-arch-sheen border-2 border-[#D4AF37]/80 aspect-[4/4.85] overflow-hidden shadow-[0_24px_56px_rgba(0,0,0,0.55)]">
                  {/* Full-Bleed Edge-to-Edge Studio Bottle Photography Clipped by the Gold Arch */}
                  <button
                    type="button"
                    onClick={triggerSpritz}
                    aria-label={
                      lang === 'ar'
                        ? `جرّب رشة افتراضية لعطر ${activePerfume.name}`
                        : `Try virtual spritz of ${activePerfume.name}`
                    }
                    className="block absolute inset-0 w-full h-full cursor-pointer focus:outline-none"
                  >
                    <motion.div
                      key={`cinema-zoom-${activePerfume.sku}-${spritzCount}`}
                      initial={prefersReduced ? false : { scale: 1.07 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.85, ease: LUXURY_EASE }}
                      className="w-full h-full"
                    >
                      <div className={`w-full h-full ${prefersReduced ? '' : 'mh-arch-cinema'}`}>
                        <PerfumeImage
                          perfume={activePerfume}
                          customAssets={customAssets}
                          alt={activePerfume.name}
                          className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                          theme={theme}
                          sizeLabel={activeSize}
                        />
                      </div>
                    </motion.div>
                  </button>

                  {/* Inner Architectural Golden Arch Hairline Overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2 arch-niche border border-[#F3D77D]/45 z-10"
                  />

                  {/* Soft Ambient Vapor Glow & Concentric Sillage Aura */}
                  {!prefersReduced && (
                    <>
                      <div
                        aria-hidden="true"
                        className="mh-mist-wave pointer-events-none absolute -top-10 inset-x-0 h-56 rounded-full blur-2xl z-10"
                        style={{
                          background:
                            'radial-gradient(circle, rgba(246, 224, 152, 0.32) 0%, rgba(212, 175, 55, 0.08) 55%, transparent 78%)',
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="mh-sillage-ring pointer-events-none absolute top-[26%] left-1/2 -ml-14 w-28 h-28 rounded-full border border-[#F3D77D]/45 z-10"
                      />
                    </>
                  )}

                  {/* LIVE VOLUMETRIC GOLDEN ATOMIZER SPRAY CONE + MICRO-DROPLETS */}
                  <AnimatePresence>
                    {spritzCount > 0 && !prefersReduced && (
                      <div
                        key={`spritz-fx-${spritzCount}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute top-[32%] left-1/2 -translate-x-1/2 z-20"
                      >
                        <motion.div
                          initial={{ opacity: 0.9, scale: 0.15, y: 12 }}
                          animate={{ opacity: 0, scale: 2.85, y: -74 }}
                          transition={{ duration: 1.05, ease: LUXURY_EASE }}
                          className="absolute -left-16 -top-16 w-32 h-32 rounded-full"
                          style={{
                            background:
                              'radial-gradient(circle, rgba(255, 244, 204, 0.72) 0%, rgba(212, 175, 55, 0.28) 48%, transparent 74%)',
                          }}
                        />
                        <motion.div
                          initial={{ opacity: 0.78, scale: 0.2, y: 6 }}
                          animate={{ opacity: 0, scale: 3.4, y: -82 }}
                          transition={{ duration: 1.22, delay: 0.05, ease: LUXURY_EASE }}
                          className="absolute -left-14 -top-14 w-28 h-28 rounded-full border border-[#F3D77D]/70"
                        />
                        {SPRAY_DROPLETS.map((d) => (
                          <motion.span
                            key={d.id}
                            initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.3 }}
                            animate={{ opacity: 0, x: d.x, y: d.y, scale: 1.3 }}
                            transition={{
                              duration: 1.18,
                              delay: d.delay,
                              ease: LUXURY_EASE,
                            }}
                            style={{ width: d.size, height: d.size }}
                            className="absolute rounded-full bg-gradient-to-br from-[#FFF6D6] via-[#D4AF37] to-[#9E771A] shadow-[0_0_14px_rgba(246,224,152,0.9)]"
                          />
                        ))}
                      </div>
                    )}
                  </AnimatePresence>

                  {/* Velvet Bottom Vignette for Floating CTA */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/88 via-black/40 to-transparent z-10"
                  />

                  {/* Interactive Virtual Spritz Trigger */}
                  <div className="absolute inset-x-0 bottom-4 z-20 flex flex-col items-center gap-1.5 px-4">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={triggerSpritz}
                      className="btn-gold btn-gold-shimmer px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-[0_10px_28px_rgba(212,175,55,0.45)] cursor-pointer"
                    >
                      <Wind className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'جرّب رشة افتراضية'
                          : lang === 'fr'
                            ? 'Vaporiser la Fragrance'
                            : 'Try Virtual Spritz'}
                      </span>
                    </motion.button>
                  </div>
                </div>
              </TiltBottleCard>

              {/* 4 Signature Scents Quick Switcher */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                {featuredPerfumes.map((p, idx) => {
                  const active = idx === selectedIdx;
                  return (
                    <motion.button
                      key={p.sku}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleSelectPerfume(idx)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-sm'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                      }`}
                    >
                      {p.name}
                    </motion.button>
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
                    ? 'اضغط على «جرّب رشة افتراضية» أو اختر أي عطر لمشاهدة تفتّح طبقاته الثلاث وقوة انتشاره من أول رشة حتى آخر الليل.'
                    : lang === 'fr'
                      ? 'Touchez « Vaporiser » ou choisissez une création pour révéler l’évolution des trois facettes de la pyramide olfactive.'
                      : 'Tap “Try Virtual Spritz” or switch signature creations to watch the three olfactory layers and sillage unfold from first mist to drydown.'}
                </p>
              </div>

              {/* 3 Animated Olfactory Pyramid Cards with Live Intensity Bars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {stages.map((stage) => (
                  <motion.div
                    key={`${activePerfume.sku}-${stage.key}-${spritzCount}`}
                    initial={
                      prefersReduced
                        ? false
                        : { opacity: hasSpritzed ? 0 : 0.92, y: hasSpritzed ? 16 : 0 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.55,
                      delay: hasSpritzed ? stage.delay : 0,
                      ease: LUXURY_EASE,
                    }}
                    className={`rounded-2xl border p-4 space-y-2.5 transition-colors ${
                      hasSpritzed
                        ? 'border-[#D4AF37]/65 bg-theme-badge/55 shadow-sm'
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
                    <div className="h-1.5 rounded-full bg-theme-input overflow-hidden">
                      <motion.div
                        initial={prefersReduced ? false : { width: '0%' }}
                        animate={{ width: `${stage.intensity}%` }}
                        transition={{
                          duration: 0.8,
                          delay: hasSpritzed ? stage.delay + 0.1 : 0.1,
                          ease: LUXURY_EASE,
                        }}
                        className="h-full rounded-full bg-gradient-to-r from-[#A67C18] via-[#D4AF37] to-[#F5DC84]"
                      />
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Direct Commercial Actions */}
              <div className="pt-2 border-t border-theme flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-theme-secondary tabular-nums">
                  <Droplets className="w-4 h-4 text-theme-gold shrink-0" />
                  {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz, idx) => {
                    const available = isBottleSizeAvailable(sz, activePerfume);
                    const szPrice = getPerfumeSizePrice(activePerfume, sz);
                    return (
                      <span key={sz} className="inline-flex items-center gap-2">
                        {idx > 0 && <span className="text-theme-muted">·</span>}
                        {available ? (
                          <span>
                            {sz} ·{' '}
                            <strong
                              className={
                                sz === activeSize
                                  ? 'text-theme-gold text-sm'
                                  : 'text-theme-primary'
                              }
                            >
                              {szPrice} MAD
                            </strong>
                          </span>
                        ) : (
                          <button
                            type="button"
                            aria-disabled="true"
                            onClick={() => triggerUnavailableSizeNotice(sz)}
                            className="opacity-55 hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <span className="line-through">{sz}</span> ·{' '}
                            <strong className="text-theme-muted">
                              {szPrice} MAD
                            </strong>
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onQuickAddPerfume(activePerfume, activeSize)}
                    className="btn-gold px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `أضف ${activeSize} للسلة`
                        : lang === 'fr'
                          ? `Ajouter ${activeSize}`
                          : `Add ${activeSize} to Bag`}
                    </span>
                  </motion.button>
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
