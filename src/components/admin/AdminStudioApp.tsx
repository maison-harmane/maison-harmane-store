import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  Calculator,
  Check,
  ClipboardList,
  Coffee,
  Copy,
  Crown,
  Download,
  ExternalLink,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  Package,
  PlusCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  DEFAULT_ACCOUNTING_CONFIG,
  DEFAULT_STUDIO_TARGETS,
  OWNER_ADMIN_EMAIL,
  addPhoneToBlacklistInFirestore,
  adjustInventoryQuantityInFirestore,
  assignOrderInFirestore,
  batchSettleOrdersCourierCashInFirestore,
  createManualOrderInFirestore,
  deleteAbandonedCartInFirestore,
  deleteCapitalMovementInFirestore,
  deleteCouponInFirestore,
  deleteDynamicPerfumeInFirestore,
  deleteExpenseInFirestore,
  deleteInventoryItemInFirestore,
  deleteOrderInFirestore,
  deleteReviewInFirestore,
  deleteSeoArticleInFirestore,
  deleteStaffMemberInFirestore,
  deleteSubscriberInFirestore,
  deleteSupplierBillInFirestore,
  editOrderDetailsInFirestore,
  logAuditEventInFirestore,
  recordSupplierPaymentInFirestore,
  removePhoneFromBlacklistInFirestore,
  resolveStaffSession,
  saveAccountingConfigInFirestore,
  saveCapitalMovementInFirestore,
  saveCouponInFirestore,
  saveDynamicPerfumeInFirestore,
  saveExpenseInFirestore,
  saveInventoryItemInFirestore,
  saveMarketingPixelsConfig,
  saveSeoArticleInFirestore,
  saveStaffMemberInFirestore,
  saveStoreShippingFee,
  saveStudioTargetsConfig,
  saveSupplierBillInFirestore,
  setReviewApprovalInFirestore,
  setStaffAvailabilityInFirestore,
  settleOrderCourierCashInFirestore,
  signInOwnerWithGoogle,
  signInOwnerWithRedirect,
  signOutOwner,
  submitCustomerReviewInFirestore,
  subscribeToAbandonedCarts,
  subscribeToAccountingConfig,
  subscribeToAdminArticles,
  subscribeToAdminCoupons,
  subscribeToAdminReviews,
  subscribeToAdminSubscribers,
  subscribeToAuditLogs,
  subscribeToBlacklist,
  subscribeToCapitalMovements,
  subscribeToCloudOrders,
  subscribeToDynamicPerfumes,
  subscribeToExpenses,
  subscribeToInventory,
  subscribeToOwnStaffAvailability,
  subscribeToStaffMembers,
  subscribeToStudioTargetsConfig,
  subscribeToSupplierBills,
  toggleCouponActiveInFirestore,
  updateAbandonedCartStatusInFirestore,
  updateOrderStatusInFirestore,
} from '../../firebase';
import type {
  AbandonedCartRecord,
  AbandonedCartStatus,
  AccountingConfig,
  AdminStudioTab,
  AssetSlotKey,
  AuditActionType,
  AuditLogRecord,
  BlacklistEntry,
  BrandLiveConfig,
  CapitalMovementRecord,
  CouponDiscountType,
  CouponRecord,
  CustomAssetsMap,
  CustomerReviewRecord,
  DynamicPerfumeRecord,
  EmailSubscriberRecord,
  ExpenseRecord,
  InventoryCategory,
  InventoryItem,
  Language,
  MarketingPixelsConfig,
  OrderRecord,
  OrderSource,
  OrderStatus,
  SeoArticleRecord,
  StaffMember,
  StaffRole,
  StaffSession,
  StudioTargetsConfig,
  SupplierBillRecord,
  Theme,
} from '../../types/store';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { getPublicShareOrigin } from '../../utils/assetDb';
import { playOrderSuccessChord, playSoftTap } from '../../utils/luxurySound';
import { SmartAssetImage } from '../BrandVisuals';
import { PWAInstallGuideModal } from '../PWAInstallBanner';
import { AdminAbandonedCartsPanel } from './AdminAbandonedCartsPanel';
import { AdminAuditLogPanel } from './AdminAuditLogPanel';
import { AdminConfirmationLeaderboard } from './AdminConfirmationLeaderboard';
import { AdminCrmVipPanel } from './AdminCrmVipPanel';
import { AdminExecutiveHome } from './AdminExecutiveHome';
import {
  AdminAssetsPanel,
  AdminCouponsPanel,
  AdminMarketingPanel,
  AdminReviewsPanel,
  AdminSubscribersPanel,
} from './AdminExtrasPanels';
import { AdminFinancePanel } from './AdminFinancePanel';
import { AdminFulfillmentPanel } from './AdminFulfillmentPanel';
import { AdminInventoryPanel } from './AdminInventoryPanel';
import { AdminOrdersHub } from './AdminOrdersHub';
import { AdminPerfumesStudio } from './AdminPerfumesStudio';
import { AdminProfitCalculatorPanel } from './AdminProfitCalculatorPanel';
import { AdminSeoBlogPanel } from './AdminSeoBlogPanel';
import { AdminStudioTourModal } from './AdminStudioTourModal';
import { AdminTeamPanel } from './AdminTeamPanel';
import { ManualOrderModal } from './ManualOrderModal';

interface AdminStudioAppProps {
  lang: Language;
  theme: Theme;
  authReady: boolean;
  authUser: User | null;
  shippingFee: number;
  marketingPixels: MarketingPixelsConfig;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  brandConfig: BrandLiveConfig;
  uploadingAssetSlot: AssetSlotKey | null;
  isStandaloneBuild?: boolean;
  storefrontUrl: string;
  onOpenStorefront?: () => void;
  onSetLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onShippingFeeUpdated: (fee: number) => void;
  onMarketingPixelsUpdated: (config: MarketingPixelsConfig) => void;
  onSendTestPixel: () => { meta: boolean; tiktok: boolean; ga4: boolean };
  onSaveBrandIdentity: (patch: Partial<BrandLiveConfig>) => Promise<boolean>;
  onToggleBlendLogos: (enabled: boolean) => void;
  onUploadAsset: (slotKey: AssetSlotKey, file: File) => void;
  onApplyAssetUrl: (slotKey: AssetSlotKey, url: string) => void;
  onRemoveAsset: (slotKey: AssetSlotKey) => void;
  onResetAssets: () => void;
  onCopyAssetsCode: () => void;
  onExportAssetsBackup: () => void;
  onImportAssetsBackup: (file: File) => void;
  onShowToast: (msg: string) => void;
}

