import { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import type { Language } from '../types/store';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'header' | 'drawer';
}

export function PWAInstallButton({
  lang,
  variant = 'header',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Suppress button when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const label =
    lang === 'ar'
      ? 'تثبيت التطبيق'
      : lang === 'fr'
        ? 'Installer l’app'
        : 'Install App';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={label}
        title={label}
        className={
          variant === 'drawer'
            ? 'w-full py-2.5 px-3.5 rounded-2xl border border-[#D4AF37]/50 bg-theme-badge text-theme-gold font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer'
            : 'hidden xl:inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-gold text-xs font-bold transition-colors shrink-0 cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={label}
          title={label}
          className={
            variant === 'drawer'
              ? 'w-full py-2.5 px-3.5 rounded-2xl border border-[#D4AF37]/50 bg-theme-badge text-theme-gold font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer'
              : 'hidden sm:inline-flex items-center gap-1.5 h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-gold text-xs font-bold transition-colors shrink-0 cursor-pointer'
          }
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </button>

        {showIOSGuide && (
          <div
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-theme-strong bg-theme-elevated p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif-luxury text-lg font-bold text-theme-gold">
                  {lang === 'ar'
                    ? 'تثبيت متجر ميزون حرمن على iPhone'
                    : lang === 'fr'
                      ? 'Installer Maison Harmane sur iPhone'
                      : 'Install Maison Harmane on iPhone'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-lg border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-xs sm:text-sm text-theme-secondary leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-extrabold text-theme-gold tabular-nums">
                    1.
                  </span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        اضغط على زر <strong>المشاركة</strong>{' '}
                        <Share className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" />{' '}
                        في أسفل متصفح Safari.
                      </>
                    ) : lang === 'fr' ? (
                      <>
                        Appuyez sur le bouton <strong>Partager</strong>{' '}
                        <Share className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" />{' '}
                        dans la barre Safari.
                      </>
                    ) : (
                      <>
                        Tap the <strong>Share</strong> button{' '}
                        <Share className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" />{' '}
                        in Safari toolbar.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-extrabold text-theme-gold tabular-nums">
                    2.
                  </span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        مرّر للأسفل واضغط على{' '}
                        <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                      </>
                    ) : lang === 'fr' ? (
                      <>
                        Faites défiler et choisissez{' '}
                        <strong>Sur l’écran d’accueil</strong>.
                      </>
                    ) : (
                      <>
                        Scroll down and tap <strong>Add to Home Screen</strong>.
                      </>
                    )}
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl btn-gold font-extrabold text-xs cursor-pointer"
              >
                {lang === 'ar' ? 'حسناً' : lang === 'fr' ? 'Compris' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 start-4 z-50 flex items-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#0A0907]/95 px-3.5 py-2 text-xs font-bold text-[#F5DC84] shadow-xl backdrop-blur-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
      <span>
        {lang === 'ar'
          ? 'أنت تتصفح بدون إنترنت — يتم عرض البيانات المحفوظة'
          : lang === 'fr'
            ? 'Mode hors ligne — Données en cache affichées'
            : 'Offline Mode — Showing cached catalog'}
      </span>
    </div>
  );
}
