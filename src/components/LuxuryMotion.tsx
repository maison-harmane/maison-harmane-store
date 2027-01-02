import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  OFFICIAL_MONOGRAM_URL,
} from '../data/products';
import { playCartChime } from '../utils/luxurySound';
import { safeGetSession, safeSetSession } from '../utils/assetDb';
import { withBuildVersion } from '../utils/assetVersion';
import { MaisonHarmaneWordmark } from './BrandVisuals';

export const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/* ============================================================================
 * 1. ANIMATED PRICE ODOMETER (Swiss Luxury Smooth Price Transition)
 * ========================================================================== */

interface AnimatedPriceOdometerProps {
  value: number;
  suffix?: string;
  className?: string;
}

export function AnimatedPriceOdometer({
  value,
  suffix = ' MAD',
  className = '',
}: AnimatedPriceOdometerProps) {
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    if (startVal === value) return;
    if (prefersReduced) {
      setDisplayValue(value);
      prevRef.current = value;
      return;
    }

    let rafId = 0;
    const duration = 340;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (value - startVal) * eased);
      setDisplayValue(next);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = value;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReduced]);

  return (
    <motion.span
      key={value}
      dir="ltr"
      initial={prefersReduced ? false : { y: 4, opacity: 0.72 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.24, ease: LUXURY_EASE }}
      className={`inline-block tabular-nums ${className}`}
    >
      {displayValue}
      {suffix}
    </motion.span>
  );
}

/* ============================================================================
 * 2. MAGNETIC LUXURY CTA WRAPPER (Desktop subtle magnetic pull + spring tap)
 * ========================================================================== */

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

export function MagneticButton({
  children,
  className = '',
  strength = 6,
}: MagneticButtonProps) {
  const prefersReduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !wrapRef.current) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover)').matches) {
      return;
    }
    const rect = wrapRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setOffset({ x: nx * strength, y: ny * strength });
  };

  const handleLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={wrapRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={{ x: offset.x, y: offset.y }}
      whileTap={{ scale: 0.975 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24, mass: 0.5 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ============================================================================
 * 3. SCROLL-DRIVEN 2.5D STUDIO BOTTLE DEPTH + SPECULAR GLASS GLINT
 * ========================================================================== */

interface ScrollDepthBottleProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  distance?: number;
}

function ScrollDepthBottleAnimated({
  children,
  outerClass,
  innerClassName,
  distance,
}: {
  children: ReactNode;
  outerClass: string;
  innerClassName: string;
  distance: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  const glintX = useTransform(scrollYProgress, [0.1, 0.9], ['-130%', '150%']);

  return (
    <div ref={ref} className={outerClass}>
      <motion.div style={{ y }} className={`${innerClassName} will-change-transform`}>
        {children}
      </motion.div>
      <motion.div
        aria-hidden="true"
        style={{ x: glintX }}
        className="pointer-events-none absolute inset-y-0 left-0 w-[68%] opacity-[0.12] mix-blend-screen will-change-transform"
      >
        <div
          className="w-full h-full"
          style={{
            background:
              'linear-gradient(112deg, transparent 26%, rgba(255, 242, 198, 0.48) 50%, transparent 74%)',
          }}
        />
      </motion.div>
    </div>
  );
}

export function ScrollDepthBottle({
  children,
  className = '',
  innerClassName = 'w-full h-full',
  distance = 10,
}: ScrollDepthBottleProps) {
  const prefersReduced = useReducedMotion();
  const isTouchMobile =
    typeof window !== 'undefined' &&
    (!window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.innerWidth < 1024);

  const hasPositionClass = /\b(absolute|fixed|sticky|relative)\b/.test(className);
  const outerClass = `${hasPositionClass ? '' : 'relative '}overflow-hidden ${className}`.trim();

  if (prefersReduced || isTouchMobile) {
    return (
      <div className={outerClass}>
        <div className={innerClassName}>{children}</div>
      </div>
    );
  }

  return (
    <ScrollDepthBottleAnimated
      outerClass={outerClass}
      innerClassName={innerClassName}
      distance={distance}
    >
      {children}
    </ScrollDepthBottleAnimated>
  );
}

/* ============================================================================
 * 4. FLY-TO-BAG TRANSPARENT BOTTLE TRAJECTORY (Global Zero-Prop-Drilling FX)
 * ========================================================================== */

const FLY_TO_BAG_EVENT = 'mh:fly-to-bag';
const FLY_DURATION_MS = 1350;
const FLY_BOX_DURATION_MS = 1120;

interface FlyingBottleFlight {
  id: number;
  kind: 'bottle' | 'box';
  boxStyle?: 'men' | 'women';
  startX: number;
  startY: number;
  src: string;
  targetEl: HTMLElement;
}

interface CartArrivalBurst {
  id: number;
  x: number;
  y: number;
}

let lastPointerCoords = { x: 0, y: 0, ts: 0 };

function resolveVisibleCartTarget(): HTMLElement | null {
  if (typeof window === 'undefined') return null;
  const headerCart = document.querySelector<HTMLElement>('[data-cart-target="desktop"]');
  if (headerCart) {
    const r = headerCart.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
      return headerCart;
    }
  }
  const mobileCart = document.querySelector<HTMLElement>('[data-cart-target="mobile"]');
  if (mobileCart) {
    const r = mobileCart.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
      return mobileCart;
    }
  }
  return headerCart || mobileCart;
}

export function triggerFlyToBag(bottleColor: 'black' | 'beige' = 'black'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(FLY_TO_BAG_EVENT, { detail: { kind: 'bottle', bottleColor } })
  );
}