interface NavItem {
  id: AdminStudioTab;
  labelAr: string;
  labelEn: string;
  roles: StaffRole[];
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function AdminStudioApp({
  lang,
  theme,
  authReady,
  authUser,
  shippingFee,
  marketingPixels,
  customAssets,
  blendLogos,
  brandConfig,
  uploadingAssetSlot,
  isStandaloneBuild = true,
  storefrontUrl,
  onOpenStorefront,
  onSetLanguage,
  onToggleTheme,
  onShippingFeeUpdated,
  onMarketingPixelsUpdated,
  onSendTestPixel,
  onSaveBrandIdentity,
  onToggleBlendLogos,
  onUploadAsset,
  onApplyAssetUrl,
  onRemoveAsset,
  onResetAssets,
  onCopyAssetsCode,
  onExportAssetsBackup,
  onImportAssetsBackup,
  onShowToast,
}: AdminStudioAppProps) {
  const adminPath = isStandaloneBuild ? '/' : '/admin';
  const [sessionLoading, setSessionLoading] = useState(true);
  const [session, setSession] = useState<StaffSession>({
    authorized: false,
    role: null,
    name: '',
    email: '',
    isBootstrappedOwner: false,
  });
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [offerRedirectFallback, setOfferRedirectFallback] = useState(false);
  const [copiedAuthUrl, setCopiedAuthUrl] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminStudioTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Unified PWA Install & Environment Detection (Desktop, Mobile, Iframe, In-App Browser)
  const {
    isInstalled: isStandaloneApp,
    isInIframe,
    isInAppBrowser,
    inAppBrowserName,
    isDevPreviewHost,
    install: triggerPwaInstall,
  } = usePWAInstall();
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  // Live Firestore Data States
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [blacklist, setBlacklist] = useState<BlacklistEntry[]>([]);
  const [targets, setTargets] = useState<StudioTargetsConfig>(DEFAULT_STUDIO_TARGETS);
  const [dynamicPerfumes, setDynamicPerfumes] = useState<DynamicPerfumeRecord[]>([]);
  const [seoArticles, setSeoArticles] = useState<SeoArticleRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [accountingConfig, setAccountingConfig] = useState<AccountingConfig>(
    DEFAULT_ACCOUNTING_CONFIG
  );
  const [supplierBills, setSupplierBills] = useState<SupplierBillRecord[]>([]);
  const [capitalMovements, setCapitalMovements] = useState<CapitalMovementRecord[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [reviews, setReviews] = useState<CustomerReviewRecord[]>([]);
  const [subscribers, setSubscribers] = useState<EmailSubscriberRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [abandonedCarts, setAbandonedCarts] = useState<AbandonedCartRecord[]>([]);

  // COD Pro Interactive UX States
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const [prefillCart, setPrefillCart] = useState<AbandonedCartRecord | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);
  const [preselectedLabelOrderIds, setPreselectedLabelOrderIds] = useState<string[]>([]);
  const [globalSearch, setGlobalSearch] = useState('');
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  const [myAvailability, setMyAvailability] = useState(true);

  const prevOrderCountRef = useRef<number | null>(null);
  const autoDistributingRef = useRef(false);
  const manuallyUnassignedIdsRef = useRef<Set<string>>(new Set());
  const slaReassignedAtRef = useRef<Map<string, number>>(new Map());
  const autoStockSyncingRef = useRef(false);
  const autoStockHandledRef = useRef<Set<string>>(new Set());

  // Resolve RBAC Staff Session whenever Firebase Auth user changes
  useEffect(() => {
    if (!authReady) return;
    let active = true;
    setSessionLoading(true);
    resolveStaffSession(authUser)
      .then((resolved) => {
        if (!active) return;
        setSession(resolved);
        setSessionLoading(false);
        if (resolved.authorized && resolved.role === 'confirmer') {
          setActiveTab('orders');
        }
      })
      .catch(() => {
        if (!active) return;
        setSession({
          authorized: false,
          role: null,
          name: '',
          email: '',
          isBootstrappedOwner: false,
        });
        setSessionLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, authUser]);

  // Role-Scoped Real-Time Firestore Subscriptions
  useEffect(() => {
    if (!session.authorized || !session.role) {
      setOrders([]);
      setBlacklist([]);
      setSeoArticles([]);
      setInventory([]);
      setExpenses([]);
      setAccountingConfig(DEFAULT_ACCOUNTING_CONFIG);
      setSupplierBills([]);
      setCapitalMovements([]);
      setStaff([]);
      setCoupons([]);
      setReviews([]);
      setSubscribers([]);
      setAuditLogs([]);
      setAbandonedCarts([]);
      setOrdersLoading(false);
      return;
    }

    const unsubs: Array<() => void> = [];
    setOrdersLoading(true);

    // 1. Orders + Anti-Retour Blacklist + Abandoned Carts — all authorized roles (owner, manager, confirmer)
    unsubs.push(
      subscribeToCloudOrders(
        (cloudOrders) => {
          if (
            prevOrderCountRef.current !== null &&
            cloudOrders.length > prevOrderCountRef.current
          ) {
            playOrderSuccessChord();
            onShowToast(
              lang === 'ar'
                ? 'وصل طلب جديد للتو في ميزون حرمن! 🔔'
                : 'New Maison Harmane order arrived! 🔔'
            );
          }
          prevOrderCountRef.current = cloudOrders.length;
          setOrders(cloudOrders);
          setOrdersLoading(false);
        },
        () => setOrdersLoading(false)
      )
    );
    unsubs.push(subscribeToBlacklist(setBlacklist));
    unsubs.push(subscribeToAbandonedCarts(setAbandonedCarts));
    unsubs.push(subscribeToStudioTargetsConfig(setTargets));

    // 2. Manager & Owner collections (including staff roster + operational audit logs)
    if (session.role === 'owner' || session.role === 'manager') {
      unsubs.push(subscribeToDynamicPerfumes(setDynamicPerfumes));
      unsubs.push(subscribeToAdminArticles(setSeoArticles));
      unsubs.push(subscribeToInventory(setInventory));
      unsubs.push(subscribeToAdminCoupons(setCoupons));
      unsubs.push(subscribeToAdminReviews(setReviews));
      unsubs.push(subscribeToAdminSubscribers(setSubscribers));
      unsubs.push(subscribeToStaffMembers(setStaff));
      unsubs.push(subscribeToAuditLogs(setAuditLogs));
    }

    // 3. Owner-Only collections (Expenses, Accounting Config, Supplier Bills, Capital Movements)
    if (session.role === 'owner') {
      unsubs.push(subscribeToExpenses(setExpenses));
      unsubs.push(subscribeToAccountingConfig(setAccountingConfig));
      unsubs.push(subscribeToSupplierBills(setSupplierBills));
      unsubs.push(subscribeToCapitalMovements(setCapitalMovements));
    }

    // 4. Own Staff Break/Availability subscription for non-bootstrapped staff
    if (!session.isBootstrappedOwner && session.email) {
      unsubs.push(subscribeToOwnStaffAvailability(session.email, setMyAvailability));
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [session.authorized, session.role, session.isBootstrappedOwner, session.email, lang, onShowToast]);

  const newOrdersCount = useMemo(
    () =>
      orders.filter((o) => o.status === 'جديد' || o.status === 'قيد التأكيد').length,
    [orders]
  );
  const readyToPackCount = useMemo(
    () =>
      orders.filter((o) => o.status === 'تم التأكيد' || o.status === 'قيد التغليف')
        .length,
    [orders]
  );
  const lowStockCount = useMemo(
    () => inventory.filter((i) => i.quantity <= i.minThreshold).length,
    [inventory]
  );
  const pendingReviewsCount = useMemo(
    () => reviews.filter((r) => !r.approved).length,
    [reviews]
  );
  const openAbandonedCount = useMemo(
    () =>
      abandonedCarts.filter((c) => c.status === 'open' || c.status === 'contacted')
        .length,
    [abandonedCarts]
  );

  // Instant Global Quick Search Matches across all orders
  const quickSearchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    return orders
      .filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customer.name.toLowerCase().includes(q) ||
          o.customer.phone.toLowerCase().includes(q) ||
          o.customer.city.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [orders, globalSearch]);

  const navItems: NavItem[] = useMemo(() => {
    const all: NavItem[] = [
      {
        id: 'dashboard',
        labelAr: 'نظرة عامة',
        labelEn: 'Overview',
        roles: ['owner', 'manager'],
        icon: LayoutDashboard,
      },
      {
        id: 'orders',
        labelAr: 'مركز تأكيد الطلبات',
        labelEn: 'Orders Hub',
        roles: ['owner', 'manager', 'confirmer'],
        icon: ShoppingBag,
        badge: newOrdersCount || undefined,
      },
      {
        id: 'abandoned',
        labelAr: 'السلال المتروكة',
        labelEn: 'Abandoned Carts',
        roles: ['owner', 'manager', 'confirmer'],
        icon: ShoppingCart,
        badge: openAbandonedCount || undefined,
      },
      {
        id: 'crm',
        labelAr: 'الزبناء VIP وإعادة الشراء',
        labelEn: 'VIP Customers',
        roles: ['owner', 'manager'],
        icon: Crown,
      },
      {
        id: 'leaderboard',
        labelAr: 'أداء عمال التأكيد',
        labelEn: 'Team Leaderboard',
        roles: ['owner', 'manager'],
        icon: Trophy,
      },
      {
        id: 'fulfillment',
        labelAr: 'التجهيز وبوليصات الشحن',
        labelEn: 'Pick & Labels',
        roles: ['owner', 'manager'],
        icon: Package,
        badge: readyToPackCount || undefined,
      },
      {
        id: 'perfumes',
        labelAr: 'استوديو العطور',
        labelEn: 'Perfumes Studio',
        roles: ['owner', 'manager'],
        icon: Sparkles,
      },
      {
        id: 'articles',
        labelAr: 'مقالات SEO والمدونة',
        labelEn: 'SEO Journal',
        roles: ['owner', 'manager'],
        icon: BookOpen,
      },
      {
        id: 'inventory',
        labelAr: 'المخزون والتنبيهات',
        labelEn: 'Stock & Alerts',
        roles: ['owner', 'manager'],
        icon: Boxes,
        badge: lowStockCount || undefined,
      },
      {
        id: 'calculator',
        labelAr: 'حاسبة الأرباح والتسعير',
        labelEn: 'Profit & Pricing Calc',
        roles: ['owner', 'manager'],
        icon: Calculator,
      },
      {
        id: 'finance',
        labelAr: 'المحاسبة والخزينة',
        labelEn: 'Accounting & Treasury',
        roles: ['owner'],
        icon: Wallet,
      },
      {
        id: 'team',
        labelAr: 'الفريق والصلاحيات',
        labelEn: 'Team & Roles',
        roles: ['owner'],
        icon: Users,
      },
      {
        id: 'audit',
        labelAr: 'سجل النشاطات',
        labelEn: 'Audit Log',
        roles: ['owner', 'manager'],
        icon: ClipboardList,
      },
      {
        id: 'coupons',
        labelAr: 'الكوبونات والشحن',
        labelEn: 'Coupons & Ship',
        roles: ['owner', 'manager'],
        icon: Tag,
      },
      {
        id: 'reviews',
        labelAr: 'آراء الزبناء',
        labelEn: 'Reviews',
        roles: ['owner', 'manager'],
        icon: Star,
        badge: pendingReviewsCount || undefined,
      },
      {
        id: 'subscribers',
        labelAr: 'قائمة Gmail VIP',
        labelEn: 'Subscribers',
        roles: ['owner', 'manager'],
        icon: Mail,
      },
      {
        id: 'marketing',
        labelAr: 'الإعلانات والبيكسل',
        labelEn: 'Ads & Pixels',
        roles: ['owner'],
        icon: BarChart3,
      },
      {
        id: 'assets',
        labelAr: 'الموقع المباشر والصور',
        labelEn: 'Live Website & Brand',
        roles: ['owner'],
        icon: ImageIcon,
      },
    ];
    if (!session.role) return [];
    return all.filter((item) => item.roles.includes(session.role!));
  }, [
    session.role,
    newOrdersCount,
    openAbandonedCount,
    readyToPackCount,
    lowStockCount,
    pendingReviewsCount,
  ]);

  // Keep activeTab always valid for current role
  useEffect(() => {
    if (navItems.length > 0 && !navItems.some((n) => n.id === activeTab)) {
      setActiveTab(navItems[0].id);
    }
  }, [navItems, activeTab]);

  // Handlers
  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    setOfferRedirectFallback(false);
    try {
      const user = await signInOwnerWithGoogle();
      const resolved = await resolveStaffSession(user);
      setSession(resolved);
      if (!resolved.authorized) {
        setAuthError(
          lang === 'ar'
            ? `الحساب (${user.email}) غير مُضاف في فريق ميزون حرمن. اطلب من المالك إضافتك في قسم "الفريق والصلاحيات".`
            : `Account (${user.email}) is not authorized in Maison Harmane Studio.`
        );
      }
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/popup-blocked') {
        if (!isInIframe) {
          setOfferRedirectFallback(true);
        }
        setAuthError(
          lang === 'ar'
            ? 'قام متصفح هاتفك أو حاسوبك بحظر النافذة المنبثقة لتسجيل الدخول. اسمح بالنوافذ المنبثقة أو استخدم زر "الدخول المباشر" أدناه.'
            : 'Your browser blocked the sign-in popup. Allow popups or use the direct sign-in button below.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(
          lang === 'ar'
            ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية. اضغط مرة أخرى للمتابعة.'
            : 'The sign-in window was closed before completing. Tap again to continue.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          lang === 'ar'
            ? `النطاق الحالي (${host}) غير مضاف ضمن النطاقات المصرح بها في Firebase Auth، أو افتح التطبيق عبر الرابط المشترك الرسمي.`
            : `Domain (${host}) is not authorized in Firebase Auth.`
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError(
          lang === 'ar'
            ? 'تعذر الاتصال بخوادم Google. تحقق من اتصال الإنترنت على هاتفك وحاول مجدداً.'
            : 'Network error contacting Google. Check your internet connection and retry.'
        );
      } else if (code === 'auth/operation-not-supported-in-this-environment') {
        setAuthError(
          lang === 'ar'
            ? 'هذا المتصفح لا يدعم تسجيل الدخول (غالباً متصفح داخلي أو وضع تصفح خاص صارم). انسخ الرابط وافتحه في Chrome أو Safari.'
            : 'Sign-in is not supported in this browser environment. Open the link in Chrome or Safari.'
        );
      } else {
        setAuthError(
          lang === 'ar'
            ? 'تعذر إتمام تسجيل الدخول عبر Google. إذا كنت داخل واتساب أو إنستغرام افتح الرابط في Chrome أو Safari، ثم حاول مجدداً.'
            : 'Google sign-in failed. If opened inside an app (WhatsApp/Instagram), open the link in Chrome or Safari.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleRedirectSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInOwnerWithRedirect();
    } catch {
      setSigningIn(false);
      setAuthError(
        lang === 'ar'
          ? 'تعذر فتح صفحة تسجيل الدخول المباشر. افتح الرابط في Chrome أو Safari وحاول مجدداً.'
          : 'Could not launch direct sign-in. Open in Chrome or Safari and retry.'
      );
    }
  };

  const handleCopyPublicAdminLink = async () => {
    const publicAdminUrl = `${getPublicShareOrigin()}${adminPath}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(publicAdminUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = publicAdminUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedAuthUrl(true);
      window.setTimeout(() => setCopiedAuthUrl(false), 2400);
      onShowToast(
        lang === 'ar'
          ? 'تم نسخ رابط الإدارة لفتحه في Chrome أو Safari ✦'
          : 'Copied Studio link for Chrome / Safari ✦'
      );
    } catch {
      setCopiedAuthUrl(false);
    }
  };

  const handleInstallAdminApp = async () => {
    const outcome = await triggerPwaInstall();
    if (outcome === 'accepted') {
      onShowToast(
        lang === 'ar'
          ? 'تم تثبيت تطبيق Maison Harmane Studio بنجاح ✦'
          : 'Maison Harmane Studio installed ✦'
      );
    } else if (outcome === 'unavailable') {
      setInstallGuideOpen(true);
    }
  };

  const writeAudit = useCallback(
    (
      actionType: AuditActionType,
      targetLabel: string,
      details: string,
      targetId?: string
    ) => {
      if (!session.role || !session.email) return;
      void logAuditEventInFirestore({
        actionType,
        actorName: session.name || session.email,
        actorEmail: session.email,
        actorRole: session.role,
        targetId,
        targetLabel,
        details,
      });
    },
    [session.name, session.email, session.role]
  );

  const handleUpdateOrder = useCallback(
    async (
      orderId: string,
      status: OrderStatus,
      meta?: {
        agentNote?: string;
        existingLog?: OrderRecord['activityLog'];
        stockDeducted?: boolean;
        assignedToEmail?: string;
        assignedToName?: string;
        callbackAt?: string;
      }
    ) => {
      try {
        const existingOrder = orders.find((o) => o.id === orderId);
        await updateOrderStatusInFirestore(orderId, status, {
          actorName: session.name,
          actorEmail: session.email,
          ...meta,
        });
        playSoftTap();
        const prevStatus = existingOrder?.status;
        writeAudit(
          status === 'تم التأكيد' ? 'order_confirm' : 'order_status',
          `طلب #${orderId}${existingOrder ? ` · ${existingOrder.customer.name}` : ''}`,
          prevStatus && prevStatus !== status
            ? `تغيير حالة الطلب من "${prevStatus}" إلى "${status}"${meta?.agentNote ? ` — ملاحظة: ${meta.agentNote}` : ''}`
            : `تحديث بيانات الطلب (${status})${meta?.agentNote ? ` — ملاحظة: ${meta.agentNote}` : ''}`,
          orderId
        );
        onShowToast(
          lang === 'ar'
            ? `تم تحديث الطلب #${orderId} → ${status}`
            : `Updated #${orderId} → ${status}`
        );
      } catch {
        onShowToast(
          lang === 'ar' ? 'تعذر تحديث الطلب، تحقق من الاتصال.' : 'Failed to update order.'
        );
      }
    },
    [orders, session.name, session.email, writeAudit, lang, onShowToast]
  );

  const handleAssignOrder = useCallback(
    async (orderId: string, assignedToEmail: string, assignedToName: string) => {
      try {
        const existingOrder = orders.find((o) => o.id === orderId);
        const prevAssignee = existingOrder?.assignedToName || 'غير مسند';
        if (!assignedToEmail.trim()) {
          manuallyUnassignedIdsRef.current.add(orderId);
        } else {
          manuallyUnassignedIdsRef.current.delete(orderId);
        }
        await assignOrderInFirestore(orderId, assignedToEmail, assignedToName);
        playSoftTap();
        writeAudit(
          'order_transfer',
          `طلب #${orderId}`,
          assignedToName
            ? `تحويل الطلب من (${prevAssignee}) إلى عامل التأكيد: ${assignedToName}`
            : `إلغاء إسناد الطلب من (${prevAssignee})`,
          orderId
        );
        onShowToast(
          assignedToName
            ? lang === 'ar'
              ? `تم تحويل الطلب #${orderId} إلى ${assignedToName}`
              : `Transferred #${orderId} to ${assignedToName}`
            : lang === 'ar'
              ? `تم إلغاء التعيين عن الطلب #${orderId}`
              : `Unassigned #${orderId}`
        );
      } catch {
        onShowToast(lang === 'ar' ? 'تعذر تعيين الطلب.' : 'Failed to assign order.');
      }
    },
    [orders, writeAudit, lang, onShowToast]
  );

  // Active confirmation pool (active confirmers/managers + Primary Owner when ownerInConfirmPool is ON or pool is empty)
  const activeConfirmationPool = useMemo(() => {
    const pool: Array<{ email: string; name: string }> = [];
    const seen = new Set<string>();

    staff.forEach((m) => {
      if (
        m.active &&
        m.availableForAutoAssign !== false &&
        (m.role === 'confirmer' || m.role === 'manager')
      ) {
        const key = m.email.trim().toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          pool.push({ email: key, name: m.name.trim() || key });
        }
      }
    });

    if (targets.ownerInConfirmPool || pool.length === 0) {
      const ownerEmailKey = OWNER_ADMIN_EMAIL.toLowerCase();
      const ownerDisplayName =
        session.email.toLowerCase() === ownerEmailKey && session.name
          ? session.name
          : lang === 'ar'
            ? 'المالك الرئيسي'
            : 'Primary Owner';
      if (!seen.has(ownerEmailKey)) {
        seen.add(ownerEmailKey);
        pool.push({ email: ownerEmailKey, name: ownerDisplayName });
      }
      // If signed-in user is a co-owner and enabled ownerInConfirmPool, include them too
      if (
        targets.ownerInConfirmPool &&
        session.role === 'owner' &&
        session.email &&
        !seen.has(session.email.toLowerCase())
      ) {
        seen.add(session.email.toLowerCase());
        pool.push({
          email: session.email.toLowerCase(),
          name: session.name || session.email,
        });
      }
    }

    return pool;
  }, [staff, targets.ownerInConfirmPool, session.email, session.name, session.role, lang]);

  const distributeOrdersFairly = useCallback(
    async (mode: 'auto' | 'manual'): Promise<number> => {
      if (autoDistributingRef.current) return 0;
      const pool = activeConfirmationPool;
      if (pool.length === 0) return 0;

      if (mode === 'manual') {
        manuallyUnassignedIdsRef.current.clear();
      }

      const unassigned = orders.filter(
        (o) =>
          !o.assignedToEmail &&
          (mode === 'manual' || !manuallyUnassignedIdsRef.current.has(o.id)) &&
          (o.status === 'جديد' ||
            o.status === 'قيد التأكيد' ||
            o.status === 'لا يجيب 1' ||
            o.status === 'لا يجيب 2' ||
            o.status === 'مؤجّل')
      );

      if (unassigned.length === 0) {
        if (mode === 'manual') {
          onShowToast(
            lang === 'ar'
              ? 'لا توجد طلبات غير مسندة للتوزيع حالياً.'
              : 'No unassigned orders to distribute.'
          );
        }
        return 0;
      }

      autoDistributingRef.current = true;
      try {
        // Fair Least-Loaded Balancer: count today's assigned + open active load per pool member
        const todayPrefix = new Date().toISOString().slice(0, 10);
        const loadMap = new Map<string, { todayCount: number; openCount: number }>();
        pool.forEach((p) => loadMap.set(p.email, { todayCount: 0, openCount: 0 }));

        for (const o of orders) {
          const assignee = (o.assignedToEmail || '').trim().toLowerCase();
          if (!assignee || !loadMap.has(assignee)) continue;
          const bucket = loadMap.get(assignee)!;
          if (o.date.startsWith(todayPrefix)) bucket.todayCount += 1;
          if (
            o.status === 'جديد' ||
            o.status === 'قيد التأكيد' ||
            o.status === 'لا يجيب 1' ||
            o.status === 'لا يجيب 2' ||
            o.status === 'لا يجيب 3' ||
            o.status === 'مؤجّل'
          ) {
            bucket.openCount += 1;
          }
        }

        // Distribute oldest unassigned orders first
        const orderedQueue = [...unassigned].reverse();
        let distributedCount = 0;

        for (const orderItem of orderedQueue) {
          let chosen = pool[0];
          let chosenLoad = loadMap.get(chosen.email)!;

          for (let i = 1; i < pool.length; i += 1) {
            const candidate = pool[i];
            const candLoad = loadMap.get(candidate.email)!;
            if (
              candLoad.openCount < chosenLoad.openCount ||
              (candLoad.openCount === chosenLoad.openCount &&
                candLoad.todayCount < chosenLoad.todayCount)
            ) {
              chosen = candidate;
              chosenLoad = candLoad;
            }
          }

          await assignOrderInFirestore(orderItem.id, chosen.email, chosen.name);
          chosenLoad.openCount += 1;
          chosenLoad.todayCount += 1;
          distributedCount += 1;
        }

        if (distributedCount > 0) {
          if (mode === 'manual') playSoftTap();
          writeAudit(
            'order_distribute',
            mode === 'auto'
              ? `توزيع آلي تلقائي (${distributedCount} طلب)`
              : `توزيع يدوي (${distributedCount} طلب)`,
            mode === 'auto'
              ? `توزيع آلي فوري لـ ${distributedCount} طلب جديد بالتساوي على (${pool.map((p) => p.name).join('، ')})`
              : `توزيع يدوي لـ ${distributedCount} طلب غير مسند بالتساوي على (${pool.map((p) => p.name).join('، ')})`
          );
          onShowToast(
            mode === 'auto'
              ? lang === 'ar'
                ? `تم التوزيع الآلي لـ ${distributedCount} طلب جديد على فريق التأكيد ✦`
                : `Auto-assigned ${distributedCount} new order(s) to team ✦`
              : lang === 'ar'
                ? `تم التوزيع اليدوي لـ ${distributedCount} طلب على ${pool.length} مؤكدين ✦`
                : `Manually distributed ${distributedCount} orders across ${pool.length} agents ✦`
          );
        }
        return distributedCount;
      } catch {
        if (mode === 'manual') {
          onShowToast(
            lang === 'ar' ? 'تعذر توزيع الطلبات حالياً.' : 'Failed to distribute orders.'
          );
        }
        return 0;
      } finally {
        autoDistributingRef.current = false;
      }
    },
    [activeConfirmationPool, orders, writeAudit, lang, onShowToast]
  );

  const handleManualDistributeOrders = useCallback(
    () => distributeOrdersFairly('manual'),
    [distributeOrdersFairly]
  );

  // Automatic Real-Time Order Distribution Engine (Default = ON)
  useEffect(() => {
    if (
      !session.authorized ||
      (session.role !== 'owner' && session.role !== 'manager') ||
      !targets.autoDistributeEnabled ||
      ordersLoading ||
      autoDistributingRef.current ||
      activeConfirmationPool.length === 0
    ) {
      return;
    }

    const hasEligibleUnassigned = orders.some(
      (o) =>
        !o.assignedToEmail &&
        !manuallyUnassignedIdsRef.current.has(o.id) &&
        (o.status === 'جديد' ||
          o.status === 'قيد التأكيد' ||
          o.status === 'لا يجيب 1' ||
          o.status === 'لا يجيب 2' ||
          o.status === 'مؤجّل')
    );

    if (!hasEligibleUnassigned) return;

    // Owner runs after 450ms; manager waits 2200ms so owner tab takes priority if both are open
    const delayMs = session.role === 'owner' ? 450 : 2200;
    const timer = window.setTimeout(() => {
      void distributeOrdersFairly('auto');
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    session.authorized,
    session.role,
    targets.autoDistributeEnabled,
    ordersLoading,
    orders,
    activeConfirmationPool.length,
    distributeOrdersFairly,
  ]);

  // SLA Auto-Reassignment Engine: Reassign untouched 'جديد' orders older than slaReassignMinutes
  useEffect(() => {
    if (
      !session.authorized ||
      (session.role !== 'owner' && session.role !== 'manager') ||
      !targets.autoDistributeEnabled ||
      targets.slaReassignMinutes <= 0 ||
      ordersLoading ||
      activeConfirmationPool.length < 2
    ) {
      return;
    }

    const runSlaCheck = async () => {
      const nowMs = Date.now();
      const thresholdMs = targets.slaReassignMinutes * 60 * 1000;
      const staleOrders = orders.filter((o) => {
        if (o.status !== 'جديد' || !o.assignedToEmail) return false;
        const lastReassign = slaReassignedAtRef.current.get(o.id);
        if (lastReassign && nowMs - lastReassign < thresholdMs) return false;
        const parsedMs = Date.parse(o.date.replace(' ', 'T'));
        if (!Number.isFinite(parsedMs)) return false;
        return nowMs - parsedMs >= thresholdMs;
      });

      if (staleOrders.length === 0) return;

      for (const stale of staleOrders.slice(0, 5)) {
        const currentEmail = (stale.assignedToEmail || '').toLowerCase();
        const alternatives = activeConfirmationPool.filter((p) => p.email !== currentEmail);
        if (alternatives.length === 0) continue;

        // Pick least-loaded alternative
        const openCounts = new Map<string, number>();
        alternatives.forEach((a) => openCounts.set(a.email, 0));
        for (const o of orders) {
          const ae = (o.assignedToEmail || '').toLowerCase();
          if (
            openCounts.has(ae) &&
            (o.status === 'جديد' ||
              o.status === 'قيد التأكيد' ||
              o.status === 'لا يجيب 1' ||
              o.status === 'لا يجيب 2' ||
              o.status === 'مؤجّل')
          ) {
            openCounts.set(ae, (openCounts.get(ae) || 0) + 1);
          }
        }
        const chosen = [...alternatives].sort(
          (a, b) => (openCounts.get(a.email) || 0) - (openCounts.get(b.email) || 0)
        )[0];

        slaReassignedAtRef.current.set(stale.id, nowMs);
        try {
          await assignOrderInFirestore(stale.id, chosen.email, chosen.name);
          writeAudit(
            'order_transfer',
            `إعادة توزيع SLA #${stale.id}`,
            `تأخر فتح الطلب أكثر من ${targets.slaReassignMinutes} دقيقة — أُعيد إسناده تلقائياً من (${stale.assignedToName || currentEmail}) إلى (${chosen.name})`,
            stale.id
          );
        } catch {
          // ignore transient network failure
        }
      }
    };

    const intervalId = window.setInterval(() => {
      void runSlaCheck();
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, [
    session.authorized,
    session.role,
    targets.autoDistributeEnabled,
    targets.slaReassignMinutes,
    ordersLoading,
    orders,
    activeConfirmationPool,
    writeAudit,
  ]);

  const handleMoveOrdersToStage = useCallback(
    async (orderIds: string[], nextStatus: 'قيد التغليف' | 'قيد التوصيل') => {
      let moved = 0;
      for (const id of orderIds) {
        const target = orders.find((o) => o.id === id);
        if (!target || target.status === nextStatus) continue;
        await updateOrderStatusInFirestore(id, nextStatus, {
          actorName: session.name,
          actorEmail: session.email,
          agentNote: target.agentNote,
          existingLog: target.activityLog,
          stockDeducted: target.stockDeducted,
        });
        moved += 1;
      }
      if (moved > 0) {
        writeAudit(
          'order_status',
          `تحديث جماعي (${moved} طلب)`,
          `نقل ${moved} طلبات دفعة واحدة إلى مرحلة "${nextStatus}"`
        );
        onShowToast(
          lang === 'ar'
            ? `تم نقل ${moved} طلبات إلى مرحلة "${nextStatus}" ✦`
            : `Moved ${moved} orders to "${nextStatus}" ✦`
        );
      }
    },
    [orders, session.name, session.email, writeAudit, lang, onShowToast]
  );

  const handleLogLabelPrint = useCallback(
    (order: OrderRecord) => {
      writeAudit(
        'label_print',
        `بوليصة #${order.id}`,
        `طباعة بوليصة الشحن للزبون ${order.customer.name} (${order.customer.city}) — المبلغ: ${order.total} MAD`,
        order.id
      );
    },
    [writeAudit]
  );

  const handleLogBatchPrint = useCallback(
    (printedOrders: OrderRecord[]) => {
      if (printedOrders.length === 0) return;
      writeAudit(
        'label_print',
        `طباعة جماعية (${printedOrders.length} بوليصة)`,
        `طباعة ${printedOrders.length} بوليصة شحن 10×15 للطلبات: ${printedOrders
          .slice(0, 6)
          .map((o) => `#${o.id}`)
          .join('، ')}`
      );
    },
    [writeAudit]
  );

  const handleCreateManualOrder = useCallback(
    async (params: {
      order: OrderRecord;
      orderSource: OrderSource;
      initialStatus: 'جديد' | 'تم التأكيد';
      agentNote?: string;
      recoveredCartId?: string;
    }) => {
      try {
        await createManualOrderInFirestore({
          order: params.order,
          orderSource: params.orderSource,
          initialStatus: params.initialStatus,
          agentNote: params.agentNote,
          actorName: session.name,
          actorEmail: session.email,
        });
        if (params.recoveredCartId) {
          await updateAbandonedCartStatusInFirestore(
            params.recoveredCartId,
            'recovered',
            `تم التحويل إلى الطلب #${params.order.id}`
          ).catch(() => {});
          writeAudit(
            'abandoned_update',
            `استرجاع سلة ${params.recoveredCartId}`,
            `تحويل سلة متروكة للزبون ${params.order.customer.name} إلى طلب مؤكد #${params.order.id}`,
            params.recoveredCartId
          );
        }
        playOrderSuccessChord();
        writeAudit(
          params.initialStatus === 'تم التأكيد' ? 'order_confirm' : 'order_status',
          `طلب يدوي #${params.order.id}`,
          `تسجيل طلب يدوي (${params.orderSource}) للزبون ${params.order.customer.name} بقيمة ${params.order.total} MAD بحالة "${params.initialStatus}"`,
          params.order.id
        );
        onShowToast(
          lang === 'ar'
            ? `تم تسجيل الطلب اليدوي #${params.order.id} بنجاح ✦`
            : `Manual order #${params.order.id} saved ✦`
        );
      } catch {
        onShowToast(lang === 'ar' ? 'تعذر حفظ الطلب اليدوي.' : 'Failed to create manual order.');
      }
    },
    [session.name, session.email, writeAudit, lang, onShowToast]
  );

  const handleSettleOrderCourier = useCallback(
    async (orderId: string, settled: boolean, courierName?: string) => {
      try {
        await settleOrderCourierCashInFirestore(orderId, settled, courierName);
        playSoftTap();
        writeAudit(
          'courier_settle',
          `طلب #${orderId}`,
          settled
            ? `تأكيد استلام كاش COD من شركة التوصيل${courierName ? ` (${courierName})` : ''}`
            : `إعادة فتح تسوية الكاش للطلب #${orderId}`,
          orderId
        );
        onShowToast(
          settled
            ? lang === 'ar'
              ? `تم تأكيد تسوية كاش الطلب #${orderId} ✦`
              : `Settled COD cash for #${orderId} ✦`
            : lang === 'ar'
              ? `تمت إعادة الطلب #${orderId} لقائمة الانتظار.`
              : `Reopened settlement for #${orderId}.`
        );
      } catch {
        onShowToast(
          lang === 'ar'
            ? 'تعذر تحديث حالة تسوية شركة التوصيل.'
            : 'Failed to update courier settlement.'
        );
      }
    },
    [writeAudit, lang, onShowToast]
  );

  const handleBatchSettleCourier = useCallback(
    async (orderIds: string[], courierName?: string) => {
      if (orderIds.length === 0) return;
      const label = courierName?.trim() || 'شركة التوصيل';
      try {
        const count = await batchSettleOrdersCourierCashInFirestore(
          orderIds,
          courierName
        );
        playOrderSuccessChord();
        writeAudit(
          'courier_settle',
          `تسوية جماعية (${count} طلب)`,
          `استلام كاش COD دفعة واحدة عبر ${label} لـ ${count} طلبات مُسلّمة`
        );
        onShowToast(
          lang === 'ar'
            ? `تم تأكيد استلام كاش ${count} طلبات عبر ${label} ✦`
            : `Settled ${count} orders via ${label} ✦`
        );
      } catch {
        onShowToast(
          lang === 'ar'
            ? 'تعذر تنفيذ التسوية الجماعية.'
            : 'Failed batch courier settlement.'
        );
      }
    },
    [writeAudit, lang, onShowToast]
  );

  const handleJumpToOrder = useCallback((orderId: string) => {
    setFocusedOrderId(orderId);
    setActiveTab('orders');
    setGlobalSearch('');
    setGlobalSearchOpen(false);
  }, []);

  const handleBulkPrintLabels = useCallback((orderIds: string[]) => {
    setPreselectedLabelOrderIds(orderIds);
    setActiveTab('fulfillment');
  }, []);

  const handleSaveTargets = useCallback(
    async (next: StudioTargetsConfig) => {
      try {
        const saved = await saveStudioTargetsConfig(next, shippingFee);
        setTargets(saved);
        onShowToast(
          lang === 'ar' ? 'تم حفظ الأهداف وإعدادات العمولات.' : 'Targets & commission saved.'
        );
      } catch {
        onShowToast(lang === 'ar' ? 'تعذر حفظ الأهداف.' : 'Failed to save targets.');
      }
    },
    [shippingFee, lang, onShowToast]
  );

  const handleToggleAutoDistribute = useCallback(
    async (enabled: boolean) => {
      if (session.role !== 'owner') return;
      try {
        if (enabled) {
          manuallyUnassignedIdsRef.current.clear();
        }
        const saved = await saveStudioTargetsConfig(
          { ...targets, autoDistributeEnabled: enabled },
          shippingFee
        );
        setTargets(saved);
        playSoftTap();
        writeAudit(
          'order_distribute',
          enabled ? 'تفعيل التوزيع الآلي' : 'تبديل للوضع اليدوي',
          enabled
            ? 'تم تفعيل التوزيع الآلي للطلبات الجديدة بالتساوي على فريق التأكيد'
            : 'تم إيقاف التوزيع الآلي مؤقتاً والانتقال للتوزيع اليدوي'
        );
        onShowToast(
          enabled
            ? lang === 'ar'
              ? 'تم تفعيل التوزيع الآلي للطلبات الجديدة ✓'
              : 'Automatic order distribution enabled ✓'
            : lang === 'ar'
              ? 'تم التحويل إلى الوضع اليدوي (يمكنك التوزيع بالزر في أي وقت).'
              : 'Switched to manual distribution mode.'
        );
      } catch {
        onShowToast(
          lang === 'ar' ? 'تعذر تحديث إعداد التوزيع.' : 'Failed to update distribution mode.'
        );
      }
    },
    [session.role, targets, shippingFee, writeAudit, lang, onShowToast]
  );

  const handleToggleOwnerInConfirmPool = useCallback(
    async (enabled: boolean) => {
      if (session.role !== 'owner') return;
      try {
        const saved = await saveStudioTargetsConfig(
          { ...targets, ownerInConfirmPool: enabled },
          shippingFee
        );
        setTargets(saved);
        playSoftTap();
        writeAudit(
          'order_distribute',
          enabled ? 'انضمام المالك للتأكيد' : 'انسحاب المالك من التوزيع',
          enabled
            ? 'تمت إضافة المالك ضمن فريق التوزيع الآلي لتأكيد الطلبات وقت الضغط'
            : 'تمت إزالة المالك من التوزيع الآلي للطلبات (الطلبات تُوزّع على عمال التأكيد فقط)'
        );
        onShowToast(
          enabled
            ? lang === 'ar'
              ? 'تمت إضافتك كعامل تأكيد مع الفريق (مع بقاء كامل صلاحيات المالك) ✦'
              : 'You joined the confirmation pool while keeping full Owner access ✦'
            : lang === 'ar'
              ? 'تم إيقاف استلامك للطلبات الآلية — التوزيع الآن على فريق التأكيد فقط.'
              : 'Removed Owner from auto-distribution pool.'
        );
      } catch {
        onShowToast(
          lang === 'ar' ? 'تعذر تحديث حالة مشاركة المالك.' : 'Failed to update owner confirmer mode.'
        );
      }
    },
    [session.role, targets, shippingFee, writeAudit, lang, onShowToast]
  );

  const handleDeductOrderFromInventory = useCallback(
    async (order: OrderRecord, silent = false) => {
      if (order.stockDeducted) return;
      try {
        let deductedTotal = 0;
        const sizeToCat: Record<string, InventoryCategory> = {
          '30ml': 'bottle_30',
          '50ml': 'bottle_50',
          '100ml': 'bottle_100',
        };

        for (const item of order.items) {
          const isPack = Boolean(item.packSummary);
          const bottleQty = isPack ? item.qty * 4 : item.qty;
          const targetCat = sizeToCat[item.size] || 'bottle_50';
          const matchedBottle = inventory.find((inv) => inv.category === targetCat);
          if (matchedBottle) {
            await adjustInventoryQuantityInFirestore(
              matchedBottle.id,
              Math.max(0, matchedBottle.quantity - bottleQty),
              session.name
            );
            deductedTotal += bottleQty;
          }
          const matchedPerfume = inventory.find(
            (inv) =>
              inv.category === 'perfume' &&
              (inv.sku?.toUpperCase() === item.displaySku.toUpperCase() ||
                inv.name.toLowerCase().includes(item.name.toLowerCase()))
          );
          if (matchedPerfume) {
            await adjustInventoryQuantityInFirestore(
              matchedPerfume.id,
              Math.max(0, matchedPerfume.quantity - item.qty),
              session.name
            );
            deductedTotal += item.qty;
          }
        }

        const packaging = inventory.find((inv) => inv.category === 'packaging');
        if (packaging) {
          await adjustInventoryQuantityInFirestore(
            packaging.id,
            Math.max(0, packaging.quantity - 1),
            session.name
          );
        }

        await updateOrderStatusInFirestore(order.id, order.status, {
          actorName: session.name,
          actorEmail: session.email,
          agentNote: order.agentNote,
          existingLog: order.activityLog,
          stockDeducted: true,
        });

        if (!silent) {
          onShowToast(
            lang === 'ar'
              ? `تم خصم مستلزمات الطلب #${order.id} من المخزون (${deductedTotal || 1} وحدة).`
              : `Deducted order #${order.id} from inventory.`
          );
        }
      } catch {
        if (!silent) {
          onShowToast(
            lang === 'ar' ? 'تعذر خصم المخزون.' : 'Failed to deduct stock.'
          );
        }
      }
    },
    [inventory, session.name, session.email, lang, onShowToast]
  );

  const handleRestoreOrderToInventory = useCallback(
    async (order: OrderRecord, silent = false) => {
      if (!order.stockDeducted) return;
      try {
        let restoredTotal = 0;
        const sizeToCat: Record<string, InventoryCategory> = {
          '30ml': 'bottle_30',
          '50ml': 'bottle_50',
          '100ml': 'bottle_100',
        };

        for (const item of order.items) {
          const isPack = Boolean(item.packSummary);
          const bottleQty = isPack ? item.qty * 4 : item.qty;
          const targetCat = sizeToCat[item.size] || 'bottle_50';
          const matchedBottle = inventory.find((inv) => inv.category === targetCat);
          if (matchedBottle) {
            await adjustInventoryQuantityInFirestore(
              matchedBottle.id,
              matchedBottle.quantity + bottleQty,
              session.name
            );
            restoredTotal += bottleQty;
          }
          const matchedPerfume = inventory.find(
            (inv) =>
              inv.category === 'perfume' &&
              (inv.sku?.toUpperCase() === item.displaySku.toUpperCase() ||
                inv.name.toLowerCase().includes(item.name.toLowerCase()))
          );
          if (matchedPerfume) {
            await adjustInventoryQuantityInFirestore(
              matchedPerfume.id,
              matchedPerfume.quantity + item.qty,
              session.name
            );
            restoredTotal += item.qty;
          }
        }

        const packaging = inventory.find((inv) => inv.category === 'packaging');
        if (packaging) {
          await adjustInventoryQuantityInFirestore(
            packaging.id,
            packaging.quantity + 1,
            session.name
          );
        }

        await updateOrderStatusInFirestore(order.id, order.status, {
          actorName: session.name,
          actorEmail: session.email,
          agentNote: order.agentNote,
          existingLog: order.activityLog,
          stockDeducted: false,
        });

        writeAudit(
          'inventory_update',
          `إرجاع ستوك #${order.id}`,
          `إرجاع مستلزمات الطلب المرتجع/الملغي #${order.id} إلى المخزون (${restoredTotal || 1} وحدة)`,
          order.id
        );

        if (!silent) {
          onShowToast(
            lang === 'ar'
              ? `تم إرجاع مستلزمات الطلب #${order.id} إلى المخزون ✓`
              : `Restored stock for #${order.id} ✓`
          );
        }
      } catch {
        if (!silent) {
          onShowToast(
            lang === 'ar' ? 'تعذر إرجاع المخزون.' : 'Failed to restore stock.'
          );
        }
      }
    },
    [inventory, session.name, session.email, writeAudit, lang, onShowToast]
  );

  // Automatic Stock Deduction (on Confirm/Packaging) & Restoration (on Retour/Cancel) Engine
  useEffect(() => {
    if (
      !session.authorized ||
      (session.role !== 'owner' && session.role !== 'manager') ||
      !targets.autoStockEnabled ||
      ordersLoading ||
      inventory.length === 0 ||
      autoStockSyncingRef.current
    ) {
      return;
    }

    const toDeduct = orders.find(
      (o) =>
        !o.stockDeducted &&
        (o.status === 'تم التأكيد' || o.status === 'قيد التغليف') &&
        !autoStockHandledRef.current.has(`deduct:${o.id}`)
    );

    const toRestore = orders.find(
      (o) =>
        o.stockDeducted &&
        (o.status === 'روتور' || o.status === 'ملغي') &&
        !autoStockHandledRef.current.has(`restore:${o.id}`)
    );

    if (!toDeduct && !toRestore) return;

    const delayMs = session.role === 'owner' ? 600 : 2500;
    const timer = window.setTimeout(async () => {
      if (autoStockSyncingRef.current) return;
      autoStockSyncingRef.current = true;
      try {
        if (toDeduct) {
          autoStockHandledRef.current.add(`deduct:${toDeduct.id}`);
          await handleDeductOrderFromInventory(toDeduct, true);
        } else if (toRestore) {
          autoStockHandledRef.current.add(`restore:${toRestore.id}`);
          await handleRestoreOrderToInventory(toRestore, true);
        }
      } finally {
        autoStockSyncingRef.current = false;
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    session.authorized,
    session.role,
    targets.autoStockEnabled,
    ordersLoading,
    orders,
    inventory.length,
    handleDeductOrderFromInventory,
    handleRestoreOrderToInventory,
  ]);

  const handleEditOrderDetails = useCallback(
    async (params: {
      order: OrderRecord;
      customerName: string;
      customerPhone: string;
      customerCity: string;
      customerAddress: string;
      giftNote: string;
      items: OrderRecord['items'];
      subtotal: number;
      shipping: number;
      discount: number;
      changeSummary: string;
    }) => {
      try {
        await editOrderDetailsInFirestore({
          orderId: params.order.id,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          customerCity: params.customerCity,
          customerAddress: params.customerAddress,
          giftNote: params.giftNote,
          items: params.items,
          subtotal: params.subtotal,
          shipping: params.shipping,
          discount: params.discount,
          couponCode: params.order.couponCode,
          currentStatus: params.order.status,
          existingLog: params.order.activityLog,
          actorName: session.name,
          actorEmail: session.email,
          changeSummary: params.changeSummary,
        });
        playOrderSuccessChord();
        writeAudit(
          'order_status',
          `تعديل طلب #${params.order.id}`,
          params.changeSummary,
          params.order.id
        );
        onShowToast(
          lang === 'ar'
            ? `تم تحديث الطلب #${params.order.id} بنجاح ✦`
            : `Order #${params.order.id} updated ✦`
        );
      } catch {
        onShowToast(
          lang === 'ar' ? 'تعذر حفظ تعديلات الطلب.' : 'Failed to save order edits.'
        );
      }
    },
    [session.name, session.email, writeAudit, lang, onShowToast]
  );

  const handleBulkCourierImport = useCallback(
    async (params: {
      updates: Array<{ order: OrderRecord; nextStatus: OrderStatus }>;
      settleDeliveredCash: boolean;
      courierName: string;
    }): Promise<number> => {
      let updatedCount = 0;
      const deliveredIdsToSettle: string[] = [];

      for (const entry of params.updates) {
        try {
          await updateOrderStatusInFirestore(entry.order.id, entry.nextStatus, {
            actorName: session.name,
            actorEmail: session.email,
            agentNote: entry.order.agentNote,
            existingLog: entry.order.activityLog,
            stockDeducted: entry.order.stockDeducted,
            assignedToEmail: entry.order.assignedToEmail,
            assignedToName: entry.order.assignedToName,
          });
          updatedCount += 1;
          if (entry.nextStatus === 'تم التسليم' && !entry.order.courierSettled) {
            deliveredIdsToSettle.push(entry.order.id);
          }
        } catch {
          // continue remaining rows
        }
      }

      if (
        params.settleDeliveredCash &&
        deliveredIdsToSettle.length > 0 &&
        session.role === 'owner'
      ) {
        await batchSettleOrdersCourierCashInFirestore(
          deliveredIdsToSettle,
          params.courierName
        ).catch(() => {});
      }

      if (updatedCount > 0) {
        playOrderSuccessChord();
        writeAudit(
          'order_status',
          `استيراد CSV (${params.courierName})`,
          `تحديث جماعي لحالات ${updatedCount} طلب عبر ملف ${params.courierName}${
            params.settleDeliveredCash && deliveredIdsToSettle.length > 0
              ? ` + تسوية كاش ${deliveredIdsToSettle.length} طلب مُسلّم`
              : ''
          }`
        );
        onShowToast(
          lang === 'ar'
            ? `تم تحديث ${updatedCount} طلب دفعة واحدة من ملف ${params.courierName} ✦`
            : `Updated ${updatedCount} orders from ${params.courierName} CSV ✦`
        );
      }

      return updatedCount;
    },
    [session.name, session.email, session.role, writeAudit, lang, onShowToast]
  );

  const handleToggleAutoStock = useCallback(
    async (enabled: boolean) => {
      if (session.role !== 'owner') return;
      try {
        const saved = await saveStudioTargetsConfig(
          { ...targets, autoStockEnabled: enabled },
          shippingFee
        );
        setTargets(saved);
        playSoftTap();
        onShowToast(
          enabled
            ? lang === 'ar'
              ? 'تم تفعيل الخصم والإرجاع التلقائي للمخزون ✓'
              : 'Automatic stock sync enabled ✓'
            : lang === 'ar'
              ? 'تم إيقاف الخصم التلقائي للمخزون.'
              : 'Automatic stock sync paused.'
        );
      } catch {
        onShowToast(
          lang === 'ar' ? 'تعذر تحديث إعداد المخزون.' : 'Failed to update auto-stock.'
        );
      }
    },
    [session.role, targets, shippingFee, lang, onShowToast]
  );

  const handleChangeSlaMinutes = useCallback(
    async (minutes: number) => {
      if (session.role !== 'owner') return;
      try {
        const saved = await saveStudioTargetsConfig(
          { ...targets, slaReassignMinutes: minutes },
          shippingFee
        );
        setTargets(saved);
        playSoftTap();
        onShowToast(
          minutes > 0
            ? lang === 'ar'
              ? `تم ضبط إعادة التوزيع التلقائية للمتأخرة على ${minutes} دقيقة ✓`
              : `SLA auto-reassign set to ${minutes}m ✓`
            : lang === 'ar'
              ? 'تم إيقاف إعادة التوزيع التلقائية للمتأخرة.'
              : 'SLA auto-reassign disabled.'
        );
      } catch {
        onShowToast(
          lang === 'ar' ? 'تعذر حفظ مهلة إعادة التوزيع.' : 'Failed to save SLA setting.'
        );
      }
    },
    [session.role, targets, shippingFee, lang, onShowToast]
  );

  const handleToggleStaffAvailability = useCallback(
    async (member: StaffMember) => {
      const nextAvailable = member.availableForAutoAssign === false;
      try {
        await setStaffAvailabilityInFirestore(member.email, nextAvailable);
        playSoftTap();
        onShowToast(
          nextAvailable
            ? lang === 'ar'
              ? `${member.name} أصبح «متاح ✓» لاستلام الطلبات الآلية.`
              : `${member.name} is now Available ✓`
            : lang === 'ar'
              ? `${member.name} في «استراحة ☕» (مُستثنى مؤقتاً من التوزيع الآلي).`
              : `${member.name} is now On Break ☕`
        );
      } catch {
        onShowToast(
          lang === 'ar' ? 'تعذر تحديث حالة التوفر.' : 'Failed to update availability.'
        );
      }
    },
    [lang, onShowToast]
  );

  const handleToggleOwnBreakStatus = useCallback(async () => {
    if (session.isBootstrappedOwner) {
      await handleToggleOwnerInConfirmPool(!targets.ownerInConfirmPool);
      return;
    }
    const nextVal = !myAvailability;
    try {
      await setStaffAvailabilityInFirestore(session.email, nextVal);
      setMyAvailability(nextVal);
      playSoftTap();
      onShowToast(
        nextVal
          ? lang === 'ar'
            ? 'حالتك الآن: متاح ✓ — ستستلم الطلبات الآلية الجديدة.'
            : 'Status: Available ✓ — receiving auto-assigned orders.'
          : lang === 'ar'
            ? 'حالتك الآن: في استراحة ☕ — تم إيقاف التوزيع الآلي عليك مؤقتاً.'
            : 'Status: On Break ☕ — paused from auto-assignment.'
      );
    } catch {
      onShowToast(
        lang === 'ar' ? 'تعذر تحديث حالتك حالياً.' : 'Failed to update status.'
      );
    }
  }, [
    session.isBootstrappedOwner,
    session.email,
    targets.ownerInConfirmPool,
    myAvailability,
    handleToggleOwnerInConfirmPool,
    lang,
    onShowToast,
  ]);

  // Cleanly removed inline dashboardStats (now computed inside AdminExecutiveHome)

  // ============================================================================
  // STANDALONE AUTH GATE (Unauthenticated or Unauthorized)
  // ============================================================================
  if (!authReady || sessionLoading) {
    return (
      <div className="min-h-screen bg-theme-page text-theme-primary flex flex-col items-center justify-center p-6">
        <div className="w-14 h-16 mb-4 animate-pulse">
          <SmartAssetImage
            slotKey={theme === 'dark' ? 'monogramDark' : 'monogramLight'}
            customAssets={customAssets}
            alt="Maison Harmane Studio"
            className="w-full h-full object-contain"
            isLogo
            blendLogos={blendLogos}
            fallbackType="monogram"
            theme={theme}
          />
        </div>
        <div className="text-xs font-bold text-theme-gold tracking-widest uppercase">
          Maison Harmane Studio
        </div>
      </div>
    );
  }

  if (!session.authorized || !session.role) {
    return (
      <div className="min-h-screen bg-theme-page text-theme-primary flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md rounded-3xl border border-theme-strong bg-theme-card p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-16 h-20 flex items-center justify-center">
              <SmartAssetImage
                slotKey={theme === 'dark' ? 'monogramDark' : 'monogramLight'}
                customAssets={customAssets}
                alt="Maison Harmane Studio"
                className="w-full h-full object-contain drop-shadow-[0_4px_16px_rgba(212,175,55,0.3)]"
                isLogo
                blendLogos={blendLogos}
                fallbackType="monogram"
                theme={theme}
              />
            </div>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-theme-gold">
                Standalone Operations App
              </div>
              <h1 className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary">
                Admin Maison Harmane Studio
              </h1>
              <p className="mt-1.5 text-xs text-theme-muted leading-relaxed">
                {lang === 'ar'
                  ? 'تطبيق الإدارة المستقل لمتجر ميزون حرمن — مزامنة لحظية كاملة مع Firestore للطلبات، المنتجات، العروض، المخزون، وصلاحيات الفريق.'
                  : 'Standalone operations workspace synced live via Firestore with Maison Harmane storefront (orders, products, stock & team roles).'}
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 text-[10px] font-extrabold text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  {lang === 'ar'
                    ? 'متصل بقاعدة بيانات متجر Maison Harmane لحظياً'
                    : 'Live-Synced with Maison Harmane Firestore'}
                </span>
              </div>
            </div>
          </div>

          {isInAppBrowser && (
            <div className="rounded-2xl border border-amber-500/45 bg-amber-500/12 p-3.5 text-xs text-amber-200 space-y-2.5">
              <div className="font-extrabold flex items-center gap-1.5 text-amber-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? `أنت تفتح الرابط داخل متصفح ${inAppBrowserName}`
                    : `Opened inside ${inAppBrowserName}`}
                </span>
              </div>
              <p className="leading-relaxed text-theme-secondary">
                {lang === 'ar'
                  ? 'Google يمنع تسجيل الدخول داخل متصفحات واتساب وإنستغرام وفيسبوك. انسخ الرابط أدناه وافتحه مباشرة في متصفح Chrome أو Safari على هاتفك.'
                  : 'Google blocks sign-in inside in-app browsers. Copy the link below and open it in Chrome or Safari.'}
              </p>
              <button
                type="button"
                onClick={() => void handleCopyPublicAdminLink()}
                className="w-full py-2.5 px-3 rounded-xl btn-gold text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedAuthUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تم النسخ — افتحه في Chrome / Safari' : 'Copied — Open in Chrome / Safari'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'نسخ الرابط للفتح في Chrome / Safari' : 'Copy Link for Chrome / Safari'}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {(authError || (authUser && !session.authorized)) && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  {authUser && !session.authorized
                    ? lang === 'ar'
                      ? 'حساب غير مصرح له بالدخول'
                      : 'Unauthorized Account'
                    : lang === 'ar'
                      ? 'تنبيه تسجيل الدخول'
                      : 'Sign-In Notice'}
                </span>
              </div>
              <p className="leading-relaxed">
                {authError ||
                  (lang === 'ar'
                    ? `الحساب (${authUser?.email}) غير مسجل ضمن فريق ميزون حرمن. إذا كنت مديراً أو مؤكّد طلبات، أرسل هذا البريد للمالك لإضافتك.`
                    : `${authUser?.email} is not registered in the team roster.`)}
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleSignIn()}
              className="w-full btn-gold py-3.5 px-5 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {signingIn
                  ? lang === 'ar'
                    ? 'جاري التحقق...'
                    : 'Verifying...'
                  : lang === 'ar'
                    ? 'تسجيل الدخول بحساب Google'
                    : 'Sign in with Google'}
              </span>
            </button>

            {offerRedirectFallback && !isInIframe && (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleGoogleRedirectSignIn()}
                className="w-full py-2.5 px-4 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 text-xs font-extrabold text-theme-gold hover:bg-[#D4AF37]/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? 'الدخول المباشر للجوال (بدون نافذة منبثقة)'
                    : 'Direct Mobile Sign-In (No Popup)'}
                </span>
              </button>
            )}

            {authUser && (
              <button
                type="button"
                onClick={() => void signOutOwner()}
                className="w-full py-2.5 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-primary cursor-pointer"
              >
                {lang === 'ar'
                  ? 'تبديل حساب Google آخر'
                  : 'Switch Google Account'}
              </button>
            )}

            {!isStandaloneApp && (
              <button
                type="button"
                onClick={() => void handleInstallAdminApp()}
                className="w-full py-2.5 rounded-xl border border-theme-strong bg-theme-elevated text-xs font-bold text-theme-gold hover:bg-[#D4AF37]/10 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? 'تثبيت لوحة الإدارة كتطبيق مستقل'
                    : 'Install Studio as Standalone App'}
                </span>
              </button>
            )}

            {isDevPreviewHost && (
              <button
                type="button"
                onClick={() => void handleCopyPublicAdminLink()}
                className="w-full py-2 rounded-xl border border-theme bg-theme-card text-[11px] font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedAuthUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{lang === 'ar' ? 'تم نسخ رابط الهاتف ✓' : 'Copied Phone Link ✓'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'نسخ رابط الدخول من الهاتف' : 'Copy Mobile Access Link'}</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-theme flex items-center justify-between text-[11px] text-theme-muted">
            {onOpenStorefront ? (
              <button
                type="button"
                onClick={onOpenStorefront}
                className="inline-flex items-center gap-1 hover:text-theme-gold cursor-pointer"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'فتح متجر ميزون حرمن' : 'Open Storefront'}</span>
              </button>
            ) : (
              <a
                href={storefrontUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-theme-gold cursor-pointer"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'فتح متجر ميزون حرمن' : 'Open Storefront'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1 hover:text-theme-gold cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>

        <PWAInstallGuideModal
          open={installGuideOpen}
          onClose={() => setInstallGuideOpen(false)}
          lang={lang}
          appName="Admin Maison Harmane Studio"
          targetPath={adminPath}
        />
      </div>
    );
  }

  // ============================================================================
  // AUTHORIZED STANDALONE STUDIO SHELL
  // ============================================================================
  const activeNavMeta = navItems.find((n) => n.id === activeTab) || navItems[0];
  const roleLabel =
    session.role === 'owner'
      ? lang === 'ar'
        ? 'مالك المتجر'
        : 'Owner'
      : session.role === 'manager'
        ? lang === 'ar'
          ? 'مدير المتجر'
          : 'Manager'
        : lang === 'ar'
          ? 'مؤكّد الطلبات'
          : 'Confirmer';

  return (
    <div className="min-h-screen bg-theme-page text-theme-primary flex overflow-x-clip">
      {/* DESKTOP FIXED SIDEBAR */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-e border-theme bg-theme-elevated sticky top-0 h-screen">
        <div className="p-5 border-b border-theme flex items-center gap-3">
          <div className="w-9 h-11 shrink-0 flex items-center justify-center">
            <SmartAssetImage
              slotKey={theme === 'dark' ? 'monogramDark' : 'monogramLight'}
              customAssets={customAssets}
              alt="Maison Harmane Studio"
              className="w-full h-full object-contain"
              isLogo
              blendLogos={blendLogos}
              fallbackType="monogram"
              theme={theme}
            />
          </div>
          <div className="min-w-0">
            <div className="font-serif-luxury text-sm font-bold text-theme-gold tracking-wider truncate">
              HARMANE STUDIO
            </div>
            <div className="text-[10px] font-bold text-theme-muted truncate">
              {roleLabel} · {session.name}
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-[9px] font-extrabold text-emerald-500">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{lang === 'ar' ? 'تطبيق مستقل · متزامن مع الموقع' : 'Standalone · Synced Live'}</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSoftTap();
                  setActiveTab(item.id);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#050505]'
                    : 'text-theme-secondary hover:bg-theme-card hover:text-theme-primary'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {lang === 'ar' ? item.labelAr : item.labelEn}
                  </span>
                </span>
                {item.badge && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                      active
                        ? 'bg-[#050505]/20 text-[#050505]'
                        : 'bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-theme space-y-2">
          {!isStandaloneApp && (
            <button
              type="button"
              onClick={() => void handleInstallAdminApp()}
              className="w-full py-2 px-3 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'تثبيت كتطبيق' : 'Install Studio App'}</span>
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <a
              href={storefrontUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={
                lang === 'ar'
                  ? 'فتح متجر ميزون حرمن العام للزبناء في نافذة مستقلة مع إبقاء التطبيق مفتوحاً'
                  : 'Open customer storefront in a separate window'
              }
              className="flex-1 py-2 px-2.5 rounded-xl border border-theme bg-theme-card text-[11px] font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center justify-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'فتح المتجر' : 'Storefront'}</span>
            </a>
            <button
              type="button"
              onClick={() => void signOutOwner()}
              className="py-2 px-2.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              title={lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* TOP BAR WITH GLOBAL INSTANT QUICK SEARCH */}
        <header className="sticky top-0 z-30 border-b border-theme bg-theme-elevated/95 backdrop-blur-md px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Studio Menu"
              className="lg:hidden p-2 rounded-xl border border-theme bg-theme-card text-theme-primary cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-theme-primary truncate">
                {activeNavMeta
                  ? lang === 'ar'
                    ? activeNavMeta.labelAr
                    : activeNavMeta.labelEn
                  : 'Maison Harmane Studio'}
              </h1>
              <div className="text-[10px] text-theme-muted hidden sm:block truncate">
                {session.email} · {roleLabel}
              </div>
            </div>
          </div>

          {/* Global Instant Quick Search (Orders by Phone, Name, City, or #MH-ID) */}
          <div className="relative flex-1 max-w-md hidden md:block">
            <Search className="w-3.5 h-3.5 text-theme-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={globalSearch}
              onFocus={() => setGlobalSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setGlobalSearchOpen(false), 180)}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                setGlobalSearchOpen(true);
              }}
              placeholder={
                lang === 'ar'
                  ? 'بحث سريع في كل الطلبات (هاتف، اسم، مدينة، #MH)...'
                  : 'Quick search any order (phone, name, city, #MH)...'
              }
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />

            {globalSearchOpen && globalSearch.trim().length >= 2 && (
              <div className="absolute top-full mt-1.5 inset-x-0 rounded-2xl border border-theme-strong bg-theme-elevated shadow-2xl overflow-hidden z-40">
                {quickSearchMatches.length === 0 ? (
                  <div className="p-3.5 text-center text-xs text-theme-muted">
                    {lang === 'ar' ? 'لا توجد نتائج مطابقة.' : 'No matching orders.'}
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {quickSearchMatches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onMouseDown={() => handleJumpToOrder(m.id)}
                        className="w-full px-3.5 py-2.5 text-start hover:bg-theme-card flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-theme-primary truncate">
                            {m.customer.name} ·{' '}
                            <span className="text-theme-muted font-normal">{m.customer.city}</span>
                          </div>
                          <div className="text-[10px] font-mono text-theme-muted" dir="ltr">
                            #{m.id} · {m.customer.phone} · {m.status}
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-theme-gold tabular-nums shrink-0">
                          {m.total} MAD
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Agent Available / Break Toggle (or Owner Confirm Pool Toggle) */}
            <button
              type="button"
              onClick={() => void handleToggleOwnBreakStatus()}
              title={
                session.isBootstrappedOwner
                  ? lang === 'ar'
                    ? 'تفعيل/إيقاف استلامك للطلبات الآلية كعامل تأكيد وقت الضغط'
                    : 'Toggle joining the confirmation pool during peak traffic'
                  : lang === 'ar'
                    ? 'تبديل حالتك بين متاح وفي استراحة لإيقاف استلام الطلبات الآلية مؤقتاً'
                    : 'Toggle Available vs On Break for automatic order assignment'
              }
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                (session.isBootstrappedOwner ? targets.ownerInConfirmPool : myAvailability)
                  ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-500 hover:bg-emerald-500/20'
                  : 'border-orange-500/45 bg-orange-500/12 text-orange-400 hover:bg-orange-500/20'
              }`}
            >
              {(session.isBootstrappedOwner ? targets.ownerInConfirmPool : myAvailability) ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="hidden sm:inline">
                    {session.isBootstrappedOwner
                      ? lang === 'ar'
                        ? 'أؤكد الآن ✓'
                        : 'Confirming ✓'
                      : lang === 'ar'
                        ? 'متاح للتوزيع ✓'
                        : 'Available ✓'}
                  </span>
                </>
              ) : (
                <>
                  <Coffee className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {session.isBootstrappedOwner
                      ? lang === 'ar'
                        ? 'وضع الإشراف'
                        : 'Owner Only'
                      : lang === 'ar'
                        ? 'في استراحة'
                        : 'On Break'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTourOpen(true)}
              title={lang === 'ar' ? 'دليل استخدام التطبيق' : 'Studio Guide'}
              className="px-2.5 py-1.5 rounded-xl border border-theme-strong bg-theme-card text-theme-gold hover:bg-[#D4AF37]/12 text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">
                {lang === 'ar' ? 'دليل التطبيق' : 'Guide'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPrefillCart(null);
                setManualOrderOpen(true);
              }}
              className="btn-gold px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {lang === 'ar' ? 'طلب يدوي' : 'Manual'}
              </span>
            </button>

            {newOrdersCount > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-amber-500/40 bg-amber-500/12 text-amber-500 text-xs font-extrabold cursor-pointer tabular-nums whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>
                  {newOrdersCount} {lang === 'ar' ? 'جديد' : 'New'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onSetLanguage(lang === 'ar' ? 'fr' : 'ar')}
              className="px-2.5 py-1.5 rounded-xl border border-theme bg-theme-card text-[11px] font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
            >
              {lang === 'ar' ? 'FR' : 'AR'}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Theme"
              className="p-2 rounded-xl border border-theme bg-theme-card text-theme-secondary hover:text-theme-gold cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && session.role !== 'confirmer' && (
            <AdminExecutiveHome
              lang={lang}
              role={session.role}
              orders={orders}
              abandonedCarts={abandonedCarts}
              expenses={expenses}
              inventory={inventory}
              dynamicPerfumes={dynamicPerfumes}
              targets={targets}
              onSaveTargets={handleSaveTargets}
              onNavigateTab={setActiveTab}
              onJumpToOrder={handleJumpToOrder}
              onOpenManualOrder={() => {
                setPrefillCart(null);
                setManualOrderOpen(true);
              }}
              onShowToast={onShowToast}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersHub
              lang={lang}
              orders={orders}
              ordersLoading={ordersLoading}
              inventory={inventory}
              staff={staff}
              blacklist={blacklist}
              role={session.role}
              actorName={session.name}
              actorEmail={session.email}
              focusedOrderId={focusedOrderId}
              onClearFocusedOrder={() => setFocusedOrderId(null)}
              onOpenManualOrder={() => {
                setPrefillCart(null);
                setManualOrderOpen(true);
              }}
              onBulkPrintLabels={handleBulkPrintLabels}
              onUpdateOrder={handleUpdateOrder}
              onAssignOrder={handleAssignOrder}
              onAutoDistributeOrders={handleManualDistributeOrders}
              autoDistributeEnabled={targets.autoDistributeEnabled}
              ownerInConfirmPool={targets.ownerInConfirmPool}
              onToggleAutoDistribute={
                session.role === 'owner' ? handleToggleAutoDistribute : undefined
              }
              onToggleOwnerInConfirmPool={
                session.role === 'owner' ? handleToggleOwnerInConfirmPool : undefined
              }
              onLogLabelPrint={handleLogLabelPrint}
              onAddToBlacklist={async (params) => {
                try {
                  await addPhoneToBlacklistInFirestore({
                    ...params,
                    addedBy: session.name,
                  });
                  writeAudit(
                    'blacklist_update',
                    `حظر ${params.phone}`,
                    `إضافة الرقم ${params.phone}${params.customerName ? ` (${params.customerName})` : ''} إلى القائمة السوداء — السبب: ${params.reason}`
                  );
                  onShowToast(
                    lang === 'ar'
                      ? `تم حظر الرقم ${params.phone} في القائمة السوداء.`
                      : `Blacklisted ${params.phone}.`
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر إضافة الرقم للقائمة السوداء.' : 'Failed to blacklist phone.'
                  );
                }
              }}
              onRemoveFromBlacklist={async (phoneKey) => {
                try {
                  await removePhoneFromBlacklistInFirestore(phoneKey);
                  writeAudit(
                    'blacklist_update',
                    `رفع الحظر ${phoneKey}`,
                    `إزالة الرقم ${phoneKey} من القائمة السوداء`
                  );
                  onShowToast(
                    lang === 'ar' ? 'تمت إزالة الرقم من القائمة السوداء.' : 'Removed from blacklist.'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر إزالة الرقم من القائمة السوداء.' : 'Failed to remove from blacklist.'
                  );
                }
              }}
              onDeductOrderFromInventory={handleDeductOrderFromInventory}
              onRestoreOrderToInventory={handleRestoreOrderToInventory}
              defaultShippingFee={shippingFee}
              onEditOrderDetails={handleEditOrderDetails}
              onBulkCourierImport={
                session.role === 'owner' || session.role === 'manager'
                  ? handleBulkCourierImport
                  : undefined
              }
              onDeleteOrder={async (orderId) => {
                try {
                  await deleteOrderInFirestore(orderId);
                  writeAudit(
                    'order_status',
                    `حذف طلب #${orderId}`,
                    `تم حذف الطلب #${orderId} من قاعدة البيانات`,
                    orderId
                  );
                  onShowToast(lang === 'ar' ? 'تم حذف الطلب.' : 'Order deleted.');
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حذف الطلب.' : 'Failed to delete order.');
                }
              }}
            />
          )}

          {activeTab === 'abandoned' && (
            <AdminAbandonedCartsPanel
              lang={lang}
              carts={abandonedCarts}
              orders={orders}
              canDelete={session.role === 'owner' || session.role === 'manager'}
              onUpdateStatus={async (
                id: string,
                status: AbandonedCartStatus,
                agentNote?: string
              ) => {
                try {
                  await updateAbandonedCartStatusInFirestore(id, status, agentNote);
                  writeAudit(
                    'abandoned_update',
                    `سلة ${id}`,
                    `تحديث حالة السلة المتروكة إلى "${status}"`,
                    id
                  );
                  onShowToast(
                    lang === 'ar'
                      ? 'تم تحديث حالة السلة المتروكة.'
                      : 'Abandoned cart status updated.'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar'
                      ? 'تعذر تحديث حالة السلة المتروكة.'
                      : 'Failed to update abandoned cart.'
                  );
                }
              }}
              onConvertToManualOrder={(cart) => {
                setPrefillCart(cart);
                setManualOrderOpen(true);
              }}
              onDeleteCart={async (id: string) => {
                try {
                  await deleteAbandonedCartInFirestore(id);
                  writeAudit(
                    'abandoned_update',
                    `حذف سلة ${id}`,
                    `حذف سجل السلة المتروكة (${id})`,
                    id
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم حذف السلة المتروكة.' : 'Abandoned cart deleted.'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر حذف السلة.' : 'Failed to delete cart.'
                  );
                }
              }}
            />
          )}

          {activeTab === 'crm' && session.role !== 'confirmer' && (
            <AdminCrmVipPanel lang={lang} orders={orders} />
          )}

          {activeTab === 'leaderboard' && session.role !== 'confirmer' && (
            <AdminConfirmationLeaderboard
              lang={lang}
              orders={orders}
              staff={staff}
              ownerInConfirmPool={targets.ownerInConfirmPool}
              ownerEmail={OWNER_ADMIN_EMAIL}
              ownerName={
                session.isBootstrappedOwner && session.name
                  ? session.name
                  : lang === 'ar'
                    ? 'المالك الرئيسي'
                    : 'Primary Owner'
              }
            />
          )}

          {activeTab === 'fulfillment' && session.role !== 'confirmer' && (
            <AdminFulfillmentPanel
              lang={lang}
              orders={orders}
              preselectedOrderIds={preselectedLabelOrderIds}
              onClearPreselection={() => setPreselectedLabelOrderIds([])}
              onLogBatchPrint={handleLogBatchPrint}
              onMoveOrdersToStage={handleMoveOrdersToStage}
              onShowToast={onShowToast}
            />
          )}

          {activeTab === 'perfumes' && session.role !== 'confirmer' && (
            <AdminPerfumesStudio
              lang={lang}
              dynamicRecords={dynamicPerfumes}
              onSavePerfume={async (rec) => {
                try {
                  await saveDynamicPerfumeInFirestore(rec);
                  writeAudit(
                    'perfume_update',
                    `عطر ${rec.name}`,
                    `حفظ/تحديث العطر "${rec.name}" (${rec.sku}) — الأسعار: 30ml=${rec.price30Mad ?? 50} / 50ml=${rec.price50Mad ?? 80} / 100ml=${rec.price100Mad ?? 120} MAD`,
                    rec.sku
                  );
                  onShowToast(
                    lang === 'ar'
                      ? `تم حفظ "${rec.name}" وتحديث المتجر فوراً ✦`
                      : `Saved "${rec.name}" live on storefront ✦`
                  );
                } catch (err) {
                  onShowToast(
                    lang === 'ar' ? 'تعذر حفظ العطر، تحقق من الصلاحيات.' : 'Failed to save perfume.'
                  );
                  throw err;
                }
              }}
              onDeletePerfume={async (sku) => {
                try {
                  await deleteDynamicPerfumeInFirestore(sku);
                  writeAudit(
                    'perfume_update',
                    `حذف عطر ${sku}`,
                    `إزالة أو إعادة ضبط العطر (${sku}) في الكتالوج`,
                    sku
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم تحديث الكتالوج.' : 'Catalog updated.'
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حذف العطر.' : 'Failed to delete perfume.');
                }
              }}
              onCreateInitialOilStock={async (payload) => {
                try {
                  await saveInventoryItemInFirestore({
                    ...payload,
                    updatedBy: session.name,
                  });
                  writeAudit(
                    'inventory_update',
                    payload.name,
                    `فتح بطاقة مخزون جديدة للصنف "${payload.name}" بكمية ${payload.quantity} ${payload.unit}`
                  );
                  onShowToast(
                    lang === 'ar'
                      ? `تم فتح بطاقة ستوك "${payload.name}" (${payload.quantity} ${payload.unit}) ✦`
                      : `Created stock card for "${payload.name}" ✦`
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر فتح بطاقة المخزون.' : 'Failed to create stock card.'
                  );
                }
              }}
            />
          )}

          {activeTab === 'articles' && session.role !== 'confirmer' && (
            <AdminSeoBlogPanel
              lang={lang}
              articles={seoArticles}
              onSaveArticle={async (article) => {
                try {
                  await saveSeoArticleInFirestore(article);
                  writeAudit(
                    'article_update',
                    article.title.ar || article.slug,
                    `حفظ/تحديث مقال SEO "${article.title.ar || article.slug}" (${article.published ? 'منشور' : 'مسودة'})`,
                    article.slug
                  );
                  onShowToast(
                    lang === 'ar'
                      ? `تم حفظ ونشر مقال "${article.title.ar || article.slug}" في مدونة SEO ✦`
                      : `Saved SEO article "${article.title.en || article.slug}" ✦`
                  );
                } catch (err) {
                  onShowToast(
                    lang === 'ar' ? 'تعذر حفظ المقال، تحقق من الاتصال.' : 'Failed to save article.'
                  );
                  throw err;
                }
              }}
              onDeleteArticle={async (slug) => {
                try {
                  await deleteSeoArticleInFirestore(slug);
                  writeAudit(
                    'article_update',
                    `حذف مقال ${slug}`,
                    `تم حذف المقال (${slug}) من مدونة SEO`,
                    slug
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم حذف المقال من المدونة.' : 'Article deleted.'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر حذف المقال.' : 'Failed to delete article.'
                  );
                }
              }}
            />
          )}

          {activeTab === 'inventory' && session.role !== 'confirmer' && (
            <AdminInventoryPanel
              lang={lang}
              items={inventory}
              orders={orders}
              autoStockEnabled={targets.autoStockEnabled}
              canToggleAutoStock={session.role === 'owner'}
              onToggleAutoStock={handleToggleAutoStock}
              onSaveItem={async (params) => {
                try {
                  await saveInventoryItemInFirestore({
                    ...params,
                    updatedBy: session.name,
                  });
                  writeAudit(
                    'inventory_update',
                    params.name,
                    `حفظ/تعديل المخزون للصنف "${params.name}" — الكمية: ${params.quantity} ${params.unit} (حد التنبيه: ${params.minThreshold})`,
                    params.id
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم تحديث المخزون بنجاح.' : 'Inventory updated.'
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حفظ الصنف.' : 'Failed to save inventory item.');
                }
              }}
              onAdjustQty={async (id, qty) => {
                try {
                  const targetItem = inventory.find((i) => i.id === id);
                  await adjustInventoryQuantityInFirestore(id, qty, session.name);
                  writeAudit(
                    'inventory_update',
                    targetItem?.name || id,
                    `تعديل كمية المخزون من ${targetItem?.quantity ?? '?'} إلى ${qty} ${targetItem?.unit || 'وحدة'}`,
                    id
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر تعديل الكمية.' : 'Failed to adjust quantity.');
                }
              }}
              onDeleteItem={async (id) => {
                try {
                  const targetItem = inventory.find((i) => i.id === id);
                  await deleteInventoryItemInFirestore(id);
                  writeAudit(
                    'inventory_update',
                    targetItem?.name || id,
                    `حذف الصنف "${targetItem?.name || id}" من سجل المخزون`,
                    id
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم حذف الصنف من المخزون.' : 'Inventory item removed.'
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حذف الصنف.' : 'Failed to delete item.');
                }
              }}
            />
          )}

          {activeTab === 'calculator' && session.role !== 'confirmer' && (
            <AdminProfitCalculatorPanel lang={lang} orders={orders} />
          )}

          {activeTab === 'finance' && session.role === 'owner' && (
            <AdminFinancePanel
              lang={lang}
              orders={orders}
              expenses={expenses}
              staff={staff}
              dynamicPerfumes={dynamicPerfumes}
              inventory={inventory}
              targets={targets}
              accountingConfig={accountingConfig}
              supplierBills={supplierBills}
              capitalMovements={capitalMovements}
              onSaveTargets={handleSaveTargets}
              onSaveAccountingConfig={async (nextConfig) => {
                try {
                  const saved = await saveAccountingConfigInFirestore(nextConfig);
                  setAccountingConfig(saved);
                  writeAudit(
                    'finance_update',
                    'إعدادات المحاسبة والخزينة',
                    `تحديث إعدادات الخزينة/الروتور/الضرائب (${saved.taxRegime} ${saved.taxRatePercent}% · منع الازدواجية: ${saved.doubleCountGuard ? 'مُفعّل' : 'متوقف'})`
                  );
                  onShowToast(
                    lang === 'ar'
                      ? 'تم حفظ الإعدادات المحاسبية بنجاح ✓'
                      : 'Accounting settings saved ✓'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar'
                      ? 'تعذر حفظ الإعدادات المحاسبية.'
                      : 'Failed to save accounting config.'
                  );
                }
              }}
              onSaveSupplierBill={async (params) => {
                try {
                  await saveSupplierBillInFirestore(params);
                  writeAudit(
                    'finance_update',
                    params.supplierName,
                    `تسجيل فاتورة مورد "${params.supplierName}" (${params.description}) بقيمة ${params.totalAmountMad} MAD (مدفوع: ${params.paidAmountMad} MAD)`
                  );
                  onShowToast(
                    lang === 'ar'
                      ? 'تم حفظ فاتورة المورد في دفتر الكريدي ✓'
                      : 'Supplier bill saved ✓'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر حفظ فاتورة المورد.' : 'Failed to save supplier bill.'
                  );
                }
              }}
              onRecordSupplierPayment={async (billId, newPaid, total) => {
                try {
                  await recordSupplierPaymentInFirestore(billId, newPaid, total);
                  writeAudit(
                    'finance_update',
                    `سداد مورد`,
                    `تحديث المدفوع للفاتورة ${billId} ليصبح ${newPaid} / ${total} MAD`,
                    billId
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم تسجيل دفعة السداد للمورد ✓' : 'Supplier payment recorded ✓'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر تسجيل الدفعة.' : 'Failed to record supplier payment.'
                  );
                }
              }}
              onDeleteSupplierBill={async (billId) => {
                try {
                  await deleteSupplierBillInFirestore(billId);
                  writeAudit('finance_update', 'حذف فاتورة مورد', `تم حذف الفاتورة ${billId}`, billId);
                  onShowToast(
                    lang === 'ar' ? 'تم حذف فاتورة المورد.' : 'Supplier bill deleted.'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر حذف الفاتورة.' : 'Failed to delete supplier bill.'
                  );
                }
              }}
              onSaveCapitalMovement={async (params) => {
                try {
                  await saveCapitalMovementInFirestore(params);
                  writeAudit(
                    'finance_update',
                    params.title,
                    `تسجيل حركة خزينة (${params.kind}): ${params.title} بقيمة ${params.amountMad} MAD`
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم تسجيل الحركة المالية بنجاح ✓' : 'Financial movement saved ✓'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر تسجيل الحركة المالية.' : 'Failed to save movement.'
                  );
                }
              }}
              onDeleteCapitalMovement={async (moveId) => {
                try {
                  await deleteCapitalMovementInFirestore(moveId);
                  writeAudit('finance_update', 'حذف حركة خزينة', `تم حذف السجل ${moveId}`, moveId);
                  onShowToast(
                    lang === 'ar' ? 'تم حذف السجل من الخزينة.' : 'Movement deleted.'
                  );
                } catch {
                  onShowToast(
                    lang === 'ar' ? 'تعذر حذف السجل.' : 'Failed to delete movement.'
                  );
                }
              }}
              onSettleOrderCourier={handleSettleOrderCourier}
              onBatchSettleCourier={handleBatchSettleCourier}
              onSaveExpense={async (params) => {
                try {
                  await saveExpenseInFirestore({
                    ...params,
                    createdBy: session.name,
                  });
                  writeAudit(
                    'finance_update',
                    params.title,
                    `تسجيل مصروف "${params.title}" (${params.category}) بقيمة ${params.amountMad} MAD`
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم تسجيل المصروف بنجاح.' : 'Expense logged.'
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر تسجيل المصروف.' : 'Failed to save expense.');
                }
              }}
              onDeleteExpense={async (id) => {
                try {
                  await deleteExpenseInFirestore(id);
                  writeAudit(
                    'finance_update',
                    `حذف مصروف`,
                    `تم حذف قيد مصروف (${id}) من دفتر المصاريف`,
                    id
                  );
                  onShowToast(
                    lang === 'ar' ? 'تم حذف المصروف.' : 'Expense removed.'
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حذف المصروف.' : 'Failed to delete expense.');
                }
              }}
            />
          )}

          {activeTab === 'team' && session.role === 'owner' && (
            <AdminTeamPanel
              lang={lang}
              staff={staff}
              orders={orders}
              autoDistributeEnabled={targets.autoDistributeEnabled}
              ownerInConfirmPool={targets.ownerInConfirmPool}
              slaReassignMinutes={targets.slaReassignMinutes}
              onToggleAutoDistribute={handleToggleAutoDistribute}
              onToggleOwnerInConfirmPool={handleToggleOwnerInConfirmPool}
              onChangeSlaMinutes={handleChangeSlaMinutes}
              onToggleStaffAvailability={handleToggleStaffAvailability}
              onSaveStaff={async (params) => {
                try {
                  await saveStaffMemberInFirestore(params);
                  onShowToast(
                    lang === 'ar'
                      ? `تم تحديث صلاحية ${params.name} بنجاح.`
                      : `Updated access for ${params.name}.`
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حفظ بيانات العضو.' : 'Failed to save staff.');
                }
              }}
              onDeleteStaff={async (email) => {
                try {
                  await deleteStaffMemberInFirestore(email);
                  onShowToast(
                    lang === 'ar' ? 'تم سحب صلاحية العضو.' : 'Staff member removed.'
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر سحب الصلاحية.' : 'Failed to remove staff.');
                }
              }}
              adminPath={adminPath}
              onCopyAdminLink={() => {
                const url = `${getPublicShareOrigin()}${adminPath}`;
                navigator.clipboard?.writeText(url).catch(() => {});
                onShowToast(
                  lang === 'ar'
                    ? 'تم نسخ رابط تطبيق الإدارة المستقل ✦'
                    : 'Copied standalone Studio app link ✦'
                );
              }}
            />
          )}

          {activeTab === 'audit' && session.role !== 'confirmer' && (
            <AdminAuditLogPanel lang={lang} logs={auditLogs} />
          )}

          {activeTab === 'coupons' && session.role !== 'confirmer' && (
            <AdminCouponsPanel
              lang={lang}
              coupons={coupons}
              orders={orders}
              shippingFee={shippingFee}
              canEditShipping={session.role === 'owner'}
              onSaveShippingFee={async (fee) => {
                try {
                  await saveStoreShippingFee(fee);
                  onShippingFeeUpdated(fee);
                  onShowToast(
                    lang === 'ar' ? 'تم حفظ سعر التوصيل.' : 'Shipping fee saved.'
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حفظ سعر التوصيل.' : 'Failed to save shipping fee.');
                }
              }}
              onSaveCoupon={async (params: {
                code: string;
                discountType: CouponDiscountType;
                value: number;
                minSubtotal: number;
                active: boolean;
                label?: string;
              }) => {
                try {
                  await saveCouponInFirestore(params);
                  onShowToast(lang === 'ar' ? 'تم حفظ الكوبون.' : 'Coupon saved.');
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حفظ الكوبون.' : 'Failed to save coupon.');
                }
              }}
              onToggleCoupon={async (code, active) => {
                try {
                  await toggleCouponActiveInFirestore(code, active);
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر تغيير حالة الكوبون.' : 'Failed to toggle coupon.');
                }
              }}
              onDeleteCoupon={async (code) => {
                try {
                  await deleteCouponInFirestore(code);
                  onShowToast(lang === 'ar' ? 'تم حذف الكوبون.' : 'Coupon deleted.');
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حذف الكوبون.' : 'Failed to delete coupon.');
                }
              }}
            />
          )}

          {activeTab === 'reviews' && session.role !== 'confirmer' && (
            <AdminReviewsPanel
              lang={lang}
              reviews={reviews}
              onToggleApproval={async (id, approved) => {
                try {
                  await setReviewApprovalInFirestore(id, approved);
                  onShowToast(
                    lang === 'ar' ? 'تم تحديث حالة الرأي.' : 'Review updated.'
                  );
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر تحديث الرأي.' : 'Failed to update review.');
                }
              }}
              onDeleteReview={async (id) => {
                try {
                  await deleteReviewInFirestore(id);
                  onShowToast(lang === 'ar' ? 'تم حذف الرأي.' : 'Review deleted.');
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حذف الرأي.' : 'Failed to delete review.');
                }
              }}
              onPublishReview={async (data) => {
                try {
                  const id = await submitCustomerReviewInFirestore(data);
                  await setReviewApprovalInFirestore(id, true);
                  onShowToast(
                    lang === 'ar'
                      ? 'تم نشر شهادة الزبون في المتجر.'
                      : 'Review published live.'
                  );
                  return true;
                } catch {
                  return false;
                }
              }}
            />
          )}

          {activeTab === 'subscribers' && session.role !== 'confirmer' && (
            <AdminSubscribersPanel
              lang={lang}
              subscribers={subscribers}
              onDeleteSubscriber={async (id) => {
                try {
                  await deleteSubscriberInFirestore(id);
                  onShowToast(lang === 'ar' ? 'تم حذف المشترك.' : 'Subscriber deleted.');
                } catch {
                  onShowToast(lang === 'ar' ? 'تعذر حذف المشترك.' : 'Failed to delete subscriber.');
                }
              }}
            />
          )}

          {activeTab === 'marketing' && session.role === 'owner' && (
            <AdminMarketingPanel
              lang={lang}
              marketingPixels={marketingPixels}
              onSaveMarketingPixels={async (config) => {
                try {
                  const saved = await saveMarketingPixelsConfig(config, shippingFee);
                  onMarketingPixelsUpdated(saved);
                  onShowToast(
                    lang === 'ar'
                      ? 'تم حفظ إعدادات الإعلانات والبيكسل.'
                      : 'Ad pixels saved.'
                  );
                  return true;
                } catch {
                  return false;
                }
              }}
              onSendTestPixel={onSendTestPixel}
            />
          )}

          {activeTab === 'assets' && session.role === 'owner' && (
            <AdminAssetsPanel
              lang={lang}
              theme={theme}
              customAssets={customAssets}
              blendLogos={blendLogos}
              brandConfig={brandConfig}
              uploadingSlot={uploadingAssetSlot}
              onSaveBrandIdentity={onSaveBrandIdentity}
              onToggleBlendLogos={onToggleBlendLogos}
              onUploadAsset={onUploadAsset}
              onApplyAssetUrl={onApplyAssetUrl}
              onRemoveAsset={onRemoveAsset}
              onResetAssets={onResetAssets}
              onCopyAssetsCode={onCopyAssetsCode}
              onExportAssetsBackup={onExportAssetsBackup}
              onImportAssetsBackup={onImportAssetsBackup}
            />
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM APP NAVIGATION */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-theme bg-theme-elevated/95 backdrop-blur-md px-2 py-1.5 flex items-center justify-around">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playSoftTap();
                setActiveTab(item.id);
              }}
              className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
                active ? 'text-theme-gold' : 'text-theme-muted'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">
                {lang === 'ar' ? item.labelAr.split(' ')[0] : item.labelEn.split(' ')[0]}
              </span>
              {item.badge && item.badge > 0 && (
                <span className="absolute -top-0.5 end-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold text-theme-muted cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span>{lang === 'ar' ? 'المزيد' : 'More'}</span>
        </button>
      </nav>

      {/* MOBILE SLIDE-OVER DRAWER */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-theme-elevated border-e border-theme flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-theme flex items-center justify-between">
              <div>
                <div className="font-serif-luxury text-sm font-bold text-theme-gold">
                  HARMANE STUDIO
                </div>
                <div className="text-[10px] text-theme-muted">{roleLabel}</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg border border-theme text-theme-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'text-theme-secondary hover:bg-theme-card'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                    </span>
                    {item.badge && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 text-rose-400 text-[10px] font-extrabold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="p-3 border-t border-theme space-y-2">
              {!isStandaloneApp && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void handleInstallAdminApp();
                  }}
                  className="w-full py-2.5 rounded-xl btn-gold text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تثبيت التطبيق' : 'Install App'}</span>
                </button>
              )}
              <div className="flex items-center gap-2">
                <a
                  href={storefrontUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center justify-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'فتح المتجر' : 'Storefront'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void signOutOwner()}
                  className="px-3 py-2 rounded-xl border border-red-500/35 text-xs font-bold text-red-400 cursor-pointer"
                >
                  {lang === 'ar' ? 'خروج' : 'Sign Out'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* MANUAL COD ORDER MODAL (WHATSAPP / INSTAGRAM / TIKTOK / PHONE / ABANDONED RECOVERY) */}
      <ManualOrderModal
        open={manualOrderOpen}
        lang={lang}
        defaultShippingFee={shippingFee}
        blacklist={blacklist}
        existingOrders={orders}
        prefillCart={prefillCart}
        onClose={() => {
          setManualOrderOpen(false);
          setPrefillCart(null);
        }}
        onCreateOrder={handleCreateManualOrder}
      />

      {/* INTERACTIVE STUDIO WORKFLOW GUIDE MODAL */}
      <AdminStudioTourModal
        open={tourOpen}
        lang={lang}
        role={session.role}
        onClose={() => setTourOpen(false)}
        onJumpToTab={(tab) => setActiveTab(tab)}
      />

      {/* SMART DESKTOP & MOBILE PWA INSTALL GUIDE MODAL */}
      <PWAInstallGuideModal
        open={installGuideOpen}
        onClose={() => setInstallGuideOpen(false)}
        lang={lang}
        appName="Admin Maison Harmane Studio"
        targetPath={adminPath}
      />
    </div>
  );
}
