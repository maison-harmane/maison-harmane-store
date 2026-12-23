import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  MoreVertical,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import type { Language } from '../types/store';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { getPublicShareOrigin } from '../utils/assetDb';

interface PWAInstallGuideModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  appName?: string;
  targetPath?: string;
}

export function PWAInstallGuideModal({
  open,
  onClose,
  lang,
  appName,
  targetPath,
}: PWAInstallGuideModalProps) {
  const {
    isInstallable,
    isIOS,
    isAndroid,
    isDesktop,
    isMac,
    isSafari,
    isInIframe,
    isInAppBrowser,
    inAppBrowserName,
    isDevPreviewHost,
    install,
  } = usePWAInstall();
  const [copied, setCopied] = useState(false);

  if (!open || typeof document === 'undefined') return null;

  const resolvedAppName =
    appName ||
    (lang === 'ar' ? 'دار حرمن' : 'Maison Harmane');

  const path =
    targetPath ||
    (typeof window !== 'undefined' ? window.location.pathname : '/');
  const publicOrigin = getPublicShareOrigin();
  const publicUrl = `${publicOrigin}${path}`;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(publicUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = publicUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleDirectInstall = async () => {
    const outcome = await install();
    if (outcome === 'accepted') {
      onClose();
    }
  };

  const modalTitle = isInIframe
    ? lang === 'ar'
      ? `تثبيت تطبيق ${resolvedAppName}`
      : lang === 'fr'
        ? `Installer ${resolvedAppName}`
        : `Install ${resolvedAppName}`
    : isDesktop
      ? lang === 'ar'
        ? `تثبيت ${resolvedAppName} على الحاسوب`
        : lang === 'fr'
          ? `Installer ${resolvedAppName} sur ordinateur`
          : `Install ${resolvedAppName} on Desktop`
      : isIOS
        ? lang === 'ar'
          ? `تثبيت ${resolvedAppName} على iPhone / iPad`
          : lang === 'fr'
            ? `Installer ${resolvedAppName} sur iPhone`
            : `Install ${resolvedAppName} on iPhone`
        : lang === 'ar'
          ? `تثبيت ${resolvedAppName} على أندرويد`
          : lang === 'fr'
            ? `Installer ${resolvedAppName} sur Android`
            : `Install ${resolvedAppName} on Android`;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={modalTitle}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-theme-strong bg-theme-elevated p-5 sm:p-6 shadow-2xl space-y-4 text-start"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl border border-theme-strong bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
              {isDesktop ? (
                <Laptop className="w-5 h-5" />
              ) : (
                <Smartphone className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-luxury text-base sm:text-lg font-bold text-theme-gold leading-snug">
                {modalTitle}
              </h3>
              <p className="text-[11px] text-theme-muted">
                {lang === 'ar'
                  ? 'يعمل كتطبيق مستقل سريع بدون متجر تطبيقات'
                  : lang === 'fr'
                    ? 'Application autonome rapide sans App Store'
                    : 'Fast standalone app — no App Store needed'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl border border-theme text-theme-muted hover:text-theme-primary shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Native 1-click install available */}
        {isInstallable && (
          <button
            type="button"
            onClick={() => void handleDirectInstall()}
            className="w-full py-3 px-4 rounded-2xl btn-gold font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'تثبيت التطبيق الآن بضغطة واحدة'
                : lang === 'fr'
                  ? 'Installer en un clic'
                  : 'Install Now in 1 Click'}
            </span>
          </button>
        )}

        {/* Case 1: Inside an embedded iframe (e.g. preview pane) */}
        {isInIframe && (
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-3.5 space-y-2.5 text-xs text-theme-secondary leading-relaxed">
            <p className="font-bold text-theme-primary">
              {lang === 'ar'
                ? 'المتصفح يمنع تثبيت التطبيقات من داخل نافذة المعاينة المدمجة.'
                : lang === 'fr'
                  ? 'Le navigateur bloque l’installation depuis une fenêtre d’aperçu intégrée.'
                  : 'Browsers block app installation inside an embedded preview frame.'}
            </p>
            <p>
              {lang === 'ar'
                ? 'افتح التطبيق أولاً في نافذة متصفح مستقلة (Chrome أو Edge أو Safari) ثم اضغط على «تثبيت التطبيق» أو أيقونة التثبيت في شريط العنوان.'
                : lang === 'fr'
                  ? 'Ouvrez d’abord l’application dans un onglet indépendant (Chrome, Edge ou Safari), puis cliquez sur « Installer ».'
                  : 'Open the app in a standalone browser tab (Chrome, Edge, or Safari) first, then click Install.'}
            </p>
            {isDevPreviewHost && (
              <p className="text-[11px] text-amber-400 font-semibold">
                {lang === 'ar'
                  ? 'ملاحظة للهاتف: عند فتح التطبيق على هاتفك أو إرساله لفريقك، استخدم الرابط المشترك أدناه في متصفح Chrome أو Safari مباشرة.'
                  : 'Mobile tip: use the shared link below directly in Chrome or Safari on your phone.'}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[160px] py-2.5 px-3.5 rounded-xl btn-gold text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'فتح في نافذة مستقلة'
                    : lang === 'fr'
                      ? 'Ouvrir dans un nouvel onglet'
                      : 'Open Standalone Tab'}
                </span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="py-2.5 px-3.5 rounded-xl border border-theme-strong bg-theme-card text-theme-primary hover:text-theme-gold text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'نسخ الرابط' : 'Copy Link'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Case 2: In-App Browser (WhatsApp / Instagram / Facebook / TikTok) */}
        {!isInIframe && isInAppBrowser && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2.5 text-xs text-theme-secondary leading-relaxed">
            <p className="font-bold text-amber-400">
              {lang === 'ar'
                ? `أنت تتصفح داخل تطبيق ${inAppBrowserName}`
                : `Opened inside ${inAppBrowserName}`}
            </p>
            <p>
              {lang === 'ar'
                ? 'المتصفح الداخلي لا يدعم التثبيت أو تسجيل دخول Google. انسخ الرابط وافتحه في Chrome (أندرويد) أو Safari (آيفون).'
                : 'In-app browsers do not support PWA install or Google Sign-In. Copy the link and open it in Chrome or Safari.'}
            </p>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="w-full py-2.5 px-3.5 rounded-xl btn-gold text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تم نسخ الرابط ✓' : 'Link Copied ✓'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar'
                      ? 'نسخ الرابط للفتح في Chrome / Safari'
                      : 'Copy Link for Chrome / Safari'}
                  </span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Case 3: Desktop Browser (Chrome / Edge / Brave / macOS Safari) */}
        {!isInIframe && isDesktop && (
          <div className="space-y-3">
            {isMac && isSafari ? (
              <ol className="space-y-2.5 text-xs sm:text-sm text-theme-secondary leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-extrabold text-theme-gold tabular-nums">1.</span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        من شريط القوائم العلوي في Safari اضغط على <strong>ملف (File)</strong> أو زر{' '}
                        <strong>المشاركة</strong> <Share className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" />.
                      </>
                    ) : (
                      <>
                        In Safari menu bar, click <strong>File</strong> or the <strong>Share</strong> button.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-extrabold text-theme-gold tabular-nums">2.</span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        اختر <strong>إضافة إلى شريط Dock (Add to Dock)</strong> ثم اضغط <strong>إضافة</strong>.
                      </>
                    ) : (
                      <>
                        Choose <strong>Add to Dock</strong> and confirm.
                      </>
                    )}
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs sm:text-sm text-theme-secondary leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-extrabold text-theme-gold tabular-nums">1.</span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        انظر إلى <strong>شريط العنوان في أعلى المتصفح</strong> (Chrome أو Edge) واضغط على أيقونة التثبيت{' '}
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-theme-card border border-theme-strong text-theme-gold font-mono text-[11px]">
                          ⊕ / ⬇
                        </span>
                        .
                      </>
                    ) : lang === 'fr' ? (
                      <>
                        Cliquez sur l’icône d’installation{' '}
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-theme-card border border-theme-strong text-theme-gold font-mono text-[11px]">
                          ⊕ / ⬇
                        </span>{' '}
                        dans la barre d’adresse de Chrome ou Edge.
                      </>
                    ) : (
                      <>
                        Click the <strong>Install icon (⊕ / ⬇)</strong> on the right side of the Chrome or Edge address bar.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-extrabold text-theme-gold tabular-nums">2.</span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        أو اضغط على قائمة المتصفح{' '}
                        <MoreVertical className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" /> ثم اختر{' '}
                        <strong>البث والحفظ والمشاركة ← تثبيت {resolvedAppName}</strong> (أو <strong>التطبيقات ← تثبيت هذا الموقع كتطبيق</strong>).
                      </>
                    ) : lang === 'fr' ? (
                      <>
                        Ou ouvrez le menu <MoreVertical className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" /> puis{' '}
                        <strong>Caster, enregistrer et partager → Installer {resolvedAppName}</strong>.
                      </>
                    ) : (
                      <>
                        Or open browser menu <MoreVertical className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" /> →{' '}
                        <strong>Cast, save, and share → Install {resolvedAppName}</strong>.
                      </>
                    )}
                  </span>
                </li>
              </ol>
            )}
          </div>
        )}

        {/* Case 4: iOS Safari */}
        {!isInIframe && !isInAppBrowser && isIOS && (
          <ol className="space-y-2.5 text-xs sm:text-sm text-theme-secondary leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="font-extrabold text-theme-gold tabular-nums">1.</span>
              <span>
                {lang === 'ar' ? (
                  <>
                    تأكد أنك فتحت الرابط في متصفح <strong>Safari</strong> ثم اضغط على زر{' '}
                    <strong>المشاركة</strong>{' '}
                    <Share className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" /> أسفل الشاشة.
                  </>
                ) : lang === 'fr' ? (
                  <>
                    Dans <strong>Safari</strong>, appuyez sur le bouton <strong>Partager</strong>{' '}
                    <Share className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" />.
                  </>
                ) : (
                  <>
                    In <strong>Safari</strong>, tap the <strong>Share</strong> button{' '}
                    <Share className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" /> at the bottom.
                  </>
                )}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-extrabold text-theme-gold tabular-nums">2.</span>
              <span>
                {lang === 'ar' ? (
                  <>
                    مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong> ثم <strong>إضافة</strong>.
                  </>
                ) : lang === 'fr' ? (
                  <>
                    Faites défiler et appuyez sur <strong>Sur l’écran d’accueil</strong> puis <strong>Ajouter</strong>.
                  </>
                ) : (
                  <>
                    Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </>
                )}
              </span>
            </li>
          </ol>
        )}

        {/* Case 5: Android Chrome (when native prompt wasn't ready yet) */}
        {!isInIframe && !isInAppBrowser && isAndroid && (
          <ol className="space-y-2.5 text-xs sm:text-sm text-theme-secondary leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="font-extrabold text-theme-gold tabular-nums">1.</span>
              <span>
                {lang === 'ar' ? (
                  <>
                    في متصفح <strong>Chrome</strong> اضغط على النقاط الثلاث{' '}
                    <MoreVertical className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" /> في أعلى الشاشة.
                  </>
                ) : lang === 'fr' ? (
                  <>
                    Dans <strong>Chrome</strong>, appuyez sur le menu{' '}
                    <MoreVertical className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" /> en haut.
                  </>
                ) : (
                  <>
                    In <strong>Chrome</strong>, tap the three-dot menu{' '}
                    <MoreVertical className="inline w-3.5 h-3.5 text-theme-gold mx-0.5" /> at the top.
                  </>
                )}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-extrabold text-theme-gold tabular-nums">2.</span>
              <span>
                {lang === 'ar' ? (
                  <>
                    اختر <strong>تثبيت التطبيق (Install app)</strong> أو{' '}
                    <strong>الإضافة إلى الشاشة الرئيسية</strong>.
                  </>
                ) : lang === 'fr' ? (
                  <>
                    Appuyez sur <strong>Installer l’application</strong> ou{' '}
                    <strong>Ajouter à l’écran d’accueil</strong>.
                  </>
                ) : (
                  <>
                    Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </>
                )}
              </span>
            </li>
          </ol>
        )}

        {/* Quick Copy Link for Mobile when on Desktop outside iframe */}
        {!isInIframe && isDesktop && (
          <div className="pt-2 border-t border-theme flex items-center justify-between gap-2 text-[11px] text-theme-muted">
            <span className="truncate">
              {lang === 'ar'
                ? 'تريد فتحه على هاتفك أيضاً؟'
                : lang === 'fr'
                  ? 'Ouvrir aussi sur téléphone ?'
                  : 'Want to open on your phone too?'}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-theme bg-theme-card text-theme-gold font-bold hover:border-[#D4AF37] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'نسخ رابط الهاتف' : 'Copy Phone Link'}</span>
                </>
              )}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-primary font-extrabold text-xs cursor-pointer transition-colors"
        >
          {lang === 'ar' ? 'حسناً' : lang === 'fr' ? 'Compris' : 'Got it'}
        </button>
      </div>
    </div>,
    document.body
  );
}

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'header' | 'drawer';
}

export function PWAInstallButton({
  lang,
  variant = 'header',
}: PWAInstallButtonProps) {
  const { isInstalled, isDesktop, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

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

  const handleClick = async () => {
    const outcome = await install();
    if (outcome === 'unavailable') {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label={label}
        title={label}
        className={
          variant === 'drawer'
            ? 'w-full py-2.5 px-3.5 rounded-2xl border border-[#D4AF37]/50 bg-theme-badge text-theme-gold font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer'
            : 'hidden xl:inline-flex items-center justify-center gap-1.5 h-9 w-9 2xl:w-auto 2xl:h-10 2xl:px-3 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-gold text-xs font-bold transition-colors shrink-0 cursor-pointer'
        }
      >
        {isDesktop ? (
          <Download className="w-4 h-4 2xl:w-3.5 2xl:h-3.5 shrink-0" />
        ) : (
          <Smartphone className="w-4 h-4 2xl:w-3.5 2xl:h-3.5 shrink-0" />
        )}
        <span className={variant === 'header' ? 'hidden 2xl:inline' : ''}>{label}</span>
      </button>

      <PWAInstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        lang={lang}
        targetPath="/"
      />
    </>
  );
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