export function triggerBoxFlyToBag(
  boxStyle: 'men' | 'women' = 'men',
  startCoords?: { x: number; y: number }
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(FLY_TO_BAG_EVENT, {
      detail: {
        kind: 'box',
        boxStyle,
        startX: startCoords?.x,
        startY: startCoords?.y,
      },
    })
  );
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function evalQuadBezier(
  t: number,
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * p0x + 2 * mt * t * p1x + t * t * p2x,
    y: mt * mt * p0y + 2 * mt * t * p1y + t * t * p2y,
  };
}

function FlyingBottleItem({
  flight,
  onArrive,
}: {
  flight: FlyingBottleFlight;
  onArrive: (id: number, x: number, y: number) => void;
}) {
  const bottleRef = useRef<HTMLDivElement | null>(null);
  const trail1Ref = useRef<HTMLSpanElement | null>(null);
  const trail2Ref = useRef<HTMLSpanElement | null>(null);
  const trail3Ref = useRef<HTMLSpanElement | null>(null);
  const isBox = flight.kind === 'box';
  const halfW = isBox ? 64 : 28;
  const halfH = isBox ? 41 : 38;
  const durationMs = isBox ? FLY_BOX_DURATION_MS : FLY_DURATION_MS;

  useEffect(() => {
    let rafId = 0;
    let finished = false;
    const startTime = performance.now();

    const step = (now: number) => {
      const raw = Math.min(1, (now - startTime) / durationMs);
      const eased = easeInOutCubic(raw);

      // Re-measure live cart button center each frame so scrolling never throws off landing
      const rect = flight.targetEl.getBoundingClientRect();
      const endX = rect.left + rect.width / 2;
      const endY = rect.top + rect.height / 2;

      // Graceful upward-sweeping control point biased toward the cart direction
      const ctrlX = flight.startX + (endX - flight.startX) * (isBox ? 0.36 : 0.42);
      const ctrlY = Math.max(32, Math.min(flight.startY, endY) - (isBox ? 115 : 96));

      const pos = evalQuadBezier(
        eased,
        flight.startX,
        flight.startY,
        ctrlX,
        ctrlY,
        endX,
        endY
      );

      // Keep item crisp & solid throughout almost the entire journey, shrinking cleanly only as it enters the Cart button
      let scale = 1;
      if (isBox) {
        if (raw < 0.16) {
          const p = raw / 0.16;
          scale = 1.06 + 0.1 * p; // 1.06 -> 1.16 regal lift from center stage
        } else if (raw < 0.82) {
          const p = (raw - 0.16) / 0.66;
          scale = 1.16 - 0.56 * p; // 1.16 -> 0.60 clearly visible closed box soaring
        } else {
          const p = (raw - 0.82) / 0.18;
          scale = 0.6 - 0.42 * p; // 0.60 -> 0.18 smooth drop into cart
        }
      } else if (raw < 0.16) {
        const p = raw / 0.16;
        scale = 0.72 + 0.44 * p; // 0.72 -> 1.16 pop-lift
      } else if (raw < 0.84) {
        const p = (raw - 0.16) / 0.68;
        scale = 1.16 - 0.42 * p; // 1.16 -> 0.74 clearly visible glide
      } else {
        const p = (raw - 0.84) / 0.16;
        scale = 0.74 - 0.5 * p; // 0.74 -> 0.24 smooth drop into cart
      }

      const opacity = raw < 0.88 ? 1 : Math.max(0, 1 - (raw - 0.88) / 0.12);
      const tiltDir = endX >= flight.startX ? 1 : -1;
      const rotation = isBox
        ? tiltDir * (-6 + 18 * eased)
        : tiltDir * (-10 + 26 * eased);

      if (bottleRef.current) {
        bottleRef.current.style.transform = `translate3d(${pos.x - halfW}px, ${pos.y - halfH}px, 0) scale(${scale.toFixed(3)}) rotate(${rotation.toFixed(1)}deg)`;
        bottleRef.current.style.opacity = opacity.toFixed(3);
      }

      // Golden comet trail droplets following smoothly behind along the exact curve
      const trailSpecs: Array<{
        el: HTMLSpanElement | null;
        lag: number;
        size: number;
        maxOp: number;
      }> = [
        { el: trail1Ref.current, lag: 0.055, size: isBox ? 12 : 10, maxOp: 0.82 },
        { el: trail2Ref.current, lag: 0.115, size: isBox ? 8 : 7, maxOp: 0.58 },
        { el: trail3Ref.current, lag: 0.175, size: isBox ? 6 : 5, maxOp: 0.38 },
      ];

      for (const tr of trailSpecs) {
        if (!tr.el) continue;
        const trRaw = Math.max(0, raw - tr.lag);
        const trEased = easeInOutCubic(trRaw);
        const trPos = evalQuadBezier(
          trEased,
          flight.startX,
          flight.startY,
          ctrlX,
          ctrlY,
          endX,
          endY
        );
        const trFade = raw < 0.06 ? raw / 0.06 : raw > 0.9 ? (1 - raw) / 0.1 : 1;
        tr.el.style.transform = `translate3d(${trPos.x - tr.size / 2}px, ${trPos.y - tr.size / 2}px, 0)`;
        tr.el.style.opacity = Math.max(0, tr.maxOp * trFade).toFixed(3);
      }

      if (raw < 1) {
        rafId = window.requestAnimationFrame(step);
      } else if (!finished) {
        finished = true;
        // Trigger crisp Cart button "catch" bounce right when the item lands inside it
        try {
          flight.targetEl.animate(
            [
              { transform: 'scale(1)' },
              { transform: isBox ? 'scale(1.24)' : 'scale(1.18)' },
              { transform: 'scale(0.94)' },
              { transform: 'scale(1.06)' },
              { transform: 'scale(1)' },
            ],
            {
              duration: 500,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }
          );
        } catch {
          // Ignore if Web Animations API is unavailable
        }
        onArrive(flight.id, endX, endY);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [durationMs, flight, halfH, halfW, isBox, onArrive]);

  const isWomenBox = isBox && flight.boxStyle === 'women';

  return (
    <>
      <span
        ref={trail3Ref}
        style={{ opacity: 0 }}
        className={`fixed top-0 left-0 rounded-full will-change-transform ${
          isBox ? 'w-[6px] h-[6px]' : 'w-[5px] h-[5px]'
        } ${
          isWomenBox
            ? 'bg-[#F8C8D4] shadow-[0_0_8px_rgba(244,172,190,0.9)]'
            : 'bg-[#F5DF8C] shadow-[0_0_8px_rgba(212,175,55,0.85)]'
        }`}
      />
      <span
        ref={trail2Ref}
        style={{ opacity: 0 }}
        className={`fixed top-0 left-0 rounded-full will-change-transform ${
          isBox ? 'w-[8px] h-[8px]' : 'w-[7px] h-[7px]'
        } ${
          isWomenBox
            ? 'bg-[#FAD7E0] shadow-[0_0_10px_rgba(244,172,190,0.92)]'
            : 'bg-[#F5DF8C] shadow-[0_0_10px_rgba(212,175,55,0.9)]'
        }`}
      />
      <span
        ref={trail1Ref}
        style={{ opacity: 0 }}
        className={`fixed top-0 left-0 rounded-full will-change-transform ${
          isBox ? 'w-[12px] h-[12px]' : 'w-[10px] h-[10px]'
        } ${
          isWomenBox
            ? 'bg-[#FFF0F4] shadow-[0_0_14px_rgba(244,172,190,0.95)]'
            : 'bg-[#FFF2BE] shadow-[0_0_14px_rgba(212,175,55,0.95)]'
        }`}
      />
      <div
        ref={bottleRef}
        style={{
          transform: `translate3d(${flight.startX - halfW}px, ${flight.startY - halfH}px, 0) scale(${isBox ? 1.06 : 0.72})`,
          opacity: 1,
        }}
        className={`fixed top-0 left-0 flex items-center justify-center will-change-transform ${
          isBox ? 'w-[128px] h-[82px]' : 'w-14 h-[76px]'
        }`}
      >
        <span
          className="absolute inset-0 rounded-full blur-md"
          style={{
            background: isWomenBox
              ? 'radial-gradient(circle, rgba(248, 198, 212, 0.72) 0%, rgba(212, 175, 55, 0.24) 55%, transparent 78%)'
              : 'radial-gradient(circle, rgba(246, 224, 152, 0.68) 0%, rgba(212, 175, 55, 0.18) 52%, transparent 76%)',
          }}
        />
        {isBox ? (
          <img
            src={flight.src}
            alt=""
            className="relative w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.62)]"
          />
        ) : (
          <img
            src={flight.src}
            alt=""
            className="relative w-full h-full object-contain drop-shadow-[0_12px_22px_rgba(212,175,55,0.72)]"
          />
        )}
      </div>
    </>
  );
}

export function FlyToBagLayer() {
  const prefersReduced = useReducedMotion();
  const [flights, setFlights] = useState<FlyingBottleFlight[]>([]);
  const [bursts, setBursts] = useState<CartArrivalBurst[]>([]);
  const seqRef = useRef(1);

  const handleArrive = useRef((id: number, x: number, y: number) => {
    playCartChime();
    setFlights((prev) => prev.filter((item) => item.id !== id));
    const burstId = seqRef.current++;
    setBursts((prev) => [...prev.slice(-3), { id: burstId, x, y }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== burstId));
    }, 680);
  }).current;

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;

    const recordPointer = (e: globalThis.PointerEvent) => {
      lastPointerCoords = { x: e.clientX, y: e.clientY, ts: Date.now() };
    };
    const recordClick = (e: globalThis.MouseEvent) => {
      if (e.clientX > 0 || e.clientY > 0) {
        lastPointerCoords = { x: e.clientX, y: e.clientY, ts: Date.now() };
      }
    };

    const handleFly = (e: Event) => {
      const custom = e as CustomEvent<{
        kind?: 'bottle' | 'box';
        bottleColor?: 'black' | 'beige';
        boxStyle?: 'men' | 'women';
        startX?: number;
        startY?: number;
      }>;
      const targetEl = resolveVisibleCartTarget();
      if (!targetEl) return;

      const kind = custom.detail?.kind === 'box' ? 'box' : 'bottle';
      const id = seqRef.current++;

      if (kind === 'box') {
        const boxStyle = custom.detail?.boxStyle === 'women' ? 'women' : 'men';
        const startX =
          typeof custom.detail?.startX === 'number'
            ? custom.detail.startX
            : window.innerWidth * 0.5;
        const startY =
          typeof custom.detail?.startY === 'number'
            ? custom.detail.startY
            : window.innerHeight * 0.46;
        const src = withBuildVersion(
          boxStyle === 'women'
            ? '/assets/packs/box-women-closed-cutout.webp'
            : '/assets/packs/box-men-closed-cutout.webp'
        );

        setFlights((prev) => [
          ...prev.slice(-2),
          { id, kind: 'box', boxStyle, startX, startY, src, targetEl },
        ]);
        return;
      }

      const color = custom.detail?.bottleColor === 'beige' ? 'beige' : 'black';
      const freshClick = Date.now() - lastPointerCoords.ts < 1800;
      const startX = freshClick ? lastPointerCoords.x : window.innerWidth * 0.5;
      const startY = freshClick ? lastPointerCoords.y : window.innerHeight * 0.52;
      const src = withBuildVersion(
        color === 'beige'
          ? OFFICIAL_BOTTLE_BEIGE_CUTOUT
          : OFFICIAL_BOTTLE_BLACK_CUTOUT
      );

      setFlights((prev) => [
        ...prev.slice(-3),
        { id, kind: 'bottle', startX, startY, src, targetEl },
      ]);
    };

    window.addEventListener('pointerdown', recordPointer, { passive: true, capture: true });
    window.addEventListener('click', recordClick, { passive: true, capture: true });
    window.addEventListener(FLY_TO_BAG_EVENT, handleFly);
    return () => {
      window.removeEventListener('pointerdown', recordPointer, { capture: true });
      window.removeEventListener('click', recordClick, { capture: true });
      window.removeEventListener(FLY_TO_BAG_EVENT, handleFly);
    };
  }, [prefersReduced]);

  if (prefersReduced || (flights.length === 0 && bursts.length === 0)) return null;

  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      {flights.map((flight) => (
        <FlyingBottleItem
          key={flight.id}
          flight={flight}
          onArrive={handleArrive}
        />
      ))}

      {/* Golden Arrival Ring + Sparkles directly on the Cart button */}
      {bursts.map((burst) => (
        <div
          key={burst.id}
          style={{ left: burst.x, top: burst.y }}
          className="fixed -translate-x-1/2 -translate-y-1/2"
        >
          <motion.span
            initial={{ opacity: 0.9, scale: 0.35 }}
            animate={{ opacity: 0, scale: 2.3 }}
            transition={{ duration: 0.58, ease: LUXURY_EASE }}
            className="block w-12 h-12 rounded-full border-2 border-[#F5DF8C]"
            style={{
              background:
                'radial-gradient(circle, rgba(246, 224, 152, 0.45) 0%, transparent 72%)',
            }}
          />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const dx = Math.cos(rad) * 34;
            const dy = Math.sin(rad) * 34;
            return (
              <motion.span
                key={deg}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.8 }}
                animate={{ opacity: 0, x: dx, y: dy, scale: 0.25 }}
                transition={{ duration: 0.56, ease: LUXURY_EASE }}
                className="absolute top-1/2 left-1/2 -ml-1 -mt-1 w-2 h-2 rounded-full bg-[#FFF2BE] shadow-[0_0_8px_rgba(212,175,55,0.95)]"
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 inset-x-0 h-[3px] z-50 origin-left bg-gradient-to-r from-[#9A7318] via-[#F5DF8C] to-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.75)] pointer-events-none"
    />
  );
}

/* ============================================================================
 * AMBIENT GOLDEN CURSOR AURA (Desktop pointer-fine only, 60fps direct DOM)
 * ========================================================================== */

export function AmbientGoldCursor() {
  const prefersReduced = useReducedMotion();
  const auraRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return;

    let rafId = 0;
    let targetX = -400;
    let targetY = -400;
    let currentX = -400;
    let currentY = -400;
    let visible = false;

    const onMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible && auraRef.current) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
        auraRef.current.style.opacity = '1';
      }
    };

    const onLeave = () => {
      visible = false;
      if (auraRef.current) {
        auraRef.current.style.opacity = '0';
      }
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${currentX - 180}px, ${currentY - 180}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [prefersReduced]);

  if (prefersReduced) return null;

  return (
    <div
      ref={auraRef}
      aria-hidden="true"
      style={{
        opacity: 0,
        transition: 'opacity 0.45s ease',
        background:
          'radial-gradient(circle, rgba(212, 175, 55, 0.11) 0%, rgba(212, 175, 55, 0.03) 42%, transparent 72%)',
      }}
      className="pointer-events-none hidden lg:block fixed top-0 left-0 w-[360px] h-[360px] rounded-full z-[35] will-change-transform"
    />
  );
}

