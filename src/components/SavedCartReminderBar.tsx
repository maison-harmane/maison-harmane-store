import { AnimatePresence, motion } from 'motion/react';
import { ShoppingBag, Sparkles, X } from 'lucide-react';
import type { Language } from '../types/store';
import { LUXURY_EASE } from './LuxuryMotion';

interface SavedCartReminderBarProps {
  lang: Language;
  visible: boolean;
  itemCount: number;
  subtotal: number;
  onOpenCart: () => void;
  onDismiss: () => void;
}

export function SavedCartReminderBar({
  lang,
  visible,
  itemCount,
  subtotal,
  onOpenCart,
  onDismiss,
}: SavedCartReminderBarProps) {
  return (
    <AnimatePresence>
      {visible && itemCount > 0 && (
        <motion.div
          key="saved-cart-reminder"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.97 }}
          transition={{ duration: 0.28, ease: LUXURY_EASE }}
          className="fixed bottom-[68px] lg:bottom-5 inset-x-2.5 sm:inset-x-auto sm:start-5 z-40 sm:max-w-sm"
          role="region"
          aria-label={
            lang === 'ar'
              ? 'تذكير بالسلة المحفوظة'
              : lang === 'fr'
                ? 'Rappel panier sauvegardé'
                : 'Saved cart reminder'
          }
        >
          <div className="rounded-2xl border border-[#D4AF37]/65 bg-theme-elevated/95 backdrop-blur-md p-3 shadow-2xl flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 text-theme-gold flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-extrabold text-theme-primary leading-snug">
                {lang === 'ar'
                  ? 'عطورك لا تزال محفوظة في السلة'
                  : lang === 'fr'
                    ? 'Vos parfums vous attendent dans le panier'
                    : 'Your fragrances are still saved in your bag'}
              </div>
              <div className="text-[11px] text-theme-secondary tabular-nums mt-0.5">
                {lang === 'ar'
                  ? `${itemCount} ${itemCount === 1 ? 'منتج' : 'منتجات'} · ${subtotal} درهم — أكمل طلبك بلمسة واحدة`
                  : lang === 'fr'
                    ? `${itemCount} article(s) · ${subtotal} MAD — reprenez en un clic`
                    : `${itemCount} item(s) · ${subtotal} MAD — resume in one tap`}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenCart}
              className="btn-gold px-3 py-2 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar' ? 'فتح السلة' : lang === 'fr' ? 'Ouvrir' : 'Open'}
              </span>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss saved cart reminder"
              className="p-1.5 rounded-lg text-theme-muted hover:text-theme-primary transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
