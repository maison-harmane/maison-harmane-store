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

interface HorizontalScrollEdges {
  canLeft: boolean;
  canRight: boolean;
}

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
  onScrollEdgesChange?: (edges: HorizontalScrollEdges) => void;
}

const FADE_VAR_MAP: Record<'page' | 'card' | 'elevated', string> = {
  page: 'var(--bg-page)',
  card: 'var(--bg-card)',
  elevated: 'var(--bg-elevated)',
};

const EDGE_TOLERANCE_PX = 8;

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
  onScrollEdgesChange,
}: HorizontalScrollRailProps) {
  const internalRef = useRef<HTMLDivElement | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const prevEdgesRef = useRef<HorizontalScrollEdges>({ canLeft: false, canRight: false });
  const onScrollEdgesChangeRef = useRef(onScrollEdgesChange);
  onScrollEdgesChangeRef.current = onScrollEdgesChange;
  const stepTimersRef = useRef<number[]>([]);

  const getTrackEl = useCallback(
    () => (scrollRef ? scrollRef.current : internalRef.current),
    [scrollRef]
  );

  const commitEdges = useCallback((nextCanLeft: boolean, nextCanRight: boolean) => {
    const prev = prevEdgesRef.current;
    if (prev.canLeft === nextCanLeft && prev.canRight === nextCanRight) return;
    prevEdgesRef.current = { canLeft: nextCanLeft, canRight: nextCanRight };
    setCanLeft(nextCanLeft);
    setCanRight(nextCanRight);
    onScrollEdgesChangeRef.current?.({ canLeft: nextCanLeft, canRight: nextCanRight });
  }, []);

  const measureOverflow = useCallback(() => {
    const el = getTrackEl();
    if (!el) return;

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    if (maxScroll <= 4) {
      commitEdges(false, false);
      return;
    }

    const trackRect = el.getBoundingClientRect();
    if (trackRect.width <= 0) {
      commitEdges(false, false);
      return;
    }

    // Measure actual visual overflow of visible child items relative to the
    // container's viewport. This is immune to browser RTL/LTR scrollLeft sign
    // conventions and snap-mandatory horizontal padding offsets (e.g. px-4).
    let minChildLeft = Number.POSITIVE_INFINITY;
    let maxChildRight = Number.NEGATIVE_INFINITY;
    let visibleChildCount = 0;

    for (let i = 0; i < el.children.length; i += 1) {
      const child = el.children[i] as HTMLElement;
      const rect = child.getBoundingClientRect();
      if (rect.width <= 0 && rect.height <= 0) continue;
      visibleChildCount += 1;
      if (rect.left < minChildLeft) minChildLeft = rect.left;
      if (rect.right > maxChildRight) maxChildRight = rect.right;
    }

    if (visibleChildCount === 0) {
      commitEdges(false, false);
      return;
    }

    const nextCanLeft = minChildLeft < trackRect.left - EDGE_TOLERANCE_PX;
    const nextCanRight = maxChildRight > trackRect.right + EDGE_TOLERANCE_PX;
    commitEdges(nextCanLeft, nextCanRight);
  }, [commitEdges, getTrackEl]);

  useEffect(() => {
    const el = getTrackEl();
    if (!el) return;

    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measureOverflow);
    };

    scheduleMeasure();
    // Re-check shortly after mount/fonts/images/snap settle
    const settleTimer1 = window.setTimeout(measureOverflow, 140);
    const settleTimer2 = window.setTimeout(measureOverflow, 380);

    el.addEventListener('scroll', scheduleMeasure, { passive: true });
    el.addEventListener('scrollend', scheduleMeasure, { passive: true });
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

    let dirObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      dirObserver = new MutationObserver(scheduleMeasure);
      dirObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['dir'],
      });
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer1);
      window.clearTimeout(settleTimer2);
      stepTimersRef.current.forEach((id) => window.clearTimeout(id));
      stepTimersRef.current = [];
      el.removeEventListener('scroll', scheduleMeasure);
      el.removeEventListener('scrollend', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      ro?.disconnect();
      mo?.disconnect();
      dirObserver?.disconnect();
    };
  }, [getTrackEl, measureOverflow]);

  const handleStep = (direction: 'left' | 'right') => {
    const el = getTrackEl();
    if (!el) return;
    if (direction === 'left' && !canLeft) return;
    if (direction === 'right' && !canRight) return;
    playSoftTap();
    const minStep = variant === 'chips' ? 170 : 230;
    const step = Math.max(minStep, Math.round(el.clientWidth * stepRatio));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
    stepTimersRef.current.forEach((id) => window.clearTimeout(id));
    stepTimersRef.current = [
      window.setTimeout(measureOverflow, 380),
      window.setTimeout(measureOverflow, 700),
    ];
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
          canLeft ? 'opacity-95 visible' : 'opacity-0 invisible'
        }`}
      />
      <button
        type="button"
        onClick={() => handleStep('left')}
        aria-label="Scroll left"
        aria-hidden={!canLeft}
        disabled={!canLeft}
        tabIndex={canLeft ? 0 : -1}
        className={`absolute top-1/2 -translate-y-1/2 left-1 sm:left-1.5 z-20 ${btnSizeClass} rounded-full border border-[#D4AF37]/75 bg-theme-card/95 backdrop-blur-md text-theme-gold shadow-[0_6px_18px_rgba(0,0,0,0.28)] hover:bg-[#D4AF37] hover:text-[#050505] hover:border-[#D4AF37] active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer ${
          canLeft
            ? 'opacity-100 scale-100 visible'
            : 'opacity-0 scale-90 pointer-events-none invisible'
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
          canRight ? 'opacity-95 visible' : 'opacity-0 invisible'
        }`}
      />
      <button
        type="button"
        onClick={() => handleStep('right')}
        aria-label="Scroll right"
        aria-hidden={!canRight}
        disabled={!canRight}
        tabIndex={canRight ? 0 : -1}
        className={`absolute top-1/2 -translate-y-1/2 right-1 sm:right-1.5 z-20 ${btnSizeClass} rounded-full border border-[#D4AF37]/75 bg-theme-card/95 backdrop-blur-md text-theme-gold shadow-[0_6px_18px_rgba(0,0,0,0.28)] hover:bg-[#D4AF37] hover:text-[#050505] hover:border-[#D4AF37] active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer ${
          canRight
            ? 'opacity-100 scale-100 visible'
            : 'opacity-0 scale-90 pointer-events-none invisible'
        }`}
      >
        <ChevronRight
          className={`${iconSizeClass} ${nudgeRight ? 'mh-rail-nudge-right' : ''}`}
        />
      </button>
    </div>
  );
}
