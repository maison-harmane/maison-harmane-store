import { useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  Banknote,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  DollarSign,
  FileSpreadsheet,
  Landmark,
  MapPin,
  Megaphone,
  PieChart,
  PiggyBank,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  AccountingConfig,
  CapitalMovementKind,
  CapitalMovementRecord,
  DynamicPerfumeRecord,
  ExpenseCategory,
  ExpenseRecord,
  InventoryItem,
  Language,
  OrderRecord,
  StaffMember,
  StudioTargetsConfig,
  SupplierBillCategory,
  SupplierBillRecord,
} from '../../types/store';
import {
  AccountingCapitalView,
  AccountingPnlStatementView,
  AccountingSuppliersView,
  AccountingTreasuryView,
  CourierReconciliationCard,
  computeAccountingMetrics,
} from './AdminAccountingModules';

interface AdminFinancePanelProps {
  lang: Language;
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  staff: StaffMember[];
  dynamicPerfumes: DynamicPerfumeRecord[];
  inventory: InventoryItem[];
  targets: StudioTargetsConfig;
  accountingConfig: AccountingConfig;
  supplierBills: SupplierBillRecord[];
  capitalMovements: CapitalMovementRecord[];
  onSaveTargets: (next: StudioTargetsConfig) => Promise<void>;
  onSaveAccountingConfig: (next: AccountingConfig) => Promise<void>;
  onSaveExpense: (params: {
    title: string;
    category: ExpenseCategory;
    amountMad: number;
    dateStr: string;
    notes?: string;
  }) => Promise<void>;
  onDeleteExpense: (expenseId: string) => Promise<void>;
  onSaveSupplierBill: (params: {
    supplierName: string;
    itemCategory: SupplierBillCategory;
    description: string;
    quantity: number;
    totalAmountMad: number;
    paidAmountMad: number;
    purchaseDate: string;
    dueDate?: string;
    notes?: string;
  }) => Promise<void>;
  onRecordSupplierPayment: (
    billId: string,
    newPaidAmountMad: number,
    totalAmountMad: number
  ) => Promise<void>;
  onDeleteSupplierBill: (billId: string) => Promise<void>;
  onSaveCapitalMovement: (params: {
    kind: CapitalMovementKind;
    title: string;
    amountMad: number;
    expectedAmountMad?: number;
    courierName?: string;
    orderCount?: number;
    dateStr: string;
    notes?: string;
  }) => Promise<void>;
  onDeleteCapitalMovement: (moveId: string) => Promise<void>;
  onSettleOrderCourier?: (
    orderId: string,
    settled: boolean,
    courierName?: string
  ) => Promise<void>;
  onBatchSettleCourier?: (orderIds: string[], courierName?: string) => Promise<void>;
}

type TimeRange = 'all' | 'today' | 'week' | 'month';
type FinanceSubTab =
  | 'treasury'
  | 'pnl'
  | 'ledger'
  | 'settlement'
  | 'suppliers'
  | 'capital'
  | 'analytics'
  | 'commissions';

const COURIER_PARTNERS = ['Ozons Express', 'Cathedis', 'Sendit', 'Ameex', 'ليفرور مباشر'];

const EXPENSE_LABELS: Record<ExpenseCategory, { ar: string; en: string; color: string }> = {
  ads: { ar: 'إعلانات (Meta / TikTok)', en: 'Ads (Meta / TikTok)', color: 'bg-sky-500' },
  inventory: { ar: 'زيوت وقنينات ومخزون', en: 'Oils, Bottles & Stock', color: 'bg-[#D4AF37]' },
  shipping: { ar: 'التوصيل والروتور', en: 'Shipping & Retours', color: 'bg-amber-500' },
  team: { ar: 'فريق العمل والعمولات', en: 'Team & Commissions', color: 'bg-emerald-500' },
  other: { ar: 'مصاريف أخرى', en: 'Other Expenses', color: 'bg-zinc-400' },
};

function isDateInRange(dateStr: string, range: TimeRange): boolean {
  if (range === 'all') return true;
  const isoDay = dateStr.slice(0, 10);
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  if (range === 'today') return isoDay === todayStr;

  const target = new Date(`${isoDay}T00:00:00`);
  if (Number.isNaN(target.getTime())) return true;
  const diffDays = (now.getTime() - target.getTime()) / (1000 * 60 * 60 * 24);
  if (range === 'week') return diffDays <= 7;
  if (range === 'month') return diffDays <= 30;
  return true;
}

