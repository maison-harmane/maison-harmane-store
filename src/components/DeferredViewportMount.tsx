import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';

interface DeferredViewportMountProps {
  children: ReactNode;
  forceMount?: boolean;
  rootMargin?: string;
  minHeightClass?: string;
  id?: string;
}

/**
 * Defers downloading and mounting heavy below-the-fold React.lazy sections
 * until the user scrolls near them (or immediately when forceMount is true).
 */
export function DeferredViewportMount({
  children,
  forceMount = false,
  rootMargin = '520px 0px',
  minHeightClass = 'min-h-[240px]',
  id,
}: DeferredViewportMountProps) {
  const [mounted, setMounted] = useState<boolean>(forceMount);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (forceMount && !mounted) {
      setMounted(true);
      return;
    }
    if (mounted) return;
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const el = hostRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [forceMount, mounted, rootMargin]);

  if (!mounted) {
    return <div id={id} ref={hostRef} className={minHeightClass} aria-hidden="true" />;
  }

  return (
    <Suspense fallback={<div id={id} className={minHeightClass} aria-hidden="true" />}>
      {children}
    </Suspense>
  );
}