interface RevealSectionProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function RevealSection({
  children,
  className = '',
  delay = 0,
}: RevealSectionProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.5, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ============================================================================
 * 3D PERSPECTIVE TILT + METALLIC GOLD SHEEN CARD (Pointer-safe, 60fps)
 * ========================================================================== */

interface TiltBottleCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

export function TiltBottleCard({
  children,
  className = '',
  maxTilt = 6,
}: TiltBottleCardProps) {
  const prefersReduced = useReducedMotion();
  const isTouchMobile =
    typeof window !== 'undefined' &&
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  if (prefersReduced || isTouchMobile) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTilt;
    const rx = (0.5 - py) * 2 * maxTilt;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: '900px' }}
      className={`relative ${className}`}
    >
      <div
        style={{
          transform: prefersReduced
            ? undefined
            : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
          transition: tilt.active
            ? 'transform 0.08s ease-out'
            : 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full"
      >
        {children}
        {/* Subtle Metallic Gold Glass Sheen */}
        {!prefersReduced && (
          <div
            aria-hidden="true"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(circle 190px at ${tilt.gx}% ${tilt.gy}%, rgba(242, 214, 123, 0.22), transparent 70%)`,
              transition: 'opacity 0.3s ease',
            }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-10"
          />
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * HONEST VERIFIABLE ANIMATED COUNTER (Smooth count-up on scroll into view)
 * ========================================================================== */

interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
}

export function AnimatedCounter({
  target,
  suffix = '',
  prefix = '',
  durationMs = 1050,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (prefersReduced) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, target, durationMs, prefersReduced]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value}
      {suffix}
    </span>
  );
}

/* ============================================================================
 * MASKED EDITORIAL HEADLINE REVEAL (Silk-smooth clip reveal on scroll)
 * ========================================================================== */

interface MaskedEditorialRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function MaskedEditorialReveal({
  children,
  className = '',
  delay = 0,
}: MaskedEditorialRevealProps) {
  const prefersReduced = useReducedMotion();
  const outerRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(outerRef, { once: true, amount: 'some' });

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={outerRef} className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: '34%', opacity: 0 }}
        animate={inView ? { y: '0%', opacity: 1 } : { y: '34%', opacity: 0 }}
        transition={{ duration: 0.58, delay, ease: LUXURY_EASE }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ============================================================================
 * GOLDEN SPOTLIGHT CARD (60fps ref-driven desktop hover glow, zero re-renders)
 * ========================================================================== */

interface GoldenSpotlightCardProps {
  children: ReactNode;
  className?: string;
  radius?: number;
}

export function GoldenSpotlightCard({
  children,
  className = '',
  radius = 220,
}: GoldenSpotlightCardProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current || !glowRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    glowRef.current.style.opacity = '1';
    glowRef.current.style.background = `radial-gradient(${radius}px circle at ${x}px ${y}px, rgba(212, 175, 55, 0.16), transparent 72%)`;
  };

  const handleMouseLeave = () => {
    if (!glowRef.current) return;
    glowRef.current.style.opacity = '0';
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative ${className}`}
    >
      {!prefersReduced && (
        <div
          ref={glowRef}
          aria-hidden="true"
          style={{ opacity: 0, transition: 'opacity 0.32s ease' }}
          className="pointer-events-none hidden lg:block absolute inset-0 rounded-[inherit] z-0"
        />
      )}
      {children}
    </div>
  );
}

/* ============================================================================
 * SMOOTH THEME TRANSITION VEIL (Refined optical gold/ivory pulse on mode switch)
 * ========================================================================== */

export function ThemeCurtainPulse({
  pulseKey,
  theme,
}: {
  pulseKey: number;
  theme: 'dark' | 'light';
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced || pulseKey === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        key={`theme-veil-${pulseKey}`}
        aria-hidden="true"
        initial={{ opacity: 0.42, scale: 0.96 }}
        animate={{ opacity: 0, scale: 1.06 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.58, ease: LUXURY_EASE }}
        className="pointer-events-none fixed inset-0 z-[80]"
        style={{
          background:
            theme === 'dark'
              ? 'radial-gradient(circle at 50% 18%, rgba(212, 175, 55, 0.22), rgba(5, 5, 5, 0.5) 68%)'
              : 'radial-gradient(circle at 50% 18%, rgba(246, 224, 152, 0.34), rgba(247, 241, 232, 0.58) 68%)',
        }}
      />
    </AnimatePresence>
  );
}

/* ============================================================================
 * GOLDEN PERFUME MIST BURST (Rich dual-ring atomizer spritz when adding to cart)
 * ========================================================================== */

const MIST_PARTICLES = [
  { id: 1, x: -64, y: -42, size: 5, delay: 0 },
  { id: 2, x: -42, y: -74, size: 7, delay: 0.02 },
  { id: 3, x: -20, y: -60, size: 4, delay: 0.04 },
  { id: 4, x: 0, y: -88, size: 6, delay: 0.01 },
  { id: 5, x: 22, y: -66, size: 5, delay: 0.05 },
  { id: 6, x: 46, y: -78, size: 7, delay: 0.03 },
  { id: 7, x: 68, y: -46, size: 4, delay: 0.06 },
  { id: 8, x: -50, y: -24, size: 4, delay: 0.07 },
  { id: 9, x: -26, y: -40, size: 6, delay: 0.01 },
  { id: 10, x: 28, y: -38, size: 5, delay: 0.04 },
  { id: 11, x: 54, y: -26, size: 4, delay: 0.08 },
  { id: 12, x: 8, y: -48, size: 8, delay: 0.02 },
  { id: 13, x: -12, y: -96, size: 3.5, delay: 0.06 },
  { id: 14, x: 16, y: -92, size: 3.5, delay: 0.07 },
  { id: 15, x: -72, y: -62, size: 3, delay: 0.09 },
  { id: 16, x: 74, y: -64, size: 3, delay: 0.09 },
];

export function GoldenMistBurst({ burstKey }: { burstKey: number }) {
  const prefersReduced = useReducedMotion();
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (prefersReduced || burstKey === 0 || typeof window === 'undefined') return;
    const freshClick = Date.now() - lastPointerCoords.ts < 1800;
    if (freshClick && (lastPointerCoords.x > 0 || lastPointerCoords.y > 0)) {
      setOrigin({ x: lastPointerCoords.x, y: lastPointerCoords.y });
      return;
    }
    const targetEl = resolveVisibleCartTarget();
    if (targetEl) {
      const r = targetEl.getBoundingClientRect();
      setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    } else {
      setOrigin(null);
    }
  }, [burstKey, prefersReduced]);

  if (prefersReduced || burstKey === 0 || !origin) return null;

  return (
    <div
      key={burstKey}
      dir="ltr"
      aria-hidden="true"
      style={{ left: origin.x, top: origin.y }}
      className="pointer-events-none fixed z-[65]"
    >
      {/* Subtle Golden Atomizer Mist Spritz right where the user tapped */}
      <motion.span
        initial={{ opacity: 0.5, scale: 0.25, y: 0 }}
        animate={{ opacity: 0, scale: 1.75, y: -16 }}
        transition={{ duration: 0.62, ease: LUXURY_EASE }}
        className="absolute -left-8 -top-8 w-16 h-16 rounded-full border border-[#F3D77D]/55"
        style={{
          background:
            'radial-gradient(circle, rgba(246, 224, 152, 0.32) 0%, rgba(212, 175, 55, 0.06) 55%, transparent 75%)',
        }}
      />
      {MIST_PARTICLES.slice(0, 10).map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 0.85, x: 0, y: 0, scale: 0.35 }}
          animate={{ opacity: 0, x: p.x * 0.55, y: p.y * 0.55, scale: 1.1 }}
          transition={{ duration: 0.72, delay: p.delay, ease: LUXURY_EASE }}
          style={{ width: p.size, height: p.size }}
          className="absolute rounded-full bg-gradient-to-br from-[#FFF3C4] via-[#D4AF37] to-[#9E771A] shadow-[0_0_10px_rgba(212,175,55,0.75)]"
        />
      ))}
    </div>
  );
}

