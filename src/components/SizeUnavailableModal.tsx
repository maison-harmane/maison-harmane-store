import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, X } from 'lucide-react';
import type { BottleSize, Language } from '../types/store';
import {
  getUnavailableSizeCopy,
  SIZE_UNAVAILABLE_EVENT,
} from '../utils/sizeAvailability';
import { LUXURY_EASE } from './LuxuryMotion';

interface SizeUnavailableModalProps {
  lang: Language;
}

export function SizeUnavailableModal({ lang }: SizeUnavailableModalProps) {
  const [notice, setNotice] = useState<{ size: BottleSize; key: number } | null>(
    null
  );

  useEffect(() => {
    const handleUnavailable = (event: Event) => {
      const custom = event as CustomEvent<{ size?: BottleSize }>;
      const size = custom.detail?.size;
      if (size === '30ml' || size === '50ml' || size === '100ml') {
        setNotice({ size, key: Date.now() });
      }
    };

    window.addEventListener(SIZE_UNAVAILABLE_EVENT, handleUnavailable);
    return () => {
      window.removeEventListener(SIZE_UNAVAILABLE_EVENT, handleUnavailable);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      setNotice(null);
    }, 6800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const copy = notice ? getUnavailableSizeCopy(notice.size, lang) : null;

  return (
    <AnimatePresence>
      {notice && copy && (
        <motion.div
          key="size-unavailable-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => setNotice(null)}
          role="dialog"
          aria-modal="true"
          aria-live="assertive"
          className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            key={notice.key}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.26, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl border border-[#D4AF37]/65 bg-theme-card shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-5 sm:p-6 text-center space-y-3.5"
          >
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="absolute top-3.5 end-3.5 w-8 h-8 rounded-full border border-theme bg-theme-elevated text-theme-muted hover:text-theme-gold hover:border-[#D4AF37] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mx-auto w-11 h-11 rounded-2xl border border-[#D4AF37]/50 bg-[#D4AF37]/12 text-theme-gold flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold tracking-wider uppercase text-theme-gold">
                {copy.badge}
              </div>
              <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary leading-snug">
                {copy.title}
              </h3>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {copy.message}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D4AF37]/30 bg-theme-elevated/80 px-3.5 py-2.5 text-[11px] sm:text-xs font-semibold text-theme-primary leading-relaxed">
              {copy.tip}
            </div>

            <button
              type="button"
              onClick={() => setNotice(null)}
              className="w-full btn-gold py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              {copy.cta}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
