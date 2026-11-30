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
} from 'motion/react';
import { OFFICIAL_MONOGRAM_URL } from '../data/products';

export const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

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
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.55, delay, ease: LUXURY_EASE }}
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
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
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

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: '105%', opacity: 0.15 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.68, delay, ease: LUXURY_EASE }}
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
  if (prefersReduced || burstKey === 0) return null;

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none fixed bottom-24 lg:bottom-12 left-1/2 -translate-x-1/2 z-[65]"
    >
      {/* Expanding Golden Atomizer Mist Halo */}
      <motion.span
        initial={{ opacity: 0.65, scale: 0.25, y: 0 }}
        animate={{ opacity: 0, scale: 2.4, y: -34 }}
        transition={{ duration: 0.72, ease: LUXURY_EASE }}
        className="absolute -left-12 -top-12 w-24 h-24 rounded-full border border-[#F3D77D]/60"
        style={{
          background:
            'radial-gradient(circle, rgba(246, 224, 152, 0.36) 0%, rgba(212, 175, 55, 0.08) 55%, transparent 75%)',
        }}
      />
      <motion.span
        initial={{ opacity: 0.45, scale: 0.2, y: 0 }}
        animate={{ opacity: 0, scale: 3.1, y: -48 }}
        transition={{ duration: 0.9, delay: 0.06, ease: LUXURY_EASE }}
        className="absolute -left-12 -top-12 w-24 h-24 rounded-full border border-[#D4AF37]/40"
      />
      {MIST_PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.35 }}
          animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.3 }}
          transition={{ duration: 0.92, delay: p.delay, ease: LUXURY_EASE }}
          style={{ width: p.size, height: p.size }}
          className="absolute rounded-full bg-gradient-to-br from-[#FFF3C4] via-[#D4AF37] to-[#9E771A] shadow-[0_0_12px_rgba(212,175,55,0.82)]"
        />
      ))}
    </div>
  );
}

export function MonogramIntroSplash() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('mh_intro_seen') !== '1';
  });

  useEffect(() => {
    if (!visible) return;
    if (prefersReduced) {
      sessionStorage.setItem('mh_intro_seen', '1');
      setVisible(false);
      return;
    }

    const timer = window.setTimeout(() => {
      sessionStorage.setItem('mh_intro_seen', '1');
      setVisible(false);
    }, 1150);

    return () => window.clearTimeout(timer);
  }, [visible, prefersReduced]);

  const dismissNow = () => {
    sessionStorage.setItem('mh_intro_seen', '1');
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="mh-intro-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -18 }}
          transition={{ duration: 0.45, ease: LUXURY_EASE }}
          onClick={dismissNow}
          role="presentation"
          className="fixed inset-0 z-[70] bg-[#050505] flex flex-col items-center justify-center gap-4 px-6 cursor-pointer select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: LUXURY_EASE }}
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
                transition={{ duration: 0.9, ease: LUXURY_EASE }}
              />
              <motion.path
                d="M26 198 V100 C26 54 56 24 90 24 C124 24 154 54 154 100 V198 Z"
                stroke="#F3D77D"
                strokeWidth="0.9"
                strokeOpacity="0.45"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.0, delay: 0.12, ease: LUXURY_EASE }}
              />
            </svg>
            <div
              aria-hidden="true"
              className="absolute inset-4 rounded-full bg-[#D4AF37]/20 blur-2xl"
            />
            <img
              src={OFFICIAL_MONOGRAM_URL}
              alt="Maison Harmane"
              className="relative w-20 h-28 sm:w-24 sm:h-32 object-contain drop-shadow-[0_8px_28px_rgba(212,175,55,0.45)]"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: LUXURY_EASE }}
            className="text-center space-y-1"
          >
            <div className="font-serif-luxury text-xl sm:text-2xl font-bold tracking-[0.26em] text-[#D4AF37]">
              MAISON HARMANE
            </div>
            <div className="text-[10px] sm:text-xs tracking-[0.22em] uppercase text-[#C8BDAE]">
              Extrait de Parfum · Morocco
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
