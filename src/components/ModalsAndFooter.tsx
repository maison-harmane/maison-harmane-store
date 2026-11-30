import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  EyeOff,
  Globe,
  Instagram,
  Lock,
  LogOut,
  Mail,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ASSET_SLOT_META,
  DEFAULT_BRAND_ASSETS,
  MOROCCAN_CITIES,
  PERFUMES,
  STORE_CONFIG,
  USER_IMGBB_LIBRARY,
} from '../data/products';
import { POLICIES, translate } from '../data/translations';
import type {
  AdminTab,
  AssetSlotKey,
  CouponDiscountType,
  CouponRecord,
  CustomAssetsMap,
  CustomerReviewRecord,
  EmailSubscriberRecord,
  Language,
  MarketingPixelsConfig,
  OrderRecord,
  OrderStatus,
  PolicyKey,
  Theme,
} from '../types/store';
import {
  sanitizeMarketingPixels,
  validateMarketingPixelsInput,
} from '../utils/adPixels';
import {
  exportOrdersToCsv,
  exportSubscribersToCsv,
  formatMoroccanPhoneForWhatsApp,
} from '../utils/assetDb';
import { SmartAssetImage } from './BrandVisuals';
import { OrderInvoiceModal } from './OrderInvoiceModal';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ModalsAndFooterProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  orders: OrderRecord[];
  ordersLoading: boolean;
  coupons: CouponRecord[];
  reviews: CustomerReviewRecord[];
  subscribers: EmailSubscriberRecord[];
  shippingFee: number;
  marketingPixels: MarketingPixelsConfig;
  hideFloatingWa?: boolean;
  liftFloatingWa?: boolean;
  isOwnerAuthenticated: boolean;
  authUserEmail: string | null;
  activePolicy: PolicyKey | null;
  adminModalTab: AdminTab | null;
  onOwnerGoogleSignIn: () => Promise<'ok' | 'unauthorized' | 'error'>;
  onOwnerSignOut: () => Promise<void>;
  onClosePolicy: () => void;
  onOpenPolicy: (key: PolicyKey) => void;
  onOpenAdmin: (tab: AdminTab) => void;
  onSwitchAdminTab: (tab: AdminTab) => void;
  onCloseAdmin: () => void;
  onToggleBlendLogos: (enabled: boolean) => void;
  onUploadAsset: (slotKey: AssetSlotKey, file: File) => void;
  onApplyAssetUrl: (slotKey: AssetSlotKey, url: string) => void;
  onRemoveAsset: (slotKey: AssetSlotKey) => void;
  onResetAssets: () => void;
  onCopyAssetsCode: () => void;
  onExportAssetsBackup: () => void;
  onImportAssetsBackup: (file: File) => void;
  onSaveShippingFee: (fee: number) => Promise<void>;
  onSaveMarketingPixels: (config: MarketingPixelsConfig) => Promise<boolean>;
  onSendTestPixel: () => { meta: boolean; tiktok: boolean; ga4: boolean };
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onClearOrders: () => Promise<void>;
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
  onToggleReviewApproval: (reviewId: string, approved: boolean) => Promise<void>;
  onDeleteReview: (reviewId: string) => Promise<void>;
  onAdminPublishReview: (data: {
    authorName: string;
    city: string;
    perfumeName: string;
    rating: number;
    comment: string;
  }) => Promise<boolean>;
  onDeleteSubscriber: (subscriberId: string) => Promise<void>;
}

