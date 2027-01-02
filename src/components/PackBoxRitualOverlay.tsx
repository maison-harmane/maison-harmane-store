import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  OFFICIAL_BOTTLE_BEIGE_DARK,
  OFFICIAL_BOTTLE_BEIGE_LIGHT,
  OFFICIAL_BOTTLE_BLACK_DARK,
  OFFICIAL_BOTTLE_BLACK_LIGHT,
  getPerfumeBySku,
  getPerfumeDisplayName,
} from '../data/products';
import type { BottleSize, Language, PackBoxStyle, Perfume, Theme } from '../types/store';
import { safeGetSession, safeSetSession } from '../utils/assetDb';
import { withBuildVersion } from '../utils/assetVersion';
import {
  playDrawerWhoosh,
  playPerfumeSpritz,
  playSizeSwitchTone,
  playSoftTap,
  triggerHaptic,
} from '../utils/luxurySound';
import {
  PACK_BOX_ASSETS,
  PACK_PERFUMER_HAND_BACK,
  PACK_PERFUMER_HAND_FRONT,
  getPackBoxLabel,
  resolveAutoPackBoxStyle,
} from '../utils/packBox';
import { LUXURY_EASE } from './LuxuryMotion';

const PACK_RITUAL_SESSION_KEY = 'mh_pack_ritual_seen';

export interface PackBoxRitualRequest {
  id: number;
  size: BottleSize;
  skus: string[];
  mode: 'cart' | 'order_now';
  preferredBoxStyle?: PackBoxStyle;
}

interface PackBoxRitualOverlayProps {
  request: PackBoxRitualRequest | null;
  lang: Language;
  theme: Theme;
  onCancel: () => void;
  onComplete: (
    request: PackBoxRitualRequest,
    chosenBoxStyle: PackBoxStyle,
    launchCoords?: { x: number; y: number }
  ) => void;
}

type RitualPhase =
  | 'choose'
  | 'open'
  | 'place-0'
  | 'place-1'
  | 'place-2'
  | 'place-3'
  | 'closing'
  | 'sealed';

interface ActiveSlotMotion {
  idx: number;
  stage: 'lowering' | 'releasing';
}