export function AdminFinancePanel({
  lang,
  orders,
  expenses,
  staff,
  dynamicPerfumes,
  inventory,
  targets,
  accountingConfig,
  supplierBills,
  capitalMovements,
  onSaveTargets,
  onSaveAccountingConfig,
  onSaveExpense,
  onDeleteExpense,
  onSaveSupplierBill,
  onRecordSupplierPayment,
  onDeleteSupplierBill,
  onSaveCapitalMovement,
  onDeleteCapitalMovement,
  onSettleOrderCourier,
  onBatchSettleCourier,
}: AdminFinancePanelProps) {
  const isAr = lang === 'ar';
  const [subTab, setSubTab] = useState<FinanceSubTab>('treasury');
  const [range, setRange] = useState<TimeRange>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('ads');
  const [amountMad, setAmountMad] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [defaultCommDraft, setDefaultCommDraft] = useState(
    String(targets.defaultCommissionMad)
  );
  const [savingComm, setSavingComm] = useState(false);
  const [settlementCourier, setSettlementCourier] = useState<string>('Ozons Express');
  const [settlementFilter, setSettlementFilter] = useState<'unsettled' | 'settled' | 'all'>('unsettled');
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [batchSettling, setBatchSettling] = useState(false);

  // Interactive COD Unit Margin Calculator State (Maison Harmane Economics)
  const [calcFormat, setCalcFormat] = useState<'pack4x30' | '30ml' | '50ml' | '100ml'>('pack4x30');
  const [calcZone, setCalcZone] = useState<'casa' | 'other'>('casa');
  const [calcQty, setCalcQty] = useState<number>(1);
  const [calcAdsPerOrder, setCalcAdsPerOrder] = useState<number>(25);

  const rangedOrders = useMemo(
    () => orders.filter((o) => isDateInRange(o.date, range)),
    [orders, range]
  );

  const rangedExpenses = useMemo(
    () => expenses.filter((e) => isDateInRange(e.dateStr, range)),
    [expenses, range]
  );

  const allTimeAccounting = useMemo(
    () => computeAccountingMetrics(orders, expenses, accountingConfig),
    [orders, expenses, accountingConfig]
  );

  const accountingMetrics = useMemo(
    () => computeAccountingMetrics(rangedOrders, rangedExpenses, accountingConfig),
    [rangedOrders, rangedExpenses, accountingConfig]
  );

  const metrics = useMemo(() => {
    const totalDeliveredCodCosts =
      accountingMetrics.deliveredCogs +
      accountingMetrics.deliveredShippingCost +
      accountingMetrics.deliveredPackagingCost +
      accountingMetrics.deliveredConfirmCost +
      accountingMetrics.totalRetourLoss;
    return {
      deliveredCount: accountingMetrics.deliveredCount,
      deliveredCasaCount: accountingMetrics.deliveredCasaCount,
      confirmedCount: accountingMetrics.confirmedCount,
      retourCount: accountingMetrics.retourCount,
      deliveredRevenue: accountingMetrics.deliveredRevenue,
      deliveredCogs: accountingMetrics.deliveredCogs,
      deliveredShippingCost: accountingMetrics.deliveredShippingCost,
      deliveredPackagingCost: accountingMetrics.deliveredPackagingCost,
      deliveredConfirmCost: accountingMetrics.deliveredConfirmCost,
      totalRetourLoss: accountingMetrics.totalRetourLoss,
      estimatedTaxMad: accountingMetrics.estimatedTaxMad,
      totalDeliveredCodCosts,
      realizedDeliveredNetProfit: accountingMetrics.realizedNetProfit,
      pipelineRevenue: accountingMetrics.pipelineRevenue,
      totalExpenses: accountingMetrics.totalLoggedExpenses,
      countedOpEx: accountingMetrics.countedOpEx,
      excludedDoubleCountExpenses: accountingMetrics.excludedDoubleCountExpenses,
      confirmRate: accountingMetrics.confirmRate,
      deliveryRate: accountingMetrics.deliveryRate,
      retourRate: accountingMetrics.retourRate,
      adsSpend: accountingMetrics.adsSpend,
      cpd: accountingMetrics.cpd,
    };
  }, [accountingMetrics]);

  const calcResult = useMemo(() => {
    const unitSpecs = {
      pack4x30: { sell: 200, cost: 80 },
      '30ml': { sell: 50, cost: 20 },
      '50ml': { sell: 80, cost: 32 },
      '100ml': { sell: 120, cost: 50 },
    }[calcFormat];

    const qty = Math.max(1, calcQty);
    const subtotal = unitSpecs.sell * qty;
    const customerShipping = subtotal >= 200 ? 0 : calcZone === 'casa' ? 15 : 40;
    const collectedCod = subtotal + customerShipping;
    const productCogs = unitSpecs.cost * qty;
    const courierFee = calcZone === 'casa' ? 15 : 40;
    const packagingFee = 5;
    const confirmFee = 10;
    const adsFee = Math.max(0, calcAdsPerOrder);
    const totalUnitCosts = productCogs + courierFee + packagingFee + confirmFee + adsFee;
    const netUnitProfit = collectedCod - totalUnitCosts;
    const marginPct =
      collectedCod > 0 ? Math.round((netUnitProfit / collectedCod) * 100) : 0;

    return {
      collectedCod,
      productCogs,
      courierFee,
      adsFee,
      netUnitProfit,
      marginPct,
    };
  }, [calcFormat, calcZone, calcQty, calcAdsPerOrder]);

  const categoryBreakdown = useMemo(() => {
    const totals: Record<ExpenseCategory, number> = {
      ads: 0,
      inventory: 0,
      shipping: 0,
      team: 0,
      other: 0,
    };
    for (const exp of rangedExpenses) {
      totals[exp.category] += exp.amountMad;
    }
    return (Object.keys(totals) as ExpenseCategory[]).map((cat) => ({
      category: cat,
      amount: totals[cat],
      pct:
        metrics.totalExpenses > 0
          ? Math.round((totals[cat] / metrics.totalExpenses) * 100)
          : 0,
    }));
  }, [rangedExpenses, metrics.totalExpenses]);

  // City Performance Analytics (Delivered % vs Retour % vs Cash Revenue)
  const cityAnalytics = useMemo(() => {
    const map = new Map<
      string,
      {
        city: string;
        total: number;
        confirmed: number;
        delivered: number;
        retours: number;
        deliveredRevenue: number;
      }
    >();
    for (const o of rangedOrders) {
      const city = o.customer.city.trim() || 'غير محدد';
      const prev = map.get(city) || {
        city,
        total: 0,
        confirmed: 0,
        delivered: 0,
        retours: 0,
        deliveredRevenue: 0,
      };
      prev.total += 1;
      if (
        o.status === 'تم التأكيد' ||
        o.status === 'قيد التغليف' ||
        o.status === 'قيد التوصيل' ||
        o.status === 'تم التسليم'
      ) {
        prev.confirmed += 1;
      }
      if (o.status === 'تم التسليم') {
        prev.delivered += 1;
        prev.deliveredRevenue += o.total;
      }
      if (o.status === 'روتور') prev.retours += 1;
      map.set(city, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [rangedOrders]);

  // Most Profitable Perfumes Ranking
  const productAnalytics = useMemo(() => {
    const costLookup = new Map<string, number>();
    for (const p of dynamicPerfumes) {
      if (p.costPriceMad && p.costPriceMad > 0) {
        costLookup.set(p.sku.toUpperCase(), p.costPriceMad);
        if (p.displaySku) costLookup.set(p.displaySku.toUpperCase(), p.costPriceMad);
      }
    }

    const map = new Map<
      string,
      {
        name: string;
        sku: string;
        unitsSold: number;
        deliveredUnits: number;
        grossRevenue: number;
        estimatedMargin: number;
      }
    >();

    for (const o of rangedOrders) {
      if (o.status === 'ملغي' || o.status === 'روتور') continue;
      for (const item of o.items) {
        const key = item.name;
        const prev = map.get(key) || {
          name: item.name,
          sku: item.displaySku,
          unitsSold: 0,
          deliveredUnits: 0,
          grossRevenue: 0,
          estimatedMargin: 0,
        };
        const unitCost =
          costLookup.get(item.displaySku.toUpperCase()) ??
          (item.size === '30ml' ? 28 : item.size === '100ml' ? 60 : 38);
        const lineRev = item.unitPrice * item.qty;
        const lineMargin = Math.max(0, lineRev - unitCost * item.qty);
        prev.unitsSold += item.qty;
        if (o.status === 'تم التسليم') prev.deliveredUnits += item.qty;
        prev.grossRevenue += lineRev;
        prev.estimatedMargin += lineMargin;
        map.set(key, prev);
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.estimatedMargin - a.estimatedMargin)
      .slice(0, 12);
  }, [rangedOrders, dynamicPerfumes]);

  // Automatic Confirmer Commission Payroll
  const commissionPayroll = useMemo(() => {
    const staffMap = new Map<string, StaffMember>();
    for (const member of staff) {
      staffMap.set(member.email.toLowerCase(), member);
    }

    const agentMap = new Map<
      string,
      {
        email: string;
        name: string;
        ratePerDelivered: number;
        confirmedCount: number;
        deliveredCount: number;
        retourCount: number;
        totalPayoutMad: number;
      }
    >();

    for (const o of rangedOrders) {
      const email = (o.confirmedByEmail || o.assignedToEmail || '').toLowerCase();
      const name = o.confirmedByName || o.assignedToName || '';
      if (!email && !name) continue;
      const key = email || name.toLowerCase();
      const member = email ? staffMap.get(email) : undefined;
      const rate =
        member && typeof member.commissionPerOrder === 'number' && member.commissionPerOrder > 0
          ? member.commissionPerOrder
          : targets.defaultCommissionMad;

      const prev = agentMap.get(key) || {
        email,
        name: member?.name || name || email,
        ratePerDelivered: rate,
        confirmedCount: 0,
        deliveredCount: 0,
        retourCount: 0,
        totalPayoutMad: 0,
      };

      if (
        o.status === 'تم التأكيد' ||
        o.status === 'قيد التغليف' ||
        o.status === 'قيد التوصيل' ||
        o.status === 'تم التسليم'
      ) {
        prev.confirmedCount += 1;
      }
      if (o.status === 'تم التسليم') {
        prev.deliveredCount += 1;
        prev.totalPayoutMad += prev.ratePerDelivered;
      }
      if (o.status === 'روتور') prev.retourCount += 1;

      agentMap.set(key, prev);
    }

    const rows = Array.from(agentMap.values()).sort(
      (a, b) => b.totalPayoutMad - a.totalPayoutMad
    );
    const grandTotalPayout = rows.reduce((s, r) => s + r.totalPayoutMad, 0);
    return { rows, grandTotalPayout };
  }, [rangedOrders, staff, targets.defaultCommissionMad]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(amountMad);
    if (title.trim().length < 2 || !Number.isFinite(numeric) || numeric < 1) return;
    setSaving(true);
    await onSaveExpense({
      title: title.trim(),
      category,
      amountMad: Math.round(numeric),
      dateStr,
      notes: notes.trim() || undefined,
    });
    setSaving(false);
    setTitle('');
    setAmountMad('');
    setNotes('');
  };

  const handleSaveDefaultCommission = async () => {
    setSavingComm(true);
    await onSaveTargets({
      ...targets,
      defaultCommissionMad: Math.max(0, Math.min(500, Number(defaultCommDraft) || 0)),
    });
    setSavingComm(false);
  };

  const handleLogCommissionExpense = async (agentName: string, payoutMad: number, deliveredCount: number) => {
    if (payoutMad < 1) return;
    await onSaveExpense({
      title: isAr
        ? `عمولة تأكيد — ${agentName} (${deliveredCount} تسليم)`
        : `Confirmer Commission — ${agentName} (${deliveredCount} delivered)`,
      category: 'team',
      amountMad: Math.round(payoutMad),
      dateStr: new Date().toISOString().slice(0, 10),
      notes: `Auto-calculated COD commission (${range})`,
    });
  };

  // Courier COD Cash Settlement Summary (Delivered orders cash pending with courier vs received)
  const settlementSummary = useMemo(() => {
    const deliveredOrders = rangedOrders.filter((o) => o.status === 'تم التسليم');
    const unsettledOrders = deliveredOrders.filter((o) => !o.courierSettled);
    const settledOrders = deliveredOrders.filter((o) => Boolean(o.courierSettled));
    const pendingCashMad = unsettledOrders.reduce((s, o) => s + o.total, 0);
    const settledCashMad = settledOrders.reduce((s, o) => s + o.total, 0);
    const visible =
      settlementFilter === 'unsettled'
        ? unsettledOrders
        : settlementFilter === 'settled'
          ? settledOrders
          : deliveredOrders;
    return {
      deliveredOrders,
      unsettledOrders,
      settledOrders,
      pendingCashMad,
      settledCashMad,
      visible,
    };
  }, [rangedOrders, settlementFilter]);

  // Ads ROAS & CPL Metrics
  const adsRoi = useMemo(() => {
    const roas =
      metrics.adsSpend > 0
        ? Number((metrics.deliveredRevenue / metrics.adsSpend).toFixed(2))
        : 0;
    const cpl =
      rangedOrders.length > 0 && metrics.adsSpend > 0
        ? Math.round(metrics.adsSpend / rangedOrders.length)
        : 0;
    return { roas, cpl };
  }, [metrics.adsSpend, metrics.deliveredRevenue, rangedOrders.length]);

  return (
    <div className="space-y-5">
      {/* Sub-Tabs + Timeframe Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-theme bg-theme-card">
          {(
            [
              { id: 'treasury', ar: 'الخزينة والكاش', en: 'Treasury & Cash', icon: Landmark },
              { id: 'pnl', ar: 'قائمة الدخل (CPC)', en: 'P&L Statement', icon: FileSpreadsheet },
              { id: 'ledger', ar: 'المصاريف والإعلانات', en: 'Expenses & Ads', icon: Wallet },
              {
                id: 'settlement',
                ar: `تسوية ومطابقة التوصيل (${settlementSummary.unsettledOrders.length})`,
                en: `Courier Recon (${settlementSummary.unsettledOrders.length})`,
                icon: Banknote,
              },
              {
                id: 'suppliers',
                ar: `الموردون والكريدي (${supplierBills.filter((b) => b.totalAmountMad > b.paidAmountMad).length})`,
                en: `Suppliers (${supplierBills.filter((b) => b.totalAmountMad > b.paidAmountMad).length})`,
                icon: Building2,
              },
              { id: 'capital', ar: 'رأس المال والمسحوبات', en: 'Capital & Draws', icon: PiggyBank },
              { id: 'analytics', ar: 'المدن والعطور', en: 'City Heatmap', icon: MapPin },
              { id: 'commissions', ar: 'عمولات المؤكّدين', en: 'Commissions', icon: Users },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  subTab === t.id
                    ? 'bg-[#D4AF37] text-[#050505]'
                    : 'text-theme-secondary hover:text-theme-gold'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isAr ? t.ar : t.en}</span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-theme bg-theme-card">
          {(
            [
              { id: 'today', ar: 'اليوم', en: 'Today' },
              { id: 'week', ar: '7 أيام', en: '7 Days' },
              { id: 'month', ar: '30 يوم', en: '30 Days' },
              { id: 'all', ar: 'الكل', en: 'All Time' },
            ] as Array<{ id: TimeRange; ar: string; en: string }>
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                range === r.id
                  ? 'bg-[#D4AF37] text-[#050505]'
                  : 'text-theme-secondary hover:text-theme-gold'
              }`}
            >
              {isAr ? r.ar : r.en}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Financial KPIs (Always Visible) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-emerald-500/35 bg-theme-card p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-500">
            <span>{isAr ? 'مداخيل الطلبات المُسلّمة' : 'Delivered Revenue'}</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
            {metrics.deliveredRevenue.toLocaleString('en-US')} MAD
          </div>
          <div className="text-[11px] text-theme-muted tabular-nums">
            {isAr
              ? `${metrics.deliveredCount} تسليم · قيد التوصيل: ${metrics.pipelineRevenue.toLocaleString('en-US')} MAD`
              : `${metrics.deliveredCount} deliv · Pipeline: ${metrics.pipelineRevenue.toLocaleString('en-US')} MAD`}
          </div>
        </div>

        <div className="rounded-2xl border border-rose-500/35 bg-theme-card p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-rose-400">
            <span>{isAr ? 'إجمالي المصاريف المُسجّلة' : 'Total Expenses'}</span>
            <TrendingDown className="w-4 h-4" />
          </div>
          <div className="font-serif-luxury text-2xl font-bold text-rose-400 tabular-nums">
            {metrics.totalExpenses.toLocaleString('en-US')} MAD
          </div>
          <div className="text-[11px] text-theme-muted tabular-nums">
            {isAr
              ? `إعلانات: ${metrics.adsSpend.toLocaleString('en-US')} MAD`
              : `Ads Spend: ${metrics.adsSpend.toLocaleString('en-US')} MAD`}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 space-y-1 ${
            metrics.realizedDeliveredNetProfit >= 0
              ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10'
              : 'border-rose-500/50 bg-rose-500/10'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-extrabold text-theme-gold">
            <span>{isAr ? 'الربح الصافي المحقّق (تم التسليم فقط)' : 'Realized Profit (Delivered)'}</span>
            <Wallet className="w-4 h-4" />
          </div>
          <div
            className={`font-serif-luxury text-2xl font-bold tabular-nums ${
              metrics.realizedDeliveredNetProfit >= 0 ? 'text-theme-gold' : 'text-rose-400'
            }`}
          >
            {metrics.realizedDeliveredNetProfit >= 0 ? '+' : ''}
            {metrics.realizedDeliveredNetProfit.toLocaleString('en-US')} MAD
          </div>
          <div className="text-[11px] text-theme-muted tabular-nums">
            {isAr
              ? `بعد COD (${metrics.totalDeliveredCodCosts.toLocaleString('en-US')}) وروتور (${metrics.totalRetourLoss.toLocaleString('en-US')}) وضريبة (${metrics.estimatedTaxMad.toLocaleString('en-US')})`
              : `After COD (${metrics.totalDeliveredCodCosts.toLocaleString('en-US')}), Retour (${metrics.totalRetourLoss.toLocaleString('en-US')}) & Tax (${metrics.estimatedTaxMad.toLocaleString('en-US')})`}
          </div>
        </div>

        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-theme-muted">
            <span>{isAr ? 'مؤشرات الأداء COD' : 'COD Unit Economics'}</span>
            <PieChart className="w-4 h-4 text-theme-gold" />
          </div>
          <div className="grid grid-cols-3 gap-1 pt-1 text-center">
            <div className="rounded-lg bg-theme-elevated py-1.5">
              <div className="text-xs font-extrabold text-emerald-500 tabular-nums">
                {metrics.confirmRate}%
              </div>
              <div className="text-[9px] text-theme-muted">{isAr ? 'تأكيد' : 'Confirm'}</div>
            </div>
            <div className="rounded-lg bg-theme-elevated py-1.5">
              <div className="text-xs font-extrabold text-theme-gold tabular-nums">
                {metrics.deliveryRate}%
              </div>
              <div className="text-[9px] text-theme-muted">{isAr ? 'تسليم' : 'Deliver'}</div>
            </div>
            <div className="rounded-lg bg-theme-elevated py-1.5">
              <div className="text-xs font-extrabold text-rose-400 tabular-nums">
                {metrics.retourRate}%
              </div>
              <div className="text-[9px] text-theme-muted">{isAr ? 'روتور' : 'Retour'}</div>
            </div>
          </div>
          <div className="text-[10px] text-theme-muted tabular-nums pt-0.5">
            {isAr
              ? `تكلفة الإعلان لكل تسليم (CPD): ${metrics.cpd} MAD`
              : `Ad Cost / Delivered (CPD): ${metrics.cpd} MAD`}
          </div>
        </div>
      </div>

      {/* Delivered COD Realized Profit Breakdown + Interactive Unit Economics Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Realized Delivered Orders P&L Breakdown */}
        <div className="lg:col-span-6 rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
              <DollarSign className="w-4 h-4" />
              <span>
                {isAr
                  ? 'تفصيل أرباح الطلبات المُسلّمة (Delivered) حسب رسوم COD'
                  : 'Realized Delivered Orders COD Breakdown'}
              </span>
            </div>
            <span className="text-[11px] text-theme-muted tabular-nums">
              {metrics.deliveredCount} {isAr ? 'طلب مُسلّم' : 'delivered'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
              <div className="text-[10px] text-theme-muted">
                {isAr ? 'تكلفة العطور (COGS)' : 'Perfume COGS'}
              </div>
              <div className="font-mono font-extrabold text-theme-primary tabular-nums mt-0.5">
                {metrics.deliveredCogs.toLocaleString('en-US')} MAD
              </div>
            </div>
            <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
              <div className="text-[10px] text-theme-muted">
                {isAr ? 'التوصيل (15/40)' : 'Courier (15/40)'}
              </div>
              <div className="font-mono font-extrabold text-theme-primary tabular-nums mt-0.5">
                {metrics.deliveredShippingCost.toLocaleString('en-US')} MAD
              </div>
            </div>
            <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
              <div className="text-[10px] text-theme-muted">
                {isAr ? 'التغليف (5 د.م)' : 'Packaging (5)'}
              </div>
              <div className="font-mono font-extrabold text-theme-primary tabular-nums mt-0.5">
                {metrics.deliveredPackagingCost.toLocaleString('en-US')} MAD
              </div>
            </div>
            <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
              <div className="text-[10px] text-theme-muted">
                {isAr ? 'التأكيد (10 د.م)' : 'Confirm (10)'}
              </div>
              <div className="font-mono font-extrabold text-theme-primary tabular-nums mt-0.5">
                {metrics.deliveredConfirmCost.toLocaleString('en-US')} MAD
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/6 px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-theme-secondary font-bold">
              {isAr
                ? `الهامش التشغيلي المحقّق (قبل الإعلانات) · كازا: ${metrics.deliveredCasaCount} · باقي المدن: ${metrics.deliveredCount - metrics.deliveredCasaCount}`
                : `Operating Margin before Ads (Casa: ${metrics.deliveredCasaCount})`}
            </span>
            <span className="font-mono font-black text-theme-gold tabular-nums">
              {(metrics.deliveredRevenue - metrics.totalDeliveredCodCosts).toLocaleString('en-US')} MAD
            </span>
          </div>
        </div>

        {/* Right: Interactive Maison Harmane COD Profit Calculator */}
        <div className="lg:col-span-6 rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
              <Calculator className="w-4 h-4" />
              <span>
                {isAr
                  ? 'حاسبة صافي ربح COD (ميزون حرمن)'
                  : 'Maison Harmane COD Margin Calculator'}
              </span>
            </div>
            <span className="text-[10px] text-theme-muted">
              {isAr ? 'شحن مجاني ≥ 200 د.م' : 'Free ship ≥ 200 MAD'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <select
              value={calcFormat}
              onChange={(e) => setCalcFormat(e.target.value as typeof calcFormat)}
              className="px-2.5 py-2 rounded-xl border border-theme bg-theme-input text-[11px] font-bold text-theme-primary"
            >
              <option value="pack4x30">{isAr ? 'باك 4×30ml (200 د.م)' : 'Pack 4×30ml (200)'}</option>
              <option value="30ml">{isAr ? '30ml (50 د.م)' : '30ml (50)'}</option>
              <option value="50ml">{isAr ? '50ml (80 د.م)' : '50ml (80)'}</option>
              <option value="100ml">{isAr ? '100ml (120 د.م)' : '100ml (120)'}</option>
            </select>

            <select
              value={calcZone}
              onChange={(e) => setCalcZone(e.target.value as typeof calcZone)}
              className="px-2.5 py-2 rounded-xl border border-theme bg-theme-input text-[11px] font-bold text-theme-primary"
            >
              <option value="casa">{isAr ? 'الدار البيضاء (15 د.م)' : 'Casablanca (15)'}</option>
              <option value="other">{isAr ? 'باقي المدن (40 د.م)' : 'Other Cities (40)'}</option>
            </select>

            <input
              type="number"
              min={1}
              max={20}
              value={calcQty}
              onChange={(e) => setCalcQty(Math.max(1, Number(e.target.value) || 1))}
              title={isAr ? 'الكمية' : 'Qty'}
              placeholder={isAr ? 'الكمية' : 'Qty'}
              className="px-2.5 py-2 rounded-xl border border-theme bg-theme-input text-[11px] font-bold text-theme-primary tabular-nums"
            />

            <input
              type="number"
              min={0}
              max={200}
              value={calcAdsPerOrder}
              onChange={(e) => setCalcAdsPerOrder(Math.max(0, Number(e.target.value) || 0))}
              title={isAr ? 'تكلفة الإعلان للطلب (د.م)' : 'Ads/Order (MAD)'}
              placeholder={isAr ? 'إعلان (د.م)' : 'Ads MAD'}
              className="px-2.5 py-2 rounded-xl border border-theme bg-theme-input text-[11px] font-bold text-theme-primary tabular-nums"
            />
          </div>

          <div className="rounded-xl border border-theme bg-theme-elevated p-3 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <div className="text-[11px] text-theme-secondary">
              {isAr
                ? `التحصيل: ${calcResult.collectedCod} د.م · تكلفة: ${calcResult.productCogs} · توصيل: ${calcResult.courierFee} · تغليف: 5 · تأكيد: 10 · إعلان: ${calcResult.adsFee}`
                : `Collect: ${calcResult.collectedCod} · COGS: ${calcResult.productCogs} · Ship: ${calcResult.courierFee} · Pack: 5 · Conf: 10 · Ads: ${calcResult.adsFee}`}
            </div>
            <div
              className={`font-mono text-base font-black ${
                calcResult.netUnitProfit >= 0 ? 'text-emerald-500' : 'text-rose-400'
              }`}
            >
              {calcResult.netUnitProfit >= 0 ? '+' : ''}
              {calcResult.netUnitProfit} MAD ({calcResult.marginPct}%)
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 0: TREASURY, CASH FLOW, RETOUR LOSS, GUARD & TAX RESERVE  */}
      {/* ================================================================= */}
      {subTab === 'treasury' && (
        <AccountingTreasuryView
          lang={lang}
          orders={orders}
          expenses={expenses}
          inventory={inventory}
          supplierBills={supplierBills}
          capitalMovements={capitalMovements}
          config={accountingConfig}
          allTimeMetrics={allTimeAccounting}
          rangedMetrics={accountingMetrics}
          onSaveConfig={onSaveAccountingConfig}
          onSaveMovement={onSaveCapitalMovement}
        />
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 0.5: OFFICIAL MONTHLY P&L STATEMENT (CPC) + CSV/PDF       */}
      {/* ================================================================= */}
      {subTab === 'pnl' && (
        <AccountingPnlStatementView
          lang={lang}
          orders={orders}
          expenses={expenses}
          config={accountingConfig}
        />
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 1: PROFIT, ADS ROAS & EXPENSE LEDGER                      */}
      {/* ================================================================= */}
      {subTab === 'ledger' && (
        <div className="space-y-5">
          {/* Ads ROAS & Cost Per Delivered (CPD) Strip */}
          <div className="rounded-2xl border border-sky-500/35 bg-sky-500/8 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-extrabold text-sky-400 flex items-center gap-1.5">
                <Megaphone className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'حاسبة عائد الإعلانات الحقيقي (Meta / TikTok ROAS & CPD)'
                    : 'True Ads ROAS & Cost Per Delivered (CPD)'}
                </span>
              </div>
              <div className="text-[11px] text-theme-secondary">
                {isAr
                  ? 'يُحسب العائد على الطلبات المُسلّمة فعلياً (Delivered) وليس مجرد طلبات الموقع.'
                  : 'Calculated strictly against Delivered cash revenue, not raw unconfirmed leads.'}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
              <div className="rounded-xl border border-theme bg-theme-card px-3 py-2">
                <div className="text-[10px] text-theme-muted">{isAr ? 'صرف الإعلانات' : 'Ad Spend'}</div>
                <div className="text-sm font-extrabold text-theme-primary">
                  {metrics.adsSpend.toLocaleString('en-US')} MAD
                </div>
              </div>
              <div className="rounded-xl border border-theme bg-theme-card px-3 py-2">
                <div className="text-[10px] text-theme-muted">ROAS</div>
                <div
                  className={`text-sm font-extrabold ${
                    adsRoi.roas >= 3
                      ? 'text-emerald-500'
                      : adsRoi.roas >= 1.5
                        ? 'text-theme-gold'
                        : 'text-theme-primary'
                  }`}
                >
                  {adsRoi.roas > 0 ? `${adsRoi.roas}×` : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-theme bg-theme-card px-3 py-2">
                <div className="text-[10px] text-theme-muted">{isAr ? 'تكلفة الطلب (CPL)' : 'CPL'}</div>
                <div className="text-sm font-extrabold text-sky-400">
                  {adsRoi.cpl > 0 ? `${adsRoi.cpl} MAD` : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-theme bg-theme-card px-3 py-2">
                <div className="text-[10px] text-theme-muted">{isAr ? 'تكلفة التسليم (CPD)' : 'CPD'}</div>
                <div className="text-sm font-extrabold text-theme-gold">
                  {metrics.cpd > 0 ? `${metrics.cpd} MAD` : '—'}
                </div>
              </div>
            </div>
          </div>
          {metrics.totalExpenses > 0 && (
            <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-3">
              <div className="text-xs font-extrabold text-theme-gold">
                {isAr ? 'توزيع المصاريف حسب الفئة' : 'Expenses Breakdown'}
              </div>
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-theme-elevated">
                {categoryBreakdown
                  .filter((c) => c.amount > 0)
                  .map((c) => (
                    <div
                      key={c.category}
                      style={{ width: `${Math.max(3, c.pct)}%` }}
                      className={`${EXPENSE_LABELS[c.category].color} h-full`}
                      title={`${EXPENSE_LABELS[c.category].ar}: ${c.amount} MAD (${c.pct}%)`}
                    />
                  ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                {categoryBreakdown.map((c) => (
                  <div key={c.category} className="inline-flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${EXPENSE_LABELS[c.category].color}`}
                    />
                    <span className="text-theme-secondary">
                      {isAr ? EXPENSE_LABELS[c.category].ar : EXPENSE_LABELS[c.category].en}:
                    </span>
                    <span className="font-bold text-theme-primary tabular-nums">
                      {c.amount.toLocaleString('en-US')} MAD ({c.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add Expense Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3"
          >
            <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              <span>
                {isAr
                  ? 'تسجيل مصروف جديد (إعلانات، زيوت، قنينات، توصيل، فريق...)'
                  : 'Log New Expense'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isAr
                    ? 'بيان المصروف (مثال: حملة Meta Ads)'
                    : 'Expense title (e.g. Meta Ads Campaign)'
                }
                className="lg:col-span-2 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              >
                {(Object.keys(EXPENSE_LABELS) as ExpenseCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {isAr ? EXPENSE_LABELS[cat].ar : EXPENSE_LABELS[cat].en}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                value={amountMad}
                onChange={(e) => setAmountMad(e.target.value)}
                placeholder={isAr ? 'المبلغ (MAD)' : 'Amount (MAD)'}
                className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
              />
              <input
                type="date"
                dir="ltr"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary"
              />
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isAr ? 'ملاحظات إضافية (اختياري)...' : 'Notes (optional)...'}
                className="flex-1 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
              <button
                type="submit"
                disabled={saving}
                className="btn-gold px-5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>{isAr ? 'حفظ المصروف' : 'Log Expense'}</span>
              </button>
            </div>
          </form>

          {/* Expense Ledger Table */}
          <div className="overflow-x-auto rounded-2xl border border-theme bg-theme-card">
            <table className="w-full text-xs text-start">
              <thead className="border-b border-theme bg-theme-elevated text-theme-gold">
                <tr>
                  <th className="p-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3 text-start">{isAr ? 'البيان' : 'Title'}</th>
                  <th className="p-3 text-start">{isAr ? 'الفئة' : 'Category'}</th>
                  <th className="p-3 text-start">{isAr ? 'المبلغ' : 'Amount'}</th>
                  <th className="p-3 text-center">{isAr ? 'حذف' : 'Del'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-theme-secondary">
                {rangedExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-theme-muted">
                      {isAr
                        ? 'لم يتم تسجيل مصاريف في هذه الفترة بعد.'
                        : 'No expenses logged for this period yet.'}
                    </td>
                  </tr>
                ) : (
                  rangedExpenses.map((exp) => (
                    <tr key={exp.id}>
                      <td className="p-3 font-mono text-[11px] tabular-nums" dir="ltr">
                        {exp.dateStr}
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-theme-primary">{exp.title}</div>
                        {exp.notes && (
                          <div className="text-[11px] text-theme-muted">{exp.notes}</div>
                        )}
                      </td>
                      <td className="p-3 text-[11px] font-bold text-theme-secondary">
                        {isAr ? EXPENSE_LABELS[exp.category].ar : EXPENSE_LABELS[exp.category].en}
                      </td>
                      <td className="p-3 font-extrabold text-rose-400 tabular-nums">
                        -{exp.amountMad.toLocaleString('en-US')} MAD
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => void onDeleteExpense(exp.id)}
                          aria-label="Delete expense"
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
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 1.5: COURIER COD CASH RECONCILIATION (SETTLEMENT)         */}
      {/* ================================================================= */}
      {subTab === 'settlement' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-4 space-y-1">
              <div className="text-[11px] font-extrabold text-amber-400 flex items-center gap-1.5">
                <Truck className="w-4 h-4" />
                <span>{isAr ? 'مبالغ مُسلّمة بذمة شركة التوصيل (معلّقة)' : 'Pending with Courier'}</span>
              </div>
              <div className="font-serif-luxury text-2xl font-bold text-amber-400 tabular-nums">
                {settlementSummary.pendingCashMad.toLocaleString('en-US')} MAD
              </div>
              <div className="text-[11px] text-theme-muted tabular-nums">
                {settlementSummary.unsettledOrders.length} {isAr ? 'طلب مُسلّم لم يُحوّل بعد' : 'unsettled delivered orders'}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-1">
              <div className="text-[11px] font-extrabold text-emerald-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isAr ? 'مبالغ تم استلامها في البنك / الصندوق' : 'Settled & Received Cash'}</span>
              </div>
              <div className="font-serif-luxury text-2xl font-bold text-emerald-500 tabular-nums">
                {settlementSummary.settledCashMad.toLocaleString('en-US')} MAD
              </div>
              <div className="text-[11px] text-theme-muted tabular-nums">
                {settlementSummary.settledOrders.length} {isAr ? 'طلب تمت تسويته' : 'settled orders'}
              </div>
            </div>

            <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'شركة التوصيل للتسوية:' : 'Courier Partner:'}
                </label>
                <select
                  value={settlementCourier}
                  onChange={(e) => setSettlementCourier(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
                >
                  {COURIER_PARTNERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={
                  batchSettling ||
                  !onBatchSettleCourier ||
                  settlementSummary.unsettledOrders.length === 0
                }
                onClick={async () => {
                  if (!onBatchSettleCourier) return;
                  setBatchSettling(true);
                  try {
                    await onBatchSettleCourier(
                      settlementSummary.unsettledOrders.map((o) => o.id),
                      settlementCourier
                    );
                  } finally {
                    setBatchSettling(false);
                  }
                }}
                className="btn-gold w-full py-2 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {batchSettling
                    ? isAr
                      ? 'جاري التسوية...'
                      : 'Settling...'
                    : isAr
                      ? `تأكيد استلام الكل (${settlementSummary.unsettledOrders.length})`
                      : `Settle All Pending (${settlementSummary.unsettledOrders.length})`}
                </span>
              </button>
            </div>
          </div>

          <CourierReconciliationCard
            lang={lang}
            courierName={settlementCourier}
            unsettledOrders={settlementSummary.unsettledOrders}
            retourCount={metrics.retourCount}
            retourFeePerOrder={accountingConfig.retourFeePerOrderMad}
            reconciliations={capitalMovements.filter((m) => m.kind === 'courier_reconciliation')}
            onSaveReconciliation={async (params) => {
              await onSaveCapitalMovement({
                kind: 'courier_reconciliation',
                title: isAr
                  ? `مطابقة تحويل بنكي — ${params.courierName}`
                  : `Bank Virement — ${params.courierName}`,
                amountMad: params.receivedBankMad,
                expectedAmountMad: params.expectedNetMad,
                courierName: params.courierName,
                orderCount: params.orderCount,
                dateStr: new Date().toISOString().slice(0, 10),
                notes: params.notes,
              });
              if (params.alsoSettleOrders && onBatchSettleCourier && settlementSummary.unsettledOrders.length > 0) {
                await onBatchSettleCourier(
                  settlementSummary.unsettledOrders.map((o) => o.id),
                  params.courierName
                );
              }
            }}
            onDeleteMovement={onDeleteCapitalMovement}
          />

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'unsettled', ar: 'معلّقة بذمة التوصيل', en: 'Unsettled', count: settlementSummary.unsettledOrders.length },
                { id: 'settled', ar: 'تم استلامها', en: 'Settled', count: settlementSummary.settledOrders.length },
                { id: 'all', ar: 'كل المُسلّمة', en: 'All Delivered', count: settlementSummary.deliveredOrders.length },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSettlementFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer tabular-nums ${
                  settlementFilter === f.id
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-card text-theme-secondary'
                }`}
              >
                {isAr ? f.ar : f.en} ({f.count})
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
            {settlementSummary.visible.length === 0 ? (
              <div className="p-8 text-center text-xs text-theme-muted">
                {isAr
                  ? 'لا توجد طلبات مُسلّمة في هذا التصنيف حالياً.'
                  : 'No delivered orders in this settlement filter.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-theme-elevated text-theme-gold border-b border-theme">
                    <tr>
                      <th className="p-3 text-start">{isAr ? 'الطلب والزبون' : 'Order'}</th>
                      <th className="p-3 text-start">{isAr ? 'المدينة' : 'City'}</th>
                      <th className="p-3 text-end">{isAr ? 'المبلغ COD' : 'COD Amount'}</th>
                      <th className="p-3 text-center">{isAr ? 'الشركة / الحالة' : 'Status'}</th>
                      <th className="p-3 text-center">{isAr ? 'إجراء' : 'Action'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                    {settlementSummary.visible.map((o) => (
                      <tr key={o.id}>
                        <td className="p-3">
                          <div className="font-mono font-extrabold text-theme-primary" dir="ltr">
                            #{o.id}
                          </div>
                          <div className="text-[11px] text-theme-muted">
                            {o.customer.name} · {o.date.slice(0, 10)}
                          </div>
                        </td>
                        <td className="p-3 font-bold text-theme-secondary">{o.customer.city}</td>
                        <td className="p-3 text-end font-extrabold text-theme-gold">
                          {o.total.toLocaleString('en-US')} MAD
                        </td>
                        <td className="p-3 text-center">
                          {o.courierSettled ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {o.courierName || (isAr ? 'مستلم ✓' : 'Settled ✓')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 font-bold text-[11px]">
                              {isAr ? 'بذمة التوصيل' : 'Pending'}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            disabled={settlingId === o.id || !onSettleOrderCourier}
                            onClick={async () => {
                              if (!onSettleOrderCourier) return;
                              setSettlingId(o.id);
                              try {
                                await onSettleOrderCourier(
                                  o.id,
                                  !o.courierSettled,
                                  o.courierSettled ? o.courierName : settlementCourier
                                );
                              } finally {
                                setSettlingId(null);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer disabled:opacity-45 ${
                              o.courierSettled
                                ? 'border-theme bg-theme-elevated text-theme-muted hover:text-theme-primary'
                                : 'border-emerald-500/45 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500 hover:text-[#050505]'
                            }`}
                          >
                            {o.courierSettled
                              ? isAr
                                ? 'تراجع'
                                : 'Undo'
                              : isAr
                                ? 'تأكيد الاستلام ✓'
                                : 'Mark Settled'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 1.7: SUPPLIERS & ACCOUNTS PAYABLE (CREDIT)                */}
      {/* ================================================================= */}
      {subTab === 'suppliers' && (
        <AccountingSuppliersView
          lang={lang}
          bills={supplierBills}
          onSaveBill={onSaveSupplierBill}
          onRecordPayment={onRecordSupplierPayment}
          onDeleteBill={onDeleteSupplierBill}
        />
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 1.8: OWNER DRAWINGS, CAPITAL ROI & PROFIT RESERVES        */}
      {/* ================================================================= */}
      {subTab === 'capital' && (
        <AccountingCapitalView
          lang={lang}
          config={accountingConfig}
          allTimeNetProfit={allTimeAccounting.realizedNetProfit}
          movements={capitalMovements}
          onSaveConfig={onSaveAccountingConfig}
          onSaveMovement={onSaveCapitalMovement}
          onDeleteMovement={onDeleteCapitalMovement}
        />
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: MOROCCAN CITY HEATMAP & PROFITABLE PERFUME ANALYTICS   */}
      {/* ================================================================= */}
      {subTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* City Performance Heatmap Table (7 cols) */}
          <div className="lg:col-span-7 rounded-2xl border border-theme bg-theme-card overflow-hidden">
            <div className="p-4 border-b border-theme flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
                <MapPin className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'خريطة المدن والرجع الجغرافي (توصيات الإعلانات)'
                    : 'Moroccan City Delivery & Return Heatmap'}
                </span>
              </div>
              <span className="text-[11px] text-theme-muted tabular-nums">
                {cityAnalytics.length} {isAr ? 'مدينة' : 'cities'}
              </span>
            </div>

            {cityAnalytics.length === 0 ? (
              <div className="p-8 text-center text-xs text-theme-muted">
                {isAr ? 'لا توجد طلبات كافية للتحليل في هذه الفترة.' : 'No orders in this timeframe.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-theme-elevated text-theme-muted border-b border-theme">
                    <tr>
                      <th className="p-3 text-start">{isAr ? 'المدينة والتوصية' : 'City & Action'}</th>
                      <th className="p-3 text-center">{isAr ? 'الطلبات' : 'Orders'}</th>
                      <th className="p-3 text-center">{isAr ? 'تأكيد' : 'Conf %'}</th>
                      <th className="p-3 text-center">{isAr ? 'تسليم' : 'Deliv %'}</th>
                      <th className="p-3 text-center">{isAr ? 'روتور' : 'Retour %'}</th>
                      <th className="p-3 text-end">{isAr ? 'المداخيل' : 'Cash MAD'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                    {cityAnalytics.map((c) => {
                      const confPct = c.total > 0 ? Math.round((c.confirmed / c.total) * 100) : 0;
                      const delivPct = c.total > 0 ? Math.round((c.delivered / c.total) * 100) : 0;
                      const retourPct = c.total > 0 ? Math.round((c.retours / c.total) * 100) : 0;
                      const isScaleCity = delivPct >= 60 && retourPct <= 15 && c.delivered >= 1;
                      const isDangerCity = retourPct >= 25;
                      return (
                        <tr key={c.city}>
                          <td className="p-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-theme-primary">{c.city}</span>
                              {isScaleCity && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-extrabold">
                                  {isAr ? 'ضاعف الإعلانات' : 'Scale Ads'}
                                </span>
                              )}
                              {isDangerCity && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-extrabold">
                                  {isAr ? 'تأكيد مشدد' : 'High Risk'}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 h-1.5 w-24 rounded-full bg-theme-elevated overflow-hidden flex">
                              <div
                                style={{ width: `${delivPct}%` }}
                                className="bg-emerald-500 h-full"
                              />
                              <div
                                style={{ width: `${retourPct}%` }}
                                className="bg-rose-500 h-full"
                              />
                            </div>
                          </td>
                          <td className="p-3 text-center font-bold text-theme-secondary">
                            {c.total}
                          </td>
                          <td className="p-3 text-center font-bold text-theme-gold">
                            {confPct}%
                          </td>
                          <td className="p-3 text-center font-extrabold text-emerald-500">
                            {delivPct}%
                          </td>
                          <td
                            className={`p-3 text-center font-extrabold ${
                              retourPct >= 20 ? 'text-rose-400' : 'text-theme-muted'
                            }`}
                          >
                            {retourPct}%
                          </td>
                          <td className="p-3 text-end font-extrabold text-theme-gold">
                            {c.deliveredRevenue.toLocaleString('en-US')} MAD
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Most Profitable Perfumes Ranking (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
                <Sparkles className="w-4 h-4" />
                <span>{isAr ? 'العطور الأكثر ربحية (تقديري)' : 'Most Profitable Perfumes'}</span>
              </div>
            </div>

            {productAnalytics.length === 0 ? (
              <div className="py-8 text-center text-xs text-theme-muted">
                {isAr ? 'لا توجد مبيعات في هذه الفترة.' : 'No product sales in this period.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {productAnalytics.map((p, idx) => (
                  <div key={p.name} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-theme-primary truncate">
                        {idx + 1}. {p.name}
                      </div>
                      <div className="text-[11px] text-theme-muted tabular-nums">
                        {p.unitsSold} {isAr ? 'قنينة' : 'units'} ·{' '}
                        {isAr ? 'مبيعات' : 'Sales'}: {p.grossRevenue.toLocaleString('en-US')} MAD
                      </div>
                    </div>
                    <div className="text-end shrink-0 tabular-nums">
                      <div className="text-xs font-extrabold text-emerald-500">
                        +{p.estimatedMargin.toLocaleString('en-US')} MAD
                      </div>
                      <div className="text-[10px] text-theme-muted">
                        {isAr ? 'هامش الربح' : 'Est. Margin'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: AUTOMATIC CONFIRMER COMMISSION PAYROLL                 */}
      {/* ================================================================= */}
      {subTab === 'commissions' && (
        <div className="space-y-4">
          {/* Default Commission Setting */}
          <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold text-theme-gold flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'حساب عمولات فريق التأكيد تلقائياً على الطلبات المُسلّمة'
                    : 'Automatic Confirmer Commission Calculator'}
                </span>
              </div>
              <p className="text-[11px] text-theme-muted">
                {isAr
                  ? 'تُحسب العمولة على كل طلب "تم التسليم" (حسب العمولة المخصصة للعضو في قسم الفريق أو القيمة الافتراضية أدناه).'
                  : 'Calculated per Delivered order using staff rate or default commission below.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'العمولة الافتراضية (MAD):' : 'Default (MAD):'}
              </label>
              <input
                type="number"
                min={0}
                max={500}
                value={defaultCommDraft}
                onChange={(e) => setDefaultCommDraft(e.target.value)}
                className="w-20 px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums text-center"
              />
              <button
                type="button"
                disabled={savingComm}
                onClick={() => void handleSaveDefaultCommission()}
                className="btn-gold px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {isAr ? 'حفظ' : 'Save'}
              </button>
            </div>
          </div>

          {/* Commissions Table */}
          <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
            <div className="p-4 border-b border-theme flex items-center justify-between">
              <div className="text-xs font-bold text-theme-primary">
                {isAr ? 'مستحقات المؤكّدين في هذه الفترة' : 'Agent Payouts for Period'}
              </div>
              <div className="text-sm font-extrabold text-theme-gold tabular-nums">
                {isAr ? 'الإجمالي المستحق:' : 'Total Due:'}{' '}
                {commissionPayroll.grandTotalPayout.toLocaleString('en-US')} MAD
              </div>
            </div>

            {commissionPayroll.rows.length === 0 ? (
              <div className="p-8 text-center text-xs text-theme-muted">
                {isAr
                  ? 'لا توجد طلبات مؤكّدة من قِبل الفريق في هذه الفترة بعد.'
                  : 'No agent-handled orders in this timeframe yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-theme-elevated text-theme-muted border-b border-theme">
                    <tr>
                      <th className="p-3 text-start">{isAr ? 'المؤكّد / العضو' : 'Agent'}</th>
                      <th className="p-3 text-center">{isAr ? 'مؤكّدة' : 'Confirmed'}</th>
                      <th className="p-3 text-center">{isAr ? 'مُسلّمة' : 'Delivered'}</th>
                      <th className="p-3 text-center">{isAr ? 'العمولة/طلب' : 'Rate'}</th>
                      <th className="p-3 text-end">{isAr ? 'المستحق (MAD)' : 'Payout'}</th>
                      <th className="p-3 text-center">{isAr ? 'ترحيل للمصاريف' : 'Log Expense'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                    {commissionPayroll.rows.map((row) => (
                      <tr key={row.email || row.name}>
                        <td className="p-3">
                          <div className="font-bold text-theme-primary">{row.name}</div>
                          {row.email && (
                            <div className="text-[10px] font-mono text-theme-muted" dir="ltr">
                              {row.email}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-center font-bold text-theme-secondary">
                          {row.confirmedCount}
                        </td>
                        <td className="p-3 text-center font-extrabold text-emerald-500">
                          {row.deliveredCount}
                        </td>
                        <td className="p-3 text-center text-theme-muted">
                          {row.ratePerDelivered} MAD
                        </td>
                        <td className="p-3 text-end font-extrabold text-theme-gold">
                          {row.totalPayoutMad.toLocaleString('en-US')} MAD
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            disabled={row.totalPayoutMad < 1}
                            onClick={() =>
                              void handleLogCommissionExpense(
                                row.name,
                                row.totalPayoutMad,
                                row.deliveredCount
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-theme-strong bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-bold cursor-pointer disabled:opacity-40 whitespace-nowrap"
                          >
                            {isAr ? '+ تسجيل كمصروف' : '+ Log Payout'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
