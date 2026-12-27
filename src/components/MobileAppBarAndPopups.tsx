import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Gift,
  Heart,
  Home,
  Mail,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { STORE_CONFIG } from '../data/products';
import type { Language } from '../types/store';
import { getCookieConsent } from '../utils/adPixels';
import { buildWhatsAppClubUrl, safeGetSession, safeSetSession } from '../utils/assetDb';
import { withLangPrefix } from '../utils/urlRouting';
import { LUXURY_EASE } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

/* ============================================================================
 * 1. MOBILE THUMB-FRIENDLY BOTTOM APP BAR (<lg only, auto-hides on PDP bar / modals)
 * ========================================================================== */

interface MobileBottomAppBarProps {
  lang: Language;
  cartCount: number;
  wishlistCount: number;
  hidden: boolean;
  activeTab?: 'home' | 'packs' | 'search' | 'wishlist' | 'cart';
  onNavigateHome: () => void;
  onOpenPacks: () => void;
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
}

export function MobileBottomAppBar({
  lang,
  cartCount,
  wishlistCount,
  hidden,
  activeTab = 'home',
  onNavigateHome,
  onOpenPacks,
  onOpenSearch,
  onOpenWishlist,
  onOpenCart,
}: MobileBottomAppBarProps) {
  const activeIndicator = (isActive: boolean) =>
    isActive ? (
      <span
        aria-hidden="true"
        className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-[#D4AF37]"
      />
    ) : null;

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.nav
          key="mh-mobile-bottom-bar"
          aria-label="Mobile quick navigation"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.22, ease: LUXURY_EASE }}
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 header-glass border-t border-theme-strong shadow-[0_-8px_30px_rgba(0,0,0,0.28)]"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
            <button
              type="button"
              onClick={onNavigateHome}
              aria-current={activeTab === 'home' ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${
                activeTab === 'home'
                  ? 'text-theme-gold font-extrabold'
                  : 'text-theme-secondary hover:text-theme-gold font-bold'
              }`}
            >
              {activeIndicator(activeTab === 'home')}
              <Home className="w-[18px] h-[18px]" />
              <span className="text-[11px] leading-none">
                {lang === 'ar' ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenPacks}
              aria-current={activeTab === 'packs' ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${
                activeTab === 'packs'
                  ? 'text-theme-gold font-extrabold'
                  : 'text-theme-gold/85 hover:text-theme-gold font-bold'
              }`}
            >
              {activeIndicator(activeTab === 'packs')}
              <Gift className="w-[18px] h-[18px]" />
              <span className="text-[11px] leading-none">
                {lang === 'ar' ? 'باقة 4' : lang === 'fr' ? 'Pack 4' : '4-Pack'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSearch}
              aria-current={activeTab === 'search' ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${
                activeTab === 'search'
                  ? 'text-theme-gold font-extrabold'
                  : 'text-theme-secondary hover:text-theme-gold font-bold'
              }`}
            >
              {activeIndicator(activeTab === 'search')}
              <Search className="w-[18px] h-[18px]" />
              <span className="text-[11px] leading-none">
                {lang === 'ar' ? 'بحث' : lang === 'fr' ? 'Chercher' : 'Search'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-current={activeTab === 'wishlist' ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${
                activeTab === 'wishlist'
                  ? 'text-theme-gold font-extrabold'
                  : 'text-theme-secondary hover:text-theme-gold font-bold'
              }`}
            >
              {activeIndicator(activeTab === 'wishlist')}
              <span className="relative">
                <Heart
                  className={`w-[18px] h-[18px] ${wishlistCount > 0 ? 'fill-current text-theme-gold' : ''}`}
                />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -end-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D4AF37] text-[#050505] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] leading-none">
                {lang === 'ar' ? 'المفضلة' : lang === 'fr' ? 'Favoris' : 'Saved'}
              </span>
            </button>

            <button
              type="button"
              data-cart-target="mobile"
              onClick={onOpenCart}
              aria-current={activeTab === 'cart' ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${
                activeTab === 'cart'
                  ? 'text-theme-gold font-extrabold'
                  : 'text-theme-secondary hover:text-theme-gold font-bold'
              }`}
            >
              {activeIndicator(activeTab === 'cart')}
              <span className="relative">
                <ShoppingBag className="w-[18px] h-[18px] text-theme-gold" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -end-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D4AF37] text-[#050505] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] leading-none">
                {lang === 'ar' ? 'السلة' : lang === 'fr' ? 'Panier' : 'Bag'}
              </span>
            </button>
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
 * 2. FREE-SHIPPING PROGRESS MINI BANNER (only when cart > 0 & < 200 MAD)
 * ========================================================================== */

interface FreeShippingMiniBarProps {
  lang: Language;
  subtotal: number;
  hasPack: boolean;
  hidden: boolean;
  onOpenCart: () => void;
  onVisibilityChange?: (visible: boolean) => void;
}

export function FreeShippingMiniBar({
  lang,
  subtotal,
  hasPack,
  hidden,
  onOpenCart,
  onVisibilityChange,
}: FreeShippingMiniBarProps) {
  const [dismissed, setDismissed] = useState(false);
  const [hasCookieChoice, setHasCookieChoice] = useState<boolean>(() =>
    Boolean(getCookieConsent())
  );

  useEffect(() => {
    const syncConsent = () => setHasCookieChoice(Boolean(getCookieConsent()));
    window.addEventListener('mh-cookie-consent-updated', syncConsent);
    return () => {
      window.removeEventListener('mh-cookie-consent-updated', syncConsent);
    };
  }, []);

  // Re-show automatically if subtotal changes meaningfully
  useEffect(() => {
    if (subtotal > 0) {
      setDismissed(false);
    }
  }, [subtotal]);

  const threshold = STORE_CONFIG.freeShippingThreshold;
  const remaining = Math.max(0, threshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / threshold) * 100));
  const shouldShow =
    !hidden &&
    !dismissed &&
    hasCookieChoice &&
    subtotal > 0 &&
    remaining > 0 &&
    !hasPack;

  useEffect(() => {
    onVisibilityChange?.(shouldShow);
  }, [shouldShow, onVisibilityChange]);

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          key="mh-free-ship-mini"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.26, ease: LUXURY_EASE }}
          className="fixed bottom-[68px] lg:bottom-5 start-3 end-3 sm:start-5 sm:end-auto sm:w-[340px] z-30 rounded-2xl border border-[#D4AF37]/80 bg-theme-card p-3 shadow-2xl space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-theme-primary leading-snug">
              <Truck className="w-4 h-4 text-theme-gold shrink-0" />
              <span>
                {lang === 'ar'
                  ? `متبقّي ${remaining} درهم فقط للتوصيل المجاني!`
                  : lang === 'fr'
                    ? `Plus que ${remaining} MAD pour la livraison gratuite !`
                    : `Only ${remaining} MAD left for FREE delivery!`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss shipping reminder"
              className="p-0.5 text-theme-muted hover:text-theme-primary shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-1.5 rounded-full bg-theme-input overflow-hidden border border-theme">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F3D77D] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-theme-muted">
              {lang === 'ar'
                ? 'أضف عطر 30ml بـ50 درهم في السلة'
                : lang === 'fr'
                  ? 'Ajoutez un 30ml à 50 MAD dans le panier'
                  : 'Add a 30ml for 50 MAD in your bag'}
            </span>
            <button
              type="button"
              onClick={onOpenCart}
              className="text-theme-gold font-extrabold hover:underline shrink-0 cursor-pointer"
            >
              {lang === 'ar' ? 'فتح السلة' : lang === 'fr' ? 'Voir panier' : 'Open Bag'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
 * 3. SMART VIP WELCOME OFFER MODAL (Delayed Dwell + Scroll / Exit Intent Only)
 * ========================================================================== */

interface WelcomeVipOfferModalProps {
  lang: Language;
  suppressed: boolean;
  onSubscribeEmail: (params: {
    email: string;
    source: 'storefront';
  }) => Promise<boolean>;
}

const VIP_POPUP_STORAGE_KEY = 'mh_vip_popup_seen_v1';
const VIP_POPUP_LOCAL_DISMISS_KEY = 'mh_vip_popup_dismissed_until_v1';
const VIP_DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function isVipPopupSnoozed(): boolean {
  if (typeof window === 'undefined') return true;
  if (safeGetSession(VIP_POPUP_STORAGE_KEY, '') === '1') return true;
  try {
    const raw = window.localStorage.getItem(VIP_POPUP_LOCAL_DISMISS_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

function markVipPopupDismissed(): void {
  safeSetSession(VIP_POPUP_STORAGE_KEY, '1');
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      VIP_POPUP_LOCAL_DISMISS_KEY,
      String(Date.now() + VIP_DISMISS_DURATION_MS)
    );
  } catch {
    // Ignore storage errors
  }
}

export function WelcomeVipOfferModal({
  lang,
  suppressed,
  onSubscribeEmail,
}: WelcomeVipOfferModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCloseVip = () => {
    markVipPopupDismissed();
    setIsOpen(false);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Never interrupt mobile shoppers with a full-screen VIP modal (desktop exit-intent / extended dwell only)
    if (window.innerWidth < 1024) return;
    if (isVipPopupSnoozed()) return;

    let triggered = false;

    const tryTrigger = () => {
      if (triggered || suppressed || window.innerWidth < 1024) return;
      if (isVipPopupSnoozed()) return;
      triggered = true;
      markVipPopupDismissed();
      setIsOpen(true);
    };

    // Delay trigger: show after 28 seconds dwell (never interrupting immediately on arrival)
    const dwellTimer = window.setTimeout(() => {
      tryTrigger();
    }, 28000);

    // Desktop exit-intent allowed only after >= 18s dwell
    let exitIntentReady = false;
    const exitTimer = window.setTimeout(() => {
      exitIntentReady = true;
    }, 18000);

    const onMouseLeave = (e: MouseEvent) => {
      if (exitIntentReady && e.clientY <= 4) {
        tryTrigger();
      }
    };

    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      window.clearTimeout(dwellTimer);
      window.clearTimeout(exitTimer);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [suppressed]);

  // Auto-close if another higher-priority modal opens
  useEffect(() => {
    if (suppressed && isOpen) {
      setIsOpen(false);
    }
  }, [suppressed, isOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال بريد إلكتروني صحيح (مثال: name@gmail.com).'
          : lang === 'fr'
            ? 'Veuillez saisir une adresse e-mail valide.'
            : 'Please enter a valid email address.'
      );
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    const ok = await onSubscribeEmail({ email: cleaned, source: 'storefront' });
    setSubmitting(false);
    if (ok) {
      setSubscribed(true);
      setEmail('');
    }
  };

  const menClubUrl = buildWhatsAppClubUrl(
    'men',
    STORE_CONFIG.whatsappPrimary,
    'السلام عليكم دار حرمن، أرغب في الانضمام إلى نادي الواتساب الخاص بالرجال للاستفادة من الكوبونات والعروض الحصرية.',
    STORE_CONFIG.whatsappClubMenUrl
  );
  const womenClubUrl = buildWhatsAppClubUrl(
    'women',
    STORE_CONFIG.whatsappPrimary,
    'السلام عليكم دار حرمن، أرغب في الانضمام إلى نادي الواتساب الخاص بالنساء (بدون اختلاط) للاستفادة من الكوبونات والعروض الحصرية.',
    STORE_CONFIG.whatsappClubWomenUrl
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="mh-vip-offer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={handleCloseVip}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            key="mh-vip-offer-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mh-vip-offer-title"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl border border-[#D4AF37]/60 bg-theme-elevated p-6 sm:p-7 shadow-2xl space-y-5 overflow-hidden"
          >
            <button
              type="button"
              onClick={handleCloseVip}
              aria-label={lang === 'ar' ? 'إغلاق الدعوة الخاصة' : lang === 'fr' ? 'Fermer l’offre VIP' : 'Close VIP offer'}
              className="absolute top-4 end-4 w-8 h-8 rounded-full border border-theme bg-theme-card text-theme-muted hover:text-theme-primary flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-2.5 pt-1">
              <div className="w-12 h-12 mx-auto rounded-2xl border border-[#D4AF37]/50 bg-theme-badge text-theme-gold flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <span className="block text-[11px] font-bold tracking-widest uppercase text-theme-gold">
                {lang === 'ar'
                  ? 'دعوة خاصة · النادي الذهبي VIP'
                  : lang === 'fr'
                    ? 'Invitation Privée · Club Or VIP'
                    : 'Private Invitation · VIP Gold Club'}
              </span>
              <h3
                id="mh-vip-offer-title"
                className={`font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary [text-wrap:balance] ${
                  lang === 'ar' ? 'leading-[1.55] sm:leading-[1.5]' : 'leading-tight'
                }`}
              >
                {lang === 'ar'
                  ? 'احصل على كوبونات الخصم الحصرية والإصدارات الجديدة أولاً'
                  : lang === 'fr'
                    ? 'Recevez nos codes promo privés & nouveautés en avant-première'
                    : 'Unlock Private Promo Codes & Early Access'}
              </h3>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? 'سجّل بريدك Gmail أو انضم لنادي الواتساب المخصّص (مجموعات منفصلة للرجال وللنساء) للاستفادة من خصومات الأعضاء.'
                  : lang === 'fr'
                    ? 'Inscrivez votre Gmail ou rejoignez notre Club WhatsApp privé (groupes séparés Hommes & Femmes).'
                    : 'Join our Gmail Gold List or Private WhatsApp Club (separate Men & Women groups) for member-only coupons.'}
              </p>
            </div>

            {subscribed ? (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center space-y-1.5">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <div className="text-sm font-extrabold text-emerald-400">
                  {lang === 'ar'
                    ? 'مرحباً بك في القائمة الذهبية لدار حرمن!'
                    : lang === 'fr'
                      ? 'Bienvenue dans le Club Or Maison Harmane !'
                      : 'Welcome to the Maison Harmane Gold List!'}
                </div>
                <p className="text-xs text-theme-secondary">
                  {lang === 'ar'
                    ? 'ستصلك أحدث الكوبونات والعروض الخاصة على بريدك الإلكتروني.'
                    : lang === 'fr'
                      ? 'Vous recevrez nos prochains codes promo par e-mail.'
                      : 'You will receive exclusive member coupons in your inbox.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div className="relative">
                  <Mail className="w-4 h-4 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="name@gmail.com"
                    className="w-full ps-10 pe-4 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                {errorMsg && (
                  <p className="text-[11px] text-red-400 font-semibold">{errorMsg}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full btn-gold py-3 rounded-xl font-extrabold text-xs sm:text-sm cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? lang === 'ar'
                      ? 'جاري التسجيل...'
                      : 'Saving...'
                    : lang === 'ar'
                      ? 'اشترك عبر Gmail للحصول على العروض'
                      : lang === 'fr'
                        ? 'Rejoindre la Liste VIP Gmail'
                        : 'Join VIP Gmail List'}
                </button>
                <p className="text-[10px] text-theme-muted leading-relaxed text-center">
                  {lang === 'ar'
                    ? 'باشتراكك توافق على تلقي عروض وكوبونات دار حرمن فقط مع إمكانية إلغاء الاشتراك في أي وقت وفق القانون 09-08. '
                    : lang === 'fr'
                      ? 'En vous inscrivant, vous acceptez de recevoir nos offres privées (désinscription possible à tout moment, loi 09-08). '
                      : 'By subscribing, you agree to receive Maison Harmane member offers and may unsubscribe anytime (Law 09-08). '}
                  <a
                    href={withLangPrefix('/privacy-policy', lang)}
                    className="text-theme-gold underline underline-offset-2 hover:opacity-85"
                  >
                    {lang === 'ar'
                      ? 'سياسة الخصوصية'
                      : lang === 'fr'
                        ? 'Confidentialité'
                        : 'Privacy Policy'}
                  </a>
                </p>
              </form>
            )}

            <div className="pt-3 border-t border-theme space-y-2">
              <div className="text-[11px] font-bold text-theme-muted text-center">
                {lang === 'ar'
                  ? 'أو انضم مباشرة لنادي الواتساب الخاص (بدون اختلاط):'
                  : lang === 'fr'
                    ? 'Ou rejoignez le Club WhatsApp privé (séparé) :'
                    : 'Or join the Private WhatsApp Club (separate groups):'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={womenClubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsOpen(false)}
                  className="py-2.5 px-3 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-[11px] sm:text-xs inline-flex items-center justify-center gap-1.5 transition-colors text-center"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'نادي النساء'
                      : lang === 'fr'
                        ? 'Club Femmes'
                        : 'Women Club'}
                  </span>
                </a>
                <a
                  href={menClubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsOpen(false)}
                  className="py-2.5 px-3 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-[11px] sm:text-xs inline-flex items-center justify-center gap-1.5 transition-colors text-center"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'نادي الرجال'
                      : lang === 'fr'
                        ? 'Club Hommes'
                        : 'Men Club'}
                  </span>
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
