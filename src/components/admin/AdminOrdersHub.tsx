import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Ban,
  Check,
  CheckSquare,
  ChevronDown,
  Clock,
  Download,
  Edit3,
  FileSpreadsheet,
  Headphones,
  History,
  Lock,
  MessageSquareText,
  Package,
  PackageMinus,
  Phone,
  PlusCircle,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Square,
  Trash2,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  ALL_ORDER_STATUSES,
  type BlacklistEntry,
  type InventoryItem,
  type Language,
  type MoroccanCourierPreset,
  type OrderRecord,
  type OrderStatus,
  type StaffMember,
  type StaffRole,
} from '../../types/store';
import {
  exportOrdersToCsv,
  formatMoroccanPhoneForWhatsApp,
  normalizeMoroccanPhoneKey,
} from '../../utils/assetDb';
import { OrderInvoiceModal } from '../OrderInvoiceModal';
import { WhatsAppIcon } from '../WhatsAppIcon';
import { AdminBulkCourierImportModal } from './AdminBulkCourierImportModal';
import { AdminConfirmationLeaderboard } from './AdminConfirmationLeaderboard';
import { AdminEditOrderModal } from './AdminEditOrderModal';
import {
  AdminShippingLabelModal,
  parsePackPerfumesList,
} from './AdminShippingLabelModal';
import { AdminSpeedCallModal } from './AdminSpeedCallModal';

interface AdminOrdersHubProps {
  lang: Language;
  orders: OrderRecord[];
  ordersLoading: boolean;
  inventory: InventoryItem[];
  staff: StaffMember[];
  blacklist: BlacklistEntry[];
  role: StaffRole;
  actorName: string;
  actorEmail: string;
  focusedOrderId?: string | null;
  onClearFocusedOrder?: () => void;
  onOpenManualOrder: () => void;
  onBulkPrintLabels: (orderIds: string[]) => void;
  onUpdateOrder: (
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
  ) => Promise<void>;
  onAssignOrder: (
    orderId: string,
    assignedToEmail: string,
    assignedToName: string
  ) => Promise<void>;
  onAutoDistributeOrders?: () => Promise<number>;
  autoDistributeEnabled?: boolean;
  ownerInConfirmPool?: boolean;
  onToggleAutoDistribute?: (enabled: boolean) => Promise<void>;
  onToggleOwnerInConfirmPool?: (enabled: boolean) => Promise<void>;
  onLogLabelPrint?: (order: OrderRecord) => void;
  onAddToBlacklist: (params: {
    phone: string;
    customerName?: string;
    reason: string;
  }) => Promise<void>;
  onRemoveFromBlacklist: (phoneKey: string) => Promise<void>;
  onDeductOrderFromInventory: (order: OrderRecord) => Promise<void>;
  onRestoreOrderToInventory?: (order: OrderRecord) => Promise<void>;
  defaultShippingFee: number;
  onEditOrderDetails: (params: {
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
  }) => Promise<void>;
  onBulkCourierImport?: (params: {
    updates: Array<{ order: OrderRecord; nextStatus: OrderStatus }>;
    settleDeliveredCash: boolean;
    courierName: string;
  }) => Promise<number>;
  onDeleteOrder: (orderId: string) => Promise<void>;
}

const STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  'جديد': 'border-amber-500/40 bg-amber-500/12 text-amber-500',
  'قيد التأكيد': 'border-yellow-500/40 bg-yellow-500/12 text-yellow-400',
  'لا يجيب 1': 'border-orange-500/40 bg-orange-500/12 text-orange-400',
  'لا يجيب 2': 'border-orange-600/40 bg-orange-600/15 text-orange-400',
  'لا يجيب 3': 'border-red-500/40 bg-red-500/12 text-red-400',
  'مؤجّل': 'border-sky-500/40 bg-sky-500/12 text-sky-400',
  'تم التأكيد': 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500',
  'قيد التغليف': 'border-teal-500/40 bg-teal-500/12 text-teal-400',
  'قيد التوصيل': 'border-indigo-500/40 bg-indigo-500/12 text-indigo-400',
  'تم التسليم': 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-theme-gold',
  'ملغي': 'border-zinc-500/40 bg-zinc-500/12 text-zinc-400',
  'روتور': 'border-rose-500/45 bg-rose-500/15 text-rose-400',
};

const CORE_FUNNEL_STAGES: Array<{
  status: OrderStatus;
  labelAr: string;
  labelEn: string;
}> = [
  { status: 'جديد', labelAr: 'جديد', labelEn: 'New' },
  { status: 'قيد التأكيد', labelAr: 'قيد التأكيد', labelEn: 'Pending' },
  { status: 'تم التأكيد', labelAr: 'تم التأكيد', labelEn: 'Confirmed' },
  { status: 'قيد التغليف', labelAr: 'قيد التغليف', labelEn: 'Packaging' },
  { status: 'قيد التوصيل', labelAr: 'قيد التوصيل', labelEn: 'Shipped' },
  { status: 'تم التسليم', labelAr: 'تم التسليم', labelEn: 'Delivered' },
  { status: 'روتور', labelAr: 'مرتجع (روتور)', labelEn: 'Returned' },
];

const SECONDARY_STATUSES: OrderStatus[] = [
  'لا يجيب 1',
  'لا يجيب 2',
  'لا يجيب 3',
  'مؤجّل',
  'ملغي',
];

function normalizeTextKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

type WaTemplateId = 'confirm' | 'no_answer' | 'pre_delivery' | 'post_delivery';

