import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  Pause,
  PenLine,
  Play,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  FAQ_DATA,
  MOROCCAN_CITIES,
  PERFUMES,
  SCENT_FAMILIES,
  STORE_CONFIG,
  getDisplaySku,
  maisonHarmaneReviews,
} from '../data/products';
import { translate } from '../data/translations';
import { subscribeToOrderTracking } from '../firebase';
import type {
  BottleSize,
  CategoryId,
  CustomAssetsMap,
  CustomerReviewRecord,
  Language,
  OrderRecord,
  OrderStatus,
  OrderTrackingRecord,
  Perfume,
  ScentFamilyId,
  Theme,
} from '../types/store';
import {
  getDefaultAvailableSize,
  isBottleSizeAvailable,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { buildWhatsAppUrl } from '../utils/assetDb';
import type { SavedRecentOrder } from '../utils/customerMemory';
import { PerfumeImage } from './BrandVisuals';
import { RevealSection } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

/* ============================================================================
 * 1. COMPACT 30-SECOND SCENT FINDER CALLOUT BANNER (High-Page Discovery Entry)
 * ========================================================================== */

interface ScentFinderCalloutBannerProps {
  lang: Language;
  onStartQuiz: () => void;
}

export function ScentFinderCalloutBanner({
  lang,
  onStartQuiz,
}: ScentFinderCalloutBannerProps) {
  const ActionArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section
      aria-label={
        lang === 'ar' ? 'مستشار اختيار العطر السريع' : '30-Second Scent Advisor'
      }
      className="py-8 sm:py-10 border-b border-theme bg-theme-page"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-7 shadow-luxury flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border border-[#D4AF37]/50 bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-extrabold tracking-widest uppercase text-theme-gold">
                {lang === 'ar'
                  ? 'مستشار دار حرمن الذكي · 3 أسئلة فقط'
                  : lang === 'fr'
                    ? 'Conseiller Olfactif · 3 Questions'
                    : 'Smart Fragrance Advisor · 3 Quick Steps'}
              </div>
              <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary [text-wrap:balance]">
                {lang === 'ar'
                  ? `محتار بين ${PERFUMES.length} عطراً؟ نساعدك تختار عطرك الأنسب في 30 ثانية`
                  : lang === 'fr'
                    ? `Indécis parmi nos ${PERFUMES.length} parfums ? Trouvez votre signature en 30s`
                    : `Unsure among ${PERFUMES.length} scents? Find your signature match in 30 seconds`}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary">
                {lang === 'ar'
                  ? 'اختر الفئة والعائلة العطرية والمناسبة لنقترح عليك أقرب 3 عطور Extrait لذوقك بدقة.'
                  : lang === 'fr'
                    ? 'Indiquez votre style, famille olfactive et occasion pour découvrir vos 3 Extraits idéaux.'
                    : 'Pick your style, scent family, and occasion to get 3 tailored Extrait recommendations.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartQuiz}
            className="btn-gold min-h-[46px] px-5 sm:px-6 py-3 rounded-2xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-md cursor-pointer"
          >
            <span>
              {lang === 'ar'
                ? 'ابدأ الاختبار الآن'
                : lang === 'fr'
                  ? 'Trouver Mon Parfum'
                  : 'Find My Scent'}
            </span>
            <ActionArrow className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. STANDALONE CUSTOMER TESTIMONIALS SECTION (Horizontal Gliding WhatsApp Reviews)
 * ========================================================================== */

interface CustomerTestimonialsSectionProps {
  lang: Language;
  approvedReviews: CustomerReviewRecord[];
  onSubmitReview: (data: {
    authorName: string;
    city: string;
    perfumeName: string;
    rating: number;
    comment: string;
    orderCode?: string;
  }) => Promise<boolean>;
}

export function CustomerTestimonialsSection({
  lang,
  approvedReviews,
  onSubmitReview,
}: CustomerTestimonialsSectionProps) {
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewCity, setReviewCity] = useState('');
  const [reviewPerfume, setReviewPerfume] = useState<string>(PERFUMES[0]?.name || '');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewOrderCode, setReviewOrderCode] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const reviewsTrackRef = useRef<HTMLDivElement | null>(null);
  const reviewsInViewRef = useRef(true);
  const reviewsInteractionPausedRef = useRef(false);
  const reviewsManualPauseUntilRef = useRef(0);
  const [reviewsUserPaused, setReviewsUserPaused] = useState(false);

  const visibleApprovedReviews = approvedReviews.filter(
    (rev) => !rev.authorName.includes('صابر') && !rev.comment.includes('صابر')
  );
  const totalReviewsCount = visibleApprovedReviews.length + maisonHarmaneReviews.length;

  const allCombinedRatings: number[] = [
    ...visibleApprovedReviews.map((r) => Math.max(1, Math.min(5, Math.round(r.rating || 5)))),
    ...maisonHarmaneReviews.map((r) => Math.max(1, Math.min(5, Math.round(r.rating || 5)))),
  ];
  const averageRating =
    allCombinedRatings.length > 0
      ? (
          allCombinedRatings.reduce((acc, val) => acc + val, 0) /
          allCombinedRatings.length
        ).toFixed(1)
      : '5.0';
  const verifiedOrderReviewsCount = visibleApprovedReviews.filter(
    (r) => r.verifiedPurchase
  ).length;
  const whatsappTestimonialsCount = maisonHarmaneReviews.length;
  const starDistribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = allCombinedRatings.filter((r) => r === stars).length;
    const pct =
      allCombinedRatings.length > 0
        ? Math.round((count / allCombinedRatings.length) * 100)
        : 0;
    return { stars, count, pct };
  });

  // Only animate auto-gliding when reviews section is visible in viewport
  useEffect(() => {
    const el = reviewsTrackRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        reviewsInViewRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { rootMargin: '80px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = reviewsTrackRef.current;
    if (!el || totalReviewsCount <= 1) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTs = performance.now();
    const speedPxPerSec = 24;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const isPaused =
        !reviewsInViewRef.current ||
        reviewsUserPaused ||
        reviewsInteractionPausedRef.current ||
        now < reviewsManualPauseUntilRef.current;

      if (!isPaused && el) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0) {
          el.scrollLeft += speedPxPerSec * dt;
          if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth;
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [totalReviewsCount, reviewsUserPaused]);

  const handleStepReviews = (deltaPx: number) => {
    const el = reviewsTrackRef.current;
    if (!el) return;
    reviewsManualPauseUntilRef.current = performance.now() + 1200;
    const halfWidth = el.scrollWidth / 2;
    if (halfWidth > 0) {
      if (deltaPx > 0 && el.scrollLeft >= halfWidth - 20) {
        el.scrollLeft -= halfWidth;
      } else if (deltaPx < 0 && el.scrollLeft <= 20) {
        el.scrollLeft += halfWidth;
      }
    }
    el.scrollBy({ left: deltaPx, behavior: 'smooth' });
  };

  const handleReviewFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      reviewName.trim().length < 2 ||
      reviewCity.trim().length < 2 ||
      reviewComment.trim().length < 4
    ) {
      return;
    }
    setReviewSubmitting(true);
    const ok = await onSubmitReview({
      authorName: reviewName.trim(),
      city: reviewCity.trim(),
      perfumeName: reviewPerfume,
      rating: reviewRating,
      comment: reviewComment.trim(),
      orderCode: reviewOrderCode.trim() || undefined,
    });
    setReviewSubmitting(false);
    if (ok) {
      setReviewName('');
      setReviewCity('');
      setReviewRating(5);
      setReviewComment('');
      setReviewOrderCode('');
      setReviewFormOpen(false);
    }
  };

  return (
    <section
      id="testimonialsSection"
      className="py-12 sm:py-16 border-t border-theme bg-theme-elevated scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold tracking-widest uppercase text-theme-gold">
              {translate(lang, 'testimonialsEyebrow')}
            </span>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary">
              {translate(lang, 'testimonialsTitle')}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-theme-gold tabular-nums">
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((starIdx) => (
                    <Star key={starIdx} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </span>
                <span>
                  {lang === 'ar'
                    ? `${averageRating} · ${totalReviewsCount} رأياً حقيقياً`
                    : lang === 'fr'
                      ? `${averageRating} · ${totalReviewsCount} avis clients`
                      : `${averageRating} · ${totalReviewsCount} customer reviews`}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-theme-secondary">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'آراء حقيقية من رسائل الواتساب وطلبات المتجر الموثّقة'
                    : lang === 'fr'
                      ? 'Avis authentiques WhatsApp & commandes vérifiées'
                      : 'Authentic WhatsApp & Verified Order Reviews'}
                </span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setReviewsUserPaused((p) => !p)}
              aria-label={
                reviewsUserPaused ? 'Resume reviews carousel' : 'Pause reviews carousel'
              }
              className="w-9 h-9 rounded-full border border-theme bg-theme-card hover:border-theme-strong text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
            >
              {reviewsUserPaused ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleStepReviews(-350)}
              aria-label="Scroll reviews left"
              className="w-9 h-9 rounded-full border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStepReviews(350)}
              aria-label="Scroll reviews right"
              className="w-9 h-9 rounded-full border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setReviewFormOpen((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-full border border-theme-strong bg-theme-card hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold font-bold text-xs sm:text-sm transition-colors cursor-pointer shrink-0"
            >
              {reviewFormOpen ? (
                <X className="w-4 h-4 shrink-0" />
              ) : (
                <PenLine className="w-4 h-4 shrink-0" />
              )}
              <span>
                {reviewFormOpen
                  ? translate(lang, 'cancelBtn')
                  : translate(lang, 'reviewAddBtn')}
              </span>
            </button>
          </div>
        </div>

        {/* Real Rating Breakdown & Verified Summary Card */}
        <div className="rounded-2xl border border-theme bg-theme-card p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-4 flex flex-col justify-center space-y-2 md:border-e border-theme md:pe-6">
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="font-serif-luxury text-4xl sm:text-5xl font-bold text-theme-primary">
                {averageRating}
              </span>
              <span className="text-sm font-semibold text-theme-muted">/ 5.0</span>
            </div>
            <div className="inline-flex items-center gap-1 text-theme-gold" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-4 h-4 fill-current" />
              ))}
            </div>
            <div className="text-xs text-theme-secondary tabular-nums space-y-0.5">
              <div>
                {lang === 'ar'
                  ? `بناءً على ${totalReviewsCount} تقييماً حقيقياً معتمداً`
                  : lang === 'fr'
                    ? `Basé sur ${totalReviewsCount} avis réels approuvés`
                    : `Based on ${totalReviewsCount} real approved reviews`}
              </div>
              <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-500">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {verifiedOrderReviewsCount > 0
                    ? lang === 'ar'
                      ? `${verifiedOrderReviewsCount} تقييم طلب موثّق · ${whatsappTestimonialsCount} شهادة زبناء عبر الواتساب`
                      : lang === 'fr'
                        ? `${verifiedOrderReviewsCount} achats vérifiés · ${whatsappTestimonialsCount} retours clients WhatsApp`
                        : `${verifiedOrderReviewsCount} verified orders · ${whatsappTestimonialsCount} WhatsApp client feedback`
                    : lang === 'ar'
                      ? `${whatsappTestimonialsCount} شهادة زبناء مشاركة عبر الواتساب`
                      : lang === 'fr'
                        ? `${whatsappTestimonialsCount} retours clients partagés via WhatsApp`
                        : `${whatsappTestimonialsCount} client feedback shared via WhatsApp`}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-8 space-y-2">
            {starDistribution.map((row) => (
              <div
                key={row.stars}
                className="flex items-center gap-3 text-xs tabular-nums"
              >
                <span className="w-10 font-bold text-theme-primary shrink-0">
                  {row.stars} ★
                </span>
                <div className="flex-1 h-2 rounded-full bg-theme-input border border-theme overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#AE8625] to-[#D4AF37] transition-all duration-500"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-14 text-end text-theme-muted font-semibold shrink-0">
                  {row.count} ({row.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Customer Review Submission Form */}
        {reviewFormOpen && (
          <form
            onSubmit={handleReviewFormSubmit}
            className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-7 shadow-luxury space-y-4"
          >
            <div className="space-y-1">
              <h3 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary">
                {translate(lang, 'reviewFormTitle')}
              </h3>
              <p className="text-xs text-theme-secondary leading-relaxed">
                {translate(lang, 'reviewFormSub')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-theme-secondary">
                  {translate(lang, 'reviewNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-theme-secondary">
                  {translate(lang, 'reviewCityLabel')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  list="reviewMoroccanCities"
                  value={reviewCity}
                  onChange={(e) => setReviewCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                />
                <datalist id="reviewMoroccanCities">
                  {MOROCCAN_CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-theme-secondary">
                  {translate(lang, 'reviewPerfumeLabel')}
                </label>
                <select
                  value={reviewPerfume}
                  onChange={(e) => setReviewPerfume(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="Pack 4 Parfums (Maison Harmane)">
                    {lang === 'ar'
                      ? 'باقة 4 عطور — دار حرمن'
                      : 'Pack 4 Parfums — Maison Harmane'}
                  </option>
                  {PERFUMES.map((p) => (
                    <option key={p.sku} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-theme-secondary">
                {translate(lang, 'reviewRatingLabel')}
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setReviewRating(starVal)}
                    aria-label={`${starVal} stars`}
                    className="p-1.5 rounded-lg border border-theme bg-theme-elevated hover:border-[#D4AF37] transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        starVal <= reviewRating
                          ? 'text-[#D4AF37] fill-[#D4AF37]'
                          : 'text-theme-muted'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-theme-gold ms-2 tabular-nums">
                  {reviewRating} / 5
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-theme-secondary">
                {translate(lang, 'reviewCommentLabel')}
              </label>
              <textarea
                rows={3}
                required
                minLength={4}
                maxLength={400}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={translate(lang, 'reviewCommentPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-theme-secondary">
                {lang === 'ar'
                  ? 'رقم الطلب (اختياري — يمنحك شارة «مشترٍ موثّق ✓» تلقائياً)'
                  : lang === 'fr'
                    ? 'Code de commande (optionnel — active le badge « Achat vérifié ✓ »)'
                    : 'Order Code (optional — unlocks the “Verified Buyer ✓” mark)'}
              </label>
              <input
                type="text"
                maxLength={40}
                dir="ltr"
                value={reviewOrderCode}
                onChange={(e) => setReviewOrderCode(e.target.value.toUpperCase())}
                placeholder="MH-2026-XXXX"
                className="w-full sm:max-w-xs px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary font-mono text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="w-full sm:w-auto btn-gold px-7 py-3 rounded-xl font-extrabold text-xs sm:text-sm cursor-pointer disabled:opacity-50"
              >
                {translate(lang, 'reviewSubmitBtn')}
              </button>
            </div>
          </form>
        )}

        {/* Horizontal Gliding Testimonials Track with Touch Snap */}
        <div
          className="relative -mx-4 px-4 sm:mx-0 sm:px-0"
          onPointerEnter={() => {
            reviewsInteractionPausedRef.current = true;
          }}
          onPointerLeave={() => {
            reviewsInteractionPausedRef.current = false;
          }}
          onFocusCapture={() => {
            reviewsInteractionPausedRef.current = true;
          }}
          onBlurCapture={() => {
            reviewsInteractionPausedRef.current = false;
          }}
        >
          <div
            ref={reviewsTrackRef}
            dir="ltr"
            onTouchStart={() => {
              reviewsInteractionPausedRef.current = true;
            }}
            onTouchEnd={() => {
              reviewsManualPauseUntilRef.current = performance.now() + 2000;
              reviewsInteractionPausedRef.current = false;
            }}
            className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto no-scrollbar py-2 snap-x snap-proximity"
          >
            {[0, 1].flatMap((loopIdx) => [
              ...visibleApprovedReviews.map((rev) => {
                const clampedStars = Math.max(1, Math.min(5, Math.round(rev.rating)));
                const formattedRating = Number(rev.rating || 5).toFixed(1);

                return (
                  <figure
                    key={`fs-rev-${rev.id}-loop-${loopIdx}`}
                    aria-hidden={loopIdx > 0 || undefined}
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    className="relative w-[295px] sm:w-[345px] lg:w-[365px] shrink-0 snap-start rounded-3xl border border-[#D4AF37]/35 bg-theme-card p-6 flex flex-col justify-between gap-5 shadow-luxury hover:border-[#D4AF37]/75 hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-0.5 text-theme-gold"
                          aria-label={`${formattedRating} out of 5`}
                        >
                          {[1, 2, 3, 4, 5].map((starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-3.5 h-3.5 ${
                                starIdx <= clampedStars
                                  ? 'fill-current text-theme-gold'
                                  : 'text-theme-muted opacity-40'
                              }`}
                            />
                          ))}
                        </span>
                        <span
                          dir="ltr"
                          className="text-xs font-extrabold text-theme-gold tabular-nums"
                        >
                          {formattedRating}
                        </span>
                      </div>

                      <blockquote
                        dir="auto"
                        className="relative text-xs sm:text-sm text-theme-primary leading-relaxed font-medium"
                      >
                        <span
                          aria-hidden="true"
                          className="font-serif-luxury text-2xl leading-none text-theme-gold/60 me-1 align-top"
                        >
                          ❝
                        </span>
                        {rev.comment}
                        <span
                          aria-hidden="true"
                          className="font-serif-luxury text-2xl leading-none text-theme-gold/60 ms-1 align-bottom"
                        >
                          ❞
                        </span>
                      </blockquote>
                    </div>

                    <figcaption className="pt-3.5 border-t border-theme space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-serif-luxury text-sm font-bold text-theme-primary truncate">
                          {rev.authorName}
                        </div>
                        <div className="text-[11px] font-semibold text-theme-muted shrink-0">
                          {rev.city}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-theme-secondary font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>
                          {rev.verifiedPurchase
                            ? lang === 'ar'
                              ? 'مشترٍ موثّق برقم الطلب · تقييم مؤكد'
                              : lang === 'fr'
                                ? 'Achat vérifié par commande · Avis authentique'
                                : 'Verified Order Buyer · Confirmed Review'
                            : lang === 'ar'
                              ? 'رأي زبون · منشور بموافقته'
                              : lang === 'fr'
                                ? 'Avis client · Publié avec son accord'
                                : 'Customer Review · Published With Consent'}
                        </span>
                      </div>
                    </figcaption>
                  </figure>
                );
              }),

              ...maisonHarmaneReviews.map((rev) => {
                const clampedStars = Math.max(1, Math.min(5, Math.round(rev.rating)));
                const formattedRating = rev.rating.toFixed(1);
                const cityMap: Record<string, string> = {
                  'الدار البيضاء': 'Casablanca',
                  'الرباط': 'Rabat',
                  'مراكش': 'Marrakech',
                  'طنجة': 'Tangier',
                  'فاس': 'Fes',
                  'أكادير': 'Agadir',
                  'مكناس': 'Meknes',
                  'وجدة': 'Oujda',
                  'القنيطرة': 'Kenitra',
                  'تطوان': 'Tetouan',
                  'المحمدية': 'Mohammedia',
                  'سلا': 'Salé',
                };
                const cityLabel =
                  lang === 'ar' ? rev.city : cityMap[rev.city] || rev.city;

                return (
                  <figure
                    key={`mh-rev-${rev.id}-loop-${loopIdx}`}
                    aria-hidden={loopIdx > 0 || undefined}
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    className="relative w-[295px] sm:w-[345px] lg:w-[365px] shrink-0 snap-start rounded-3xl border border-[#D4AF37]/35 bg-theme-card p-6 flex flex-col justify-between gap-5 shadow-luxury hover:border-[#D4AF37]/75 hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-0.5 text-theme-gold"
                          aria-label={`${formattedRating} out of 5`}
                        >
                          {[1, 2, 3, 4, 5].map((starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-3.5 h-3.5 ${
                                starIdx <= clampedStars
                                  ? 'fill-current text-theme-gold'
                                  : 'text-theme-muted opacity-40'
                              }`}
                            />
                          ))}
                        </span>
                        <span
                          dir="ltr"
                          className="text-xs font-extrabold text-theme-gold tabular-nums"
                        >
                          {formattedRating}
                        </span>
                      </div>

                      <blockquote
                        dir="auto"
                        className="relative text-xs sm:text-sm text-theme-primary leading-relaxed font-medium"
                      >
                        <span
                          aria-hidden="true"
                          className="font-serif-luxury text-2xl leading-none text-theme-gold/60 me-1 align-top"
                        >
                          ❝
                        </span>
                        {rev.comment}
                        <span
                          aria-hidden="true"
                          className="font-serif-luxury text-2xl leading-none text-theme-gold/60 ms-1 align-bottom"
                        >
                          ❞
                        </span>
                      </blockquote>
                    </div>

                    <figcaption className="pt-3.5 border-t border-theme space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-serif-luxury text-sm font-bold text-theme-primary truncate">
                          {rev.customerName}
                        </div>
                        <div className="text-[11px] font-semibold text-theme-muted shrink-0">
                          {cityLabel}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-theme-secondary font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? `${rev.channel} · رأي موثّق بموافقة الزبون`
                            : lang === 'fr'
                              ? 'WhatsApp · Avis vérifié · Accord client'
                              : 'WhatsApp · Verified Review · With Customer Consent'}
                        </span>
                      </div>
                    </figcaption>
                  </figure>
                );
              }),
            ])}
          </div>
        </div>
      </div>
    </section>
  );
}

export type InteractiveSectionKey = 'quiz' | 'sizeGuide' | 'orderTracking' | 'faq';

const ALL_INTERACTIVE_SECTIONS: InteractiveSectionKey[] = [
  'quiz',
  'sizeGuide',
  'orderTracking',
  'faq',
];

interface InteractiveSectionsProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  approvedReviews: CustomerReviewRecord[];
  recentOrders?: SavedRecentOrder[];
  includeTestimonials?: boolean;
  sections?: InteractiveSectionKey[];
  embedded?: boolean;
  onSubmitReview: (data: {
    authorName: string;
    city: string;
    perfumeName: string;
    rating: number;
    comment: string;
    orderCode?: string;
  }) => Promise<boolean>;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
  onReorderItems?: (items: OrderRecord['items']) => void;
}

export function InteractiveSections({
  lang,
  theme,
  customAssets,
  approvedReviews,
  recentOrders = [],
  includeTestimonials = true,
  sections = ALL_INTERACTIVE_SECTIONS,
  embedded = false,
  onSubmitReview,
  onOpenProduct,
  onQuickAddPerfume,
  onReorderItems,
}: InteractiveSectionsProps) {
  useStoreSizeAvailability();
  const showQuiz = sections.includes('quiz');
  const showSizeGuide = sections.includes('sizeGuide');
  const showOrderTracking = sections.includes('orderTracking');
  const showFaq = sections.includes('faq');
  // Smart 3-Step Fragrance Advisor Quiz State
  const [quizGender, setQuizGender] = useState<CategoryId | null>(null);
  const [quizFamily, setQuizFamily] = useState<Exclude<ScentFamilyId, 'all'> | null>(
    null
  );
  const [quizOccasion, setQuizOccasion] = useState<'daily' | 'evening' | 'gift' | null>(
    null
  );

  // Real-Time Live Order Tracking State (Zero-PII Firestore onSnapshot)
  const [trackInput, setTrackInput] = useState('');
  const [trackPhoneDigits, setTrackPhoneDigits] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingResult, setTrackingResult] = useState<OrderTrackingRecord | null>(null);
  const [trackingNotFound, setTrackingNotFound] = useState(false);
  const [trackingErrorMsg, setTrackingErrorMsg] = useState<string | null>(null);
  const [isLiveTrackingConnected, setIsLiveTrackingConnected] = useState(false);
  const trackingUnsubRef = useRef<(() => void) | null>(null);
  const trackingLookupTimestampsRef = useRef<number[]>([]);

  // FAQ Accordion State
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

  const localizeOrderStatus = useCallback(
    (status: OrderStatus): string => {
      if (lang === 'ar') return status;
      const map: Record<OrderStatus, { fr: string; en: string }> = {
        جديد: { fr: 'Nouvelle commande', en: 'New Order' },
        'قيد التأكيد': { fr: 'En cours de confirmation', en: 'Pending Confirmation' },
        'تم التأكيد': { fr: 'Confirmée', en: 'Confirmed' },
        'قيد التغليف': { fr: 'En préparation', en: 'Packing at Atelier' },
        'قيد التوصيل': { fr: 'En cours de livraison', en: 'Out for Delivery' },
        'تم التسليم': { fr: 'Livrée', en: 'Delivered' },
        'لا يجيب 1': { fr: 'Injoignable (tentative 1)', en: 'No Answer (Attempt 1)' },
        'لا يجيب 2': { fr: 'Injoignable (tentative 2)', en: 'No Answer (Attempt 2)' },
        'لا يجيب 3': { fr: 'Injoignable (tentative 3)', en: 'No Answer (Attempt 3)' },
        'مؤجّل': { fr: 'Reportée', en: 'Postponed' },
        ملغي: { fr: 'Annulée', en: 'Cancelled' },
        روتور: { fr: 'Retournée', en: 'Returned' },
      };
      return map[status]?.[lang] || status;
    },
    [lang]
  );

  const stopLiveTracking = useCallback(() => {
    if (trackingUnsubRef.current) {
      trackingUnsubRef.current();
      trackingUnsubRef.current = null;
    }
    setIsLiveTrackingConnected(false);
  }, []);

  const runOrderLookup = useCallback(
    (rawCode: string, skipRateLimit = false) => {
      const cleaned = rawCode.trim().replace(/^#/, '').toUpperCase();
      if (!cleaned) return;
      if (!skipRateLimit) {
        const now = Date.now();
        trackingLookupTimestampsRef.current = trackingLookupTimestampsRef.current.filter(
          (ts) => now - ts < 60_000
        );
        if (trackingLookupTimestampsRef.current.length >= 6) {
          setTrackingErrorMsg(
            lang === 'ar'
              ? 'يرجى الانتظار دقيقة واحدة قبل إجراء محاولة تتبع جديدة.'
              : lang === 'fr'
                ? 'Veuillez patienter une minute avant une nouvelle recherche.'
                : 'Please wait a minute before trying another tracking lookup.'
          );
          return;
        }
        trackingLookupTimestampsRef.current.push(now);
      }
      const digitsOnly = trackPhoneDigits.replace(/\D/g, '');
      if (digitsOnly.length > 0 && digitsOnly.length < 4) {
        setTrackingErrorMsg(
          lang === 'ar'
            ? 'يرجى إدخال آخر 4 أرقام من هاتف الطلب بشكل صحيح.'
            : lang === 'fr'
              ? 'Veuillez saisir les 4 derniers chiffres du téléphone utilisé.'
              : 'Please enter the last 4 digits of your order phone number.'
        );
        return;
      }
      setTrackingErrorMsg(null);
      stopLiveTracking();
      setTrackInput(cleaned);
      setTrackingLoading(true);
      setTrackingNotFound(false);

      trackingUnsubRef.current = subscribeToOrderTracking(
        cleaned,
        (record) => {
          setTrackingLoading(false);
          if (record) {
            setTrackingResult(record);
            setTrackingNotFound(false);
            setIsLiveTrackingConnected(true);
          } else {
            setTrackingResult(null);
            setTrackingNotFound(true);
            setIsLiveTrackingConnected(false);
          }
        },
        () => {
          setTrackingLoading(false);
          setTrackingResult(null);
          setTrackingNotFound(true);
          setIsLiveTrackingConnected(false);
        }
      );
    },
    [lang, stopLiveTracking, trackPhoneDigits]
  );

  // Clean up Firestore real-time subscription on unmount
  useEffect(() => {
    return () => {
      stopLiveTracking();
    };
  }, [stopLiveTracking]);

  // Auto-track when arriving via /?track=MH-... share/invoice link
  useEffect(() => {
    if (!showOrderTracking || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const trackParam = params.get('track')?.trim().replace(/^#/, '').toUpperCase();
    if (!trackParam || !/^MH-[A-Z0-9-]+$/.test(trackParam)) return;
    runOrderLookup(trackParam, true);
    window.setTimeout(() => {
      const el = document.getElementById('orderTrackingSection');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 220);
  }, [runOrderLookup, showOrderTracking]);

  const handleTrackOrderSubmit = (e: FormEvent) => {
    e.preventDefault();
    runOrderLookup(trackInput);
  };

  const trackingStages: Array<{
    status: OrderStatus;
    labelKey: string;
    helper: Record<Language, string>;
  }> = [
    {
      status: 'جديد',
      labelKey: 'trackStage1',
      helper: {
        ar: 'تم تسجيل طلبك بنجاح وفي انتظار مكالمة التأكيد القصيرة.',
        fr: 'Commande enregistrée, en attente de confirmation téléphonique.',
        en: 'Order received and queued for quick confirmation.',
      },
    },
    {
      status: 'تم التأكيد',
      labelKey: 'trackStage2',
      helper: {
        ar: 'يتم الآن تحضير وتغليف عطورك بعناية فائقة داخل الأتيليه.',
        fr: 'Vos parfums sont préparés et emballés avec soin à l’atelier.',
        en: 'Your perfumes are being freshly prepared and packed at our atelier.',
      },
    },
    {
      status: 'قيد التوصيل',
      labelKey: 'trackStage3',
      helper: {
        ar: 'طردك مع الموزّع الآن، سيتصل بك قبل الوصول لتسليمك الطلب.',
        fr: 'Votre colis est avec le livreur, qui vous appellera avant son arrivée.',
        en: 'Your parcel is out for delivery; the courier will call ahead.',
      },
    },
    {
      status: 'تم التسليم',
      labelKey: 'trackStage4',
      helper: {
        ar: 'تم تسليم طلبك بنجاح — نتمنى لك تجربة عطرية راقية مع دار حرمن.',
        fr: 'Commande livrée avec succès — profitez de votre expérience Maison Harmane.',
        en: 'Delivered successfully — enjoy your Maison Harmane fragrances.',
      },
    },
  ];

  const rawStageIdx = trackingResult
    ? trackingResult.status === 'قيد التغليف'
      ? 1
      : trackingStages.findIndex((s) => s.status === trackingResult.status)
    : -1;

  const activeTrackingStageIndex = trackingResult
    ? rawStageIdx >= 0
      ? rawStageIdx
      : 0
    : -1;

  const trackingProgressPct =
    activeTrackingStageIndex >= 0
      ? Math.round((activeTrackingStageIndex / (trackingStages.length - 1)) * 100)
      : 0;

  const activeStageHelper = (() => {
    if (!trackingResult) return '';
    if (trackingResult.status === 'قيد التأكيد') {
      return lang === 'ar'
        ? 'طلبك قيد المراجعة والتأكيد الهاتفي من طرف فريق دار حرمن الآن.'
        : lang === 'fr'
          ? 'Votre commande est en cours de confirmation par notre équipe.'
          : 'Your order is currently being confirmed by our team.';
    }
    if (trackingResult.status === 'قيد التغليف') {
      return lang === 'ar'
        ? 'تم تأكيد طلبك وهو الآن في مرحلة التغليف الفاخر والتجهيز قبل تسليمه للموزّع.'
        : lang === 'fr'
          ? 'Votre commande est confirmée et en cours d’emballage luxe avant expédition.'
          : 'Your order is confirmed and being luxury-packed for dispatch.';
    }
    if (
      trackingResult.status === 'لا يجيب 1' ||
      trackingResult.status === 'لا يجيب 2' ||
      trackingResult.status === 'لا يجيب 3'
    ) {
      return lang === 'ar'
        ? 'حاول فريقنا الاتصال بك لتأكيد الطلب ولم نتمكن من الوصول إليك. تواصل معنا عبر واتساب لتأكيد الشحن فوراً.'
        : lang === 'fr'
          ? 'Notre équipe a tenté de vous joindre pour confirmer votre commande. Contactez-nous sur WhatsApp.'
          : 'Our team tried calling to confirm your order. Please message us on WhatsApp to confirm delivery.';
    }
    if (trackingResult.status === 'مؤجّل') {
      return lang === 'ar'
        ? 'تم تأجيل شحن طلبك حسب الموعد المتفق عليه معك.'
        : lang === 'fr'
          ? 'Votre commande est programmée pour la date convenue.'
          : 'Your order has been scheduled for your requested date.';
    }
    if (trackingResult.status === 'ملغي' || trackingResult.status === 'روتور') {
      return lang === 'ar'
        ? 'تم إيقاف أو إرجاع هذا الطلب. إذا كنت ترغب في إعادة الشحن تواصل معنا عبر واتساب.'
        : lang === 'fr'
          ? 'Cette commande a été annulée ou retournée. Contactez-nous sur WhatsApp pour la relancer.'
          : 'This order was cancelled or returned. Message us on WhatsApp if you wish to re-ship.';
    }
    return activeTrackingStageIndex >= 0
      ? trackingStages[activeTrackingStageIndex].helper[lang]
      : '';
  })();

  const trackingInquiryWaUrl = trackingResult
    ? buildWhatsAppUrl(
        STORE_CONFIG.whatsappPrimary,
        lang === 'ar'
          ? `السلام عليكم دار حرمن، أريد الاستفسار عن طلبي رقم #${trackingResult.orderCode} (الحالة الحالية: ${trackingResult.status}).`
          : lang === 'fr'
            ? `Bonjour Maison Harmane, je souhaite suivre ma commande #${trackingResult.orderCode} (statut actuel : ${trackingResult.status}).`
            : `Hello Maison Harmane, I would like an update on my order #${trackingResult.orderCode} (current status: ${trackingResult.status}).`
      )
    : '#';

  const quizComplete = Boolean(quizGender && quizFamily && quizOccasion);

  const getQuizMatches = (): Perfume[] => {
    const familyObj = SCENT_FAMILIES.find((f) => f.id === quizFamily);
    const familySkus = familyObj ? familyObj.skus : [];

    const scored = PERFUMES.map((p) => {
      let score = 0;
      if (quizGender === 'all' || p.category === quizGender) score += 4;
      if (p.category === 'unisex') score += 1;
      if (familySkus.includes(p.sku)) score += 5;
      if (
        quizOccasion === 'evening' &&
        ['MH-TOM-06', 'MH-BAC-32', 'MH-KHA-12', 'MH-DIO-03', 'MH-YSL-18', 'MH-IMP-27'].includes(
          p.sku
        )
      ) {
        score += 2;
      }
      if (
        quizOccasion === 'daily' &&
        ['MH-BLE-01', 'MH-CRE-02', 'MH-LIG-13', 'MH-ACQ-07', 'MH-COC-22', 'MH-NIS-10'].includes(
          p.sku
        )
      ) {
        score += 2;
      }
      if (
        quizOccasion === 'gift' &&
        ['MH-BAC-32', 'MH-KAY-16', 'MH-PRA-23', 'MH-KHA-12', 'MH-CRE-02'].includes(p.sku)
      ) {
        score += 2;
      }
      return { perfume: p, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((s) => s.perfume);
  };

  const resetQuiz = () => {
    setQuizGender(null);
    setQuizFamily(null);
    setQuizOccasion(null);
  };

  const sizeGuideCards = [
    {
      size: '30ml' as BottleSize,
      price: '50 MAD',
      sprays: lang === 'ar' ? '≈ 400 رشة' : lang === 'fr' ? '≈ 400 sprays' : '≈ 400 sprays',
      duration:
        lang === 'ar'
          ? 'يدوم 4 إلى 6 أسابيع · مثالي للجيب والسفر والتجربة'
          : lang === 'fr'
            ? '4 à 6 semaines · Idéal voyage & découverte'
            : '4–6 weeks · Ideal for travel & discovery',
    },
    {
      size: '50ml' as BottleSize,
      price: '80 MAD',
      sprays: lang === 'ar' ? '≈ 700 رشة' : lang === 'fr' ? '≈ 700 sprays' : '≈ 700 sprays',
      duration:
        lang === 'ar'
          ? 'يدوم 2 إلى 3 أشهر · التوازن المثالي للاستعمال اليومي'
          : lang === 'fr'
            ? '2 à 3 mois · Équilibre parfait au quotidien'
            : '2–3 months · Perfect daily balance',
    },
    {
      size: '100ml' as BottleSize,
      price: '120 MAD',
      sprays:
        lang === 'ar' ? '≈ 1,400 رشة' : lang === 'fr' ? '≈ 1 400 sprays' : '≈ 1,400 sprays',
      duration:
        lang === 'ar'
          ? 'يدوم 5 إلى 6 أشهر · أفضل قيمة مقابل السعر لعطرك المفضل'
          : lang === 'fr'
            ? '5 à 6 mois · Meilleur rapport qualité-prix'
            : '5–6 months · Best value for your signature scent',
    },
  ];

  return (
    <>
      {/* SMART 30-SECOND FRAGRANCE ADVISOR QUIZ */}
      {showQuiz && (
      <section
        id={embedded ? undefined : 'scentQuizSection'}
        className={
          embedded
            ? 'pb-12 sm:pb-16 pt-2 bg-theme-page'
            : 'py-14 sm:py-20 border-t border-theme bg-theme-elevated'
        }
      >
        <div className={embedded ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8' : 'max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'}>
          <RevealSection className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-8 shadow-luxury space-y-6">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold tracking-widest uppercase text-theme-gold">
                {translate(lang, 'quizEyebrow')}
              </span>
              <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
                {translate(lang, 'quizTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary max-w-xl mx-auto">
                {translate(lang, 'quizSubtitle')}
              </p>
            </div>

            {!quizComplete ? (
              <div className="space-y-6 pt-2">
                {/* Step 1: Gender */}
                <div className="space-y-2.5">
                  <div className="text-xs sm:text-sm font-bold text-theme-primary">
                    {translate(lang, 'quizStep1')}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        { id: 'men', label: translate(lang, 'catMen') },
                        { id: 'women', label: translate(lang, 'catWomen') },
                        { id: 'unisex', label: translate(lang, 'catUnisex') },
                        { id: 'all', label: translate(lang, 'filterAll') },
                      ] as Array<{ id: CategoryId; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setQuizGender(opt.id)}
                        className={`py-3 px-4 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                          quizGender === opt.id
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 2: Family */}
                <div className="space-y-2.5">
                  <div className="text-xs sm:text-sm font-bold text-theme-primary">
                    {translate(lang, 'quizStep2')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {SCENT_FAMILIES.map((fam) => (
                      <button
                        key={fam.id}
                        type="button"
                        onClick={() => setQuizFamily(fam.id)}
                        className={`py-3 px-4 rounded-xl border text-start transition-colors cursor-pointer ${
                          quizFamily === fam.id
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-bold">
                          {fam.title[lang]}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            quizFamily === fam.id ? 'text-[#050505]/75' : 'text-theme-muted'
                          }`}
                        >
                          {fam.season[lang]}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 3: Occasion */}
                <div className="space-y-2.5">
                  <div className="text-xs sm:text-sm font-bold text-theme-primary">
                    {translate(lang, 'quizStep3')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'daily', label: translate(lang, 'quizOccasionDaily') },
                        { id: 'evening', label: translate(lang, 'quizOccasionEvening') },
                        { id: 'gift', label: translate(lang, 'quizOccasionGift') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setQuizOccasion(opt.id)}
                        className={`py-3 px-4 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                          quizOccasion === opt.id
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-theme">
                  <h3 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-gold">
                    {translate(lang, 'quizResultTitle')}
                  </h3>
                  <button
                    type="button"
                    onClick={resetQuiz}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-theme hover:border-theme-strong text-xs font-bold text-theme-secondary cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{translate(lang, 'quizRestart')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {getQuizMatches().map((item) => (
                    <div
                      key={item.sku}
                      className="rounded-2xl border border-theme bg-theme-elevated overflow-hidden flex flex-col justify-between"
                    >
                      <div className="px-3 pt-3">
                        <button
                          type="button"
                          onClick={() => onOpenProduct(item.sku)}
                          className="aspect-[3/4] w-full arch-niche mh-arch-sheen border-2 border-[#D4AF37]/55 overflow-hidden relative block cursor-pointer group"
                        >
                          <PerfumeImage
                            perfume={item}
                            customAssets={customAssets}
                            alt={item.name}
                            className="w-full h-full object-cover object-center group-hover:scale-[1.05] transition-transform duration-500"
                            theme={theme}
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-1.5 arch-niche border border-[#D4AF37]/30 z-10"
                          />
                        </button>
                      </div>
                      <div className="p-4 space-y-3">
                        <div>
                          <div className="text-[11px] font-mono text-theme-muted" dir="ltr">
                            {getDisplaySku(item)}
                          </div>
                          <div className="font-serif-luxury text-lg font-bold text-theme-primary">
                            {item.name}
                          </div>
                          <p className="text-xs text-theme-secondary line-clamp-2 mt-1">
                            {item.top[lang]} · {item.base[lang]}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenProduct(item.sku)}
                            className="py-2 px-2 rounded-xl border border-theme hover:border-theme-strong text-xs font-bold text-theme-primary cursor-pointer"
                          >
                            {translate(lang, 'viewDetailsBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onQuickAddPerfume(item, getDefaultAvailableSize(item))
                            }
                            className="btn-gold py-2 px-2 rounded-xl text-xs font-extrabold cursor-pointer"
                          >
                            {translate(lang, 'quickAddBtn')}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </RevealSection>
        </div>
      </section>
      )}

      {/* BOTTLE SIZES & EXTRAIT DE PARFUM GUIDE */}
      {showSizeGuide && (
      <section
        id="sizeGuideSection"
        className="py-14 sm:py-20 border-t border-theme bg-theme-page"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold tracking-widest uppercase text-theme-gold">
              {translate(lang, 'sizeGuideEyebrow')}
            </span>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary">
              {translate(lang, 'sizeGuideTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-theme-secondary">
              {translate(lang, 'sizeGuideSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {sizeGuideCards.map((card) => {
              const available = isBottleSizeAvailable(card.size);
              return (
                <div
                  key={card.size}
                  role={available ? undefined : 'button'}
                  tabIndex={available ? undefined : 0}
                  onClick={
                    available
                      ? undefined
                      : () => triggerUnavailableSizeNotice(card.size)
                  }
                  onKeyDown={
                    available
                      ? undefined
                      : (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            triggerUnavailableSizeNotice(card.size);
                          }
                        }
                  }
                  aria-disabled={!available}
                  className={`rounded-3xl border bg-theme-card p-6 space-y-3 transition-colors ${
                    available
                      ? 'border-theme-strong'
                      : 'border-theme/70 opacity-70 cursor-pointer hover:border-[#D4AF37]/60'
                  }`}
                >
                  <div className="flex items-baseline justify-between tabular-nums">
                    <span className="font-serif-luxury text-3xl font-bold text-theme-primary">
                      {card.size}
                    </span>
                    <span className="text-xl font-extrabold text-theme-gold">
                      {card.price}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                    <span className="text-theme-gold">
                      {card.sprays} · Extrait de Parfum (30%)
                    </span>
                    <span
                      className={`text-[10px] font-extrabold ${
                        available ? 'text-emerald-500' : 'text-theme-muted'
                      }`}
                    >
                      {available
                        ? lang === 'ar'
                          ? 'متوفر الآن'
                          : lang === 'fr'
                            ? 'Disponible'
                            : 'Available'
                        : lang === 'ar'
                          ? 'غير متوفر حالياً'
                          : lang === 'fr'
                            ? 'Indisponible'
                            : 'Unavailable'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {card.duration}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* LIVE ORDER TRACKING SECTION (ZERO-PII) */}
      {showOrderTracking && (
      <section
        id="orderTrackingSection"
        className="py-14 sm:py-20 border-t border-theme bg-theme-page"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealSection className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-9 shadow-luxury space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
                <PackageSearch className="w-4 h-4 shrink-0" />
                <span>{translate(lang, 'trackEyebrow')}</span>
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
                {translate(lang, 'trackTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary max-w-xl mx-auto leading-relaxed">
                {translate(lang, 'trackSubtitle')}
              </p>
            </div>

            <form
              onSubmit={handleTrackOrderSubmit}
              className="flex flex-col sm:flex-row gap-2.5 max-w-2xl mx-auto"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-theme-muted absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                <input
                  type="text"
                  dir="ltr"
                  value={trackInput}
                  onChange={(e) => {
                    setTrackInput(e.target.value);
                    if (trackingNotFound) setTrackingNotFound(false);
                    if (trackingErrorMsg) setTrackingErrorMsg(null);
                  }}
                  placeholder={translate(lang, 'trackPlaceholder')}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm font-mono uppercase focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={4}
                dir="ltr"
                value={trackPhoneDigits}
                onChange={(e) => {
                  setTrackPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (trackingErrorMsg) setTrackingErrorMsg(null);
                }}
                aria-label={
                  lang === 'ar'
                    ? 'آخر 4 أرقام من الهاتف (اختياري)'
                    : lang === 'fr'
                      ? '4 derniers chiffres tél. (optionnel)'
                      : 'Last 4 phone digits (optional)'
                }
                placeholder={
                  lang === 'ar'
                    ? 'آخر 4 أرقام الهاتف'
                    : lang === 'fr'
                      ? '4 derniers chiffres'
                      : 'Last 4 phone digits'
                }
                className="sm:w-44 px-3.5 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm font-mono focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="submit"
                disabled={trackingLoading || trackInput.trim().length < 3}
                className="btn-gold px-6 py-3 rounded-xl font-extrabold text-xs sm:text-sm shrink-0 cursor-pointer disabled:opacity-50"
              >
                {trackingLoading
                  ? translate(lang, 'trackSearching')
                  : translate(lang, 'trackBtn')}
              </button>
            </form>

            <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-2 text-[11px] text-theme-muted">
              <span>
                {lang === 'ar'
                  ? 'نسيت رقم طلبك؟'
                  : lang === 'fr'
                    ? 'Code de commande oublié ?'
                    : 'Lost your order code?'}
              </span>
              <a
                href={buildWhatsAppUrl(
                  STORE_CONFIG.whatsappPrimary,
                  lang === 'ar'
                    ? 'السلام عليكم دار حرمن، نسيت رقم طلبي وأرغب في تتبعه عبر رقم هاتفي.'
                    : lang === 'fr'
                      ? 'Bonjour Maison Harmane, j’ai perdu mon code de commande et je souhaite la suivre avec mon numéro de téléphone.'
                      : 'Hello Maison Harmane, I lost my order code and would like to track my order using my phone number.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#1EA952] hover:underline"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'استرجعه فوراً عبر واتساب'
                    : lang === 'fr'
                      ? 'Récupérer sur WhatsApp'
                      : 'Recover via WhatsApp'}
                </span>
              </a>
            </div>

            {trackingErrorMsg && (
              <div className="max-w-2xl mx-auto rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-center text-xs font-semibold text-amber-400">
                {trackingErrorMsg}
              </div>
            )}

            {/* One-Tap Recent Orders Memory (Saved Locally on Customer Device) */}
            {recentOrders.length > 0 && (
              <div className="max-w-2xl mx-auto space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="text-[11px] font-bold text-theme-muted">
                    {lang === 'ar'
                      ? 'طلباتك الأخيرة على هذا الجهاز:'
                      : lang === 'fr'
                        ? 'Vos commandes récentes :'
                        : 'Your recent orders on this device:'}
                  </span>
                  {recentOrders.map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => void runOrderLookup(ord.id)}
                      className="px-3 py-1.5 rounded-xl border border-[#D4AF37]/45 bg-theme-elevated hover:border-[#D4AF37] text-theme-gold text-[11px] font-mono font-extrabold transition-colors cursor-pointer"
                      dir="ltr"
                    >
                      #{ord.id}
                    </button>
                  ))}
                </div>

                {onReorderItems && (
                  <div className="rounded-2xl border border-theme bg-theme-elevated/80 p-3.5 space-y-2.5">
                    <div className="text-[11px] font-bold text-theme-gold flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'إعادة الطلب بضغطة واحدة'
                          : lang === 'fr'
                            ? 'Recommander en un clic'
                            : 'One-Tap Quick Reorder'}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {recentOrders.slice(0, 3).map((ord) => (
                        <div
                          key={`reorder-${ord.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-theme bg-theme-card px-3 py-2.5 text-xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-2 text-[11px]">
                              <span
                                className="font-mono font-extrabold text-theme-gold"
                                dir="ltr"
                              >
                                #{ord.id}
                              </span>
                              <span className="text-theme-muted tabular-nums">
                                {ord.date}
                              </span>
                              <span className="font-extrabold text-theme-primary tabular-nums">
                                {ord.total} MAD
                              </span>
                            </div>
                            <div className="text-[11px] text-theme-secondary truncate">
                              {ord.items
                                .map((it) => `${it.name} (${it.size}) ×${it.qty}`)
                                .join(' · ')}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onReorderItems(ord.items)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4AF37]/60 bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-extrabold transition-colors cursor-pointer shrink-0"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>
                              {lang === 'ar'
                                ? 'أعد الطلب'
                                : lang === 'fr'
                                  ? 'Recommander'
                                  : 'Reorder'}
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {trackingNotFound && (
              <div className="max-w-2xl mx-auto rounded-2xl border border-red-500/35 bg-red-500/10 p-3.5 text-center text-xs sm:text-sm text-red-400 leading-relaxed">
                {translate(lang, 'trackNotFound')}
              </div>
            )}

            {trackingResult && (
              <div className="rounded-2xl border border-theme-strong bg-theme-elevated p-4 sm:p-6 space-y-5">
                {/* Live Sync Top Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-theme">
                  <div className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-500">
                    <span className="relative flex h-2.5 w-2.5">
                      <span
                        className={`absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 ${
                          isLiveTrackingConnected ? 'animate-ping' : ''
                        }`}
                      />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                    </span>
                    <Radio className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'تتبع مباشر لحظي — يتحدث تلقائياً عند تغيير الحالة'
                        : lang === 'fr'
                          ? 'Suivi en temps réel — mise à jour automatique instantanée'
                          : 'Real-Time Live Tracking — updates automatically'}
                    </span>
                  </div>
                  <div
                    className="text-[11px] font-mono text-theme-muted tabular-nums"
                    dir="ltr"
                  >
                    {trackingResult.updatedAt}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-theme text-xs">
                  <div className="min-w-0">
                    <div className="text-[11px] text-theme-muted">
                      {translate(lang, 'trackOrderLabel')}
                    </div>
                    <div
                      className="font-mono font-extrabold text-theme-gold text-sm mt-0.5 truncate"
                      dir="ltr"
                    >
                      #{trackingResult.orderCode}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-theme-muted">
                      {translate(lang, 'colStatus')}
                    </div>
                    <div className="font-extrabold text-theme-primary mt-0.5">
                      {localizeOrderStatus(trackingResult.status)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-theme-muted">
                      {translate(lang, 'trackItemsCount')}
                    </div>
                    <div className="font-bold text-theme-primary mt-0.5 tabular-nums">
                      {trackingResult.itemCount} ·{' '}
                      <span className="text-theme-gold">{trackingResult.total} MAD</span>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-theme-muted">
                      {translate(lang, 'trackLastUpdate')}
                    </div>
                    <div
                      className="font-mono text-[11px] text-theme-secondary mt-0.5 truncate tabular-nums"
                      dir="ltr"
                    >
                      {trackingResult.updatedAt}
                    </div>
                  </div>
                </div>

                {/* Animated Progress Rail */}
                <div className="space-y-3">
                  <div className="w-full h-2 rounded-full bg-theme-input border border-theme overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-emerald-500 transition-all duration-500"
                      style={{ width: `${Math.max(12, trackingProgressPct)}%` }}
                    />
                  </div>

                  {/* 4-Stage Visual Stepper */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                    {trackingStages.map((stage, idx) => {
                      const isCompleted = idx <= activeTrackingStageIndex;
                      const isCurrent = idx === activeTrackingStageIndex;
                      return (
                        <div
                          key={stage.status}
                          className={`rounded-xl border p-3 flex flex-col items-center text-center gap-1.5 transition-all ${
                            isCurrent
                              ? 'border-[#D4AF37] bg-[#D4AF37]/12 shadow-sm'
                              : isCompleted
                                ? 'border-emerald-500/40 bg-emerald-500/8'
                                : 'border-theme bg-theme-card opacity-60'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold tabular-nums ${
                              isCurrent
                                ? 'bg-[#D4AF37] text-[#050505]'
                                : isCompleted
                                  ? 'bg-emerald-500 text-white'
                                  : 'border border-theme text-theme-muted'
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-4 h-4" />
                            ) : (
                              idx + 1
                            )}
                          </div>
                          <div className="text-[11px] sm:text-xs font-bold text-theme-primary leading-snug">
                            {translate(lang, stage.labelKey)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Stage Explanation + COD Reassurance + 1-Click WhatsApp Inquiry */}
                <div className="rounded-xl border border-theme bg-theme-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-bold text-theme-primary leading-relaxed">
                      {activeStageHelper}
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] text-theme-muted">
                      <ShieldCheck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'الدفع نقداً عند الاستلام بعد فحص الطرد · خصوصية محمية بالكامل.'
                          : lang === 'fr'
                            ? 'Paiement en espèces à la livraison · Confidentialité protégée.'
                            : 'Cash on delivery after inspection · Zero personal data exposed.'}
                      </span>
                    </div>
                  </div>
                  <a
                    href={trackingInquiryWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white text-xs font-extrabold transition-colors shrink-0"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'استفسر عن الطلب عبر واتساب'
                        : lang === 'fr'
                          ? 'Suivre sur WhatsApp'
                          : 'Ask on WhatsApp'}
                    </span>
                  </a>
                </div>
              </div>
            )}
          </RevealSection>
        </div>
      </section>
      )}

      {/* MOROCCAN CUSTOMER TESTIMONIALS (Optional when rendered higher up on Homepage) */}
      {includeTestimonials && (
        <CustomerTestimonialsSection
          lang={lang}
          approvedReviews={approvedReviews}
          onSubmitReview={onSubmitReview}
        />
      )}

      {/* FAQ ACCORDION */}
      {showFaq && (
      <section
        id="faqSection"
        className="py-14 sm:py-20 border-t border-theme bg-theme-elevated"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold tracking-widest uppercase text-theme-gold">
              {translate(lang, 'faqEyebrow')}
            </span>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary">
              {translate(lang, 'faqTitle')}
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_DATA.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-theme bg-theme-card overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start font-bold text-sm text-theme-primary hover:text-theme-gold transition-colors cursor-pointer"
                  >
                    <span>{item.q[lang]}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-theme-gold transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-theme-secondary leading-relaxed border-t border-theme pt-3">
                      {item.a[lang]}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}
    </>
  );
}

/* ============================================================================
 * ORDER TRACKING POPUP MODAL (Accessible from Header, Mobile Drawer, Footer & ?track=)
 * ========================================================================== */
interface OrderTrackingModalProps {
  isOpen: boolean;
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  recentOrders: SavedRecentOrder[];
  onClose: () => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size?: BottleSize) => void;
  onReorderItems?: (items: OrderRecord['items']) => void;
}

export function OrderTrackingModal({
  isOpen,
  lang,
  theme,
  customAssets,
  blendLogos,
  recentOrders,
  onClose,
  onOpenProduct,
  onQuickAddPerfume,
  onReorderItems,
}: OrderTrackingModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={translate(lang, 'trackTitle')}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/78 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl"
      >
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 px-5 py-3.5 border-b border-theme bg-theme-card/95 backdrop-blur-md">
          <div className="inline-flex items-center gap-2 text-sm font-extrabold text-theme-gold">
            <PackageSearch className="w-4 h-4 shrink-0" />
            <span>{translate(lang, 'navTrackOrder')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracking"
            className="w-9 h-9 rounded-xl border border-theme bg-theme-elevated text-theme-muted hover:text-theme-primary flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="[&>section]:py-6 [&>section]:border-t-0 [&>section]:bg-transparent">
          <InteractiveSections
            lang={lang}
            theme={theme}
            customAssets={customAssets}
            blendLogos={blendLogos}
            approvedReviews={[]}
            recentOrders={recentOrders}
            includeTestimonials={false}
            sections={['orderTracking']}
            onSubmitReview={async () => false}
            onOpenProduct={(sku) => {
              onClose();
              onOpenProduct(sku);
            }}
            onQuickAddPerfume={onQuickAddPerfume}
            onReorderItems={
              onReorderItems
                ? (items) => {
                    onClose();
                    onReorderItems(items);
                  }
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}