export function PackBoxRitualOverlay({
  request,
  lang,
  theme,
  onCancel,
  onComplete,
}: PackBoxRitualOverlayProps) {
  const prefersReduced = useReducedMotion();
  const [selectedStyle, setSelectedStyle] = useState<PackBoxStyle>('men');
  const [phase, setPhase] = useState<RitualPhase>('choose');
  const [placedCount, setPlacedCount] = useState(0);
  const [activeSlotMotion, setActiveSlotMotion] =
    useState<ActiveSlotMotion | null>(null);
  const [isExpressPace, setIsExpressPace] = useState(false);

  const closedBoxRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const packPerfumes = useMemo<Perfume[]>(() => {
    if (!request) return [];
    return request.skus
      .slice(0, 4)
      .map((sku) => getPerfumeBySku(sku))
      .filter((p): p is Perfume => Boolean(p));
  }, [request]);

  // Warm-cache both real human hand layers, official box cutouts & Day/Night bottles immediately
  useEffect(() => {
    if (!request || typeof window === 'undefined') return;
    const urls = [
      PACK_PERFUMER_HAND_BACK,
      PACK_PERFUMER_HAND_FRONT,
      PACK_BOX_ASSETS.men.front,
      PACK_BOX_ASSETS.men.closedCutout,
      PACK_BOX_ASSETS.women.front,
      PACK_BOX_ASSETS.women.closedCutout,
      withBuildVersion(OFFICIAL_BOTTLE_BLACK_DARK),
      withBuildVersion(OFFICIAL_BOTTLE_BEIGE_DARK),
      withBuildVersion(OFFICIAL_BOTTLE_BLACK_LIGHT),
      withBuildVersion(OFFICIAL_BOTTLE_BEIGE_LIGHT),
    ];
    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [request]);

  const schedulePackingSequence = (
    activeRequest: PackBoxRitualRequest,
    boxStyle: PackBoxStyle
  ) => {
    clearAllTimers();
    completedRef.current = false;
    setSelectedStyle(boxStyle);

    // First addition in this session runs the signature ~2.85s ritual;
    // 2nd+ additions run a brisk ~1.65s express pack so repeat shoppers feel zero drag.
    const repeatVisit = safeGetSession(PACK_RITUAL_SESSION_KEY, '') === '1';
    setIsExpressPace(repeatVisit);

    if (prefersReduced) {
      setPlacedCount(4);
      setActiveSlotMotion(null);
      setPhase('sealed');
      safeSetSession(PACK_RITUAL_SESSION_KEY, '1');
      const t = window.setTimeout(() => {
        if (completedRef.current) return;
        completedRef.current = true;
        const rect = closedBoxRef.current?.getBoundingClientRect();
        const coords = rect
          ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
          : undefined;
        onComplete(activeRequest, boxStyle, coords);
      }, 360);
      timersRef.current.push(t);
      return;
    }

    setPlacedCount(0);
    setActiveSlotMotion(null);
    setPhase('open');

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    const firstSlotMs = repeatVisit ? 120 : 220;
    const slotSpacingMs = repeatVisit ? 245 : 470;
    const lowerDurationMs = repeatVisit ? 150 : 270;
    const closeDelayAfterLast = repeatVisit ? 20 : 40;
    const closeSlideMs = repeatVisit ? 320 : 430;
    const sealHoldMs = repeatVisit ? 250 : 350;

    // 3-beat physical placement per bottle:
    // 1. Real hand (back fingers behind bottle + front thumb gripping front collar/cap) lowers bottle smoothly
    // 2. Bottle rests flush in its molded velvet cavity with gentle chime + gold ripple
    // 3. Thumb & fingers subtly open and lift straight out before fetching the next bottle
    [0, 1, 2, 3].forEach((idx) => {
      const startMs = firstSlotMs + idx * slotSpacingMs;
      schedule(startMs, () => {
        setPhase(`place-${idx}` as RitualPhase);
        setActiveSlotMotion({ idx, stage: 'lowering' });
      });

      schedule(startMs + lowerDurationMs, () => {
        setActiveSlotMotion({ idx, stage: 'releasing' });
        setPlacedCount(idx + 1);
        const tones: BottleSize[] = ['30ml', '30ml', '50ml', '100ml'];
        playSizeSwitchTone(tones[idx] || '50ml');
        triggerHaptic('tap');
      });
    });

    // Clear hand & slide the filled velvet tray completely inside the official sleeve
    const closeStartMs = firstSlotMs + 4 * slotSpacingMs + closeDelayAfterLast;
    schedule(closeStartMs, () => {
      setActiveSlotMotion(null);
      setPhase('closing');
      playDrawerWhoosh();
      triggerHaptic('success');
    });

    // Morph smoothly into the frameless 3D transparent closed cutout box
    schedule(closeStartMs + closeSlideMs, () => {
      setPhase('sealed');
      playPerfumeSpritz();
      safeSetSession(PACK_RITUAL_SESSION_KEY, '1');
    });

    // Launch the frameless 3D cutout box straight into the live Cart icon
    schedule(closeStartMs + closeSlideMs + sealHoldMs, () => {
      if (completedRef.current) return;
      completedRef.current = true;
      const rect = closedBoxRef.current?.getBoundingClientRect();
      const coords = rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : undefined;
      onComplete(activeRequest, boxStyle, coords);
    });
  };

  useEffect(() => {
    if (!request) {
      clearAllTimers();
      return;
    }

    completedRef.current = false;
    if (request.preferredBoxStyle) {
      schedulePackingSequence(request, request.preferredBoxStyle);
    } else {
      const autoStyle = resolveAutoPackBoxStyle(request.skus);
      if (autoStyle === 'mixed') {
        clearAllTimers();
        setPlacedCount(0);
        setActiveSlotMotion(null);
        setPhase('choose');
      } else {
        schedulePackingSequence(request, autoStyle);
      }
    }

    return () => {
      clearAllTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.id]);

  // Lock page scroll while floating overlay is active
  useEffect(() => {
    if (!request) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [request]);

  if (!request) return null;

  const isWomen = selectedStyle === 'women';
  const assets = PACK_BOX_ASSETS[selectedStyle];
  const activeSlotIdx =
    phase === 'place-0'
      ? 0
      : phase === 'place-1'
        ? 1
        : phase === 'place-2'
          ? 2
          : phase === 'place-3'
            ? 3
            : -1;

  const isClosingOrSealed = phase === 'closing' || phase === 'sealed';
  const isSealed = phase === 'sealed';

  // Motion durations synchronized to first-time vs repeat-session express rhythm
  const lowerDurSec = isExpressPace ? 0.15 : 0.27;
  const releaseDurSec = isExpressPace ? 0.12 : 0.2;
  const closeSlideDurSec = isExpressPace ? 0.34 : 0.44;

  const handleChooseBox = (style: PackBoxStyle) => {
    playSoftTap();
    triggerHaptic('tap');
    schedulePackingSequence(request, style);
  };

  const handleSkipNow = () => {
    if (completedRef.current) return;
    clearAllTimers();
    completedRef.current = true;
    safeSetSession(PACK_RITUAL_SESSION_KEY, '1');
    const rect = closedBoxRef.current?.getBoundingClientRect();
    const coords = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : undefined;
    onComplete(request, selectedStyle, coords);
  };

  const getBottleCutoutForSlot = (idx: number) => {
    const p = packPerfumes[idx];
    const isBeige =
      p?.defaultBottle === 'beige'
        ? true
        : p?.defaultBottle === 'black'
          ? false
          : isWomen;
    // Inside the luminous cream/blush women's drawer OR in Day mode, use the bright crystal-clear
    // daylight studio cutouts so the glass base and cap shine cleanly without dark muddiness.
    const useBrightLighting = isWomen || theme === 'light';
    if (isBeige) {
      return withBuildVersion(useBrightLighting ? OFFICIAL_BOTTLE_BEIGE_LIGHT : OFFICIAL_BOTTLE_BEIGE_DARK);
    }
    return withBuildVersion(useBrightLighting ? OFFICIAL_BOTTLE_BLACK_LIGHT : OFFICIAL_BOTTLE_BLACK_DARK);
  };

  const stepHeadline = (() => {
    if (phase === 'choose') {
      return lang === 'ar'
        ? 'اختر تغليف باقتك الفاخرة'
        : lang === 'fr'
          ? 'Choisissez votre Coffret Officiel'
          : 'Choose Your Official Box';
    }
    if (phase === 'open') {
      return lang === 'ar'
        ? 'نجهّز علبتك الملكية الآن...'
        : lang === 'fr'
          ? 'Préparation de votre coffret...'
          : 'Preparing your royal box...';
    }
    if (activeSlotIdx >= 0) {
      const p = packPerfumes[activeSlotIdx];
      const name = p ? getPerfumeDisplayName(p, lang) : `#${activeSlotIdx + 1}`;
      return lang === 'ar'
        ? `نضع العطر ${activeSlotIdx + 1}/4: ${name}`
        : lang === 'fr'
          ? `Mise en coffret ${activeSlotIdx + 1}/4 : ${name}`
          : `Placing scent ${activeSlotIdx + 1}/4: ${name}`;
    }
    if (phase === 'closing') {
      return lang === 'ar'
        ? 'إغلاق العلبة الفاخرة بإحكام...'
        : lang === 'fr'
          ? 'Fermeture délicate du coffret...'
          : 'Sealing your luxury box...';
    }
    return lang === 'ar'
      ? request.mode === 'order_now'
        ? 'علبتك جاهزة — إلى تأكيد الطلب ✦'
        : 'علبتك مغلّفة وجاهزة — إلى السلة ✦'
      : lang === 'fr'
        ? request.mode === 'order_now'
          ? 'Coffret prêt — direction la commande ✦'
          : 'Coffret scellé — envol vers votre panier ✦'
        : request.mode === 'order_now'
          ? 'Box sealed — proceeding to checkout ✦'
          : 'Box sealed — gliding into your bag ✦';
  })();

  return (
    <AnimatePresence>
      <motion.div
        key={`pack-ritual-${request.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.24, ease: LUXURY_EASE }}
        role="dialog"
        aria-modal="true"
        aria-label={stepHeadline}
        className="fixed inset-0 z-[85] flex flex-col items-center justify-center p-3.5 sm:p-6 bg-black/55 backdrop-blur-xl overflow-hidden"
      >
        {/* Minimal Floating Top-Corner Controls */}
        <div className="fixed top-4 inset-x-4 sm:top-6 sm:inset-x-8 z-40 flex items-center justify-between pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/38 backdrop-blur-md border border-white/12 text-[11px] font-bold tracking-wider uppercase text-[#F5DF8C] shadow-lg">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ar'
                ? `باقة 4 × ${request.size}`
                : `Pack 4 × ${request.size}`}
            </span>
          </div>

          {phase === 'choose' ? (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close"
              className="pointer-events-auto w-9 h-9 rounded-full bg-black/42 backdrop-blur-md border border-white/15 hover:border-[#D4AF37] text-white/85 hover:text-[#F5DF8C] flex items-center justify-center transition-colors shadow-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSkipNow}
              className="pointer-events-auto px-3.5 py-1.5 rounded-full bg-black/42 backdrop-blur-md border border-white/15 hover:border-[#D4AF37] text-xs font-bold text-white/90 hover:text-[#F5DF8C] transition-colors shadow-lg cursor-pointer"
            >
              {lang === 'ar' ? 'تخطي' : lang === 'fr' ? 'Passer' : 'Skip'}
            </button>
          )}
        </div>

        {/* STAGE A: FRAMELESS FLOATING CHOICE OF THE TWO OFFICIAL 3D CUTOUT BOXES */}
        {phase === 'choose' ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.32, ease: LUXURY_EASE }}
            className="w-full max-w-[740px] flex flex-col items-center gap-6 sm:gap-8"
          >
            <div className="text-center space-y-2 max-w-lg px-2">
              <h3 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)]">
                {stepHeadline}
              </h3>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
                {lang === 'ar'
                  ? 'باقتك تحتوي على عطور متنوعة — المس العلبة التي تفضّلها لنضع فيها عطورك الأربعة الآن مجاناً.'
                  : lang === 'fr'
                    ? 'Votre pack mêle plusieurs univers — touchez votre coffret préféré pour la mise en boîte offerte.'
                    : 'Your pack blends different styles — tap your preferred box to pack your 4 scents now.'}
              </p>
            </div>

            {/* Two Pure Frameless Floating 3D Cutout Boxes Side by Side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10 w-full items-center">
              {/* Men's Floating 3D Cutout Box */}
              <motion.button
                type="button"
                whileHover={{ y: -6, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.28, ease: LUXURY_EASE }}
                onClick={() => handleChooseBox('men')}
                className="group relative flex flex-col items-center gap-3 p-2 cursor-pointer text-center focus:outline-none"
              >
                <div className="relative w-full max-w-[290px] sm:max-w-[320px] aspect-[16/11] flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full blur-2xl opacity-55 group-hover:opacity-90 transition-opacity duration-300"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(212,175,55,0.42) 0%, transparent 72%)',
                    }}
                  />
                  <img
                    src={PACK_BOX_ASSETS.men.closedCutout}
                    alt={getPackBoxLabel('men', lang)}
                    className="relative w-full h-full object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.72)] transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="space-y-1">
                  <div className="font-serif-luxury text-base sm:text-lg font-bold text-white group-hover:text-[#F5DF8C] transition-colors drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
                    {lang === 'ar'
                      ? 'العلبة الرجالية السوداء'
                      : lang === 'fr'
                        ? 'Coffret Noir Royal'
                        : 'Royal Black & Gold Box'}
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full btn-gold text-xs font-extrabold shadow-xl">
                    {lang === 'ar'
                      ? 'اختر التغليف الأسود'
                      : lang === 'fr'
                        ? 'Choisir le Noir'
                        : 'Choose Black Box'}
                  </span>
                </div>
              </motion.button>

              {/* Women's Floating 3D Cutout Box */}
              <motion.button
                type="button"
                whileHover={{ y: -6, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.28, ease: LUXURY_EASE }}
                onClick={() => handleChooseBox('women')}
                className="group relative flex flex-col items-center gap-3 p-2 cursor-pointer text-center focus:outline-none"
              >
                <div className="relative w-full max-w-[290px] sm:max-w-[320px] aspect-[16/11] flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full blur-2xl opacity-60 group-hover:opacity-95 transition-opacity duration-300"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(246,184,202,0.46) 0%, transparent 72%)',
                    }}
                  />
                  <img
                    src={PACK_BOX_ASSETS.women.closedCutout}
                    alt={getPackBoxLabel('women', lang)}
                    className="relative w-full h-full object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.68)] transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="space-y-1">
                  <div className="font-serif-luxury text-base sm:text-lg font-bold text-white group-hover:text-[#FAD7E0] transition-colors drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
                    {lang === 'ar'
                      ? 'العلبة النسائية الوردية'
                      : lang === 'fr'
                        ? 'Coffret Rose Floral'
                        : 'Blush Jasmine Floral Box'}
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#EBA9BC] via-[#F7CFD9] to-[#E59CB2] text-[#241117] text-xs font-extrabold shadow-xl">
                    {lang === 'ar'
                      ? 'اختر التغليف الوردي'
                      : lang === 'fr'
                        ? 'Choisir le Rose'
                        : 'Choose Blush Box'}
                  </span>
                </div>
              </motion.button>
            </div>
          </motion.div>
        ) : (
          /* STAGE B: PURE FRAMELESS FLOATING PACKING THEATER OVER BLURRED STOREFRONT */
          <div className="w-full max-w-[700px] flex flex-col items-center gap-4 sm:gap-5">
            {/* Floating Caption Above the Box */}
            <div className="relative z-30 text-center space-y-1 px-2">
              <motion.h3
                key={stepHeadline}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="font-serif-luxury text-lg sm:text-3xl font-bold text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)]"
              >
                {stepHeadline}
              </motion.h3>
              <p className="text-[11px] sm:text-xs font-semibold text-white/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                {getPackBoxLabel(selectedStyle, lang)}
              </p>
            </div>

            {/* FLOATING OPEN/CLOSED BOX STAGE (Generous headroom for the real human hand & wrist) */}
            <div
              dir="ltr"
              className="relative w-full max-w-[680px] pt-28 sm:pt-36 pb-4 flex items-center justify-center"
            >
              {/* Soft Overhead Studio Aura Directly Behind Floating Box */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-24 bottom-2 rounded-full blur-3xl opacity-65"
                style={{
                  background: isWomen
                    ? 'radial-gradient(ellipse at center, rgba(246,184,202,0.36) 0%, rgba(212,175,55,0.14) 48%, transparent 76%)'
                    : 'radial-gradient(ellipse at center, rgba(212,175,55,0.34) 0%, rgba(212,175,55,0.08) 48%, transparent 76%)',
                }}
              />

              {/* Ground Contact Shadow Floating Beneath the Box */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 inset-x-10 h-8 rounded-full bg-black/75 blur-xl"
              />

              {/* OPEN DRAWER & CLOSING BOX MECHANISM (Sleek wide proportion matching the real open drawer!) */}
              <motion.div
                animate={{
                  opacity: isSealed ? 0 : 1,
                  scale: isSealed ? 0.9 : 1,
                }}
                transition={{ duration: 0.3, ease: LUXURY_EASE }}
                className="relative w-full aspect-[2.15/1] sm:aspect-[2.48/1] flex items-stretch justify-center"
              >
                {/* Shifts smoothly to center as drawer slides inside sleeve */}
                <motion.div
                  animate={{
                    x: isClosingOrSealed ? '27%' : '0%',
                  }}
                  transition={{ duration: closeSlideDurSec, ease: LUXURY_EASE }}
                  className="relative w-full h-full flex items-stretch"
                >
                  {/* LEFT HALF: OFFICIAL FRONT SLEEVE WITH REALISTIC 3D DEPTH LIP */}
                  <div className="relative z-20 w-[44%] sm:w-[46%] h-full flex flex-col drop-shadow-[0_24px_32px_rgba(0,0,0,0.78)]">
                    <div
                      className={`relative flex-1 rounded-tl-md rounded-tr-[2px] overflow-hidden border-t border-l border-r ${
                        isWomen
                          ? 'border-[#F0C7A8]/85 bg-[#F6C9CF]'
                          : 'border-[#D4AF37]/85 bg-[#0C0B09]'
                      }`}
                    >
                      <img
                        src={assets.front}
                        alt={getPackBoxLabel(selectedStyle, lang)}
                        className="w-full h-full object-cover"
                      />
                      {/* Subtle Studio Top Rim Sheen */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent"
                      />
                      {/* Gold Foil Opening Lip */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-[3px] bg-gradient-to-b from-[#F5DF8C]/90 via-[#D4AF37]/55 to-[#9A7318]/90"
                      />
                    </div>
                    {/* Realistic 3D Front Box Thickness Lip */}
                    <div
                      aria-hidden="true"
                      className={`h-3.5 sm:h-4.5 rounded-bl-md border-x border-b flex items-center justify-center gap-3 px-3 ${
                        isWomen
                          ? 'bg-gradient-to-b from-[#E5A7B4] to-[#C27B8D] border-[#D9A27A]/75'
                          : 'bg-gradient-to-b from-[#1A1814] to-[#070605] border-[#D4AF37]/65'
                      }`}
                    >
                      <span
                        className={`h-[1px] flex-1 ${
                          isWomen ? 'bg-[#8F5330]/45' : 'bg-[#D4AF37]/55'
                        }`}
                      />
                      <span
                        className={`w-2 h-2 rotate-45 border ${
                          isWomen ? 'border-[#8F5330]/65' : 'border-[#D4AF37]/80'
                        }`}
                      />
                      <span
                        className={`h-[1px] flex-1 ${
                          isWomen ? 'bg-[#8F5330]/45' : 'bg-[#D4AF37]/55'
                        }`}
                      />
                    </div>
                  </div>

                  {/* RIGHT HALF: overflow-visible while placing (real hand descends freely from above!),
                      switches to overflow-hidden ONLY during closing so the filled tray glides INSIDE the sleeve */}
                  <div
                    className={`relative z-10 w-[56%] sm:w-[54%] h-full ${
                      isClosingOrSealed ? 'overflow-hidden' : 'overflow-visible'
                    }`}
                  >
                    <motion.div
                      initial={{ x: '-18%' }}
                      animate={{ x: isClosingOrSealed ? '-100%' : '0%' }}
                      transition={{
                        duration: isClosingOrSealed ? closeSlideDurSec : 0.34,
                        ease: LUXURY_EASE,
                      }}
                      className="relative w-full h-full flex items-stretch pr-3 sm:pr-4 pb-0.5"
                    >
                      {/* 4-Slot Photorealistic Molded Suede/Velvet Slide-Out Tray */}
                      <div className="relative flex-1 h-full flex flex-col drop-shadow-[0_20px_28px_rgba(0,0,0,0.68)]">
                        <div
                          className={`relative flex-1 p-1.5 sm:p-2.5 border-t border-r rounded-tr-sm flex flex-col justify-center ${
                            isWomen
                              ? 'border-[#DFBA8C]/85'
                              : 'border-[#D4AF37]/80'
                          }`}
                          style={{
                            background: isWomen
                              ? 'linear-gradient(180deg, #F3E4D4 0%, #E7D2BC 52%, #D7BC9F 100%)'
                              : 'linear-gradient(180deg, #211F1D 0%, #151413 55%, #0B0A09 100%)',
                            boxShadow: isWomen
                              ? 'inset 0 2px 3px rgba(255,250,242,0.7), inset 0 -5px 12px rgba(125,79,48,0.28), inset 10px 0 18px rgba(72,38,24,0.22)'
                              : 'inset 0 1px 2px rgba(255,255,255,0.12), inset 0 -6px 14px rgba(0,0,0,0.85), inset 14px 0 22px rgba(0,0,0,0.78)',
                          }}
                        >
                          {/* Subtle Gold-Foil Inner Bevel Frame */}
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-[3px] rounded-[3px] border ${
                              isWomen
                                ? 'border-[#C89D6C]/35'
                                : 'border-[#D4AF37]/22'
                            }`}
                          />

                          {/* Deep Sleeve Cavity Cast Shadow along Left Hinge Edge */}
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-y-0 left-0 w-5 ${
                              isWomen
                                ? 'bg-gradient-to-r from-[#6E3B2B]/32 to-transparent'
                                : 'bg-gradient-to-r from-black/75 to-transparent'
                            }`}
                          />

                          <div className="relative z-10 grid grid-cols-4 gap-1.5 sm:gap-2.5 h-full">
                            {[0, 1, 2, 3].map((slotIdx) => {
                              const isCurrentSlot = activeSlotMotion?.idx === slotIdx;
                              const isLowering =
                                isCurrentSlot && activeSlotMotion.stage === 'lowering';
                              const isReleasing =
                                isCurrentSlot && activeSlotMotion.stage === 'releasing';
                              const isSeated = placedCount > slotIdx;
                              const showBottle = isLowering || isSeated;
                              const showHand = isLowering || isReleasing;
                              const bottleSrc = getBottleCutoutForSlot(slotIdx);

                              return (
                                <div
                                  key={slotIdx}
                                  className={`relative rounded-[5px] sm:rounded-md flex items-center justify-center px-0.5 py-1 sm:px-1 sm:py-1.5 transition-all duration-300 ${
                                    isCurrentSlot ? 'z-30' : 'z-10'
                                  } ${
                                    isCurrentSlot
                                      ? isWomen
                                        ? 'ring-1 ring-[#D4AF37]'
                                        : 'ring-1 ring-[#F5DF8C]/90'
                                      : isSeated
                                        ? 'ring-1 ring-[#D4AF37]/40'
                                        : isWomen
                                          ? 'ring-1 ring-[#B58963]/30'
                                          : 'ring-1 ring-white/[0.06]'
                                  }`}
                                  style={{
                                    background: isWomen
                                      ? 'linear-gradient(180deg, #C7A88B 0%, #D9BFA6 38%, #E4CEBA 82%, #C9AB8F 100%)'
                                      : 'linear-gradient(180deg, #050505 0%, #0E0D0C 42%, #131211 82%, #060606 100%)',
                                    boxShadow: isWomen
                                      ? 'inset 0 6px 12px rgba(96,57,33,0.42), inset 0 -1px 2px rgba(255,248,238,0.55)'
                                      : 'inset 0 8px 14px rgba(0,0,0,0.96), inset 0 -1px 2px rgba(255,255,255,0.08)',
                                  }}
                                >
                                  {/* Etched slot number while waiting */}
                                  {!showBottle && (
                                    <span
                                      className={`text-[9px] sm:text-[10px] font-extrabold tracking-widest opacity-40 ${
                                        isWomen ? 'text-[#6E442A]' : 'text-[#D4AF37]'
                                      }`}
                                    >
                                      0{slotIdx + 1}
                                    </span>
                                  )}

                                  {/* EXACT BOTTLE-RATIO ANCHOR FRAME (aspect-[485/960]):
                                      Guarantees pixel-exact alignment between the real back fingers (z-5),
                                      the full-size perfume bottle (z-15), and the real front thumb (z-30)
                                      across every screen size from small mobile to 4K desktop! */}
                                  {(showBottle || showHand) && (
                                    <div className="relative w-full max-h-full aspect-[485/960] flex items-center justify-center">
                                      {/* 1. REAL HUMAN HAND — BACK LAYER (4 fingers + cuff, BEHIND the bottle!) */}
                                      {showHand && (
                                        <motion.div
                                          key={`slot-hand-back-${slotIdx}`}
                                          initial={{
                                            x: '-43%',
                                            y: '-115%',
                                            opacity: 0,
                                            rotate: -3,
                                          }}
                                          animate={
                                            isReleasing
                                              ? {
                                                  x: '-45%',
                                                  y: '-132%',
                                                  opacity: 0,
                                                  rotate: 6,
                                                }
                                              : {
                                                  x: '-43%',
                                                  y: '0%',
                                                  opacity: 1,
                                                  rotate: 0,
                                                }
                                          }
                                          transition={{
                                            duration: isReleasing
                                              ? releaseDurSec
                                              : lowerDurSec,
                                            ease: LUXURY_EASE,
                                          }}
                                          style={{ left: '50%', bottom: '45%' }}
                                          className="pointer-events-none absolute z-[5] h-[154%] w-auto select-none"
                                        >
                                          <img
                                            src={PACK_PERFUMER_HAND_BACK}
                                            alt=""
                                            className="h-full w-auto max-w-none object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.48)]"
                                          />
                                        </motion.div>
                                      )}

                                      {/* Ground Contact Shadow in Velvet Cavity once seated */}
                                      {isSeated && (
                                        <span
                                          aria-hidden="true"
                                          className={`pointer-events-none absolute bottom-[1%] inset-x-[10%] h-[8%] rounded-full blur-[3px] z-[8] ${
                                            isWomen ? 'bg-[#7A4A2E]/32' : 'bg-black/70'
                                          }`}
                                        />
                                      )}

                                      {/* 2. THE ONE AND ONLY FULL-SIZE BOTTLE (z-15, BETWEEN back fingers and front thumb!) */}
                                      {showBottle && (
                                        <motion.div
                                          key={`slot-bottle-${slotIdx}`}
                                          initial={{ y: '-115%', opacity: 0.25 }}
                                          animate={{ y: '0%', opacity: 1 }}
                                          transition={{
                                            duration: lowerDurSec,
                                            ease: LUXURY_EASE,
                                          }}
                                          className="relative z-[15] w-full h-full flex items-center justify-center"
                                        >
                                          <img
                                            src={bottleSrc}
                                            alt={packPerfumes[slotIdx]?.name || ''}
                                            className={`w-full h-full object-contain ${
                                              isWomen
                                                ? 'drop-shadow-[0_5px_9px_rgba(110,64,38,0.28)]'
                                                : 'drop-shadow-[0_6px_10px_rgba(0,0,0,0.62)]'
                                            }`}
                                          />
                                        </motion.div>
                                      )}

                                      {/* Golden Velvet-Seat Settle Ring */}
                                      {isSeated && (
                                        <motion.span
                                          key={`settle-ring-${slotIdx}`}
                                          aria-hidden="true"
                                          initial={{ opacity: 0.85, scale: 0.45 }}
                                          animate={{ opacity: 0, scale: 1.55 }}
                                          transition={{ duration: 0.36, ease: LUXURY_EASE }}
                                          className="pointer-events-none absolute inset-x-0 top-[25%] bottom-[25%] z-[20] rounded-full border border-[#F5DF8C]"
                                        />
                                      )}

                                      {/* 3. REAL HUMAN HAND — FRONT THUMB LAYER (z-30, FIRMLY GRIPPING IN FRONT OF CAP & COLLAR!) */}
                                      {showHand && (
                                        <motion.div
                                          key={`slot-hand-front-${slotIdx}`}
                                          initial={{
                                            x: '-43%',
                                            y: '-115%',
                                            opacity: 0,
                                            rotate: -3,
                                          }}
                                          animate={
                                            isReleasing
                                              ? {
                                                  x: '-39%',
                                                  y: '-132%',
                                                  opacity: 0,
                                                  rotate: 6,
                                                }
                                              : {
                                                  x: '-43%',
                                                  y: '0%',
                                                  opacity: 1,
                                                  rotate: 0,
                                                }
                                          }
                                          transition={{
                                            duration: isReleasing
                                              ? releaseDurSec
                                              : lowerDurSec,
                                            ease: LUXURY_EASE,
                                          }}
                                          style={{ left: '50%', bottom: '45%' }}
                                          className="pointer-events-none absolute z-[30] h-[154%] w-auto select-none"
                                        >
                                          <img
                                            src={PACK_PERFUMER_HAND_FRONT}
                                            alt=""
                                            className="h-full w-auto max-w-none object-contain drop-shadow-[-2px_5px_7px_rgba(0,0,0,0.45)]"
                                          />
                                        </motion.div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* 3D Tray Front Edge Matching Sleeve Thickness */}
                        <div
                          aria-hidden="true"
                          className={`h-3 sm:h-4 rounded-br-sm border-r border-b ${
                            isWomen
                              ? 'bg-gradient-to-b from-[#DFC3AC] to-[#C29E85] border-[#D4AF37]/60'
                              : 'bg-gradient-to-b from-[#171614] to-[#080706] border-[#D4AF37]/60'
                          }`}
                        />
                      </div>

                      {/* Satin Pull Ribbon on the Right Edge of the Tray */}
                      <div className="flex items-center -ml-[1px]">
                        <div
                          className={`w-3.5 sm:w-4.5 h-8 sm:h-10 rounded-r-full border-y border-r shadow-lg ${
                            isWomen
                              ? 'bg-gradient-to-r from-[#E48CA5] via-[#F7B8CB] to-[#E1839F] border-[#FAD7E0]/75'
                              : 'bg-gradient-to-r from-[#B8891F] via-[#F0CE6E] to-[#C29327] border-[#F5DF8C]/75'
                          }`}
                        />
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              </motion.div>

              {/* SEALED PURE FRAMELESS 3D CUTOUT BOX FLOATING IN OPEN AIR (ZERO BORDER, ZERO BACKGROUND!) */}
              <AnimatePresence>
                {isSealed && (
                  <motion.div
                    ref={closedBoxRef}
                    key="sealed-cutout-box"
                    initial={{ opacity: 0, scale: 0.88, y: 10 }}
                    animate={{ opacity: 1, scale: 1.04, y: -6 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.34, ease: LUXURY_EASE }}
                    className="absolute inset-x-0 mx-auto w-[80%] sm:w-[64%] aspect-[16/10] flex items-center justify-center pointer-events-none"
                  >
                    <img
                      src={assets.closedCutout}
                      alt={getPackBoxLabel(selectedStyle, lang)}
                      className="w-full h-full object-contain drop-shadow-[0_26px_36px_rgba(0,0,0,0.75)]"
                    />
                    {/* Subtle Golden Seal Sparkle Ring */}
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 0.85, scale: 0.72 }}
                      animate={{ opacity: 0, scale: 1.35 }}
                      transition={{ duration: 0.52, ease: LUXURY_EASE }}
                      className={`pointer-events-none absolute w-40 h-40 sm:w-52 sm:h-52 rounded-full border ${
                        isWomen ? 'border-[#F7C6D4]/80' : 'border-[#F5DF8C]/80'
                      }`}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Subtle Floating 4-Scent Progress Whisper */}
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-[580px]">
              {request.skus.slice(0, 4).map((sku, idx) => {
                const p = getPerfumeBySku(sku);
                const done = placedCount > idx;
                const active = activeSlotIdx === idx;
                return (
                  <div
                    key={`${sku}-${idx}`}
                    className={`rounded-full backdrop-blur-md border px-3 py-1.5 flex items-center gap-1.5 transition-all duration-300 shadow-md ${
                      done
                        ? isWomen
                          ? 'border-[#F4B8C8]/75 bg-[#2A171F]/70 text-white'
                          : 'border-[#D4AF37]/80 bg-[#17130D]/75 text-white'
                        : active
                          ? 'border-[#F5DF8C] bg-black/60 text-white scale-105'
                          : 'border-white/15 bg-black/35 text-white/65'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full text-[9px] font-extrabold flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? isWomen
                            ? 'bg-[#F4B8C8] text-[#241117]'
                            : 'bg-[#D4AF37] text-[#050505]'
                          : 'bg-white/15 text-white/80'
                      }`}
                    >
                      {done ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : idx + 1}
                    </span>
                    <span className="text-[11px] font-bold max-w-[115px] truncate">
                      {p ? getPerfumeDisplayName(p, lang) : sku}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
