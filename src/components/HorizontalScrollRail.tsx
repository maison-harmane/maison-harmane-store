import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { playSoftTap } from '../utils/luxurySound';

interface HorizontalScrollRailProps {
  children: ReactNode;
  scrollClassName: string;
  wrapperClassName?: string;
  scrollRef?: RefObject<HTMLDivElement | null>;
  variant?: 'cards' | 'chips';
  fadeBg?: 'page' | 'card' | 'elevated';
  role?: string;
  ariaLabel?: string;
  stepRatio?: number;
}

const FADE_VAR_MAP: Record<'page' | 'card' | 'elevated', string> = {
  page: 'var(--bg-page)',
  card: 'var(--bg-card)',
  elevated: 'var(--bg-elevated)',
};

export function HorizontalScrollRail({
  children,
  scrollClassName,
  wrapperClassName = '',
  scrollRef,
  variant = 'cards',
  fadeBg = 'page',
  role,
  ariaLabel,
  stepRatio = 0.78,
}: HorizontalScrollRailProps) {
  const internalRef = useRef<HTMLDivElement | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const getTrackEl = useCallback(
    () => (scrollRef ? scrollRef.current : internalRef.current),
    [scrollRef]
  );

  const measureOverflow = useCallback(() => {
    const el = getTrackEl();
    if (!el) return;

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    if (maxScroll <= 4) {
      setCanLeft(false);
      setCanRight(false);
      return;
    }

    const isRtl =
      typeof window !== 'undefined' &&
      window.getComputedStyle(el).direction === 'rtl';
    const raw = el.scrollLeft;

    if (!isRtl) {
      setCanLeft(raw > 4);
      setCanRight(raw < maxScroll - 4);
    } else if (raw > 1) {
      // Legacy positive-descending RTL scrollLeft fallback
      setCanLeft(raw > 4);
      setCanRight(raw < maxScroll - 4);
    } else {
      // Standard negative RTL scrollLeft: 0 = visual right (start), -maxScroll = visual left (end)
      const scrolled = Math.abs(raw);
      setCanRight(scrolled > 4);
      setCanLeft(scrolled < maxScroll - 4);
    }
  }, [getTrackEl]);

  useEffect(() => {
    const el = getTrackEl();
    if (!el) return;

    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measureOverflow);
    };

    scheduleMeasure();
    // Re-check shortly after mount/fonts/images settle
    const settleTimer = window.setTimeout(measureOverflow, 260);

    el.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleMeasure);
      ro.observe(el);
    }

    let mo: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(scheduleMeasure);
      mo.observe(el, { childList: true, subtree: false });
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      el.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [getTrackEl, measureOverflow]);

  const handleStep = (direction: 'left' | 'right') => {
    const el = getTrackEl();
    if (!el) return;
    playSoftTap();
    const minStep = variant === 'chips' ? 170 : 230;
    const step = Math.max(minStep, Math.round(el.clientWidth * stepRatio));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const setCombinedRef = useCallback(
    (node: HTMLDivElement | null) => {
      internalRef.current = node;
      if (scrollRef) {
        (scrollRef as { current: HTMLDivElement | null }).current = node;
      }
    },
    [scrollRef]
  );

  const isChips = variant === 'chips';
  const btnSizeClass = isChips
    ? 'w-7 h-7 sm:w-8 sm:h-8'
    : 'w-8 h-8 sm:w-10 sm:h-10';
  const iconSizeClass = isChips ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-4 h-4 sm:w-5 sm:h-5';
  const fadeWidthClass = isChips ? 'w-8 sm:w-10' : 'w-9 sm:w-14';
  const fadeColor = FADE_VAR_MAP[fadeBg];

  const leftFadeStyle: CSSProperties = {
    background: `linear-gradient(to right, ${fadeColor} 18%, transparent 100%)`,
  };
  const rightFadeStyle: CSSProperties = {
    background: `linear-gradient(to left, ${fadeColor} 18%, transparent 100%)`,
  };

  // Gently beckon only when resting at one edge so it feels classy, never busy
  const nudgeLeft = canLeft && !canRight;
  const nudgeRight = canRight && !canLeft;

  return (
    <div className={`relative group/rail ${wrapperClassName}`}>
      <div
        ref={setCombinedRef}
        role={role}
        aria-label={ariaLabel}
        className={scrollClassName}
      >
        {children}
      </div>

      {/* Left Edge Fade + Interactive Scroll Arrow */}
      <div
        aria-hidden="true"
        style={leftFadeStyle}
        className={`pointer-events-none absolute inset-y-0 left-0 ${fadeWidthClass} z-10 transition-opacity duration-250 ${
          canLeft ? 'opacity-95' : 'opacity-0'
        }`}
      />
      <button
        type="button"
        onClick={() => handleStep('left')}
        aria-label="Scroll left"
        tabIndex={canLeft ? 0 : -1}
        className={`absolute top-1/2 -translate-y-1/2 left-1 sm:left-1.5 z-20 ${btnSizeClass} rounded-full border border-[#D4AF37]/75 bg-theme-card/95 backdrop-blur-md text-theme-gold shadow-[0_6px_18px_rgba(0,0,0,0.28)] hover:bg-[#D4AF37] hover:text-[#050505] hover:border-[#D4AF37] active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer ${
          canLeft
            ? 'opacity-100 scale-100'
            : 'opacity-0 scale-90 pointer-events-none'
        }`}
      >
        <ChevronLeft
          className={`${iconSizeClass} ${nudgeLeft ? 'mh-rail-nudge-left' : ''}`}
        />
      </button>

      {/* Right Edge Fade + Interactive Scroll Arrow */}
      <div
        aria-hidden="true"
        style={rightFadeStyle}
        className={`pointer-events-none absolute inset-y-0 right-0 ${fadeWidthClass} z-10 transition-opacity duration-250 ${
          canRight ? 'opacity-95' : 'opacity-0'
        }`}
      />
      <button
        type="button"
        onClick={() => handleStep('right')}
        aria-label="Scroll right"
        tabIndex={canRight ? 0 : -1}
        className={`absolute top-1/2 -translate-y-1/2 right-1 sm:right-1.5 z-20 ${btnSizeClass} rounded-full border border-[#D4AF37]/75 bg-theme-card/95 backdrop-blur-md text-theme-gold shadow-[0_6px_18px_rgba(0,0,0,0.28)] hover:bg-[#D4AF37] hover:text-[#050505] hover:border-[#D4AF37] active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer ${
          canRight
            ? 'opacity-100 scale-100'
            : 'opacity-0 scale-90 pointer-events-none'
        }`}
      >
        <ChevronRight
          className={`${iconSizeClass} ${nudgeRight ? 'mh-rail-nudge-right' : ''}`}
        />
      </button>
    </div>
  );
}