export function ModalsAndFooter({
  lang,
  theme,
  customAssets,
  blendLogos,
  orders,
  ordersLoading,
  coupons,
  reviews,
  subscribers,
  shippingFee,
  marketingPixels,
  hideFloatingWa = false,
  liftFloatingWa = false,
  isOwnerAuthenticated,
  authUserEmail,
  activePolicy,
  adminModalTab,
  onOwnerGoogleSignIn,
  onOwnerSignOut,
  onClosePolicy,
  onOpenPolicy,
  onOpenAdmin,
  onSwitchAdminTab,
  onCloseAdmin,
  onToggleBlendLogos,
  onUploadAsset,
  onApplyAssetUrl,
  onRemoveAsset,
  onResetAssets,
  onCopyAssetsCode,
  onExportAssetsBackup,
  onImportAssetsBackup,
  onSaveShippingFee,
  onSaveMarketingPixels,
  onSendTestPixel,
  onUpdateOrderStatus,
  onDeleteOrder,
  onClearOrders,
  onSaveCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  onToggleReviewApproval,
  onDeleteReview,
  onAdminPublishReview,
  onDeleteSubscriber,
}: ModalsAndFooterProps) {
  const [urlInputs, setUrlInputs] = useState<Partial<Record<AssetSlotKey, string>>>({});
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<'unauthorized' | 'error' | null>(null);
  const [shippingDraft, setShippingDraft] = useState<number>(shippingFee);
  const [savingShipping, setSavingShipping] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Printable Invoice Modal State
  const [printingOrder, setPrintingOrder] = useState<OrderRecord | null>(null);

  // Marketing Pixels Admin State
  const [pixelDraft, setPixelDraft] = useState<MarketingPixelsConfig>(marketingPixels);
  const [pixelErrors, setPixelErrors] = useState<
    Partial<Record<'metaPixelId' | 'tiktokPixelId' | 'ga4MeasurementId', string>>
  >({});
  const [savingPixels, setSavingPixels] = useState(false);
  const [testPixelResult, setTestPixelResult] = useState<{
    meta: boolean;
    tiktok: boolean;
    ga4: boolean;
  } | null>(null);

  // Admin Orders Status Filter
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');

  // Admin Coupon Creation State
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<CouponDiscountType>('percent');
  const [newCouponValue, setNewCouponValue] = useState<number>(10);
  const [newCouponMin, setNewCouponMin] = useState<number>(0);
  const [newCouponLabel, setNewCouponLabel] = useState('');
  const [savingCoupon, setSavingCoupon] = useState(false);

  // Admin Direct Review Publish State (for real Instagram/WhatsApp highlights)
  const [adminRevName, setAdminRevName] = useState('');
  const [adminRevCity, setAdminRevCity] = useState('');
  const [adminRevPerfume, setAdminRevPerfume] = useState('Pack 4 Parfums (Maison Harmane)');
  const [adminRevRating, setAdminRevRating] = useState(5);
  const [adminRevComment, setAdminRevComment] = useState('');
  const [publishingAdminRev, setPublishingAdminRev] = useState(false);

  useEffect(() => {
    setShippingDraft(shippingFee);
  }, [shippingFee]);

  useEffect(() => {
    setPixelDraft(marketingPixels);
  }, [marketingPixels]);

  const handleSavePixelsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateMarketingPixelsInput(pixelDraft);
    if (!validation.valid) {
      const nextErrors: Partial<
        Record<'metaPixelId' | 'tiktokPixelId' | 'ga4MeasurementId', string>
      > = {};
      if (validation.errors.metaPixelId) {
        nextErrors.metaPixelId =
          lang === 'ar'
            ? 'أدخل معرّف Meta Pixel صحيح (10 إلى 20 رقماً فقط).'
            : lang === 'fr'
              ? 'ID Meta Pixel invalide (10 à 20 chiffres).'
              : 'Invalid Meta Pixel ID (10–20 digits only).';
      }
      if (validation.errors.tiktokPixelId) {
        nextErrors.tiktokPixelId =
          lang === 'ar'
            ? 'أدخل معرّف TikTok Pixel صحيح (10 إلى 32 حرفاً كبيراً أو رقماً).'
            : lang === 'fr'
              ? 'ID TikTok Pixel invalide (10 à 32 caractères alphanumériques).'
              : 'Invalid TikTok Pixel ID (10–32 uppercase alphanumeric characters).';
      }
      if (validation.errors.ga4MeasurementId) {
        nextErrors.ga4MeasurementId =
          lang === 'ar'
            ? 'أدخل معرّف GA4 صحيح يبدأ بـ G- (مثال: G-XXXXXXXXXX).'
            : lang === 'fr'
              ? 'ID GA4 invalide (doit commencer par G-).'
              : 'Invalid GA4 Measurement ID (must start with G-).';
      }
      setPixelErrors(nextErrors);
      return;
    }
    const sanitized = sanitizeMarketingPixels(pixelDraft);
    setPixelErrors({});
    setSavingPixels(true);
    const saved = await onSaveMarketingPixels(sanitized);
    setSavingPixels(false);
    if (saved) {
      setPixelDraft(sanitized);
    }
  };

  const handleSendTestPixelClick = () => {
    const res = onSendTestPixel();
    setTestPixelResult(res);
  };

  const handleRequestAdmin = (tab: AdminTab) => {
    if (isOwnerAuthenticated) {
      onOpenAdmin(tab);
      return;
    }
    setAuthError(null);
    setAuthModalOpen(true);
  };

  const handleCreateCouponSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newCouponCode.trim();
    if (cleaned.length < 2) return;
    setSavingCoupon(true);
    await onSaveCoupon({
      code: cleaned,
      discountType: newCouponType,
      value: newCouponValue,
      minSubtotal: newCouponMin,
      active: true,
      label: newCouponLabel.trim() || undefined,
    });
    setSavingCoupon(false);
    setNewCouponCode('');
    setNewCouponLabel('');
  };

  const buildOrderWaConfirmUrl = (order: OrderRecord): string => {
    const waPhone = formatMoroccanPhoneForWhatsApp(order.customer.phone);
    const itemsSummary = order.items
      .map((i) => `${i.name} (${i.size} × ${i.qty})`)
      .join(' + ');
    const text = `السلام عليكم ${order.customer.name}،\nمعك فريق *ميزون حرمن (Maison Harmane)*.\n\nنؤكد استلام طلبك رقم *#${order.id}*:\n• المنتجات: ${itemsSummary}\n• الإجمالي عند الاستلام: *${order.total} MAD*\n• المدينة والعنوان: ${order.customer.city} — ${order.customer.address}\n\nهل المعلومات صحيحة لتأكيد الشحن الآن؟`;
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
  };

  // Revenue & KPI Analytics
  const pendingOrdersCount = orders.filter((o) => o.status !== 'تم التسليم').length;
  const deliveredOrdersCount = orders.filter((o) => o.status === 'تم التسليم').length;
  const totalRevenueMad = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const pendingReviewsCount = reviews.filter((r) => !r.approved).length;
  const filteredOrders =
    orderStatusFilter === 'all'
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  const handleGoogleSignInClick = async () => {
    setSigningIn(true);
    setAuthError(null);
    const result = await onOwnerGoogleSignIn();
    setSigningIn(false);
    if (result === 'ok') {
      setAuthModalOpen(false);
      onOpenAdmin('orders');
    } else if (result === 'unauthorized') {
      setAuthError('unauthorized');
    } else {
      setAuthError('error');
    }
  };

  const handleSaveShippingClick = async () => {
    setSavingShipping(true);
    await onSaveShippingFee(shippingDraft);
    setSavingShipping(false);
  };

  const handleFileChange = (
    slotKey: AssetSlotKey,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) onUploadAsset(slotKey, file);
    e.target.value = '';
  };

  const handleBackupImportChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportAssetsBackup(file);
    e.target.value = '';
  };

  return (
    <>
      {/* FOOTER */}
      <footer
        id="contactFooter"
        className="border-t border-theme bg-theme-elevated pt-12 pb-24 lg:pb-8"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-theme">
            {/* Brand Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-12 flex items-center justify-center shrink-0">
                  <SmartAssetImage
                    slotKey={theme === 'dark' ? 'monogramDark' : 'monogramLight'}
                    customAssets={customAssets}
                    alt="Maison Harmane Monogram"
                    className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(212,175,55,0.26)]"
                    isLogo
                    blendLogos={blendLogos}
                    fallbackType="monogram"
                    theme={theme}
                  />
                </div>
                <div>
                  <div className="font-serif-luxury text-lg font-bold text-theme-gold tracking-wider">
                    MAISON HARMANE
                  </div>
                  <div className="text-[11px] text-theme-muted">
                    Born in Morocco · Crafted for the World
                  </div>
                </div>
              </div>
              <p className="text-xs text-theme-secondary leading-relaxed">
                {translate(lang, 'footerAbout')}
              </p>
              {/* Social Media Links */}
              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-bold text-theme-muted uppercase tracking-wider">
                  {translate(lang, 'followUsTitle')}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="https://www.instagram.com/maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram Maison Harmane"
                    title="Instagram"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                  <a
                    href="https://www.tiktok.com/@maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok Maison Harmane"
                    title="TikTok"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.facebook.com/maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook Maison Harmane"
                    title="Facebook"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
                    </svg>
                  </a>
                  <a
                    href="https://x.com/maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X (Twitter) Maison Harmane"
                    title="X"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.snapchat.com/add/maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Snapchat Maison Harmane"
                    title="Snapchat"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12.206 2.17c2.448.032 4.696 1.484 5.388 4.027.184.677.223 1.454.172 2.426l-.022.404c.192-.054.415-.097.658-.097.49 0 .938.202 1.158.596.22.393.153.946-.328 1.29-.356.256-.808.438-1.174.59-.154.063-.294.12-.39.17-.08.04-.114.084-.108.163.047.588.625 2.094 2.273 2.944.365.188.78.327 1.168.427.32.083.524.33.5.647-.026.356-.34.62-.918.773-.444.118-.872.2-1.224.287-.164.04-.266.153-.332.42-.073.297-.15.612-.413.79-.244.165-.56.178-.984.132-.482-.052-1.087-.065-1.747.17-.685.244-1.278.698-1.883 1.072-.683.421-1.39.79-2.297.79-.908 0-1.615-.369-2.298-.79-.605-.374-1.198-.828-1.883-1.072-.66-.235-1.265-.222-1.747-.17-.424.046-.74.033-.984-.132-.263-.178-.34-.493-.413-.79-.066-.267-.168-.38-.332-.42-.352-.087-.78-.169-1.224-.287-.578-.153-.892-.417-.918-.773-.024-.317.18-.564.5-.647.388-.1.803-.239 1.168-.427 1.648-.85 2.226-2.356 2.273-2.944.006-.079-.028-.123-.108-.163-.096-.05-.236-.107-.39-.17-.366-.152-.818-.334-1.174-.59-.481-.344-.548-.897-.328-1.29.22-.394.668-.596 1.158-.596.243 0 .466.043.658.097l-.022-.404c-.051-.972-.012-1.75.172-2.426.692-2.543 2.94-3.995 5.388-4.027h.21Z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.threads.net/@maisonharmane"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Threads Maison Harmane"
                    title="Threads"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
                    </svg>
                  </a>
                  <a
                    href={`https://wa.me/${STORE_CONFIG.whatsappPrimary}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp Maison Harmane"
                    title="WhatsApp"
                    className="w-9 h-9 rounded-xl border border-theme bg-theme-card hover:border-[#1EA952] text-theme-secondary hover:text-[#1EA952] flex items-center justify-center transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Official Contact */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-theme-gold tracking-wide">
                {translate(lang, 'footerContactTitle')}
              </h3>
              <ul className="space-y-2.5 text-xs text-theme-secondary">
                <li className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <a
                    href={STORE_CONFIG.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-theme-gold transition-colors"
                    dir="ltr"
                  >
                    {STORE_CONFIG.websiteDisplay}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <a
                    href={`mailto:${STORE_CONFIG.email}`}
                    className="hover:text-theme-gold transition-colors"
                    dir="ltr"
                  >
                    {STORE_CONFIG.email}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <WhatsAppIcon className="w-3.5 h-3.5 text-[#1EA952] shrink-0" />
                  <span className="text-theme-muted shrink-0">
                    {lang === 'ar' ? 'واتساب:' : 'WhatsApp:'}
                  </span>
                  <a
                    href={`https://wa.me/${STORE_CONFIG.whatsappPrimary}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#1EA952] font-semibold transition-colors tabular-nums"
                    dir="ltr"
                  >
                    {STORE_CONFIG.whatsappPrimaryDisplay}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <span className="text-theme-muted shrink-0">
                    {lang === 'ar' ? 'الهاتف:' : lang === 'fr' ? 'Tél :' : 'Phone:'}
                  </span>
                  <a
                    href={`tel:${STORE_CONFIG.phonePrimary}`}
                    className="hover:text-theme-gold font-semibold transition-colors tabular-nums"
                    dir="ltr"
                  >
                    {STORE_CONFIG.phonePrimaryDisplay}
                  </a>
                </li>
              </ul>
            </div>

            {/* Policies Part 1 */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-theme-gold tracking-wide">
                {translate(lang, 'footerPoliciesTitle1')}
              </h3>
              <ul className="space-y-2 text-xs text-theme-secondary">
                {(
                  [
                    ['privacy', 'policyPrivacy'],
                    ['security', 'policySecurity'],
                    ['purchasing', 'policyPurchasing'],
                    ['payment', 'policyPayment'],
                  ] as Array<[PolicyKey, string]>
                ).map(([key, labelKey]) => (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => onOpenPolicy(key)}
                      className="hover:text-theme-gold transition-colors cursor-pointer"
                    >
                      {translate(lang, labelKey)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Policies Part 2 */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-theme-gold tracking-wide">
                {translate(lang, 'footerPoliciesTitle2')}
              </h3>
              <ul className="space-y-2 text-xs text-theme-secondary">
                {(
                  [
                    ['shipping', 'policyShipping'],
                    ['returns', 'policyReturns'],
                    ['terms', 'policyTerms'],
                  ] as Array<[PolicyKey, string]>
                ).map(([key, labelKey]) => (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => onOpenPolicy(key)}
                      className="hover:text-theme-gold transition-colors cursor-pointer"
                    >
                      {translate(lang, labelKey)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-6 pb-10 sm:pb-12 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-theme-muted">
            <div>
              © {new Date().getFullYear()} Maison Harmane / ميزون حرمن —{' '}
              {translate(lang, 'rightsReserved')}.
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-[11px]" dir="ltr">
                {STORE_CONFIG.ordersEmail}
              </span>
              <button
                type="button"
                onClick={() => handleRequestAdmin('orders')}
                className="inline-flex items-center gap-1 text-[11px] text-theme-muted hover:text-theme-gold transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>{translate(lang, 'ownerAccessBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* OWNER GOOGLE AUTH ACCESS MODAL */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-theme-strong bg-theme-elevated p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-theme-gold font-bold">
                <ShieldCheck className="w-5 h-5" />
                <span>{translate(lang, 'adminLockTitle')}</span>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-theme-secondary leading-relaxed">
              {translate(lang, 'adminLockDesc')}
            </p>

            {authError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400 leading-relaxed space-y-1">
                <p className="font-semibold">
                  {authError === 'unauthorized'
                    ? translate(lang, 'adminUnauthorizedError')
                    : translate(lang, 'adminAuthFailed')}
                </p>
                {authError === 'unauthorized' && authUserEmail && (
                  <p className="font-mono text-[11px] opacity-80" dir="ltr">
                    {authUserEmail}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignInClick}
                className="w-full btn-gold py-3 px-4 rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.47-1.69 4.3-5.27 4.3-3.17 0-5.76-2.63-5.76-5.88s2.59-5.88 5.76-5.88c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.1 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.15-1.93Z"
                  />
                </svg>
                <span>
                  {signingIn
                    ? translate(lang, 'adminSigningIn')
                    : translate(lang, 'adminGoogleBtn')}
                </span>
              </button>

              {authUserEmail && !isOwnerAuthenticated && (
                <button
                  type="button"
                  onClick={onOwnerSignOut}
                  className="w-full py-2.5 rounded-xl border border-theme text-theme-secondary hover:text-theme-primary text-xs font-bold cursor-pointer"
                >
                  {translate(lang, 'adminSignOutBtn')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FLOATING WHATSAPP BUTTON (compact circular on mobile so it never obscures text, pill on sm+) */}
      <a
        href={`https://wa.me/${STORE_CONFIG.whatsappPrimary}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Maison Harmane"
        className={`fixed ${
          liftFloatingWa ? 'bottom-[170px] lg:bottom-5' : 'bottom-[70px] lg:bottom-5'
        } end-3 sm:end-5 z-30 flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full bg-[#1EA952] hover:bg-[#199347] text-white shadow-xl transition-all hover:scale-105 ${
          hideFloatingWa ? 'max-lg:hidden' : ''
        }`}
      >
        <WhatsAppIcon className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline text-xs sm:text-sm font-bold">
          {translate(lang, 'floatingWa')}
        </span>
      </a>

      {/* POLICY MODAL */}
      {activePolicy && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClosePolicy}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-theme">
              <h3 className="text-lg font-bold text-theme-gold">
                {POLICIES[activePolicy].title[lang]}
              </h3>
              <button
                type="button"
                onClick={onClosePolicy}
                aria-label="Close policy"
                className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto text-sm text-theme-secondary leading-relaxed space-y-3">
              {POLICIES[activePolicy].paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN & VISUAL ASSET STUDIO MODAL (Verified Owner Only) */}
      {adminModalTab && isOwnerAuthenticated && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={onCloseAdmin}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-theme">
              <div className="space-y-0.5">
                <h3 className="text-base sm:text-lg font-bold text-theme-primary">
                  {translate(lang, 'adminModalTitle')}
                </h3>
                {authUserEmail && (
                  <div className="flex items-center gap-2 text-[11px] text-theme-muted">
                    <span className="inline-flex items-center gap-1 text-emerald-500 font-bold">
                      <Cloud className="w-3 h-3" />
                      {translate(lang, 'adminCloudSyncBadge')}
                    </span>
                    <span>·</span>
                    <span className="font-mono" dir="ltr">
                      {authUserEmail}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchAdminTab('orders')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    adminModalTab === 'orders'
                      ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                      : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  {translate(lang, 'tabOrders')} ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchAdminTab('coupons')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    adminModalTab === 'coupons'
                      ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                      : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  {translate(lang, 'tabCoupons')} ({coupons.length})
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchAdminTab('reviews')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    adminModalTab === 'reviews'
                      ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                      : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  <span>
                    {translate(lang, 'tabReviews')} ({reviews.length})
                  </span>
                  {pendingReviewsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-[#050505] text-[10px] font-extrabold tabular-nums leading-none">
                      {pendingReviewsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchAdminTab('subscribers')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    adminModalTab === 'subscribers'
                      ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                      : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'المشتركون (Gmail)'
                      : lang === 'fr'
                        ? 'Abonnés Gmail'
                        : 'Gmail List'}{' '}
                    ({subscribers.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchAdminTab('marketing')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    adminModalTab === 'marketing'
                      ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                      : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'الإعلانات والبيكسل'
                      : lang === 'fr'
                        ? 'Pixels & Pub'
                        : 'Pixels & Ads'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchAdminTab('assets')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    adminModalTab === 'assets'
                      ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                      : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  {translate(lang, 'tabAssets')}
                </button>
                <button
                  type="button"
                  onClick={onOwnerSignOut}
                  title={translate(lang, 'adminSignOutBtn')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-theme bg-theme-card text-theme-secondary hover:text-red-400 hover:border-red-500/40 text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {translate(lang, 'adminSignOutBtn')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onCloseAdmin}
                  aria-label="Close admin modal"
                  className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {adminModalTab === 'assets' ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-theme-gold">
                      {translate(lang, 'assetStudioHeading')}
                    </div>
                    <p className="text-xs text-theme-muted leading-relaxed">
                      {translate(lang, 'assetStudioDesc')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-theme bg-theme-elevated text-xs text-theme-primary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={blendLogos}
                        onChange={(e) => onToggleBlendLogos(e.target.checked)}
                        className="accent-[#D4AF37] w-4 h-4"
                      />
                      <span>{translate(lang, 'blendModeLabel')}</span>
                    </label>
                    <button
                      type="button"
                      onClick={onCopyAssetsCode}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-theme-strong bg-theme-elevated text-theme-gold hover:bg-theme-badge text-xs font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{translate(lang, 'copyAssetsCodeBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExportAssetsBackup}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{translate(lang, 'exportImagesBackupBtn')}</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer px-3 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 text-xs font-bold transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{translate(lang, 'importImagesBackupBtn')}</span>
                      <input
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={handleBackupImportChange}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={onResetAssets}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{translate(lang, 'resetAssetsBtn')}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {ASSET_SLOT_META.map((slot) => {
                    const hasCustom = Boolean(customAssets[slot.key]);
                    const previewSrc =
                      customAssets[slot.key] || DEFAULT_BRAND_ASSETS[slot.key];
                    const urlVal =
                      urlInputs[slot.key] ??
                      (customAssets[slot.key] &&
                      /^https?:\/\//i.test(customAssets[slot.key] || '')
                        ? customAssets[slot.key]
                        : '');

                    return (
                      <div
                        key={slot.key}
                        className={`rounded-2xl border p-3.5 space-y-2.5 bg-theme-card ${
                          hasCustom ? 'border-[#D4AF37]' : 'border-theme'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-20 h-20 rounded-xl border border-theme overflow-hidden shrink-0 flex items-center justify-center ${
                              slot.theme === 'dark' ? 'bg-[#080808]' : 'bg-[#F7F1E8]'
                            }`}
                          >
                            {slot.key === 'heroVideo' ? (
                              previewSrc ? (
                                <video
                                  src={previewSrc}
                                  autoPlay
                                  loop
                                  muted
                                  playsInline
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-[10px] font-mono text-theme-gold font-bold">
                                  MP4
                                </span>
                              )
                            ) : previewSrc ? (
                              <img
                                src={previewSrc}
                                alt={slot.key}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-[10px] font-mono text-theme-muted">
                                {slot.theme.toUpperCase()}
                              </span>
                            )}
                          </div>

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs font-bold text-theme-primary truncate">
                                {slot.label[lang]}
                              </div>
                              <span className="text-[10px] font-mono text-theme-muted uppercase shrink-0">
                                {slot.key === 'heroVideo' ? 'VIDEO' : slot.theme}
                              </span>
                            </div>
                            <div
                              className="font-mono text-[11px] text-theme-gold truncate"
                              dir="ltr"
                            >
                              {slot.defaultPathLabel}
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span
                                className={`text-[11px] font-semibold ${
                                  hasCustom ? 'text-emerald-500' : 'text-theme-muted'
                                }`}
                              >
                                {hasCustom
                                  ? translate(lang, 'assetLoadedBadge')
                                  : translate(lang, 'assetFallbackBadge')}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {hasCustom && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveAsset(slot.key)}
                                    aria-label="Remove custom asset"
                                    className="p-1.5 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {slot.key !== 'heroVideo' && (
                                  <label className="cursor-pointer px-3 py-1.5 rounded-lg border border-theme-strong bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-bold transition-colors">
                                    <span>{translate(lang, 'uploadAssetBtn')}</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => handleFileChange(slot.key, e)}
                                    />
                                  </label>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 1-Click Quick-Assign From User's 9 ImgBB Photos (Image slots only) */}
                        {slot.key !== 'heroVideo' && (
                          <div className="pt-2 border-t border-theme space-y-1.5">
                            <div className="text-[10px] font-semibold text-theme-muted">
                              {lang === 'ar'
                                ? 'تبديل سريع من صورك المرقّمة (1 إلى 9):'
                                : lang === 'fr'
                                  ? 'Sélection rapide (images 1 à 9) :'
                                  : 'Quick-swap (images 1–9):'}
                            </div>
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                              {USER_IMGBB_LIBRARY.map((libItem, idx) => {
                                const isActiveImg = previewSrc === libItem.url;
                                return (
                                  <button
                                    key={libItem.id}
                                    type="button"
                                    title={`#${idx + 1}: ${libItem.shortName}`}
                                    onClick={() => onApplyAssetUrl(slot.key, libItem.url)}
                                    className={`relative w-11 h-11 rounded-lg overflow-hidden border shrink-0 transition-all cursor-pointer ${
                                      isActiveImg
                                        ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/70'
                                        : 'border-theme opacity-80 hover:opacity-100 hover:border-theme-strong'
                                    }`}
                                  >
                                    <img
                                      src={libItem.url}
                                      alt={libItem.shortName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                    <span className="absolute top-0.5 start-0.5 px-1 rounded bg-black/80 text-[#D4AF37] text-[9px] font-extrabold leading-tight tabular-nums">
                                      {idx + 1}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 pt-2 border-t border-theme">
                          <input
                            type="url"
                            dir="ltr"
                            value={urlVal || ''}
                            onChange={(e) =>
                              setUrlInputs((prev) => ({
                                ...prev,
                                [slot.key]: e.target.value,
                              }))
                            }
                            placeholder={translate(lang, 'pasteUrlPlaceholder')}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-theme-primary text-[11px] focus:outline-none focus:border-[#D4AF37]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onApplyAssetUrl(slot.key, urlInputs[slot.key] || '')
                            }
                            className="px-3 py-1.5 rounded-lg bg-theme-elevated border border-theme-strong text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            {translate(lang, 'applyUrlBtn')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : adminModalTab === 'coupons' ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                <form
                  onSubmit={handleCreateCouponSubmit}
                  className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-theme-gold">
                    <Tag className="w-4 h-4 shrink-0" />
                    <span>{translate(lang, 'couponCreateTitle')}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-theme-secondary">
                        {translate(lang, 'couponCodeLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={32}
                        dir="ltr"
                        placeholder="VIP10"
                        value={newCouponCode}
                        onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-mono font-bold uppercase focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-theme-secondary">
                        {translate(lang, 'couponTypeLabel')}
                      </label>
                      <select
                        value={newCouponType}
                        onChange={(e) =>
                          setNewCouponType(e.target.value as CouponDiscountType)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                      >
                        <option value="percent">
                          {translate(lang, 'couponTypePercent')}
                        </option>
                        <option value="fixed">
                          {translate(lang, 'couponTypeFixed')}
                        </option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-theme-secondary">
                        {translate(lang, 'couponValueLabel')}
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={newCouponType === 'percent' ? 80 : 500}
                        value={newCouponValue}
                        onChange={(e) =>
                          setNewCouponValue(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-bold tabular-nums focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-theme-secondary">
                        {translate(lang, 'couponMinLabel')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={5000}
                        value={newCouponMin}
                        onChange={(e) =>
                          setNewCouponMin(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-bold tabular-nums focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-theme-secondary">
                        {translate(lang, 'couponLabelField')}
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={newCouponLabel}
                        onChange={(e) => setNewCouponLabel(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingCoupon || newCouponCode.trim().length < 2}
                      className="btn-gold px-5 py-2.5 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{translate(lang, 'couponSaveBtn')}</span>
                    </button>
                  </div>
                </form>

                {coupons.length === 0 ? (
                  <div className="rounded-2xl border border-theme bg-theme-card p-8 text-center text-xs text-theme-muted">
                    {translate(lang, 'noCouponsYet')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {coupons.map((c) => (
                      <div
                        key={c.code}
                        className={`rounded-2xl border p-4 bg-theme-card flex items-center justify-between gap-3 ${
                          c.active ? 'border-[#D4AF37]/50' : 'border-theme opacity-75'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="font-mono font-extrabold text-sm text-theme-gold"
                              dir="ltr"
                            >
                              {c.code}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                c.active
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : 'bg-theme-elevated text-theme-muted'
                              }`}
                            >
                              {c.active
                                ? translate(lang, 'couponActiveBadge')
                                : translate(lang, 'couponPausedBadge')}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-theme-primary tabular-nums">
                            {c.discountType === 'percent'
                              ? `-${c.value}%`
                              : `-${c.value} MAD`}
                            {c.minSubtotal > 0 && (
                              <span className="text-theme-muted font-normal ms-2">
                                (min {c.minSubtotal} MAD)
                              </span>
                            )}
                          </div>
                          {c.label && (
                            <div className="text-[11px] text-theme-secondary truncate">
                              {c.label}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void onToggleCoupon(c.code, !c.active)}
                            className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                              c.active
                                ? 'border-amber-500/40 text-amber-500 hover:bg-amber-500/10'
                                : 'border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10'
                            }`}
                          >
                            {c.active
                              ? translate(lang, 'couponPausedBadge')
                              : translate(lang, 'couponActiveBadge')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteCoupon(c.code)}
                            aria-label="Delete coupon"
                            className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : adminModalTab === 'reviews' ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Direct Owner Publish Form for Real Instagram/WhatsApp Customer Reviews */}
                <form
                  onSubmit={async (e: FormEvent) => {
                    e.preventDefault();
                    if (
                      adminRevName.trim().length < 2 ||
                      adminRevCity.trim().length < 2 ||
                      adminRevComment.trim().length < 5
                    ) {
                      return;
                    }
                    setPublishingAdminRev(true);
                    const ok = await onAdminPublishReview({
                      authorName: adminRevName.trim(),
                      city: adminRevCity.trim(),
                      perfumeName: adminRevPerfume,
                      rating: adminRevRating,
                      comment: adminRevComment.trim(),
                    });
                    setPublishingAdminRev(false);
                    if (ok) {
                      setAdminRevName('');
                      setAdminRevCity('');
                      setAdminRevComment('');
                      setAdminRevRating(5);
                    }
                  }}
                  className="rounded-2xl border border-theme-strong bg-theme-card p-4 space-y-3"
                >
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-bold text-theme-gold">
                      {lang === 'ar'
                        ? 'نشر رأي زبون حقيقي مباشرة في الموقع'
                        : lang === 'fr'
                          ? 'Publier directement un avis client réel'
                          : 'Publish Real Customer Review Directly'}
                    </h4>
                    <p className="text-[11px] text-theme-muted">
                      {lang === 'ar'
                        ? 'أدخل الرأي الحقيقي بموافقة الزبون ليظهر فوراً بهوية ميزون حرمن داخل صفحة المتجر.'
                        : lang === 'fr'
                          ? 'Ajoutez un vrai témoignage client (avec son accord) pour l’afficher instantanément sur le site.'
                          : 'Add a real consented client review to publish it immediately on the storefront.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={adminRevName}
                      onChange={(e) => setAdminRevName(e.target.value)}
                      placeholder={lang === 'ar' ? 'اسم الزبون' : 'Customer name'}
                      className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                    />
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      list="adminReviewCities"
                      value={adminRevCity}
                      onChange={(e) => setAdminRevCity(e.target.value)}
                      placeholder={lang === 'ar' ? 'المدينة (مثلاً: الدار البيضاء)' : 'City'}
                      className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                    />
                    <datalist id="adminReviewCities">
                      {MOROCCAN_CITIES.map((city) => (
                        <option key={city} value={city} />
                      ))}
                    </datalist>
                    <select
                      value={adminRevPerfume}
                      onChange={(e) => setAdminRevPerfume(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                    >
                      <option value="Pack 4 Parfums (Maison Harmane)">
                        {lang === 'ar' ? 'باقة 4 عطور — ميزون حرمن' : 'Pack 4 Parfums'}
                      </option>
                      <option value="صندوق التجربة الملكي (10 × 5ml)">
                        {lang === 'ar' ? 'صندوق التجربة الملكي (10 × 5ml)' : 'Royal Discovery Box (10 × 5ml)'}
                      </option>
                      {PERFUMES.map((p) => (
                        <option key={p.sku} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    required
                    minLength={5}
                    maxLength={400}
                    value={adminRevComment}
                    onChange={(e) => setAdminRevComment(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'اكتب نص رأي الزبون كما ورد في الهايلايت أو الرسالة...'
                        : 'Paste the exact customer testimonial...'
                    }
                    className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setAdminRevRating(s)}
                          aria-label={`${s} stars`}
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              s <= adminRevRating
                                ? 'fill-current text-[#D4AF37]'
                                : 'text-theme-muted opacity-40'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={publishingAdminRev}
                      className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar'
                          ? 'نشر فوري في الموقع'
                          : lang === 'fr'
                            ? 'Publier sur le site'
                            : 'Publish Live'}
                      </span>
                    </button>
                  </div>
                </form>

                {reviews.length === 0 ? (
                  <div className="rounded-2xl border border-theme bg-theme-card p-8 text-center text-xs text-theme-muted">
                    {translate(lang, 'noReviewsYet')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className={`rounded-2xl border p-4 bg-theme-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          rev.approved ? 'border-emerald-500/35' : 'border-amber-500/40'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-theme-primary">
                              {rev.authorName}
                            </span>
                            <span className="text-theme-muted">· {rev.city}</span>
                            <span className="text-theme-gold font-semibold">
                              · {rev.perfumeName}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                rev.approved
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : 'bg-amber-500/15 text-amber-500'
                              }`}
                            >
                              {rev.approved
                                ? translate(lang, 'reviewApprovedBadge')
                                : translate(lang, 'reviewPendingBadge')}
                            </span>
                          </div>
                          <div className="inline-flex items-center gap-0.5 text-theme-gold">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= rev.rating
                                    ? 'fill-current text-theme-gold'
                                    : 'text-theme-muted opacity-35'
                                }`}
                              />
                            ))}
                            <span className="text-[10px] font-mono text-theme-muted ms-2" dir="ltr">
                              {rev.createdAt}
                            </span>
                          </div>
                          <p className="text-xs text-theme-secondary leading-relaxed">
                            “{rev.comment}”
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void onToggleReviewApproval(rev.id, !rev.approved)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                              rev.approved
                                ? 'border-amber-500/40 text-amber-500 hover:bg-amber-500/10'
                                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                            }`}
                          >
                            {rev.approved ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {rev.approved
                                ? translate(lang, 'reviewHideBtn')
                                : translate(lang, 'reviewApproveBtn')}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteReview(rev.id)}
                            aria-label="Delete review"
                            className="p-2 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : adminModalTab === 'subscribers' ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-theme-gold flex items-center gap-2">
                      <Mail className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? `قائمة مشتركي البريد الإلكتروني (Gmail) — ${subscribers.length}`
                          : lang === 'fr'
                            ? `Liste des abonnés Gmail — ${subscribers.length}`
                            : `VIP Gmail Subscribers — ${subscribers.length}`}
                      </span>
                    </div>
                    <p className="text-xs text-theme-muted">
                      {lang === 'ar'
                        ? 'كل الزبناء الذين سجلوا بريدهم الإلكتروني عبر صفحة الشكر للحصول على الكوبونات والعروض.'
                        : lang === 'fr'
                          ? 'Clients inscrits par e-mail depuis la page de remerciement.'
                          : 'Customers who subscribed via Gmail on the Thank You page.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={subscribers.length === 0}
                    onClick={() => exportSubscribersToCsv(subscribers)}
                    className="btn-gold px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar'
                        ? 'تصدير الإيميلات CSV'
                        : lang === 'fr'
                          ? 'Exporter CSV'
                          : 'Export CSV'}
                    </span>
                  </button>
                </div>

                {subscribers.length === 0 ? (
                  <div className="rounded-2xl border border-theme bg-theme-card p-8 text-center text-xs text-theme-muted">
                    {lang === 'ar'
                      ? 'لا يوجد مشتركون عبر البريد الإلكتروني بعد.'
                      : lang === 'fr'
                        ? 'Aucun abonné e-mail pour le moment.'
                        : 'No email subscribers yet.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-theme bg-theme-card">
                    <table className="w-full text-xs text-start">
                      <thead className="border-b border-theme text-theme-gold bg-theme-elevated">
                        <tr>
                          <th className="p-3 text-start">Email (Gmail)</th>
                          <th className="p-3 text-start">
                            {lang === 'ar' ? 'الاسم والمدينة' : lang === 'fr' ? 'Client' : 'Customer'}
                          </th>
                          <th className="p-3 text-start">
                            {lang === 'ar' ? 'رقم الطلب' : lang === 'fr' ? 'Commande' : 'Order'}
                          </th>
                          <th className="p-3 text-start">
                            {lang === 'ar' ? 'التاريخ' : lang === 'fr' ? 'Date' : 'Date'}
                          </th>
                          <th className="p-3 text-center">
                            {translate(lang, 'colActions')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)] text-theme-secondary">
                        {subscribers.map((sub) => (
                          <tr key={sub.id}>
                            <td className="p-3 font-mono font-bold text-theme-primary" dir="ltr">
                              <a
                                href={`mailto:${sub.email}`}
                                className="hover:text-theme-gold transition-colors"
                              >
                                {sub.email}
                              </a>
                            </td>
                            <td className="p-3">
                              <div className="font-bold text-theme-primary">
                                {sub.name || '—'}
                              </div>
                              {sub.city && (
                                <div className="text-[11px] text-theme-muted">{sub.city}</div>
                              )}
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
                                aria-label="Delete subscriber"
                                className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : adminModalTab === 'marketing' ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                <form onSubmit={handleSavePixelsSubmit} className="space-y-5">
                  {/* Top Master Toggle & Status Banner */}
                  <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-theme-gold flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'ربط الإعلانات والتحليلات (Meta · TikTok · GA4)'
                            : lang === 'fr'
                              ? 'Intégration Publicitaire (Meta · TikTok · GA4)'
                              : 'Ad Pixels & Analytics Manager (Meta · TikTok · GA4)'}
                        </span>
                      </div>
                      <p className="text-xs text-theme-muted leading-relaxed">
                        {lang === 'ar'
                          ? 'أدخل معرّفات البيكسل مرة واحدة هنا ليتم تتبّع المشاهدات، الإضافة للسلة، بدء الدفع، والمبيعات المؤكدة بالدرهم المغربي (MAD) تلقائياً بدون أي تعديل برمجي.'
                          : lang === 'fr'
                            ? 'Enregistrez vos identifiants Pixel ici pour suivre automatiquement ViewContent, AddToCart, InitiateCheckout et Purchase en MAD.'
                            : 'Configure your Pixel IDs once here to automatically track ViewContent, AddToCart, InitiateCheckout, and Purchase events in MAD.'}
                      </p>
                    </div>

                    <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-theme-strong bg-theme-elevated text-xs font-bold text-theme-primary shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pixelDraft.pixelsEnabled}
                        onChange={(e) =>
                          setPixelDraft((prev) => ({
                            ...prev,
                            pixelsEnabled: e.target.checked,
                          }))
                        }
                        className="accent-[#D4AF37] w-4 h-4"
                      />
                      <span>
                        {pixelDraft.pixelsEnabled
                          ? lang === 'ar'
                            ? 'التتبع الإعلاني مُفعّل'
                            : lang === 'fr'
                              ? 'Suivi activé'
                              : 'Tracking Active'
                          : lang === 'ar'
                            ? 'التتبع متوقف مؤقتاً'
                            : lang === 'fr'
                              ? 'Suivi en pause'
                              : 'Tracking Paused'}
                      </span>
                    </label>
                  </div>

                  {/* 3 Pixel Input Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Meta Pixel */}
                    <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="adminMetaPixelInput"
                          className="text-xs font-extrabold text-theme-primary"
                        >
                          Meta Pixel ID
                        </label>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            pixelDraft.metaPixelId && pixelDraft.pixelsEnabled
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-theme-elevated text-theme-muted'
                          }`}
                        >
                          {pixelDraft.metaPixelId && pixelDraft.pixelsEnabled
                            ? lang === 'ar'
                              ? 'متصل'
                              : 'Active'
                            : lang === 'ar'
                              ? 'غير مرتبط'
                              : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-[11px] text-theme-muted">
                        {lang === 'ar'
                          ? 'إعلانات Facebook و Instagram (10–20 رقماً).'
                          : 'Facebook & Instagram Ads (10–20 digits).'}
                      </p>
                      <input
                        id="adminMetaPixelInput"
                        type="text"
                        dir="ltr"
                        inputMode="numeric"
                        value={pixelDraft.metaPixelId}
                        onChange={(e) => {
                          setPixelDraft((prev) => ({
                            ...prev,
                            metaPixelId: e.target.value,
                          }));
                          if (pixelErrors.metaPixelId) {
                            setPixelErrors((prev) => ({
                              ...prev,
                              metaPixelId: undefined,
                            }));
                          }
                        }}
                        placeholder="123456789012345"
                        className={`w-full px-3.5 py-2.5 rounded-xl border bg-theme-input text-theme-primary font-mono text-xs focus:outline-none ${
                          pixelErrors.metaPixelId
                            ? 'border-red-500'
                            : 'border-theme focus:border-[#D4AF37]'
                        }`}
                      />
                      {pixelErrors.metaPixelId && (
                        <p className="text-[11px] text-red-400 font-semibold">
                          {pixelErrors.metaPixelId}
                        </p>
                      )}
                    </div>

                    {/* TikTok Pixel */}
                    <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="adminTiktokPixelInput"
                          className="text-xs font-extrabold text-theme-primary"
                        >
                          TikTok Pixel ID
                        </label>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            pixelDraft.tiktokPixelId && pixelDraft.pixelsEnabled
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-theme-elevated text-theme-muted'
                          }`}
                        >
                          {pixelDraft.tiktokPixelId && pixelDraft.pixelsEnabled
                            ? lang === 'ar'
                              ? 'متصل'
                              : 'Active'
                            : lang === 'ar'
                              ? 'غير مرتبط'
                              : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-[11px] text-theme-muted">
                        {lang === 'ar'
                          ? 'إعلانات TikTok Ads Manager (أحرف كبيرة وأرقام).'
                          : 'TikTok Ads Manager (uppercase alphanumeric).'}
                      </p>
                      <input
                        id="adminTiktokPixelInput"
                        type="text"
                        dir="ltr"
                        value={pixelDraft.tiktokPixelId}
                        onChange={(e) => {
                          setPixelDraft((prev) => ({
                            ...prev,
                            tiktokPixelId: e.target.value.toUpperCase(),
                          }));
                          if (pixelErrors.tiktokPixelId) {
                            setPixelErrors((prev) => ({
                              ...prev,
                              tiktokPixelId: undefined,
                            }));
                          }
                        }}
                        placeholder="C9ABCDEF1234567890"
                        className={`w-full px-3.5 py-2.5 rounded-xl border bg-theme-input text-theme-primary font-mono text-xs uppercase focus:outline-none ${
                          pixelErrors.tiktokPixelId
                            ? 'border-red-500'
                            : 'border-theme focus:border-[#D4AF37]'
                        }`}
                      />
                      {pixelErrors.tiktokPixelId && (
                        <p className="text-[11px] text-red-400 font-semibold">
                          {pixelErrors.tiktokPixelId}
                        </p>
                      )}
                    </div>

                    {/* Google Analytics 4 */}
                    <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="adminGa4Input"
                          className="text-xs font-extrabold text-theme-primary"
                        >
                          Google Analytics 4
                        </label>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            pixelDraft.ga4MeasurementId && pixelDraft.pixelsEnabled
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-theme-elevated text-theme-muted'
                          }`}
                        >
                          {pixelDraft.ga4MeasurementId && pixelDraft.pixelsEnabled
                            ? lang === 'ar'
                              ? 'متصل'
                              : 'Active'
                            : lang === 'ar'
                              ? 'غير مرتبط'
                              : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-[11px] text-theme-muted">
                        {lang === 'ar'
                          ? 'معرّف القياس لـ Google Analytics (يبدأ بـ G-).'
                          : 'GA4 Measurement ID (starts with G-).'}
                      </p>
                      <input
                        id="adminGa4Input"
                        type="text"
                        dir="ltr"
                        value={pixelDraft.ga4MeasurementId}
                        onChange={(e) => {
                          setPixelDraft((prev) => ({
                            ...prev,
                            ga4MeasurementId: e.target.value.toUpperCase(),
                          }));
                          if (pixelErrors.ga4MeasurementId) {
                            setPixelErrors((prev) => ({
                              ...prev,
                              ga4MeasurementId: undefined,
                            }));
                          }
                        }}
                        placeholder="G-XXXXXXXXXX"
                        className={`w-full px-3.5 py-2.5 rounded-xl border bg-theme-input text-theme-primary font-mono text-xs uppercase focus:outline-none ${
                          pixelErrors.ga4MeasurementId
                            ? 'border-red-500'
                            : 'border-theme focus:border-[#D4AF37]'
                        }`}
                      />
                      {pixelErrors.ga4MeasurementId && (
                        <p className="text-[11px] text-red-400 font-semibold">
                          {pixelErrors.ga4MeasurementId}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Save + Test Event Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-theme bg-theme-card p-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        disabled={savingPixels}
                        className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {savingPixels
                            ? lang === 'ar'
                              ? 'جاري الحفظ...'
                              : 'Saving...'
                            : lang === 'ar'
                              ? 'حفظ إعدادات الإعلانات'
                              : lang === 'fr'
                                ? 'Enregistrer les Pixels'
                                : 'Save Pixel Settings'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSendTestPixelClick}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-theme-strong bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar'
                            ? 'إرسال حدث تجريبي (Test Event)'
                            : lang === 'fr'
                              ? 'Envoyer un événement test'
                              : 'Send Test Event'}
                        </span>
                      </button>
                    </div>

                    {testPixelResult && (
                      <div className="text-[11px] font-bold text-theme-secondary flex flex-wrap items-center gap-2">
                        <span>
                          {lang === 'ar' ? 'نتيجة الاختبار:' : 'Test result:'}
                        </span>
                        <span
                          className={
                            testPixelResult.meta
                              ? 'text-emerald-500'
                              : 'text-theme-muted'
                          }
                        >
                          Meta {testPixelResult.meta ? '✓' : '—'}
                        </span>
                        <span
                          className={
                            testPixelResult.tiktok
                              ? 'text-emerald-500'
                              : 'text-theme-muted'
                          }
                        >
                          TikTok {testPixelResult.tiktok ? '✓' : '—'}
                        </span>
                        <span
                          className={
                            testPixelResult.ga4
                              ? 'text-emerald-500'
                              : 'text-theme-muted'
                          }
                        >
                          GA4 {testPixelResult.ga4 ? '✓' : '—'}
                        </span>
                      </div>
                    )}
                  </div>
                </form>

                {/* Auto-Tracked Events Overview */}
                <div className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3">
                  <div className="text-xs font-extrabold text-theme-gold">
                    {lang === 'ar'
                      ? 'الأحداث الإعلانية المُبرمجة تلقائياً في المتجر (بالدرهم المغربي MAD):'
                      : lang === 'fr'
                        ? 'Événements e-commerce suivis automatiquement (en MAD) :'
                        : 'Automatic E-Commerce Events Tracked (in MAD):'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                    {[
                      {
                        ev: 'PageView',
                        desc: lang === 'ar' ? 'زيارة المتجر' : 'Store Visit',
                      },
                      {
                        ev: 'ViewContent',
                        desc: lang === 'ar' ? 'فتح صفحة عطر' : 'Perfume View',
                      },
                      {
                        ev: 'AddToCart',
                        desc: lang === 'ar' ? 'إضافة للسلة أو الباقة' : 'Add to Bag / Pack',
                      },
                      {
                        ev: 'InitiateCheckout',
                        desc: lang === 'ar' ? 'فتح نافذة الطلب COD' : 'Start Checkout',
                      },
                      {
                        ev: 'Purchase',
                        desc: lang === 'ar' ? 'تأكيد طلب ناجح' : 'Confirmed Order',
                      },
                    ].map((row) => (
                      <div
                        key={row.ev}
                        className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-1"
                      >
                        <div
                          className="font-mono font-extrabold text-theme-gold text-[11px]"
                          dir="ltr"
                        >
                          {row.ev}
                        </div>
                        <div className="text-[11px] text-theme-secondary">
                          {row.desc}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* 4 KPI Revenue & Order Analytics Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-theme bg-theme-card p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-theme-muted">
                      {translate(lang, 'adminStatTotalOrders')}
                    </div>
                    <div className="font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
                      {orders.length}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-amber-500/30 bg-theme-card p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-amber-500">
                      {translate(lang, 'adminStatPending')}
                    </div>
                    <div className="font-serif-luxury text-2xl font-bold text-amber-500 tabular-nums">
                      {pendingOrdersCount}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/30 bg-theme-card p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-emerald-500">
                      {translate(lang, 'adminStatDelivered')}
                    </div>
                    <div className="font-serif-luxury text-2xl font-bold text-emerald-500 tabular-nums">
                      {deliveredOrdersCount}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-theme-strong bg-theme-card p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-theme-gold">
                      {translate(lang, 'adminStatRevenue')}
                    </div>
                    <div className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-gold tabular-nums">
                      {totalRevenueMad.toLocaleString('en-US')} MAD
                    </div>
                  </div>
                </div>

                {/* Shipping Fee + CSV Export + Clear Controls */}
                <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label
                      htmlFor="adminShippingFeeInput"
                      className="text-xs font-bold text-theme-secondary"
                    >
                      {translate(lang, 'shippingFeeSettingLabel')}
                    </label>
                    <input
                      id="adminShippingFeeInput"
                      type="number"
                      min={0}
                      max={200}
                      value={shippingDraft}
                      onChange={(e) =>
                        setShippingDraft(
                          Math.max(0, Math.min(200, Number(e.target.value) || 0))
                        )
                      }
                      className="w-20 px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-bold text-center tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={savingShipping || shippingDraft === shippingFee}
                      onClick={handleSaveShippingClick}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{translate(lang, 'adminSaveShippingBtn')}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => exportOrdersToCsv(orders)}
                      disabled={orders.length === 0}
                      className="btn-gold px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{translate(lang, 'exportCsvBtn')}</span>
                    </button>
                    {confirmClearAll ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onClearOrders();
                            setConfirmClearAll(false);
                          }}
                          className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                        >
                          {translate(lang, 'confirmClearOrdersPrompt')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(false)}
                          className="px-3 py-2 rounded-xl border border-theme text-theme-secondary text-xs font-bold cursor-pointer"
                        >
                          {translate(lang, 'cancelBtn')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={orders.length === 0}
                        onClick={() => setConfirmClearAll(true)}
                        className="px-3.5 py-2 rounded-xl border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-bold cursor-pointer disabled:opacity-45"
                      >
                        {translate(lang, 'clearOrdersBtn')}
                      </button>
                    )}
                  </div>
                </div>

                {/* Status Filter Bar */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { key: 'all', label: translate(lang, 'adminFilterAll') },
                      { key: 'جديد', label: 'جديد' },
                      { key: 'تم التأكيد', label: 'تم التأكيد' },
                      { key: 'قيد التوصيل', label: 'قيد التوصيل' },
                      { key: 'تم التسليم', label: 'تم التسليم' },
                    ] as Array<{ key: 'all' | OrderStatus; label: string }>
                  ).map((tab) => {
                    const count =
                      tab.key === 'all'
                        ? orders.length
                        : orders.filter((o) => o.status === tab.key).length;
                    const active = orderStatusFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setOrderStatusFilter(tab.key)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
                        }`}
                      >
                        {tab.label} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="overflow-x-auto rounded-2xl border border-theme bg-theme-card">
                  <table className="w-full text-xs text-start">
                    <thead className="border-b border-theme text-theme-gold bg-theme-elevated">
                      <tr>
                        <th className="p-3 text-start">ID</th>
                        <th className="p-3 text-start">
                          {translate(lang, 'colCustomer')}
                        </th>
                        <th className="p-3 text-start">{translate(lang, 'colItems')}</th>
                        <th className="p-3 text-start">{translate(lang, 'colTotal')}</th>
                        <th className="p-3 text-start">{translate(lang, 'colStatus')}</th>
                        <th className="p-3 text-center">{translate(lang, 'colActions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-theme-secondary">
                      {ordersLoading ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="p-6 text-center text-theme-muted"
                          >
                            {translate(lang, 'adminOrdersLoading')}
                          </td>
                        </tr>
                      ) : filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="p-6 text-center text-theme-muted"
                          >
                            {translate(lang, 'noOrdersYet')}
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => (
                          <tr key={order.id}>
                            <td
                              className="p-3 font-mono font-bold text-theme-gold tabular-nums"
                              dir="ltr"
                            >
                              {order.id}
                              <div className="text-[10px] text-theme-muted font-normal">
                                {order.date}
                              </div>
                            </td>
                            <td className="p-3">
                              <div className="font-bold text-theme-primary">
                                {order.customer.name}
                              </div>
                              <div className="text-[11px]" dir="ltr">
                                {order.customer.phone}
                              </div>
                              <div className="text-[11px] text-theme-muted">
                                {order.customer.city} — {order.customer.address}
                              </div>
                              {order.customer.giftNote && (
                                <div className="text-[11px] text-theme-gold mt-0.5">
                                  ✉ {order.customer.giftNote}
                                </div>
                              )}
                            </td>
                            <td className="p-3 space-y-1">
                              {order.items.map((item, idx) => (
                                <div key={idx}>
                                  {item.name} ({item.size} × {item.qty})
                                </div>
                              ))}
                            </td>
                            <td className="p-3 font-extrabold text-theme-gold tabular-nums">
                              <div>{order.total} MAD</div>
                              {order.couponCode && order.discount && order.discount > 0 && (
                                <div
                                  className="text-[10px] text-emerald-500 font-semibold mt-0.5"
                                  dir="ltr"
                                >
                                  {order.couponCode} (-{order.discount} MAD)
                                </div>
                              )}
                            </td>
                            <td className="p-3">
                              <select
                                value={order.status}
                                onChange={(e) =>
                                  void onUpdateOrderStatus(
                                    order.id,
                                    e.target.value as OrderStatus
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-theme-primary text-xs"
                              >
                                {(
                                  [
                                    'جديد',
                                    'تم التأكيد',
                                    'قيد التوصيل',
                                    'تم التسليم',
                                  ] as OrderStatus[]
                                ).map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="p-3">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPrintingOrder(order)}
                                  title={
                                    lang === 'ar'
                                      ? 'طباعة الفاتورة / بطاقة التجهيز'
                                      : lang === 'fr'
                                        ? 'Imprimer la facture'
                                        : 'Print Invoice'
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-theme-strong bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-bold transition-colors cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5 shrink-0" />
                                  <span className="hidden xl:inline">
                                    {lang === 'ar'
                                      ? 'فاتورة'
                                      : lang === 'fr'
                                        ? 'Facture'
                                        : 'Invoice'}
                                  </span>
                                </button>
                                <a
                                  href={buildOrderWaConfirmUrl(order)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={translate(lang, 'adminWaConfirmBtn')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1EA952] hover:bg-[#199347] text-white text-[11px] font-bold transition-colors"
                                >
                                  <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                                  <span className="hidden xl:inline">
                                    {translate(lang, 'adminWaConfirmBtn')}
                                  </span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => void onDeleteOrder(order.id)}
                                  aria-label="Delete order"
                                  className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRINTABLE LUXURY INVOICE & COURIER PACKING SLIP MODAL */}
      <OrderInvoiceModal
        order={printingOrder}
        lang={lang}
        onClose={() => setPrintingOrder(null)}
      />
    </>
  );
}