export function MonogramIntroSplash() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return safeGetSession('mh_intro_seen', '') !== '1';
  });

  useEffect(() => {
    if (!visible) return;
    if (prefersReduced) {
      safeSetSession('mh_intro_seen', '1');
      setVisible(false);
      return;
    }

    const timer = window.setTimeout(() => {
      safeSetSession('mh_intro_seen', '1');
      setVisible(false);
    }, 800);

    return () => window.clearTimeout(timer);
  }, [visible, prefersReduced]);

  const dismissNow = () => {
    safeSetSession('mh_intro_seen', '1');
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="mh-intro-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.3, ease: LUXURY_EASE }}
          onClick={dismissNow}
          role="presentation"
          className="fixed inset-0 z-[70] bg-[#050505] flex flex-col items-center justify-center gap-4 px-6 cursor-pointer select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: LUXURY_EASE }}
            className="relative w-36 h-44 sm:w-44 sm:h-52 flex items-center justify-center"
          >
            {/* Self-Drawing Golden Moroccan Arch Outline */}
            <svg
              viewBox="0 0 180 220"
              fill="none"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full"
            >
              <motion.path
                d="M18 206 V98 C18 46 52 14 90 14 C128 14 162 46 162 98 V206 Z"
                stroke="#D4AF37"
                strokeWidth="1.6"
                strokeOpacity="0.85"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.55, ease: LUXURY_EASE }}
              />
              <motion.path
                d="M26 198 V100 C26 54 56 24 90 24 C124 24 154 54 154 100 V198 Z"
                stroke="#F3D77D"
                strokeWidth="0.9"
                strokeOpacity="0.45"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, delay: 0.08, ease: LUXURY_EASE }}
              />
            </svg>
            <div
              aria-hidden="true"
              className="absolute inset-4 rounded-full bg-[#D4AF37]/20 blur-2xl"
            />
            <img
              src={withBuildVersion(OFFICIAL_MONOGRAM_URL)}
              alt="Maison Harmane"
              className="relative w-20 h-28 sm:w-24 sm:h-32 object-contain drop-shadow-[0_8px_28px_rgba(212,175,55,0.45)]"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.14, ease: LUXURY_EASE }}
            className="flex flex-col items-center text-center space-y-1.5"
          >
            <MaisonHarmaneWordmark
              useGoldGradient
              gradientId="mhSplashWordmarkGold"
              className="h-12 sm:h-14 w-auto drop-shadow-[0_4px_16px_rgba(212,175,55,0.3)]"
            />
            <div className="text-[10px] sm:text-xs tracking-[0.22em] uppercase text-[#C8BDAE]">
              Extrait de Parfum · Morocco
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
 * GOLDEN CLICK RIPPLE & MICRO-GLINT LAYER (Tactile Champagne Ring on Tap)
 * ========================================================================== */