function formatCallbackOffset(hoursFromNow: number): string {
  const d = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatFixedCallback(daysOffset: number, hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:00`;
}

export function AdminOrdersHub({
  lang,
  orders,
  ordersLoading,
  inventory,
  staff,
  blacklist,
  role,
  actorName,
  actorEmail,
  focusedOrderId,
  onClearFocusedOrder,
  onOpenManualOrder,
  onBulkPrintLabels,
  onUpdateOrder,
  onAssignOrder,
  onAutoDistributeOrders,
  autoDistributeEnabled = true,
  ownerInConfirmPool = false,
  onToggleAutoDistribute,
  onToggleOwnerInConfirmPool,
  onLogLabelPrint,
  onAddToBlacklist,
  onRemoveFromBlacklist,
  onDeductOrderFromInventory,
  onRestoreOrderToInventory,
  defaultShippingFee,
  onEditOrderDetails,
  onBulkCourierImport,
  onDeleteOrder,
}: AdminOrdersHubProps) {
  const isAr = lang === 'ar';
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'mine' | 'unassigned' | 'callbacks'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [printingOrder, setPrintingOrder] = useState<OrderRecord | null>(null);
  const [shippingLabelOrder, setShippingLabelOrder] = useState<OrderRecord | null>(null);
  const [editingOrder, setEditingOrder] = useState<OrderRecord | null>(null);
  const [speedCallOpen, setSpeedCallOpen] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [distributing, setDistributing] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [waMenuOrderId, setWaMenuOrderId] = useState<string | null>(null);
  const [callbackMenuOrderId, setCallbackMenuOrderId] = useState<string | null>(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [courierPreset, setCourierPreset] = useState<MoroccanCourierPreset>('ozons');
  const [showBlacklistDrawer, setShowBlacklistDrawer] = useState(false);
  const [banPhoneInput, setBanPhoneInput] = useState('');
  const [banNameInput, setBanNameInput] = useState('');
  const [banReasonInput, setBanReasonInput] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const canManage = role === 'owner' || role === 'manager';
  const canDeductStock = canManage && inventory.length > 0;
  const actorEmailLower = actorEmail.trim().toLowerCase();

  // Focus specific order when jumped from Global Search or Executive Home
  useEffect(() => {
    if (!focusedOrderId) return;
    setStatusFilter('all');
    setScopeFilter('all');
    setSearchTerm(focusedOrderId);
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`order-card-${focusedOrderId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [focusedOrderId]);

  // Blacklist lookup map
  const blacklistMap = useMemo(() => {
    const map = new Map<string, BlacklistEntry>();
    for (const entry of blacklist) {
      map.set(entry.phoneKey, entry);
    }
    return map;
  }, [blacklist]);

  // Enhanced COD Risk Radar across phone, normalized customer name, and address
  const riskIndexes = useMemo(() => {
    const byPhone = new Map<string, OrderRecord[]>();
    const byName = new Map<string, OrderRecord[]>();
    const byAddress = new Map<string, OrderRecord[]>();

    for (const order of orders) {
      const pKey = normalizeMoroccanPhoneKey(order.customer.phone);
      if (pKey) {
        const list = byPhone.get(pKey) || [];
        list.push(order);
        byPhone.set(pKey, list);
      }
      const nKey = normalizeTextKey(order.customer.name);
      if (nKey.length >= 4) {
        const list = byName.get(nKey) || [];
        list.push(order);
        byName.set(nKey, list);
      }
      const aKey = normalizeTextKey(`${order.customer.city} ${order.customer.address}`);
      if (aKey.length >= 10) {
        const list = byAddress.get(aKey) || [];
        list.push(order);
        byAddress.set(aKey, list);
      }
    }
    return { byPhone, byName, byAddress };
  }, [orders]);

  // Active assignable staff options
  const assignableStaff = useMemo(() => {
    const active = staff.filter((s) => s.active);
    if (!active.some((s) => s.email.toLowerCase() === actorEmailLower)) {
      return [
        { email: actorEmailLower, name: actorName || actorEmailLower, role },
        ...active,
      ];
    }
    return active;
  }, [staff, actorEmailLower, actorName, role]);

  const unassignedActiveCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          !o.assignedToEmail &&
          (o.status === 'جديد' ||
            o.status === 'قيد التأكيد' ||
            o.status === 'لا يجيب 1' ||
            o.status === 'لا يجيب 2' ||
            o.status === 'مؤجّل')
      ).length,
    [orders]
  );

  const nowIsoTime = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (scopeFilter === 'mine' && (o.assignedToEmail || '').toLowerCase() !== actorEmailLower) {
        return false;
      }
      if (scopeFilter === 'unassigned' && o.assignedToEmail) return false;
      if (scopeFilter === 'callbacks' && !o.callbackAt) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q) ||
        (o.confirmedByName && o.confirmedByName.toLowerCase().includes(q)) ||
        (o.assignedToName && o.assignedToName.toLowerCase().includes(q))
      );
    });
  }, [orders, statusFilter, scopeFilter, searchTerm, actorEmailLower]);

  const buildSmartWaUrl = (order: OrderRecord, tpl: WaTemplateId): string => {
    const waPhone = formatMoroccanPhoneForWhatsApp(order.customer.phone);
    const itemsSummary = order.items
      .map((i) => `${i.name} (${i.size} × ${i.qty})`)
      .join(' + ');
    let text = '';
    if (tpl === 'confirm') {
      text = `السلام عليكم ${order.customer.name} ✦\nمعك فريق *ميزون حرمن (Maison Harmane)*.\n\nنؤكد استلام طلبك رقم *#${order.id}*:\n• العطور: ${itemsSummary}\n• الإجمالي عند الاستلام: *${order.total} MAD*\n• المدينة والعنوان: ${order.customer.city} — ${order.customer.address}\n\nهل المعلومات صحيحة لتأكيد الشحن الآن؟`;
    } else if (tpl === 'no_answer') {
      text = `السلام عليكم ${order.customer.name}،\nحاولنا الاتصال بك من *ميزون حرمن (Maison Harmane)* لتأكيد طلبك رقم *#${order.id}* (${itemsSummary}).\n\nالمرجو الرد هنا بكلمة *"نعم"* أو تحديد الوقت المناسب للاتصال بك لتجهيز شحنتك.`;
    } else if (tpl === 'pre_delivery') {
      text = `السلام عليكم ${order.customer.name}،\nطلبك من *ميزون حرمن* رقم *#${order.id}* جاهز للشحن إلى *${order.customer.city}*.\nالمبلغ عند الاستلام: *${order.total} MAD*.\n\nسيتواصل معك الموزّع قريباً — المرجو ترك الهاتف متاحاً أو إرسال موقعك إذا أردت تسهيل التوصيل.`;
    } else {
      text = `السلام عليكم ${order.customer.name} ✦\nنتمنى أن تكون عطور *ميزون حرمن* قد نالت إعجابك!\n\nيسعدنا جداً سماع رأيك وتجربتك مع الثبات والفوحان، وكشكر لك يمكنك الاستفادة من عروضنا الخاصة على طلبك القادم من متجرنا.`;
    }
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
  };

  const computeRiskBadge = (order: OrderRecord) => {
    const phoneKey = normalizeMoroccanPhoneKey(order.customer.phone);
    const nameKey = normalizeTextKey(order.customer.name);
    const addrKey = normalizeTextKey(`${order.customer.city} ${order.customer.address}`);
    const blocked = blacklistMap.get(phoneKey);

    const relatedById = new Map<string, { order: OrderRecord; matchType: 'phone' | 'identity' }>();
    const phoneMatches = phoneKey ? riskIndexes.byPhone.get(phoneKey) || [] : [];
    phoneMatches.forEach((o) => {
      if (o.id !== order.id) relatedById.set(o.id, { order: o, matchType: 'phone' });
    });
    const nameMatches = nameKey.length >= 4 ? riskIndexes.byName.get(nameKey) || [] : [];
    nameMatches.forEach((o) => {
      if (o.id !== order.id && !relatedById.has(o.id)) {
        relatedById.set(o.id, { order: o, matchType: 'identity' });
      }
    });
    const addrMatches = addrKey.length >= 10 ? riskIndexes.byAddress.get(addrKey) || [] : [];
    addrMatches.forEach((o) => {
      if (o.id !== order.id && !relatedById.has(o.id)) {
        relatedById.set(o.id, { order: o, matchType: 'identity' });
      }
    });

    const relatedList = Array.from(relatedById.values());
    const priorReturns = relatedList.filter((r) => r.order.status === 'روتور');
    const priorCancels = relatedList.filter((r) => r.order.status === 'ملغي');
    const priorDelivered = relatedList.filter((r) => r.order.status === 'تم التسليم');
    const allPhoneDelivered = phoneMatches.filter((o) => o.status === 'تم التسليم');
    const totalDeliveredCount = allPhoneDelivered.length;
    const totalDeliveredSpend = allPhoneDelivered.reduce((s, o) => s + o.total, 0);
    const isVipCustomer = totalDeliveredCount >= 2 || totalDeliveredSpend >= 400;

    if (blocked) {
      return {
        level: 'high' as const,
        label: isAr ? `محظور (${blocked.reason})` : `Blacklisted (${blocked.reason})`,
        alertBanner: isAr
          ? `تنبيه حظر: رقم موجود في القائمة السوداء (${blocked.reason}) — لا يُنصح بالشحن قبل التحقق الصارم.`
          : `Blacklist Alert: ${blocked.reason}`,
        priorReturns: priorReturns.length,
        priorCancels: priorCancels.length,
        isVipCustomer: false,
        totalDeliveredCount,
        totalDeliveredSpend,
      };
    }

    if (priorReturns.length >= 1) {
      const viaPhone = priorReturns.some((r) => r.matchType === 'phone');
      return {
        level: 'high' as const,
        label: isAr
          ? `سجل رجع سابق (${priorReturns.length} مرتجع)`
          : `Prior Retour (${priorReturns.length})`,
        alertBanner: isAr
          ? viaPhone
            ? `تنبيه: رقم لديه سجل رجع سابق (${priorReturns.length} مرتجع${priorCancels.length > 0 ? ` · ${priorCancels.length} ملغي` : ''}) — يُرجى التحقق بدقة أكبر من جدية الطلب والعنوان قبل الإرسال.`
            : `تنبيه: زبون بنفس الاسم/العنوان لديه سجل رجع سابق (${priorReturns.length} مرتجع) — تحقّق من جدية الطلب والعنوان بدقة.`
          : `Warning: Prior return history (${priorReturns.length} returned). Verify seriousness & address carefully.`,
        priorReturns: priorReturns.length,
        priorCancels: priorCancels.length,
        isVipCustomer,
        totalDeliveredCount,
        totalDeliveredSpend,
      };
    }

    if (priorCancels.length >= 2) {
      return {
        level: 'high' as const,
        label: isAr
          ? `إلغاء متكرر (${priorCancels.length} ملغي)`
          : `Repeated Cancels (${priorCancels.length})`,
        alertBanner: isAr
          ? `تنبيه: رقم لديه سجل إلغاء متكرر (${priorCancels.length} طلبات ملغاة سابقاً) — يُرجى التأكد من جدية الزبون قبل التغليف والشحن.`
          : `Warning: Repeated cancellations (${priorCancels.length} prior cancelled orders).`,
        priorReturns: 0,
        priorCancels: priorCancels.length,
        isVipCustomer,
        totalDeliveredCount,
        totalDeliveredSpend,
      };
    }

    if (
      order.customer.address.trim().length < 6 ||
      order.status === 'لا يجيب 2' ||
      order.status === 'لا يجيب 3'
    ) {
      return {
        level: 'medium' as const,
        label: isAr ? 'تحقّق من العنوان/الاتصال' : 'Verify Address / Call',
        alertBanner: null,
        priorReturns: 0,
        priorCancels: priorCancels.length,
        isVipCustomer,
        totalDeliveredCount,
        totalDeliveredSpend,
      };
    }

    if (priorDelivered.length >= 1) {
      return {
        level: 'vip' as const,
        label: isAr
          ? `زبون موثوق (${priorDelivered.length} تسليم سابق)`
          : `Trusted (${priorDelivered.length} delivered)`,
        alertBanner: null,
        priorReturns: 0,
        priorCancels: 0,
        isVipCustomer,
        totalDeliveredCount,
        totalDeliveredSpend,
      };
    }

    return {
      level: 'safe' as const,
      label: isAr ? 'طلب سليم' : 'Normal Risk',
      alertBanner: null,
      priorReturns: 0,
      priorCancels: 0,
      isVipCustomer,
      totalDeliveredCount,
      totalDeliveredSpend,
    };
  };

  const handleStatusChange = async (order: OrderRecord, nextStatus: OrderStatus) => {
    setBusyOrderId(order.id);
    const draft = noteDrafts[order.id];
    await onUpdateOrder(order.id, nextStatus, {
      agentNote: draft !== undefined ? draft : order.agentNote,
      existingLog: order.activityLog,
      stockDeducted: order.stockDeducted,
      assignedToEmail: order.assignedToEmail || actorEmailLower,
      assignedToName: order.assignedToName || actorName,
      callbackAt:
        nextStatus === 'تم التأكيد' ||
        nextStatus === 'تم التسليم' ||
        nextStatus === 'ملغي' ||
        nextStatus === 'روتور'
          ? ''
          : order.callbackAt,
    });
    setBusyOrderId(null);
  };

  const handleSetCallback = async (order: OrderRecord, nextCallbackAt: string) => {
    setBusyOrderId(order.id);
    setCallbackMenuOrderId(null);
    await onUpdateOrder(
      order.id,
      nextCallbackAt ? 'مؤجّل' : order.status,
      {
        agentNote: noteDrafts[order.id] ?? order.agentNote,
        existingLog: order.activityLog,
        stockDeducted: order.stockDeducted,
        assignedToEmail: order.assignedToEmail || actorEmailLower,
        assignedToName: order.assignedToName || actorName,
        callbackAt: nextCallbackAt,
      }
    );
    setBusyOrderId(null);
  };

  const handleSaveNote = async (order: OrderRecord) => {
    setBusyOrderId(order.id);
    const draft = noteDrafts[order.id] ?? order.agentNote ?? '';
    await onUpdateOrder(order.id, order.status, {
      agentNote: draft,
      existingLog: order.activityLog,
      stockDeducted: order.stockDeducted,
    });
    setBusyOrderId(null);
  };

  const handleClaimOrder = async (order: OrderRecord) => {
    setBusyOrderId(order.id);
    await onAssignOrder(order.id, actorEmailLower, actorName);
    setBusyOrderId(null);
  };

  const handleAssignSelect = async (orderId: string, email: string) => {
    setBusyOrderId(orderId);
    if (!email) {
      await onAssignOrder(orderId, '', '');
    } else {
      const target = assignableStaff.find((s) => s.email.toLowerCase() === email.toLowerCase());
      await onAssignOrder(orderId, email, target?.name || email);
    }
    setBusyOrderId(null);
  };

  const handleQuickBan = async (order: OrderRecord) => {
    setBusyOrderId(order.id);
    await onAddToBlacklist({
      phone: order.customer.phone,
      customerName: order.customer.name,
      reason:
        order.status === 'روتور'
          ? 'روتور / رفض الاستلام'
          : order.agentNote?.trim() || 'رقم غير جاد / طلب وهمي',
    });
    setBusyOrderId(null);
  };

  const handleManualBanSubmit = async () => {
    if (banPhoneInput.replace(/\D/g, '').length < 8) return;
    await onAddToBlacklist({
      phone: banPhoneInput.trim(),
      customerName: banNameInput.trim() || undefined,
      reason: banReasonInput.trim() || 'روتور متكرر / طلب وهمي',
    });
    setBanPhoneInput('');
    setBanNameInput('');
    setBanReasonInput('');
  };

  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (
      filteredOrders.length > 0 &&
      selectedOrderIds.length === filteredOrders.length
    ) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(filteredOrders.map((o) => o.id));
    }
  };

  const selectedOrdersList = useMemo(() => {
    if (selectedOrderIds.length === 0) return filteredOrders;
    const set = new Set(selectedOrderIds);
    return orders.filter((o) => set.has(o.id));
  }, [orders, filteredOrders, selectedOrderIds]);

  const newCount = orders.filter(
    (o) => o.status === 'جديد' || o.status === 'قيد التأكيد'
  ).length;
  const callbacksCount = orders.filter((o) => Boolean(o.callbackAt)).length;
  const confirmedCount = orders.filter(
    (o) =>
      o.status === 'تم التأكيد' ||
      o.status === 'قيد التغليف' ||
      o.status === 'قيد التوصيل' ||
      o.status === 'تم التسليم'
  ).length;
  const confirmRate =
    orders.length > 0 ? Math.round((confirmedCount / orders.length) * 100) : 0;

  const handleAutoDistributeClick = async () => {
    if (!onAutoDistributeOrders) return;
    setDistributing(true);
    try {
      await onAutoDistributeOrders();
    } finally {
      setDistributing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-theme bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-muted">
            {isAr ? 'إجمالي الطلبات' : 'Total Orders'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
            {orders.length}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-500/35 bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-amber-500">
            {isAr ? 'تنتظر التأكيد الآن' : 'Awaiting Call'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-amber-500 tabular-nums">
            {newCount}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-500/35 bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-emerald-500">
            {isAr ? 'نسبة التأكيد الإجمالية' : 'Confirmation Rate'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-emerald-500 tabular-nums">
            {confirmRate}%
          </div>
        </div>
        <div className="rounded-2xl border border-theme-strong bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-gold">
            {isAr ? 'مواعيد متابعة / قائمة سوداء' : 'Callbacks / Blacklist'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
            {callbacksCount}{' '}
            <span className="text-sm text-rose-400">/ {blacklist.length}</span>
          </div>
        </div>
      </div>

      {/* Confirmation Team Leaderboard (Today / This Week / All) */}
      <AdminConfirmationLeaderboard
        lang={lang}
        orders={orders}
        staff={staff}
        compact
        ownerInConfirmPool={ownerInConfirmPool}
        ownerEmail={role === 'owner' ? actorEmail : undefined}
        ownerName={role === 'owner' ? actorName : undefined}
      />

      {/* Primary Action Toolbar: Search + Auto-Distribute + Manual Order + Blacklist */}
      <div className="rounded-2xl border border-theme bg-theme-card p-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-theme-muted absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (focusedOrderId) onClearFocusedOrder?.();
              }}
              placeholder={
                isAr
                  ? 'ابحث برقم الطلب، اسم الزبون، الهاتف، المدينة، أو اسم المؤكّد...'
                  : 'Search order ID, customer, phone, city, or agent...'
              }
              className="w-full ps-10 pe-8 py-2.5 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  onClearFocusedOrder?.();
                }}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 text-theme-muted hover:text-theme-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <button
                type="button"
                disabled={role !== 'owner' || !onToggleAutoDistribute}
                onClick={() => void onToggleAutoDistribute?.(!autoDistributeEnabled)}
                title={
                  role === 'owner'
                    ? isAr
                      ? 'اضغط للتبديل بين التوزيع الآلي التلقائي والوضع اليدوي'
                      : 'Click to toggle Automatic vs Manual distribution'
                    : isAr
                      ? 'حالة التوزيع الآلي (يتحكم بها المالك)'
                      : 'Auto-distribute status (owner controlled)'
                }
                className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  role === 'owner' ? 'cursor-pointer' : 'cursor-default'
                } ${
                  autoDistributeEnabled
                    ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-500 hover:bg-emerald-500/20'
                    : 'border-amber-500/45 bg-amber-500/12 text-amber-400 hover:bg-amber-500/20'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {autoDistributeEnabled
                    ? isAr
                      ? 'توزيع آلي: مُفعّل'
                      : 'Auto-Assign: ON'
                    : isAr
                      ? 'توزيع آلي: متوقف (يدوي)'
                      : 'Auto-Assign: OFF'}
                </span>
              </button>
            )}

            {role === 'owner' && onToggleOwnerInConfirmPool && (
              <button
                type="button"
                onClick={() => void onToggleOwnerInConfirmPool(!ownerInConfirmPool)}
                title={
                  isAr
                    ? 'أضف نفسك مؤقتاً إلى فريق التأكيد عند ارتفاع الطلبات مع بقاء كامل صلاحيات المالك'
                    : 'Join or leave the active confirmation pool during peak order volume'
                }
                className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  ownerInConfirmPool
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme-strong bg-theme-elevated text-theme-gold hover:border-[#D4AF37]'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>
                  {ownerInConfirmPool
                    ? isAr
                      ? 'أؤكد مع الفريق ✓'
                      : 'Owner Confirming ✓'
                    : isAr
                      ? 'انضمامي للتأكيد +'
                      : 'Join Confirming +'}
                </span>
              </button>
            )}

            {canManage && onAutoDistributeOrders && (
              <button
                type="button"
                disabled={distributing || unassignedActiveCount === 0}
                onClick={() => void handleAutoDistributeClick()}
                className="px-3.5 py-2.5 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/12 hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors disabled:opacity-45"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>
                  {distributing
                    ? isAr
                      ? 'جاري التوزيع...'
                      : 'Distributing...'
                    : isAr
                      ? `توزيع يدوي (${unassignedActiveCount})`
                      : `Distribute Now (${unassignedActiveCount})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSpeedCallOpen(true)}
              className="px-3.5 py-2.5 rounded-xl border border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-600 hover:text-white text-emerald-500 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isAr ? 'وضع التأكيد السريع' : 'Speed-Call Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenManualOrder}
              className="btn-gold px-3.5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isAr ? 'طلب يدوي (واتساب/IG)' : 'Manual Order'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowBlacklistDrawer((v) => !v)}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                showBlacklistDrawer
                  ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                  : 'border-theme bg-theme-elevated text-theme-secondary hover:border-rose-500/50 hover:text-rose-400'
              }`}
            >
              <Ban className="w-3.5 h-3.5" />
              <span>
                {isAr ? `القائمة السوداء (${blacklist.length})` : `Blacklist (${blacklist.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* Assignment Scope + Bulk Print & Moroccan Courier Export Bar */}
        <div className="pt-2.5 border-t border-theme flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="px-2.5 py-1.5 rounded-lg border border-theme bg-theme-elevated text-[11px] font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center gap-1 cursor-pointer"
            >
              {selectedOrderIds.length === filteredOrders.length && filteredOrders.length > 0 ? (
                <CheckSquare className="w-3.5 h-3.5 text-theme-gold" />
              ) : (
                <Square className="w-3.5 h-3.5" />
              )}
              <span>
                {selectedOrderIds.length > 0
                  ? isAr
                    ? `مُحدد (${selectedOrderIds.length})`
                    : `Selected (${selectedOrderIds.length})`
                  : isAr
                    ? 'تحديد الكل'
                    : 'Select All'}
              </span>
            </button>

            {(
              [
                { id: 'all', ar: 'كل الطلبات', en: 'All' },
                { id: 'mine', ar: 'طلباتي فقط', en: 'Assigned to Me' },
                { id: 'unassigned', ar: 'غير موزّعة', en: 'Unassigned' },
                { id: 'callbacks', ar: `مواعيد الاتصال (${callbacksCount})`, en: `Callbacks (${callbacksCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  scopeFilter === tab.id
                    ? 'bg-theme-gold text-[#050505] bg-[#D4AF37]'
                    : 'bg-theme-elevated text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {isAr ? tab.ar : tab.en}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {canManage && selectedOrderIds.length > 0 && (
              <button
                type="button"
                onClick={() => onBulkPrintLabels(selectedOrderIds)}
                className="px-3 py-1.5 rounded-lg border border-[#D4AF37] bg-[#D4AF37]/15 text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>
                  {isAr
                    ? `طباعة ملصقات 10×15 (${selectedOrderIds.length})`
                    : `Print 10×15 Labels (${selectedOrderIds.length})`}
                </span>
              </button>
            )}

            <select
              value={courierPreset}
              onChange={(e) => setCourierPreset(e.target.value as MoroccanCourierPreset)}
              className="px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-[11px] font-bold text-theme-primary"
            >
              <option value="ozons">Ozons Express CSV</option>
              <option value="cathedis">Cathedis CSV</option>
              <option value="sendit">Sendit CSV</option>
              <option value="ameex">Ameex CSV</option>
              <option value="standard">Excel CSV عام</option>
            </select>

            <button
              type="button"
              disabled={selectedOrdersList.length === 0}
              onClick={() => exportOrdersToCsv(selectedOrdersList, courierPreset)}
              className="px-3 py-1.5 rounded-lg border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-gold text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isAr
                  ? `تصدير (${selectedOrdersList.length})`
                  : `Export (${selectedOrdersList.length})`}
              </span>
            </button>

            {canManage && onBulkCourierImport && (
              <button
                type="button"
                onClick={() => setBulkImportOpen(true)}
                className="px-3 py-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/12 hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{isAr ? 'استيراد CSV التوصيل' : 'Import Courier CSV'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Blacklist Management Panel */}
      {showBlacklistDrawer && (
        <div className="rounded-2xl border border-rose-500/40 bg-theme-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-rose-400">
              <ShieldAlert className="w-4 h-4" />
              <span>
                {isAr
                  ? 'القائمة السوداء للحماية من الروتور والطلبات الوهمية'
                  : 'Anti-Retour Phone Blacklist'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowBlacklistDrawer(false)}
              className="text-theme-muted hover:text-theme-primary cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="tel"
              dir="ltr"
              value={banPhoneInput}
              onChange={(e) => setBanPhoneInput(e.target.value)}
              placeholder="06XXXXXXXX"
              className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary"
            />
            <input
              type="text"
              value={banNameInput}
              onChange={(e) => setBanNameInput(e.target.value)}
              placeholder={isAr ? 'الاسم (اختياري)' : 'Name (optional)'}
              className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
            />
            <input
              type="text"
              value={banReasonInput}
              onChange={(e) => setBanReasonInput(e.target.value)}
              placeholder={isAr ? 'السبب (مثال: رفض الاستلام مرتين)' : 'Reason (e.g. fake order)'}
              className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
            />
            <button
              type="button"
              onClick={() => void handleManualBanSubmit()}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
            >
              {isAr ? '+ إضافة للقائمة السوداء' : '+ Add to Blacklist'}
            </button>
          </div>

          {blacklist.length === 0 ? (
            <div className="text-xs text-theme-muted text-center py-3">
              {isAr ? 'القائمة السوداء فارغة حالياً.' : 'No blacklisted phone numbers yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {blacklist.map((entry) => (
                <div
                  key={entry.phoneKey}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/8 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-extrabold text-rose-400" dir="ltr">
                      {entry.displayPhone}
                    </div>
                    <div className="text-[11px] text-theme-primary truncate">
                      {entry.customerName ? `${entry.customerName} · ` : ''}
                      {entry.reason}
                    </div>
                    <div className="text-[10px] text-theme-muted">
                      {entry.addedBy} · {entry.createdAt.slice(0, 10)}
                    </div>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => void onRemoveFromBlacklist(entry.phoneKey)}
                      title={isAr ? 'إزالة من الحظر' : 'Remove Ban'}
                      className="p-1.5 rounded-lg border border-theme text-theme-muted hover:text-emerald-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Full COD Funnel Stepper (Sequential Lifecycle Stages) */}
      <div className="rounded-2xl border border-theme bg-theme-card p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-extrabold text-theme-gold">
            {isAr
              ? 'مسار دورة حياة الطلب الكاملة (COD Funnel): جديد ← قيد التأكيد ← مؤكد ← قيد التغليف ← قيد التوصيل ← تم التسليم / مرتجع'
              : 'Full COD Lifecycle Funnel: New → Pending → Confirmed → Packaging → Shipped → Delivered / Returned'}
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer tabular-nums ${
              statusFilter === 'all'
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
            }`}
          >
            {isAr ? 'عرض الكل' : 'All'} ({orders.length})
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {CORE_FUNNEL_STAGES.map((stage, idx) => {
            const count = orders.filter((o) => o.status === stage.status).length;
            const active = statusFilter === stage.status;
            const isReturn = stage.status === 'روتور';
            const isDelivered = stage.status === 'تم التسليم';
            return (
              <button
                key={stage.status}
                type="button"
                onClick={() => setStatusFilter(stage.status)}
                className={`rounded-xl border px-3 py-2.5 text-start transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : isReturn
                      ? 'border-rose-500/30 bg-rose-500/6 hover:border-rose-500/60 text-theme-primary'
                      : isDelivered
                        ? 'border-emerald-500/30 bg-emerald-500/6 hover:border-emerald-500/60 text-theme-primary'
                        : 'border-theme bg-theme-elevated hover:border-theme-strong text-theme-primary'
                }`}
              >
                <div
                  className={`text-[10px] font-bold tabular-nums ${
                    active ? 'text-[#050505]/75' : 'text-theme-muted'
                  }`}
                >
                  {isAr ? `مرحلة ${idx + 1}` : `Step ${idx + 1}`}
                </div>
                <div className="text-xs font-extrabold truncate mt-0.5">
                  {isAr ? stage.labelAr : stage.labelEn}
                </div>
                <div
                  className={`font-mono text-lg font-black tabular-nums mt-0.5 ${
                    active
                      ? 'text-[#050505]'
                      : isReturn
                        ? 'text-rose-400'
                        : isDelivered
                          ? 'text-emerald-500'
                          : 'text-theme-gold'
                  }`}
                >
                  {count}
                </div>
              </button>
            );
          })}
        </div>

        {/* Secondary Call-Center Sub-Statuses */}
        <div className="pt-2 border-t border-theme flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold text-theme-muted me-1">
            {isAr ? 'حالات المتابعة:' : 'Follow-up:'}
          </span>
          {SECONDARY_STATUSES.map((st) => {
            const count = orders.filter((o) => o.status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders List */}
      {ordersLoading ? (
        <div className="rounded-2xl border border-theme bg-theme-card p-10 text-center text-xs text-theme-muted">
          {isAr ? 'جاري تحميل الطلبات المباشرة...' : 'Loading live orders...'}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-theme bg-theme-card p-10 text-center text-xs text-theme-muted">
          {isAr ? 'لا توجد طلبات مطابقة لهذا الفلتر.' : 'No orders match this filter.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const phoneKey = normalizeMoroccanPhoneKey(order.customer.phone);
            const isBlacklisted = blacklistMap.has(phoneKey);
            const risk = computeRiskBadge(order);
            const noteVal =
              noteDrafts[order.id] !== undefined
                ? noteDrafts[order.id]
                : order.agentNote || '';
            const isBusy = busyOrderId === order.id;
            const isSelected = selectedOrderIds.includes(order.id);
            const isLockedByOther =
              Boolean(order.assignedToEmail) &&
              order.assignedToEmail!.toLowerCase() !== actorEmailLower;
            const isCallbackDue = Boolean(order.callbackAt && order.callbackAt <= nowIsoTime);

            return (
              <div
                id={`order-card-${order.id}`}
                key={order.id}
                className={`rounded-2xl border bg-theme-card p-4 sm:p-5 space-y-3.5 transition-colors ${
                  focusedOrderId === order.id
                    ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/40'
                    : isBlacklisted
                      ? 'border-rose-500/60'
                      : 'border-theme hover:border-theme-strong'
                }`}
              >
                {/* Row 1: Checkbox, ID, Status, Risk Score, Assignment, Total */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleSelectOrder(order.id)}
                      aria-label={`Select ${order.id}`}
                      className="mt-0.5 text-theme-gold cursor-pointer shrink-0"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4" />
                      ) : (
                        <Square className="w-4 h-4 text-theme-muted" />
                      )}
                    </button>

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <span
                          className="font-mono text-sm font-extrabold text-theme-gold tabular-nums"
                          dir="ltr"
                        >
                          #{order.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${STATUS_BADGE_STYLES[order.status]}`}
                        >
                          {order.status}
                        </span>
                        {/* Risk Score Clean Text with Icon */}
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                            risk.level === 'high'
                              ? 'text-rose-400'
                              : risk.level === 'medium'
                                ? 'text-amber-500'
                                : risk.level === 'vip'
                                  ? 'text-theme-gold'
                                  : 'text-emerald-500'
                          }`}
                        >
                          {risk.level === 'high' ? (
                            <ShieldAlert className="w-3.5 h-3.5" />
                          ) : risk.level === 'medium' ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : risk.level === 'vip' ? (
                            <Award className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )}
                          <span>{risk.label}</span>
                        </span>
                        {order.orderSource && order.orderSource !== 'storefront' && (
                          <span className="text-[11px] text-theme-muted font-semibold">
                            · {order.orderSource.toUpperCase()}
                          </span>
                        )}
                      </div>

                      {/* Quiet Inline Metadata Row */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-theme-muted">
                        <span className="font-mono tabular-nums" dir="ltr">
                          {order.date}
                        </span>
                        {order.assignedToName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center gap-1 font-bold ${
                                isLockedByOther ? 'text-amber-500' : 'text-sky-400'
                              }`}
                            >
                              <Lock className="w-3 h-3" />
                              {isAr ? 'مُكلّف:' : 'Assigned:'} {order.assignedToName}
                            </span>
                          </>
                        )}
                        {order.confirmedByName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-emerald-500 font-bold">
                              <UserCheck className="w-3 h-3" />
                              {order.confirmedByName}
                            </span>
                          </>
                        )}
                        {order.callbackAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center gap-1 font-mono font-extrabold tabular-nums ${
                                isCallbackDue ? 'text-rose-400' : 'text-sky-400'
                              }`}
                              dir="ltr"
                            >
                              <Clock className="w-3 h-3" />
                              {order.callbackAt}
                              {isCallbackDue ? (isAr ? ' (مستحق!)' : ' (DUE!)') : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-end shrink-0">
                    <div className="font-serif-luxury text-xl font-bold text-theme-gold tabular-nums">
                      {order.total} MAD
                    </div>
                    <div className="text-[10px] text-theme-muted tabular-nums">
                      {order.shipping === 0
                        ? isAr
                          ? 'توصيل مجاني'
                          : 'Free ship'
                        : `${isAr ? 'التوصيل' : 'Ship'}: ${order.shipping} MAD`}
                      {order.couponCode && order.discount
                        ? ` · ${order.couponCode} (-${order.discount})`
                        : ''}
                    </div>
                  </div>
                </div>

                {/* High-Visibility COD Risk / Retour History Warning Banner */}
                {risk.alertBanner && (
                  <div className="rounded-xl border border-rose-500/50 bg-rose-500/12 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-300">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="font-bold leading-relaxed">{risk.alertBanner}</div>
                  </div>
                )}

                {/* Row 2: Customer + Smart WhatsApp + Items + Controls */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 pt-2.5 border-t border-theme">
                  {/* Customer & Quick Call / Smart WhatsApp Templates */}
                  <div className="lg:col-span-5 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-theme-primary text-sm">
                        {order.customer.name}
                      </span>
                      {risk.isVipCustomer && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[10px] font-extrabold text-theme-gold tabular-nums">
                          ★ VIP · {risk.totalDeliveredSpend.toLocaleString('en-US')} MAD
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 relative">
                      <a
                        href={`tel:${order.customer.phone}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-theme-strong bg-theme-elevated text-theme-gold font-mono font-bold text-xs hover:bg-[#D4AF37] hover:text-[#050505] transition-colors"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{order.customer.phone}</span>
                      </a>

                      {/* Smart WhatsApp Templates Trigger */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setWaMenuOrderId((prev) => (prev === order.id ? null : order.id))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                          <span>{isAr ? 'قوالب واتساب' : 'WA Templates'}</span>
                          <ChevronDown className="w-3 h-3" />
                        </button>

                        {waMenuOrderId === order.id && (
                          <div className="absolute z-20 top-full mt-1.5 start-0 w-56 rounded-xl border border-theme-strong bg-theme-elevated shadow-2xl p-1.5 space-y-1">
                            {(
                              [
                                { id: 'confirm', ar: '1. تأكيد الطلب والعنوان', en: '1. Confirm Order (COD)' },
                                { id: 'no_answer', ar: '2. متابعة "لا يجيب"', en: '2. No-Answer Follow-up' },
                                { id: 'pre_delivery', ar: '3. تذكير قبل خروج الموزّع', en: '3. Pre-Delivery Reminder' },
                                { id: 'post_delivery', ar: '4. شكر بعد التسليم + تقييم', en: '4. Post-Delivery Review' },
                              ] as Array<{ id: WaTemplateId; ar: string; en: string }>
                            ).map((tpl) => (
                              <a
                                key={tpl.id}
                                href={buildSmartWaUrl(order, tpl.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setWaMenuOrderId(null)}
                                className="block px-2.5 py-2 rounded-lg text-[11px] font-bold text-theme-primary hover:bg-[#D4AF37]/15 hover:text-theme-gold transition-colors"
                              >
                                {isAr ? tpl.ar : tpl.en}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      {!isBlacklisted && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleQuickBan(order)}
                          title={isAr ? 'إضافة الرقم للقائمة السوداء' : 'Blacklist phone'}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/12 text-[11px] font-bold cursor-pointer"
                        >
                          <Ban className="w-3 h-3" />
                          <span>{isAr ? 'حظر' : 'Ban'}</span>
                        </button>
                      )}
                    </div>

                    <div className="text-theme-secondary pt-0.5">
                      <span className="font-bold text-theme-primary">
                        {order.customer.city}
                      </span>{' '}
                      — {order.customer.address}
                    </div>
                    {order.customer.giftNote && (
                      <div className="text-[11px] text-theme-gold">
                        ✉ {order.customer.giftNote}
                      </div>
                    )}
                  </div>

                  {/* Ordered Items + Dedicated 4-Pack Perfumes Breakdown Card for Confirmer */}
                  <div className="lg:col-span-4 space-y-2 text-xs">
                    <div className="text-[10px] font-bold text-theme-muted">
                      {isAr ? 'العطور المطلوبة ومحتوى الباقة' : 'Ordered Items & Pack Breakdown'}
                    </div>
                    {order.items.map((item, idx) => {
                      const packList = parsePackPerfumesList(item.packSummary);
                      return (
                        <div
                          key={idx}
                          className={`rounded-xl px-3 py-2 text-theme-secondary border ${
                            packList.length > 0
                              ? 'border-[#D4AF37]/40 bg-[#D4AF37]/6'
                              : 'border-theme bg-theme-elevated'
                          }`}
                        >
                          <div className="font-bold text-theme-primary flex items-center justify-between gap-2">
                            <span>{item.name}</span>
                            <span className="text-theme-gold tabular-nums shrink-0">
                              ({item.size} × {item.qty})
                            </span>
                          </div>
                          {packList.length > 0 ? (
                            <div className="mt-2 pt-1.5 border-t border-[#D4AF37]/25 space-y-1">
                              <div className="text-[10px] font-extrabold text-theme-gold inline-flex items-center gap-1">
                                <Sparkles className="w-3 h-3" />
                                <span>
                                  {isAr
                                    ? `عطور الباقة المختارة (${packList.length}) للتأكيد الهاتفي:`
                                    : `Selected Pack Perfumes (${packList.length}):`}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-1">
                                {packList.map((perfName, pIdx) => (
                                  <div
                                    key={pIdx}
                                    className="rounded-md bg-theme-card border border-theme px-2 py-1 text-[11px] font-bold text-theme-primary truncate"
                                  >
                                    <span className="text-theme-gold me-1 tabular-nums">
                                      {pIdx + 1}.
                                    </span>
                                    {perfName}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : item.packSummary ? (
                            <div className="text-[10px] text-theme-muted mt-0.5">
                              {item.packSummary}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  {/* Status + Transfer Confirmer + Callback + Shipping Label Actions */}
                  <div className="lg:col-span-3 flex flex-col justify-between gap-2">
                    <div className="grid grid-cols-1 gap-1.5">
                      <select
                        disabled={isBusy}
                        value={order.status}
                        onChange={(e) =>
                          void handleStatusChange(order, e.target.value as OrderStatus)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-theme-strong bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37]"
                      >
                        {ALL_ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      {/* Transfer Order between Confirmers (Managers) or Claim (Confirmers) */}
                      {canManage ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-theme-muted">
                            <span className="flex items-center gap-1">
                              <ArrowLeftRight className="w-3 h-3 text-theme-gold" />
                              <span>
                                {isAr ? 'تحويل / إسناد لعامل التأكيد:' : 'Transfer / Assign Agent:'}
                              </span>
                            </span>
                            {order.assignedToEmail?.toLowerCase() !== actorEmailLower && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleClaimOrder(order)}
                                className="text-[10px] font-extrabold text-theme-gold hover:underline cursor-pointer"
                              >
                                {isAr ? 'استلام بنفسي' : 'Assign to me'}
                              </button>
                            )}
                          </div>
                          <select
                            disabled={isBusy}
                            value={order.assignedToEmail || ''}
                            onChange={(e) => void handleAssignSelect(order.id, e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-[11px] font-bold text-theme-secondary focus:outline-none focus:border-[#D4AF37]"
                          >
                            <option value="">
                              {isAr ? '— غير مُوزّع على مؤكّد —' : '— Unassigned —'}
                            </option>
                            {assignableStaff.map((s) => (
                              <option key={s.email} value={s.email}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy || order.assignedToEmail?.toLowerCase() === actorEmailLower}
                          onClick={() => void handleClaimOrder(order)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 text-sky-400 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-55"
                        >
                          <Lock className="w-3 h-3" />
                          <span>
                            {order.assignedToEmail?.toLowerCase() === actorEmailLower
                              ? isAr
                                ? 'مقفول باسمك ✓'
                                : 'Claimed by You ✓'
                              : isAr
                                ? 'استلام وقفل الطلب باسمي'
                                : 'Claim & Lock Order'}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 relative">
                      <button
                        type="button"
                        onClick={() =>
                          setCallbackMenuOrderId((p) => (p === order.id ? null : order.id))
                        }
                        title={isAr ? 'ضبط موعد إعادة الاتصال' : 'Set Callback Reminder'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                          order.callbackAt
                            ? 'border-sky-500/45 bg-sky-500/15 text-sky-400'
                            : 'border-theme bg-theme-elevated text-theme-secondary hover:text-theme-gold'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تذكير' : 'Call'}</span>
                      </button>

                      {callbackMenuOrderId === order.id && (
                        <div className="absolute z-20 bottom-full mb-1.5 end-0 w-56 rounded-xl border border-theme-strong bg-theme-elevated shadow-2xl p-2 space-y-1.5">
                          <div className="text-[10px] font-extrabold text-theme-gold px-1">
                            {isAr ? 'موعد إعادة الاتصال' : 'Schedule Callback'}
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => void handleSetCallback(order, formatCallbackOffset(1))}
                              className="px-2 py-1.5 rounded-lg bg-theme-card border border-theme text-[10px] font-bold text-theme-primary hover:border-[#D4AF37] cursor-pointer"
                            >
                              {isAr ? 'بعد ساعة' : '+1 Hour'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSetCallback(order, formatCallbackOffset(3))}
                              className="px-2 py-1.5 rounded-lg bg-theme-card border border-theme text-[10px] font-bold text-theme-primary hover:border-[#D4AF37] cursor-pointer"
                            >
                              {isAr ? 'بعد 3 ساعات' : '+3 Hours'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSetCallback(order, formatFixedCallback(0, 18))}
                              className="px-2 py-1.5 rounded-lg bg-theme-card border border-theme text-[10px] font-bold text-theme-primary hover:border-[#D4AF37] cursor-pointer"
                            >
                              {isAr ? 'اليوم 18:00' : 'Today 18:00'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSetCallback(order, formatFixedCallback(1, 10))}
                              className="px-2 py-1.5 rounded-lg bg-theme-card border border-theme text-[10px] font-bold text-theme-primary hover:border-[#D4AF37] cursor-pointer"
                            >
                              {isAr ? 'غداً 10:00' : 'Tomor. 10:00'}
                            </button>
                          </div>
                          {order.callbackAt && (
                            <button
                              type="button"
                              onClick={() => void handleSetCallback(order, '')}
                              className="w-full py-1 rounded-lg text-[10px] font-bold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            >
                              {isAr ? 'إلغاء التذكير' : 'Clear Reminder'}
                            </button>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setShippingLabelOrder(order)}
                        className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition-colors cursor-pointer ${
                          order.status === 'تم التأكيد' ||
                          order.status === 'قيد التغليف' ||
                          order.status === 'قيد التوصيل'
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] hover:brightness-105'
                            : 'border-theme-strong bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold'
                        }`}
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>{isAr ? 'بوليصة شحن' : 'Label'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingOrder(order)}
                        title={
                          isAr
                            ? 'تعديل بيانات الطلب أو ترقية لباقة 4×30ml أثناء المكالمة'
                            : 'Edit order details or upsell to 4×30ml pack'
                        }
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-extrabold transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تعديل / Upsell' : 'Edit'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPrintingOrder(order)}
                        title={isAr ? 'عرض وطباعة الفاتورة الكاملة' : 'Full Invoice'}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{isAr ? 'فاتورة' : 'Inv'}</span>
                      </button>

                      {canDeductStock &&
                        (order.stockDeducted &&
                        (order.status === 'روتور' || order.status === 'ملغي') &&
                        onRestoreOrderToInventory ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onRestoreOrderToInventory(order)}
                            title={isAr ? 'إرجاع العطور والقنينات للمخزون' : 'Restore stock'}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border border-sky-500/45 bg-sky-500/12 text-sky-400 hover:bg-sky-500/20 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-55"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{isAr ? 'إرجاع ستوك' : 'Restore'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy || order.stockDeducted}
                            onClick={() => void onDeductOrderFromInventory(order)}
                            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-55 ${
                              order.stockDeducted
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                                : 'border-theme bg-theme-elevated text-theme-secondary hover:border-[#D4AF37] hover:text-theme-gold'
                            }`}
                          >
                            <PackageMinus className="w-3.5 h-3.5" />
                            <span>{order.stockDeducted ? '✓' : isAr ? 'ستوك' : 'Stock'}</span>
                          </button>
                        ))}

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => void onDeleteOrder(order.id)}
                          aria-label="Delete order"
                          className="p-1.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Row 3: Confirmer Note + Activity Log Toggle */}
                <div className="pt-2.5 border-t border-theme flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1 flex items-center gap-2">
                    <MessageSquareText className="w-3.5 h-3.5 text-theme-muted shrink-0" />
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        isAr
                          ? 'ملاحظة المؤكّد (مثلاً: التوصيل بعد 5 مساءً)...'
                          : 'Internal confirmer note...'
                      }
                      className="flex-1 px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
                    />
                    <button
                      type="button"
                      disabled={isBusy || noteVal === (order.agentNote || '')}
                      onClick={() => void handleSaveNote(order)}
                      className="px-3 py-1.5 rounded-lg border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-[11px] font-bold cursor-pointer disabled:opacity-40 inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" />
                      <span>{isAr ? 'حفظ' : 'Save'}</span>
                    </button>
                  </div>

                  {order.activityLog && order.activityLog.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLogId((prev) => (prev === order.id ? null : order.id))
                      }
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-theme bg-theme-elevated text-[11px] font-bold text-theme-secondary hover:text-theme-gold cursor-pointer shrink-0"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>
                        {isAr
                          ? `سجل التأكيد (${order.activityLog.length})`
                          : `Log (${order.activityLog.length})`}
                      </span>
                    </button>
                  )}
                </div>

                {/* Expandable Activity Log */}
                {expandedLogId === order.id && order.activityLog && (
                  <div className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-1.5 text-[11px]">
                    {order.activityLog.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-2 text-theme-secondary border-b border-[var(--border-subtle)] last:border-b-0 pb-1.5 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-theme-primary">
                            {entry.byName}
                          </span>
                          <span className="text-theme-gold font-bold">
                            → {entry.status}
                          </span>
                          {entry.note && (
                            <span className="text-theme-muted">({entry.note})</span>
                          )}
                        </div>
                        <span className="font-mono text-[10px] text-theme-muted tabular-nums" dir="ltr">
                          {entry.at}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <OrderInvoiceModal
        order={printingOrder}
        lang={lang}
        onClose={() => setPrintingOrder(null)}
      />

      <AdminShippingLabelModal
        order={shippingLabelOrder}
        lang={lang}
        onClose={() => setShippingLabelOrder(null)}
        onPrinted={(printedOrder) => onLogLabelPrint?.(printedOrder)}
      />

      <AdminSpeedCallModal
        open={speedCallOpen}
        lang={lang}
        orders={orders}
        blacklist={blacklist}
        role={role}
        actorName={actorName}
        actorEmail={actorEmail}
        onClose={() => setSpeedCallOpen(false)}
        onEditOrder={(order) => setEditingOrder(order)}
        onUpdateOrder={onUpdateOrder}
      />

      {onBulkCourierImport && (
        <AdminBulkCourierImportModal
          open={bulkImportOpen}
          lang={lang}
          orders={orders}
          onClose={() => setBulkImportOpen(false)}
          onApplyBatchUpdates={onBulkCourierImport}
        />
      )}

      <AdminEditOrderModal
        order={editingOrder}
        lang={lang}
        defaultShippingFee={defaultShippingFee}
        onClose={() => setEditingOrder(null)}
        onSaveOrderEdit={onEditOrderDetails}
      />
    </div>
  );
}
