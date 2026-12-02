import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Globe,
  Loader2,
  Mail,
  Plus,
  RotateCcw,
  Save,
  Send,
  Star,
  Tag,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import {
  ASSET_SLOT_META,
  DEFAULT_BRAND_ASSETS,
  MOROCCAN_CITIES,
  PERFUMES,
  USER_IMGBB_LIBRARY,
} from '../../data/products';
import { translate } from '../../data/translations';
import type {
  AssetSlotKey,
  BrandLiveConfig,
  CouponDiscountType,
  CouponRecord,
  CustomAssetsMap,
  CustomerReviewRecord,
  EmailSubscriberRecord,
  Language,
  MarketingPixelsConfig,
  OrderRecord,
  Theme,
} from '../../types/store';
import {
  sanitizeMarketingPixels,
  validateMarketingPixelsInput,
} from '../../utils/adPixels';
import { exportSubscribersToCsv } from '../../utils/assetDb';
import { SmartAssetImage } from '../BrandVisuals';

/* ============================================================================
 * 1. COUPONS, INFLUENCERS ATTRIBUTION & SHIPPING SETTINGS PANEL
 * ============================================================================ */
export function AdminCouponsPanel({
  lang,
  coupons,
  orders = [],
  shippingFee,
  canEditShipping,
  onSaveShippingFee,
  onSaveCoupon,
  onToggleCoupon,
  onDeleteCoupon,
}: {
  lang: Language;
  coupons: CouponRecord[];
  orders?: OrderRecord[];
  shippingFee: number;
  canEditShipping: boolean;
  onSaveShippingFee: (fee: number) => Promise<void>;
  onSaveCoupon: (params: {
    code: string;
    discountType: CouponDiscountType;
    value: number;
    minSubtotal: number;
    active: boolean;
    label?: string;
  }) => Promise<void>;
  onToggleCoupon: (code: string, active: boolean) => Promise<void>;
  onDeleteCoupon: (code: string) => Promise<void>;
}) {
  const [shippingDraft, setShippingDraft] = useState(shippingFee);
  const [savingShip, setSavingShip] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percent');
  const [value, setValue] = useState<number>(10);
  const [minSubtotal, setMinSubtotal] = useState<number>(0);
  const [label, setLabel] = useState('');
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    setShippingDraft(shippingFee);
  }, [shippingFee]);

  // Real-time Influencer & Coupon Attribution from Orders
  const couponStats = useMemo(() => {
    const map = new Map<
      string,
      {
        orders: number;
        delivered: number;
        revenueMad: number;
        deliveredRevenueMad: number;
        discountGivenMad: number;
      }
    >();
    let totalAttributedOrders = 0;
    let totalAttributedRevenue = 0;
    let totalDiscountGiven = 0;

    for (const o of orders) {
      if (!o.couponCode) continue;
      const key = o.couponCode.trim().toUpperCase();
      if (!key) continue;
      const prev = map.get(key) || {
        orders: 0,
        delivered: 0,
        revenueMad: 0,
        deliveredRevenueMad: 0,
        discountGivenMad: 0,
      };
      if (o.status !== 'ملغي') {
        prev.orders += 1;
        prev.revenueMad += o.total;
        prev.discountGivenMad += o.discount || 0;
        totalAttributedOrders += 1;
        totalAttributedRevenue += o.total;
        totalDiscountGiven += o.discount || 0;
      }
      if (o.status === 'تم التسليم') {
        prev.delivered += 1;
        prev.deliveredRevenueMad += o.total;
      }
      map.set(key, prev);
    }

    return {
      byCode: map,
      totalAttributedOrders,
      totalAttributedRevenue,
      totalDiscountGiven,
    };
  }, [orders]);

  const handleSubmitCoupon = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleaned.length < 2) {
      setCouponError(
        lang === 'ar'
          ? 'يرجى إدخال كود مكون من حرفين على الأقل (أحرف إنجليزية وأرقام فقط، مثال: SALMA10).'
          : 'Enter a valid code (at least 2 alphanumeric characters).'
      );
      return;
    }
    setCouponError(null);
    setSavingCoupon(true);
    try {
      await onSaveCoupon({
        code: cleaned,
        discountType,
        value,
        minSubtotal,
        active: true,
        label: label.trim() || undefined,
      });
      setCode('');
      setLabel('');
    } finally {
      setSavingCoupon(false);
    }
  };

  return (
    <div className="space-y-5">
      {canEditShipping && (
        <div className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs font-extrabold text-theme-gold">
            <Truck className="w-4 h-4 shrink-0" />
            <span>{translate(lang, 'shippingFeeSettingLabel')}</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={200}
              value={shippingDraft}
              onChange={(e) =>
                setShippingDraft(Math.max(0, Math.min(200, Number(e.target.value) || 0)))
              }
              className="w-24 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-center text-theme-primary tabular-nums"
            />
            <button
              type="button"
              disabled={savingShip || shippingDraft === shippingFee}
              onClick={async () => {
                setSavingShip(true);
                await onSaveShippingFee(shippingDraft);
                setSavingShip(false);
              }}
              className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{translate(lang, 'adminSaveShippingBtn')}</span>
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmitCoupon}
        className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3"
      >
        <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
          <Tag className="w-4 h-4" />
          <span>{translate(lang, 'couponCreateTitle')}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            dir="ltr"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="VIP15"
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono uppercase text-theme-primary"
          />
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          >
            <option value="percent">{translate(lang, 'couponTypePercent')}</option>
            <option value="fixed">{translate(lang, 'couponTypeFixed')}</option>
          </select>
          <input
            type="number"
            min={1}
            max={discountType === 'percent' ? 80 : 500}
            value={value}
            onChange={(e) => setValue(Number(e.target.value) || 1)}
            placeholder={discountType === 'percent' ? '10%' : '30 MAD'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
          />
          <input
            type="number"
            min={0}
            max={5000}
            value={minSubtotal}
            onChange={(e) => setMinSubtotal(Number(e.target.value) || 0)}
            placeholder={translate(lang, 'couponMinOrderPlaceholder')}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
          />
          <button
            type="submit"
            disabled={savingCoupon}
            className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{translate(lang, 'couponSaveBtn')}</span>
          </button>
        </div>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={
            lang === 'ar'
              ? 'اسم المؤثر أو الحملة (مثال: مؤثرة تيك توك سلمى — خصم 10%)'
              : translate(lang, 'couponLabelPlaceholder')
          }
          className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
        />
        {couponError && (
          <div className="text-xs text-rose-400 font-bold">{couponError}</div>
        )}
      </form>

      {/* Influencer & Coupon Attribution Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-theme bg-theme-card p-3.5">
          <div className="text-[11px] font-bold text-theme-muted">
            {lang === 'ar' ? 'طلبات بأكواد المؤثرين' : 'Coupon Orders'}
          </div>
          <div className="mt-1 font-serif-luxury text-xl font-bold text-theme-primary tabular-nums">
            {couponStats.totalAttributedOrders}
          </div>
        </div>
        <div className="rounded-2xl border border-theme-strong bg-theme-card p-3.5">
          <div className="text-[11px] font-bold text-theme-gold">
            {lang === 'ar' ? 'مبيعات الأكواد والمؤثرين' : 'Attributed Revenue'}
          </div>
          <div className="mt-1 font-serif-luxury text-xl font-bold text-theme-gold tabular-nums">
            {couponStats.totalAttributedRevenue.toLocaleString('en-US')} MAD
          </div>
        </div>
        <div className="rounded-2xl border border-theme bg-theme-card p-3.5">
          <div className="text-[11px] font-bold text-theme-muted">
            {lang === 'ar' ? 'إجمالي الخصومات الممنوحة' : 'Discounts Given'}
          </div>
          <div className="mt-1 font-serif-luxury text-xl font-bold text-rose-400 tabular-nums">
            -{couponStats.totalDiscountGiven.toLocaleString('en-US')} MAD
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {coupons.map((cp) => {
          const st = couponStats.byCode.get(cp.code.toUpperCase());
          return (
            <div
              key={cp.code}
              className="rounded-2xl border border-theme bg-theme-card p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-theme-gold" dir="ltr">
                      {cp.code}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-theme-elevated text-[11px] font-bold text-theme-primary tabular-nums">
                      {cp.discountType === 'percent' ? `-${cp.value}%` : `-${cp.value} MAD`}
                    </span>
                  </div>
                  <div className="text-[11px] text-theme-muted truncate">
                    {cp.label || (lang === 'ar' ? 'كوبون خصم / مؤثر VIP' : 'VIP / Influencer Promo')} ·{' '}
                    {lang === 'ar' ? `الحد الأدنى ${cp.minSubtotal} MAD` : `Min ${cp.minSubtotal} MAD`}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void onToggleCoupon(cp.code, !cp.active)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      cp.active
                        ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500'
                        : 'border-theme text-theme-muted'
                    }`}
                  >
                    {cp.active ? (lang === 'ar' ? 'مفعّل' : 'Active') : (lang === 'ar' ? 'موقوف' : 'Off')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteCoupon(cp.code)}
                    aria-label="Delete coupon"
                    className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Live Attribution Footer */}
              <div className="pt-2.5 border-t border-theme grid grid-cols-3 gap-1.5 text-center text-[10px] tabular-nums">
                <div className="rounded-lg bg-theme-elevated py-1.5">
                  <div className="font-extrabold text-theme-primary">{st?.orders || 0}</div>
                  <div className="text-theme-muted">{lang === 'ar' ? 'طلب' : 'Orders'}</div>
                </div>
                <div className="rounded-lg bg-theme-elevated py-1.5">
                  <div className="font-extrabold text-emerald-500">{st?.delivered || 0}</div>
                  <div className="text-theme-muted">{lang === 'ar' ? 'مُسلّم' : 'Deliv.'}</div>
                </div>
                <div className="rounded-lg bg-theme-elevated py-1.5">
                  <div className="font-extrabold text-theme-gold">
                    {(st?.revenueMad || 0).toLocaleString('en-US')}
                  </div>
                  <div className="text-theme-muted">MAD</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. REVIEWS MODERATION & DIRECT PUBLISH PANEL
 * ============================================================================ */
export function AdminReviewsPanel({
  lang,
  reviews,
  onToggleApproval,
  onDeleteReview,
  onPublishReview,
}: {
  lang: Language;
  reviews: CustomerReviewRecord[];
  onToggleApproval: (id: string, approved: boolean) => Promise<void>;
  onDeleteReview: (id: string) => Promise<void>;
  onPublishReview: (data: {
    authorName: string;
    city: string;
    perfumeName: string;
    rating: number;
    comment: string;
  }) => Promise<boolean>;
}) {
  const [authorName, setAuthorName] = useState('');
  const [city, setCity] = useState('');
  const [perfumeName, setPerfumeName] = useState('Pack 4 Parfums (Maison Harmane)');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [publishing, setPublishing] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authorName.trim().length < 2 || comment.trim().length < 5) return;
    setPublishing(true);
    const ok = await onPublishReview({
      authorName: authorName.trim(),
      city: city.trim() || 'الدار البيضاء',
      perfumeName: perfumeName.trim(),
      rating,
      comment: comment.trim(),
    });
    setPublishing(false);
    if (ok) {
      setAuthorName('');
      setCity('');
      setComment('');
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3"
      >
        <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
          <Star className="w-4 h-4" />
          <span>
            {lang === 'ar'
              ? 'إضافة رأي زبون حقيقي (واتساب / إنستغرام) للنشر الفوري'
              : 'Publish Verified Customer Review Directly'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder={lang === 'ar' ? 'اسم الزبون' : 'Customer Name'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
          <input
            type="text"
            list="adminReviewCitiesList"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder={lang === 'ar' ? 'المدينة' : 'City'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
          <datalist id="adminReviewCitiesList">
            {MOROCCAN_CITIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <select
            value={perfumeName}
            onChange={(e) => setPerfumeName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          >
            <option value="Pack 4 Parfums (Maison Harmane)">
              Pack 4 Parfums (Maison Harmane)
            </option>
            {PERFUMES.map((p) => (
              <option key={p.sku} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          >
            {[5, 4, 3].map((r) => (
              <option key={r} value={r}>
                {'★'.repeat(r)} ({r}/5)
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={lang === 'ar' ? 'نص شهادة الزبون...' : 'Review comment...'}
            className="flex-1 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
          <button
            type="submit"
            disabled={publishing}
            className="btn-gold px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0"
          >
            {lang === 'ar' ? 'نشر الرأي' : 'Publish'}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-theme-primary">
                  {rev.authorName}
                </span>
                <span className="text-[11px] text-theme-muted">{rev.city}</span>
                <span className="text-[11px] font-bold text-theme-gold">
                  {rev.perfumeName}
                </span>
                <span className="text-xs text-[#D4AF37]">
                  {'★'.repeat(Math.max(1, Math.min(5, rev.rating)))}
                </span>
              </div>
              <p className="text-xs text-theme-secondary leading-relaxed">
                {rev.comment}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void onToggleApproval(rev.id, !rev.approved)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  rev.approved
                    ? 'border-amber-500/40 text-amber-500'
                    : 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500'
                }`}
              >
                {rev.approved ? <EyeOff className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>
                  {rev.approved
                    ? translate(lang, 'reviewHideBtn')
                    : translate(lang, 'reviewApproveBtn')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void onDeleteReview(rev.id)}
                className="p-2 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. GMAIL SUBSCRIBERS PANEL
 * ============================================================================ */
export function AdminSubscribersPanel({
  lang,
  subscribers,
  onDeleteSubscriber,
}: {
  lang: Language;
  subscribers: EmailSubscriberRecord[];
  onDeleteSubscriber: (id: string) => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
          <Mail className="w-4 h-4" />
          <span>
            {lang === 'ar'
              ? `قائمة مشتركي البريد الإلكتروني VIP (${subscribers.length})`
              : `VIP Email Subscribers (${subscribers.length})`}
          </span>
        </div>
        <button
          type="button"
          disabled={subscribers.length === 0}
          onClick={() => exportSubscribersToCsv(subscribers)}
          className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-theme bg-theme-card">
        <table className="w-full text-xs text-start">
          <thead className="border-b border-theme bg-theme-elevated text-theme-gold">
            <tr>
              <th className="p-3 text-start">Email</th>
              <th className="p-3 text-start">{lang === 'ar' ? 'الاسم والمدينة' : 'Customer'}</th>
              <th className="p-3 text-start">{lang === 'ar' ? 'الطلب' : 'Order'}</th>
              <th className="p-3 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
              <th className="p-3 text-center">{lang === 'ar' ? 'حذف' : 'Del'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-theme-secondary">
            {subscribers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-theme-muted">
                  {lang === 'ar' ? 'لا يوجد مشتركون بعد.' : 'No subscribers yet.'}
                </td>
              </tr>
            ) : (
              subscribers.map((sub) => (
                <tr key={sub.id}>
                  <td className="p-3 font-mono font-bold text-theme-primary" dir="ltr">
                    {sub.email}
                  </td>
                  <td className="p-3">
                    {sub.name || '—'} {sub.city ? `· ${sub.city}` : ''}
                  </td>
                  <td className="p-3 font-mono text-theme-gold" dir="ltr">
                    {sub.orderCode ? `#${sub.orderCode}` : '—'}
                  </td>
                  <td className="p-3 font-mono text-[11px] text-theme-muted" dir="ltr">
                    {sub.createdAt}
                  </td>
                  <td className="p-3 text-center">
                    <button
                      type="button"
                      onClick={() => void onDeleteSubscriber(sub.id)}
                      className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. MARKETING PIXELS PANEL (OWNER ONLY)
 * ============================================================================ */
export function AdminMarketingPanel({
  lang,
  marketingPixels,
  onSaveMarketingPixels,
  onSendTestPixel,
}: {
  lang: Language;
  marketingPixels: MarketingPixelsConfig;
  onSaveMarketingPixels: (config: MarketingPixelsConfig) => Promise<boolean>;
  onSendTestPixel: () => { meta: boolean; tiktok: boolean; ga4: boolean };
}) {
  const [draft, setDraft] = useState(marketingPixels);
  const [errors, setErrors] = useState<
    Partial<Record<'metaPixelId' | 'tiktokPixelId' | 'ga4MeasurementId', string>>
  >({});
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<{
    meta: boolean;
    tiktok: boolean;
    ga4: boolean;
  } | null>(null);

  useEffect(() => {
    setDraft(marketingPixels);
  }, [marketingPixels]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateMarketingPixelsInput(draft);
    if (!validation.valid) {
      setErrors({
        metaPixelId: validation.errors.metaPixelId ? '10–20 digits' : undefined,
        tiktokPixelId: validation.errors.tiktokPixelId ? '10–32 A-Z0-9' : undefined,
        ga4MeasurementId: validation.errors.ga4MeasurementId ? 'G-XXXXXXXXXX' : undefined,
      });
      return;
    }
    setErrors({});
    setSaving(true);
    await onSaveMarketingPixels(sanitizeMarketingPixels(draft));
    setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-theme-strong bg-theme-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-extrabold text-theme-gold flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            <span>
              {lang === 'ar'
                ? 'ربط الإعلانات والتحليلات (Meta · TikTok · GA4)'
                : 'Ad Pixels & Analytics (Meta · TikTok · GA4)'}
            </span>
          </div>
          <p className="text-xs text-theme-muted">
            {lang === 'ar'
              ? 'يتتبع PageView و ViewContent و AddToCart و InitiateCheckout و Purchase تلقائياً بالدرهم المغربي MAD.'
              : 'Automatically tracks PageView, ViewContent, AddToCart, InitiateCheckout, and Purchase in MAD.'}
          </p>
        </div>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-theme-strong bg-theme-elevated text-xs font-bold cursor-pointer">
          <input
            type="checkbox"
            checked={draft.pixelsEnabled}
            onChange={(e) =>
              setDraft((p) => ({ ...p, pixelsEnabled: e.target.checked }))
            }
            className="accent-[#D4AF37] w-4 h-4"
          />
          <span>{draft.pixelsEnabled ? (lang === 'ar' ? 'مُفعّل' : 'Active') : (lang === 'ar' ? 'متوقف' : 'Paused')}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2">
          <label className="text-xs font-extrabold text-theme-primary block">
            Meta Pixel ID
          </label>
          <input
            type="text"
            dir="ltr"
            value={draft.metaPixelId}
            onChange={(e) => setDraft((p) => ({ ...p, metaPixelId: e.target.value }))}
            placeholder="123456789012345"
            className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input font-mono text-xs text-theme-primary"
          />
          {errors.metaPixelId && (
            <div className="text-[11px] text-rose-400">{errors.metaPixelId}</div>
          )}
        </div>
        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2">
          <label className="text-xs font-extrabold text-theme-primary block">
            TikTok Pixel ID
          </label>
          <input
            type="text"
            dir="ltr"
            value={draft.tiktokPixelId}
            onChange={(e) =>
              setDraft((p) => ({ ...p, tiktokPixelId: e.target.value.toUpperCase() }))
            }
            placeholder="C9ABCDEF1234567890"
            className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input font-mono text-xs uppercase text-theme-primary"
          />
          {errors.tiktokPixelId && (
            <div className="text-[11px] text-rose-400">{errors.tiktokPixelId}</div>
          )}
        </div>
        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2">
          <label className="text-xs font-extrabold text-theme-primary block">
            Google Analytics 4
          </label>
          <input
            type="text"
            dir="ltr"
            value={draft.ga4MeasurementId}
            onChange={(e) =>
              setDraft((p) => ({
                ...p,
                ga4MeasurementId: e.target.value.toUpperCase(),
              }))
            }
            placeholder="G-XXXXXXXXXX"
            className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input font-mono text-xs uppercase text-theme-primary"
          />
          {errors.ga4MeasurementId && (
            <div className="text-[11px] text-rose-400">{errors.ga4MeasurementId}</div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{lang === 'ar' ? 'حفظ إعدادات الإعلانات' : 'Save Pixel Settings'}</span>
        </button>
        <button
          type="button"
          onClick={() => setTestResult(onSendTestPixel())}
          className="px-4 py-2.5 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'إرسال حدث تجريبي' : 'Send Test Event'}</span>
        </button>
        {testResult && (
          <span className="text-xs text-theme-secondary">
            Meta {testResult.meta ? '✓' : '—'} · TikTok {testResult.tiktok ? '✓' : '—'} · GA4{' '}
            {testResult.ga4 ? '✓' : '—'}
          </span>
        )}
      </div>
    </form>
  );
}

/* ============================================================================
 * 5. LIVE WEBSITE IDENTITY, NAMES & CLOUD VISUAL ASSETS STUDIO (OWNER ONLY)
 * ============================================================================ */
export function AdminAssetsPanel({
  lang,
  theme,
  customAssets,
  blendLogos,
  brandConfig,
  uploadingSlot,
  onSaveBrandIdentity,
  onToggleBlendLogos,
  onUploadAsset,
  onApplyAssetUrl,
  onRemoveAsset,
  onResetAssets,
  onCopyAssetsCode,
  onExportAssetsBackup,
  onImportAssetsBackup,
}: {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  brandConfig: BrandLiveConfig;
  uploadingSlot: AssetSlotKey | null;
  onSaveBrandIdentity: (patch: Partial<BrandLiveConfig>) => Promise<boolean>;
  onToggleBlendLogos: (enabled: boolean) => void;
  onUploadAsset: (slotKey: AssetSlotKey, file: File) => void;
  onApplyAssetUrl: (slotKey: AssetSlotKey, url: string) => void;
  onRemoveAsset: (slotKey: AssetSlotKey) => void;
  onResetAssets: () => void;
  onCopyAssetsCode: () => void;
  onExportAssetsBackup: () => void;
  onImportAssetsBackup: (file: File) => void;
}) {
  const [urlInputs, setUrlInputs] = useState<Partial<Record<AssetSlotKey, string>>>({});
  const [brandNameTop, setBrandNameTop] = useState(brandConfig.brandNameTop);
  const [brandNameMain, setBrandNameMain] = useState(brandConfig.brandNameMain);
  const [brandNameAr, setBrandNameAr] = useState(brandConfig.brandNameAr);
  const [tagline, setTagline] = useState(brandConfig.tagline);
  const [heroHeadlineAr, setHeroHeadlineAr] = useState(brandConfig.heroHeadlineAr);
  const [heroHeadlineFr, setHeroHeadlineFr] = useState(brandConfig.heroHeadlineFr);
  const [heroSubheadlineAr, setHeroSubheadlineAr] = useState(brandConfig.heroSubheadlineAr);
  const [heroSubheadlineFr, setHeroSubheadlineFr] = useState(brandConfig.heroSubheadlineFr);
  const [announcementAr, setAnnouncementAr] = useState(brandConfig.announcementAr);
  const [announcementFr, setAnnouncementFr] = useState(brandConfig.announcementFr);
  const [whatsappNumber, setWhatsappNumber] = useState(brandConfig.whatsappNumber);
  const [whatsappDisplay, setWhatsappDisplay] = useState(brandConfig.whatsappDisplay);
  const [phoneDisplay, setPhoneDisplay] = useState(brandConfig.phoneDisplay);
  const [savingIdentity, setSavingIdentity] = useState(false);

  useEffect(() => {
    setBrandNameTop(brandConfig.brandNameTop);
    setBrandNameMain(brandConfig.brandNameMain);
    setBrandNameAr(brandConfig.brandNameAr);
    setTagline(brandConfig.tagline);
    setHeroHeadlineAr(brandConfig.heroHeadlineAr);
    setHeroHeadlineFr(brandConfig.heroHeadlineFr);
    setHeroSubheadlineAr(brandConfig.heroSubheadlineAr);
    setHeroSubheadlineFr(brandConfig.heroSubheadlineFr);
    setAnnouncementAr(brandConfig.announcementAr);
    setAnnouncementFr(brandConfig.announcementFr);
    setWhatsappNumber(brandConfig.whatsappNumber);
    setWhatsappDisplay(brandConfig.whatsappDisplay);
    setPhoneDisplay(brandConfig.phoneDisplay);
  }, [brandConfig]);

  const handleFileChange = (slotKey: AssetSlotKey, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadAsset(slotKey, file);
    e.target.value = '';
  };

  const handleSubmitIdentity = async (e: FormEvent) => {
    e.preventDefault();
    setSavingIdentity(true);
    try {
      await onSaveBrandIdentity({
        brandNameTop: brandNameTop.trim(),
        brandNameMain: brandNameMain.trim() || 'HARMANE',
        brandNameAr: brandNameAr.trim() || 'ميزون حرمن',
        tagline: tagline.trim(),
        heroHeadlineAr: heroHeadlineAr.trim(),
        heroHeadlineFr: heroHeadlineFr.trim(),
        heroSubheadlineAr: heroSubheadlineAr.trim(),
        heroSubheadlineFr: heroSubheadlineFr.trim(),
        announcementAr: announcementAr.trim(),
        announcementFr: announcementFr.trim(),
        whatsappNumber: whatsappNumber.replace(/[^0-9]/g, ''),
        whatsappDisplay: whatsappDisplay.trim(),
        phoneDisplay: phoneDisplay.trim(),
      });
    } finally {
      setSavingIdentity(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* LIVE SYNC STATUS HEADER + SEPARATE WEBSITE PREVIEW LINK */}
      <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/8 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-theme-primary flex items-center gap-2">
              <span>
                {lang === 'ar'
                  ? 'التحكم المباشر في الموقع (تزامن لحظي فوري)'
                  : 'Live Website Control (Real-Time Sync)'}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-extrabold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {lang === 'ar' ? 'مربوط بالموقع' : 'LIVE'}
              </span>
            </div>
            <p className="text-xs text-theme-secondary mt-0.5">
              {lang === 'ar'
                ? 'أي تعديل تحفظه هنا في الأسماء أو العناوين أو الصور واللوغو ينعكس مباشرةً على الموقع العام لجميع الزبناء وعلى كل الهواتف بدون أي خطوات إضافية.'
                : 'Every name, headline, logo, or photo you save here updates the live customer website across all devices immediately.'}
            </p>
          </div>
        </div>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-xl btn-gold text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>
            {lang === 'ar' ? 'معاينة الموقع في نافذة مستقلة' : 'Open Website in New Window'}
          </span>
        </a>
      </div>

      {/* SECTION 1: LIVE BRAND NAMES, HEADLINES, ANNOUNCEMENT & OFFICIAL NUMBERS */}
      <form
        onSubmit={handleSubmitIdentity}
        className="rounded-2xl border border-theme-strong bg-theme-card p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-theme">
          <div>
            <h3 className="text-sm font-extrabold text-theme-gold">
              {lang === 'ar'
                ? '1) أسماء المتجر، العنوان الرئيسي، الشريط العلوي وأرقام التواصل'
                : '1) Store Names, Hero Copy, Top Banner & Contact Numbers'}
            </h3>
            <p className="text-[11px] text-theme-muted mt-0.5">
              {lang === 'ar'
                ? 'عدّل أي نص ثم اضغط "حفظ ونشر على الموقع فوراً" — اترك حقول العناوين فارغة لاستخدام النصوص الفاخرة الافتراضية.'
                : 'Edit any field and click Publish Live — leave headline fields blank to keep the luxury defaults.'}
            </p>
          </div>
          <button
            type="submit"
            disabled={savingIdentity}
            className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {savingIdentity ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>
              {lang === 'ar' ? 'حفظ ونشر على الموقع فوراً' : 'Save & Publish Live'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'الاسم العلوي (لاتيني)' : 'Top Brand Word'}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={40}
              value={brandNameTop}
              onChange={(e) => setBrandNameTop(e.target.value)}
              placeholder="MAISON"
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary font-bold"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'الاسم الرئيسي للعلامة (لاتيني) *' : 'Main Brand Name *'}
            </label>
            <input
              type="text"
              dir="ltr"
              required
              maxLength={40}
              value={brandNameMain}
              onChange={(e) => setBrandNameMain(e.target.value)}
              placeholder="HARMANE"
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary font-bold"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'اسم المتجر بالعربية *' : 'Arabic Store Name *'}
            </label>
            <input
              type="text"
              required
              maxLength={60}
              value={brandNameAr}
              onChange={(e) => setBrandNameAr(e.target.value)}
              placeholder="ميزون حرمن"
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'الشعار القصير أسفل/أعلى العنوان (Tagline)' : 'Brand Tagline'}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={120}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="BORN IN MOROCCO · CRAFTED FOR THE WORLD"
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar'
                ? 'شريط الإعلان العلوي الذهبي (بالعربية — يظهر أولاً في أعلى الموقع)'
                : 'Pinned Top Announcement Banner (Arabic)'}
            </label>
            <input
              type="text"
              maxLength={220}
              value={announcementAr}
              onChange={(e) => setAnnouncementAr(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'مثال: ✦ عرض نهاية الأسبوع: توصيل مجاني على جميع الباقات...'
                  : 'Optional custom announcement...'
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'العنوان الرئيسي للواجهة (بالعربية)' : 'Hero Headline (AR)'}
            </label>
            <input
              type="text"
              maxLength={160}
              value={heroHeadlineAr}
              onChange={(e) => setHeroHeadlineAr(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'اتركه فارغاً للافتراضي أو اكتب عنواناً جديداً...'
                  : 'Leave empty for default...'
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'العنوان الرئيسي للواجهة (بالفرنسية)' : 'Hero Headline (FR)'}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={160}
              value={heroHeadlineFr}
              onChange={(e) => setHeroHeadlineFr(e.target.value)}
              placeholder="Laisser vide pour le titre par défaut..."
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'الوصف الفرعي أسفل العنوان (بالعربية)' : 'Hero Subtitle (AR)'}
            </label>
            <textarea
              rows={2}
              maxLength={280}
              value={heroSubheadlineAr}
              onChange={(e) => setHeroSubheadlineAr(e.target.value)}
              placeholder={
                lang === 'ar' ? 'وصف مختصر يظهر أسفل العنوان الرئيسي...' : 'Optional subtitle...'
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary resize-none"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'الوصف الفرعي أسفل العنوان (بالفرنسية)' : 'Hero Subtitle (FR)'}
            </label>
            <textarea
              rows={2}
              dir="ltr"
              maxLength={280}
              value={heroSubheadlineFr}
              onChange={(e) => setHeroSubheadlineFr(e.target.value)}
              placeholder="Description facultative..."
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary resize-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-theme">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'رقم الواتساب (أرقام دولية فقط)' : 'WhatsApp Digits (wa.me)'}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={20}
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="212750110111"
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'رقم الواتساب المعروض في الموقع' : 'WhatsApp Display Format'}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={28}
              value={whatsappDisplay}
              onChange={(e) => setWhatsappDisplay(e.target.value)}
              placeholder="+212 750 110 111"
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-theme-secondary">
              {lang === 'ar' ? 'رقم الهاتف المعروض في الموقع' : 'Phone Display Format'}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={28}
              value={phoneDisplay}
              onChange={(e) => setPhoneDisplay(e.target.value)}
              placeholder="+212 691 776 348"
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary font-mono"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-bold text-theme-secondary">
            {lang === 'ar' ? 'شريط الإعلان العلوي (بالفرنسية — اختياري)' : 'Pinned Banner (FR)'}
          </label>
          <input
            type="text"
            dir="ltr"
            maxLength={220}
            value={announcementFr}
            onChange={(e) => setAnnouncementFr(e.target.value)}
            placeholder="Offre spéciale..."
            className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
        </div>
      </form>

      {/* SECTION 2: CLOUD-SYNCED BRAND IMAGES, LOGOS, HERO & BOTTLES */}
      <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-xs font-extrabold text-theme-gold">
            {lang === 'ar'
              ? '2) صور الواجهة، الشعارات (اللوغو) وصور القنينات — رفع سحابي مباشر WebP'
              : '2) Hero Banners, Logos & Bottles — Direct Cloud WebP Sync'}
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={blendLogos}
              onChange={(e) => onToggleBlendLogos(e.target.checked)}
              className="accent-[#D4AF37] w-4 h-4"
            />
            <span>{translate(lang, 'blendLogosLabel')}</span>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopyAssetsCode}
            className="px-3 py-1.5 rounded-xl border border-theme bg-theme-elevated text-xs font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{translate(lang, 'copyCodeBtn')}</span>
          </button>
          <button
            type="button"
            onClick={onExportAssetsBackup}
            className="px-3 py-1.5 rounded-xl border border-theme bg-theme-elevated text-xs font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{translate(lang, 'exportBackupBtn')}</span>
          </button>
          <label className="px-3 py-1.5 rounded-xl border border-theme bg-theme-elevated text-xs font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center gap-1 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{translate(lang, 'importBackupBtn')}</span>
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportAssetsBackup(file);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={onResetAssets}
            className="px-3 py-1.5 rounded-xl border border-red-500/35 text-red-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{translate(lang, 'resetAssetsBtn')}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ASSET_SLOT_META.map((slot) => {
          const isUploading = uploadingSlot === slot.key;
          const isCloudSynced = Boolean(brandConfig.assets?.[slot.key]);
          return (
            <div
              key={slot.key}
              className="rounded-2xl border border-theme bg-theme-card p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="text-xs font-extrabold text-theme-primary truncate">
                    {slot.label[lang]}
                  </div>
                  {isCloudSynced && (
                    <span
                      title={lang === 'ar' ? 'منشور مباشرة على الموقع' : 'Published live'}
                      className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[9px] font-extrabold shrink-0"
                    >
                      LIVE
                    </span>
                  )}
                </div>
                {customAssets[slot.key] && (
                  <button
                    type="button"
                    onClick={() => onRemoveAsset(slot.key)}
                    className="text-[11px] text-red-400 font-bold cursor-pointer shrink-0"
                  >
                    {lang === 'ar' ? 'إرجاع' : 'Reset'}
                  </button>
                )}
              </div>
              <div className="h-28 rounded-xl border border-theme bg-theme-elevated flex items-center justify-center overflow-hidden p-2 relative">
                {isUploading && (
                  <div className="absolute inset-0 z-10 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center gap-1.5 text-theme-gold text-[11px] font-bold">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{lang === 'ar' ? 'جاري النشر للموقع...' : 'Publishing...'}</span>
                  </div>
                )}
                {slot.key === 'heroVideo' ? (
                  <div className="text-[11px] text-theme-muted font-mono text-center px-2" dir="ltr">
                    {customAssets.heroVideo || 'MP4 / WebM URL'}
                  </div>
                ) : (
                  <SmartAssetImage
                    slotKey={slot.key}
                    customAssets={customAssets}
                    alt={slot.label[lang]}
                    className="max-h-full max-w-full object-contain"
                    theme={theme}
                    fallbackType={
                      slot.key.startsWith('monogram')
                        ? 'monogram'
                        : slot.key.startsWith('bottleBlack')
                          ? 'bottleBlack'
                          : slot.key.startsWith('bottleBeige')
                            ? 'bottleBeige'
                            : slot.key.startsWith('hero')
                              ? 'hero'
                              : 'fullLogo'
                    }
                  />
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  dir="ltr"
                  value={urlInputs[slot.key] ?? customAssets[slot.key] ?? DEFAULT_BRAND_ASSETS[slot.key] ?? ''}
                  onChange={(e) =>
                    setUrlInputs((p) => ({ ...p, [slot.key]: e.target.value }))
                  }
                  placeholder="https://..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-[11px] text-theme-primary"
                />
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() =>
                    onApplyAssetUrl(
                      slot.key,
                      urlInputs[slot.key] ??
                        customAssets[slot.key] ??
                        DEFAULT_BRAND_ASSETS[slot.key] ??
                        ''
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg btn-gold text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  {lang === 'ar' ? 'نشر' : 'Publish'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                {slot.key !== 'heroVideo' ? (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-theme bg-theme-elevated text-[11px] font-bold text-theme-secondary hover:text-theme-gold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>{lang === 'ar' ? 'رفع ونشر فوري' : 'Upload Live'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploading}
                      className="hidden"
                      onChange={(e) => handleFileChange(slot.key, e)}
                    />
                  </label>
                ) : (
                  <span className="text-[10px] text-theme-muted">
                    {lang === 'ar' ? 'الصق رابط HTTPS للفيديو' : 'Paste HTTPS video URL'}
                  </span>
                )}
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) onApplyAssetUrl(slot.key, e.target.value);
                  }}
                  className="px-2 py-1 rounded-lg border border-theme bg-theme-input text-[10px] text-theme-secondary max-w-[140px]"
                >
                  <option value="">{lang === 'ar' ? 'مكتبة الصور...' : 'Library...'}</option>
                  {USER_IMGBB_LIBRARY.map((lib) => (
                    <option key={lib.id} value={lib.url}>
                      {lib.shortName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