interface GoldClickRipple {
  id: number;
  x: number;
  y: number;
}

const CLICK_GLINTS = [
  { angle: 35, dist: 22 },
  { angle: 130, dist: 20 },
  { angle: 220, dist: 24 },
  { angle: 315, dist: 19 },
];

export function GoldenClickRippleLayer() {
  const prefersReduced = useReducedMotion();
  const [ripples, setRipples] = useState<GoldClickRipple[]>([]);
  const idRef = useRef(1);

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    // Skip tap ripples on touch/mobile screens to keep Android scrolling effortless
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('button, a, [role="button"]');
      if (!interactive) return;

      const id = idRef.current++;
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 620);
    };

    window.addEventListener('pointerdown', onPointerDown, {
      passive: true,
      capture: true,
    });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true });
    };
  }, [prefersReduced]);

  if (prefersReduced || ripples.length === 0) return null;

  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[85] overflow-hidden"
    >
      {ripples.map((r) => (
        <div
          key={r.id}
          style={{ left: r.x, top: r.y }}
          className="fixed -translate-x-1/2 -translate-y-1/2"
        >
          <motion.span
            initial={{ opacity: 0.72, scale: 0.25 }}
            animate={{ opacity: 0, scale: 1.95 }}
            transition={{ duration: 0.56, ease: LUXURY_EASE }}
            className="block w-11 h-11 rounded-full border border-[#F3D77D]/80"
            style={{
              background:
                'radial-gradient(circle, rgba(246, 224, 152, 0.28) 0%, transparent 72%)',
            }}
          />
          {CLICK_GLINTS.map((g, idx) => {
            const rad = (g.angle * Math.PI) / 180;
            const dx = Math.cos(rad) * g.dist;
            const dy = Math.sin(rad) * g.dist;
            return (
              <motion.span
                key={idx}
                initial={{ opacity: 0.9, x: 0, y: 0, scale: 0.85 }}
                animate={{ opacity: 0, x: dx, y: dy, scale: 0.2 }}
                transition={{ duration: 0.48, ease: LUXURY_EASE }}
                className="absolute top-1/2 left-1/2 -ml-[2.5px] -mt-[2.5px] w-[5px] h-[5px] rounded-full bg-[#FFF2BE] shadow-[0_0_8px_rgba(212,175,55,0.9)]"
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
 * LUXURY GOLD-LEAF CELEBRATION BURST (Order Confirmed & Smart 4-Pack Upgrade)
 * ========================================================================== */

const CELEBRATION_PETALS = [
  { id: 1, left: 8, drift: 26, dur: 2.25, delay: 0.02, size: 7, rot: 210, tone: 'gold' },
  { id: 2, left: 14, drift: -22, dur: 2.55, delay: 0.14, size: 5, rot: -180, tone: 'ivory' },
  { id: 3, left: 20, drift: 34, dur: 2.35, delay: 0.06, size: 8, rot: 260, tone: 'champagne' },
  { id: 4, left: 26, drift: -28, dur: 2.6, delay: 0.22, size: 6, rot: -240, tone: 'gold' },
  { id: 5, left: 32, drift: 18, dur: 2.2, delay: 0.08, size: 7, rot: 195, tone: 'ivory' },
  { id: 6, left: 38, drift: -32, dur: 2.48, delay: 0.16, size: 8, rot: -290, tone: 'gold' },
  { id: 7, left: 44, drift: 28, dur: 2.15, delay: 0.0, size: 6, rot: 230, tone: 'champagne' },
  { id: 8, left: 48, drift: -16, dur: 2.4, delay: 0.1, size: 9, rot: -210, tone: 'gold' },
  { id: 9, left: 53, drift: 24, dur: 2.28, delay: 0.04, size: 6, rot: 280, tone: 'ivory' },
  { id: 10, left: 58, drift: -30, dur: 2.52, delay: 0.19, size: 8, rot: -250, tone: 'champagne' },
  { id: 11, left: 64, drift: 22, dur: 2.32, delay: 0.12, size: 5, rot: 200, tone: 'gold' },
  { id: 12, left: 70, drift: -26, dur: 2.58, delay: 0.07, size: 7, rot: -225, tone: 'ivory' },
  { id: 13, left: 76, drift: 32, dur: 2.24, delay: 0.24, size: 8, rot: 245, tone: 'gold' },
  { id: 14, left: 82, drift: -20, dur: 2.46, delay: 0.05, size: 6, rot: -195, tone: 'champagne' },
  { id: 15, left: 88, drift: 18, dur: 2.36, delay: 0.15, size: 7, rot: 270, tone: 'gold' },
  { id: 16, left: 93, drift: -24, dur: 2.5, delay: 0.11, size: 5, rot: -215, tone: 'ivory' },
  { id: 17, left: 17, drift: 14, dur: 2.65, delay: 0.28, size: 6, rot: 175, tone: 'champagne' },
  { id: 18, left: 35, drift: -18, dur: 2.42, delay: 0.31, size: 7, rot: -265, tone: 'gold' },
  { id: 19, left: 51, drift: 20, dur: 2.3, delay: 0.26, size: 8, rot: 310, tone: 'gold' },
  { id: 20, left: 67, drift: -14, dur: 2.56, delay: 0.29, size: 6, rot: -240, tone: 'ivory' },
  { id: 21, left: 79, drift: 22, dur: 2.44, delay: 0.21, size: 7, rot: 220, tone: 'champagne' },
  { id: 22, left: 29, drift: 25, dur: 2.38, delay: 0.18, size: 5, rot: 290, tone: 'gold' },
];

export function LuxuryCelebrationBurst({ triggerKey }: { triggerKey: number }) {
  const prefersReduced = useReducedMotion();
  const [activeKey, setActiveKey] = useState<number>(0);

  useEffect(() => {
    if (prefersReduced || triggerKey === 0) return;
    setActiveKey(triggerKey);
    const timer = window.setTimeout(() => {
      setActiveKey(0);
    }, 3100);
    return () => window.clearTimeout(timer);
  }, [triggerKey, prefersReduced]);

  if (prefersReduced || activeKey === 0) return null;

  return (
    <div
      key={activeKey}
      dir="ltr"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[88] overflow-hidden"
    >
      {CELEBRATION_PETALS.map((p) => {
        const bg =
          p.tone === 'gold'
            ? 'linear-gradient(135deg, #FFF2BE 0%, #D4AF37 55%, #9C7317 100%)'
            : p.tone === 'champagne'
              ? 'linear-gradient(135deg, #FFF7DA 0%, #E7C971 60%, #B88E26 100%)'
              : 'linear-gradient(135deg, #FFFFFF 0%, #F5E6C4 65%, #D4AF37 100%)';

        return (
          <motion.span
            key={p.id}
            initial={{
              opacity: 0,
              y: -24,
              x: 0,
              rotate: 0,
              scale: 0.6,
            }}
            animate={{
              opacity: [0, 0.95, 0.85, 0],
              y: '82vh',
              x: [0, p.drift, p.drift * -0.45, p.drift * 0.6],
              rotate: p.rot,
              scale: [0.6, 1.05, 0.95, 0.7],
            }}
            transition={{
              duration: p.dur,
              delay: p.delay,
              ease: [0.22, 0.61, 0.36, 1],
            }}
            style={{
              left: `${p.left}%`,
              top: 0,
              width: p.size,
              height: p.size * 1.45,
              background: bg,
              borderRadius: '45% 55% 40% 60% / 55% 45% 55% 45%',
              boxShadow: '0 0 10px rgba(212, 175, 55, 0.55)',
            }}
            className="fixed will-change-transform"
          />
        );
      })}
    </div>
  );
}
