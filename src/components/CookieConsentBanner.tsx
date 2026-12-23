import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Language, PolicyKey } from '../types/store';
import {
  OPEN_COOKIE_SETTINGS_EVENT,
  getCookieConsent,
  setCookieConsent,
  type CookieConsentChoice,
} from '../utils/adPixels';
import { POLICY_ROUTE_PATHS, withLangPrefix } from '../utils/urlRouting';
import { LUXURY_EASE } from './LuxuryMotion';

interface CookieConsentBannerProps {
  lang: Language;
  suppressed?: boolean;
  onOpenPolicy: (key: PolicyKey) => void;
  onVisibilityChange?: (visible: boolean) => void;
}

export function CookieConsentBanner({
  lang,
  suppressed = false,
  onOpenPolicy,
  onVisibilityChange,
}: CookieConsentBannerProps) {
  const [choice, setChoice] = useState<CookieConsentChoice | null>(() =>
    getCookieConsent()
  );
  const [forceOpen, setForceOpen] = useState(false);

  useEffect(() => {
    const handleOpenSettings = () => {
      setChoice(getCookieConsent());
      setForceOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpenSettings);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpenSettings);
    };
  }, []);

  const visible = forceOpen || (!choice && !suppressed);

  useEffect(() => {
    onVisibilityChange?.(visible);
  }, [visible, onVisibilityChange]);

  const handleSelect = (next: CookieConsentChoice) => {
    setCookieConsent(next);
    setChoice(next);
    setForceOpen(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mh-cookie-consent-updated'));
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          key="mh-cookie-consent"
          role="dialog"
          aria-live="polite"
          aria-label={
            lang === 'ar'
              ? 'إعدادات ملفات تعريف الارتباط'
              : lang === 'fr'
                ? 'Préférences des cookies'
                : 'Cookie preferences'
          }
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.24, ease: LUXURY_EASE }}
          className="fixed bottom-[calc(64px+10px)] lg:bottom-3 inset-x-2.5 sm:inset-x-4 z-50 sm:max-w-5xl sm:mx-auto rounded-2xl border border-theme-strong bg-theme-elevated/95 backdrop-blur-md px-3 py-2 sm:px-4 sm:py-2.5 shadow-2xl"
        >
          {/* Ultra-Compact Single-Row Layout on Mobile (<sm) to Preserve First-Screen Visibility */}
          <div className="flex sm:hidden items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <Cookie className="w-3.5 h-3.5 text-theme-gold shrink-0" />
              <p className="text-[11px] text-theme-secondary leading-tight truncate">
                {lang === 'ar'
                  ? 'ملفات الارتباط (09-08) · '
                  : lang === 'fr'
                    ? 'Cookies (09-08) · '
                    : 'Cookies (09-08) · '}
                <a
                  href={withLangPrefix(POLICY_ROUTE_PATHS.privacy, lang)}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      return;
                    }
                    e.preventDefault();
                    setForceOpen(false);
                    onOpenPolicy('privacy');
                  }}
                  className="text-theme-gold underline underline-offset-2 font-bold"
                >
                  {lang === 'ar'
                    ? 'الخصوصية'
                    : lang === 'fr'
                      ? 'Détails'
                      : 'Privacy'}
                </a>
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleSelect('accepted')}
                className="btn-gold min-h-[36px] px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap cursor-pointer"
              >
                {lang === 'ar' ? 'قبول' : lang === 'fr' ? 'Accepter' : 'Accept'}
              </button>
              <button
                type="button"
                onClick={() => handleSelect('essential')}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-theme-strong bg-theme-card text-theme-secondary text-[11px] font-bold whitespace-nowrap cursor-pointer"
              >
                {lang === 'ar' ? 'الأساسية' : lang === 'fr' ? 'Essentiels' : 'Essential'}
              </button>
              {forceOpen && choice && (
                <button
                  type="button"
                  onClick={() => setForceOpen(false)}
                  aria-label={
                    lang === 'ar' ? 'إغلاق' : lang === 'fr' ? 'Fermer' : 'Close'
                  }
                  className="p-1 rounded-lg text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Sleek Non-Obstructive Compact Horizontal Bar on Tablet & Desktop (sm+) */}
          <div className="hidden sm:flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="flex w-8 h-8 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold items-center justify-center shrink-0">
                <Cookie className="w-4 h-4" />
              </div>
              <p className="text-[11.5px] text-theme-secondary leading-snug min-w-0">
                <span className="font-extrabold text-theme-primary inline-flex items-center gap-1 me-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  {lang === 'ar'
                    ? 'الخصوصية (09-08):'
                    : lang === 'fr'
                      ? 'Cookies (Loi 09-08) :'
                      : 'Privacy (Law 09-08):'}
                </span>
                {lang === 'ar'
                  ? 'نستخدم ملفات أساسية لسلتك وملفات اختيارية للتحليلات.'
                  : lang === 'fr'
                    ? 'Cookies essentiels pour votre panier et mesure d’audience optionnelle.'
                    : 'Essential cookies for your cart and optional analytics.'}{' '}
                <a
                  href={withLangPrefix(POLICY_ROUTE_PATHS.privacy, lang)}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      return;
                    }
                    e.preventDefault();
                    setForceOpen(false);
                    onOpenPolicy('privacy');
                  }}
                  className="text-theme-gold underline underline-offset-2 font-bold hover:opacity-85 whitespace-nowrap"
                >
                  {lang === 'ar'
                    ? 'سياسة الخصوصية'
                    : lang === 'fr'
                      ? 'Confidentialité'
                      : 'Privacy Policy'}
                </a>
                {choice && (
                  <span className="ms-2 text-[10.5px] text-theme-muted whitespace-nowrap">
                    (
                    {lang === 'ar'
                      ? choice === 'accepted'
                        ? 'الكل'
                        : 'الأساسية'
                      : lang === 'fr'
                        ? choice === 'accepted'
                          ? 'Tous'
                          : 'Essentiels'
                        : choice === 'accepted'
                          ? 'All'
                          : 'Essential'}
                    )
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSelect('essential')}
                className="min-h-[34px] py-1.5 px-3 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-primary text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                {lang === 'ar'
                  ? 'الأساسية فقط'
                  : lang === 'fr'
                    ? 'Essentiels'
                    : 'Essential Only'}
              </button>
              <button
                type="button"
                onClick={() => handleSelect('accepted')}
                className="btn-gold min-h-[34px] py-1.5 px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer"
              >
                {lang === 'ar'
                  ? 'قبول الكل'
                  : lang === 'fr'
                    ? 'Tout accepter'
                    : 'Accept All'}
              </button>
              {forceOpen && choice && (
                <button
                  type="button"
                  onClick={() => setForceOpen(false)}
                  aria-label={
                    lang === 'ar' ? 'إغلاق' : lang === 'fr' ? 'Fermer' : 'Close'
                  }
                  className="p-1.5 rounded-lg text-theme-muted hover:text-theme-primary transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
