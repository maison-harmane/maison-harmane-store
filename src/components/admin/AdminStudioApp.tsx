import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  ClipboardList,
  Crown,
  Download,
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
  DEFAULT_STUDIO_TARGETS,
  addPhoneToBlacklistInFirestore,
  adjustInventoryQuantityInFirestore,
  assignOrderInFirestore,
  batchSettleOrdersCourierCashInFirestore,
  createManualOrderInFirestore,
  deleteAbandonedCartInFirestore,
  deleteCouponInFirestore,
  deleteDynamicPerfumeInFirestore,
  deleteExpenseInFirestore,
  deleteInventoryItemInFirestore,
  deleteOrderInFirestore,
  deleteReviewInFirestore,
  deleteSeoArticleInFirestore,
  deleteStaffMemberInFirestore,
  deleteSubscriberInFirestore,
  fetchStudioTargetsConfig,
  logAuditEventInFirestore,
  removePhoneFromBlacklistInFirestore,
  resolveStaffSession,
  saveCouponInFirestore,
  saveDynamicPerfumeInFirestore,
  saveExpenseInFirestore,
  saveInventoryItemInFirestore,
  saveMarketingPixelsConfig,
  saveSeoArticleInFirestore,
  saveStaffMemberInFirestore,
  saveStoreShippingFee,
  saveStudioTargetsConfig,
  setReviewApprovalInFirestore,
  settleOrderCourierCashInFirestore,
  signInOwnerWithGoogle,
  signOutOwner,
  submitCustomerReviewInFirestore,
  subscribeToAbandonedCarts,
  subscribeToAdminArticles,
  subscribeToAdminCoupons,
  subscribeToAdminReviews,
  subscribeToAdminSubscribers,
  subscribeToAuditLogs,
  subscribeToBlacklist,
  subscribeToCloudOrders,
  subscribeToDynamicPerfumes,
  subscribeToExpenses,
  subscribeToInventory,
  subscribeToStaffMembers,
  toggleCouponActiveInFirestore,
  updateAbandonedCartStatusInFirestore,
  updateOrderStatusInFirestore,
} from '../../firebase';
import type {
  AbandonedCartRecord,
  AbandonedCartStatus,
  AdminStudioTab,
  AssetSlotKey,
  AuditActionType,
  AuditLogRecord,
  BlacklistEntry,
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
  Theme,
} from '../../types/store';
import { playOrderSuccessChord, playSoftTap } from '../../utils/luxurySound';
import { SmartAssetImage } from '../BrandVisuals';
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
import { AdminSeoBlogPanel } from './AdminSeoBlogPanel';
import { AdminStudioTourModal } from './AdminStudioTourModal';
import { AdminTeamPanel } from './AdminTeamPanel';
import { ManualOrderModal } from './ManualOrderModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AdminStudioAppProps {
  lang: Language;
  theme: Theme;
  authReady: boolean;
  authUser: User | null;
  shippingFee: number;
  marketingPixels: MarketingPixelsConfig;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  onSetLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onOpenStorefront: () => void;
  onShippingFeeUpdated: (fee: number) => void;
  onMarketingPixelsUpdated: (config: MarketingPixelsConfig) => void;
  onSendTestPixel: () => { meta: boolean; tiktok: boolean; ga4: boolean };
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
  onSetLanguage,
  onToggleTheme,
  onOpenStorefront,
  onShippingFeeUpdated,
  onMarketingPixelsUpdated,
  onSendTestPixel,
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
  const [activeTab, setActiveTab] = useState<AdminStudioTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // PWA Install Prompt for Standalone Admin App
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandaloneApp, setIsStandaloneApp] = useState(false);

  // Live Firestore Data States
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [blacklist, setBlacklist] = useState<BlacklistEntry[]>([]);
  const [targets, setTargets] = useState<StudioTargetsConfig>(DEFAULT_STUDIO_TARGETS);
  const [dynamicPerfumes, setDynamicPerfumes] = useState<DynamicPerfumeRecord[]>([]);
  const [seoArticles, setSeoArticles] = useState<SeoArticleRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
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

  const prevOrderCountRef = useRef<number | null>(null);

  // Detect standalone mode & listen for PWA install event
  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandaloneApp(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  // Resolve RBAC Staff Session whenever Firebase Auth user changes
  useEffect(() => {
    if (!authReady) return;
    let active = true;
    setSessionLoading(true);
    resolveStaffSession(authUser).then((resolved) => {
      if (!active) return;
      setSession(resolved);
      setSessionLoading(false);
      if (resolved.authorized && resolved.role === 'confirmer') {
        setActiveTab('orders');
      }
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
    void fetchStudioTargetsConfig().then(setTargets);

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

    // 3. Owner-Only collections (Expenses)
    if (session.role === 'owner') {
      unsubs.push(subscribeToExpenses(setExpenses));
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [session.authorized, session.role, lang, onShowToast]);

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
        id: 'finance',
        labelAr: 'المصاريف والأرباح',
        labelEn: 'Finance & Profit',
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
        labelAr: 'الصور والهوية',
        labelEn: 'Brand Assets',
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
    } catch {
      setAuthError(
        lang === 'ar'
          ? 'تعذر إتمام تسجيل الدخول عبر Google. حاول مرة أخرى.'
          : 'Google sign-in failed. Please try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleInstallAdminApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
        onShowToast(
          lang === 'ar'
            ? 'تم تثبيت تطبيق Maison Harmane Studio بنجاح ✦'
            : 'Maison Harmane Studio installed ✦'
        );
      }
    } else {
      onShowToast(
        lang === 'ar'
          ? 'لتثبيت التطبيق على الآيفون أو أندرويد: اضغط "مشاركة / القائمة" ثم "إضافة إلى الشاشة الرئيسية".'
          : 'To install: tap Share / Menu then "Add to Home Screen".'
      );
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

  const handleAutoDistributeOrders = useCallback(async (): Promise<number> => {
    const activeConfirmers = staff.filter(
      (m) => m.active && (m.role === 'confirmer' || m.role === 'manager')
    );
    const pool =
      activeConfirmers.length > 0
        ? activeConfirmers
        : [{ email: session.email, name: session.name }];
    const unassigned = orders.filter(
      (o) =>
        !o.assignedToEmail &&
        (o.status === 'جديد' ||
          o.status === 'قيد التأكيد' ||
          o.status === 'لا يجيب 1' ||
          o.status === 'لا يجيب 2' ||
          o.status === 'مؤجّل')
    );
    if (unassigned.length === 0) {
      onShowToast(
        lang === 'ar'
          ? 'لا توجد طلبات غير مسندة للتوزيع حالياً.'
          : 'No unassigned orders to distribute.'
      );
      return 0;
    }

    let distributedCount = 0;
    for (let i = 0; i < unassigned.length; i += 1) {
      const targetAgent = pool[i % pool.length];
      await assignOrderInFirestore(
        unassigned[i].id,
        targetAgent.email,
        targetAgent.name
      );
      distributedCount += 1;
    }
    playSoftTap();
    writeAudit(
      'order_distribute',
      `توزيع تلقائي (${distributedCount} طلب)`,
      `تم توزيع ${distributedCount} طلب غير مسند بالتساوي على ${pool.length} من عمال التأكيد (${pool.map((p) => p.name).join('، ')})`
    );
    onShowToast(
      lang === 'ar'
        ? `تم التوزيع التلقائي لـ ${distributedCount} طلب على ${pool.length} مؤكدين ✦`
        : `Auto-distributed ${distributedCount} orders across ${pool.length} agents ✦`
    );
    return distributedCount;
  }, [orders, staff, session.email, session.name, writeAudit, lang, onShowToast]);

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

  const handleDeductOrderFromInventory = useCallback(
    async (order: OrderRecord) => {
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

        onShowToast(
          lang === 'ar'
            ? `تم خصم مستلزمات الطلب #${order.id} من المخزون (${deductedTotal || 1} وحدة).`
            : `Deducted order #${order.id} from inventory.`
        );
      } catch {
        onShowToast(
          lang === 'ar' ? 'تعذر خصم المخزون.' : 'Failed to deduct stock.'
        );
      }
    },
    [inventory, session.name, session.email, lang, onShowToast]
  );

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
                Maison Harmane Studio
              </h1>
              <p className="mt-1.5 text-xs text-theme-muted leading-relaxed">
                {lang === 'ar'
                  ? 'بوابة الإدارة المستقلة للمالك، المديرين، وفريق تأكيد الطلبات. تسجيل دخول آمن عبر حساب Google المُصرّح به.'
                  : 'Dedicated operations workspace for Owner, Managers, and Confirmation Agents.'}
              </p>
            </div>
          </div>

          {(authError || (authUser && !session.authorized)) && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar' ? 'حساب غير مصرح له بالدخول' : 'Unauthorized Account'}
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
          </div>

          <div className="pt-4 border-t border-theme flex items-center justify-between text-[11px] text-theme-muted">
            <button
              type="button"
              onClick={onOpenStorefront}
              className="inline-flex items-center gap-1 hover:text-theme-gold cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'فتح واجهة المتجر' : 'Open Storefront'}</span>
            </button>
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
            <button
              type="button"
              onClick={onOpenStorefront}
              className="flex-1 py-2 px-2.5 rounded-xl border border-theme bg-theme-card text-[11px] font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'المتجر' : 'Store'}</span>
            </button>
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
              onAutoDistributeOrders={handleAutoDistributeOrders}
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

          {activeTab === 'finance' && session.role === 'owner' && (
            <AdminFinancePanel
              lang={lang}
              orders={orders}
              expenses={expenses}
              staff={staff}
              dynamicPerfumes={dynamicPerfumes}
              targets={targets}
              onSaveTargets={handleSaveTargets}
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
              onCopyAdminLink={() => {
                const url = `${window.location.origin}/admin`;
                navigator.clipboard?.writeText(url).catch(() => {});
                onShowToast(
                  lang === 'ar'
                    ? 'تم نسخ رابط الإدارة المستقل (/admin) ✦'
                    : 'Copied standalone /admin link ✦'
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
                  className="w-full py-2.5 rounded-xl btn-gold text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تثبيت التطبيق على الهاتف' : 'Install App'}</span>
                </button>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenStorefront}
                  className="flex-1 py-2 rounded-xl border border-theme text-xs font-bold text-theme-secondary"
                >
                  {lang === 'ar' ? 'فتح المتجر' : 'Storefront'}
                </button>
                <button
                  type="button"
                  onClick={() => void signOutOwner()}
                  className="px-3 py-2 rounded-xl border border-red-500/35 text-xs font-bold text-red-400"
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
    </div>
  );
}
