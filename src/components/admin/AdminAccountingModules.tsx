import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Boxes,
  Building2,
  Check,
  CheckCircle2,
  Coins,
  Download,
  FileSpreadsheet,
  Landmark,
  Layers,
  PiggyBank,
  Printer,
  RefreshCw,
  Scale,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import type {
  AccountingConfig,
  CapitalMovementKind,
  CapitalMovementRecord,
  ExpenseRecord,
  InventoryItem,
  Language,
  MoroccanTaxRegime,
  OrderRecord,
  SupplierBillCategory,
  SupplierBillRecord,
} from '../../types/store';

// ============================================================================
// SHARED ACCOUNTING MATH ENGINE (COD MOROCCO — MAISON HARMANE)
// ============================================================================
export function isCasablancaCity(city: string): boolean {
  const c = city.trim().toLowerCase();
  return (
    c.includes('دار البيضاء') ||
    c.includes('الدار البيضاء') ||
    c.includes('casa') ||
    c.includes('كازا')
  );
}

export function computeOrderCogs(order: OrderRecord): number {
  let cogs = 0;
  for (const item of order.items) {
    const isPack = Boolean(item.packSummary);
    if (isPack) {
      cogs += 80 * item.qty;
    } else if (item.size === '30ml') {
      cogs += 20 * item.qty;
    } else if (item.size === '50ml') {
      cogs += 32 * item.qty;
    } else {
      cogs += 50 * item.qty;
    }
  }
  return cogs;
}

export function computeOrderCourierFee(order: OrderRecord): number {
  return isCasablancaCity(order.customer.city) ? 15 : 40;
}

export interface AccountingPeriodMetrics {
  totalOrders: number;
  confirmedCount: number;
  deliveredCount: number;
  deliveredCasaCount: number;
  retourCount: number;
  deliveredRevenue: number;
  pipelineRevenue: number;
  deliveredCogs: number;
  grossProfit: number;
  grossMarginPct: number;
  deliveredShippingCost: number;
  deliveredPackagingCost: number;
  deliveredConfirmCost: number;
  retourCourierLoss: number;
  retourPackagingLoss: number;
  retourConfirmLoss: number;
  totalRetourLoss: number;
  contributionMargin: number;
  contributionMarginPct: number;
  adsSpend: number;
  otherOpEx: number;
  excludedDoubleCountExpenses: number;
  totalLoggedExpenses: number;
  countedOpEx: number;
  profitBeforeTax: number;
  estimatedTaxMad: number;
  realizedNetProfit: number;
  netMarginPct: number;
  confirmRate: number;
  deliveryRate: number;
  retourRate: number;
  cpd: number;
}

export function computeAccountingMetrics(
  orders: OrderRecord[],
  expenses: ExpenseRecord[],
  config: AccountingConfig
): AccountingPeriodMetrics {
  const deliveredOrders = orders.filter((o) => o.status === 'تم التسليم');
  const confirmedPipeline = orders.filter(
    (o) =>
      o.status === 'تم التأكيد' ||
      o.status === 'قيد التغليف' ||
      o.status === 'قيد التوصيل' ||
      o.status === 'تم التسليم'
  );
  const retourOrders = orders.filter((o) => o.status === 'روتور');

  const deliveredRevenue = deliveredOrders.reduce((s, o) => s + o.total, 0);
  const pipelineRevenue = confirmedPipeline.reduce((s, o) => s + o.total, 0);

  let deliveredCogs = 0;
  let deliveredShippingCost = 0;
  let deliveredPackagingCost = 0;
  let deliveredConfirmCost = 0;
  let deliveredCasaCount = 0;

  for (const order of deliveredOrders) {
    const isCasa = isCasablancaCity(order.customer.city);
    if (isCasa) deliveredCasaCount += 1;
    deliveredShippingCost += isCasa ? 15 : 40;
    deliveredPackagingCost += 5;
    deliveredConfirmCost += 10;
    deliveredCogs += computeOrderCogs(order);
  }

  // True Retour Direct Losses (packaging + confirmation + return fee on every returned parcel)
  const retourCount = retourOrders.length;
  const retourCourierLoss = retourCount * Math.max(0, config.retourFeePerOrderMad);
  const retourPackagingLoss = retourCount * Math.max(0, config.retourPackagingLossMad);
  const retourConfirmLoss = retourCount * Math.max(0, config.retourConfirmLossMad);
  const totalRetourLoss = retourCourierLoss + retourPackagingLoss + retourConfirmLoss;

  // Double-Counting Guard:
  // Because COGS, Courier Shipping, Packaging, and Confirmation are ALREADY deducted per delivered/returned order,
  // manual ledger entries categorized as 'inventory', 'shipping', or 'team' are cash-flow items, NOT double-counted in P&L
  // when doubleCountGuard is ON.
  const totalLoggedExpenses = expenses.reduce((s, e) => s + e.amountMad, 0);
  const adsSpend = expenses
    .filter((e) => e.category === 'ads')
    .reduce((s, e) => s + e.amountMad, 0);
  const otherOpEx = expenses
    .filter((e) => e.category === 'other')
    .reduce((s, e) => s + e.amountMad, 0);
  const overlapExpenses = expenses
    .filter((e) => e.category === 'inventory' || e.category === 'shipping' || e.category === 'team')
    .reduce((s, e) => s + e.amountMad, 0);

  const excludedDoubleCountExpenses = config.doubleCountGuard ? overlapExpenses : 0;
  const countedOpEx = config.doubleCountGuard ? adsSpend + otherOpEx : totalLoggedExpenses;

  const grossProfit = deliveredRevenue - deliveredCogs;
  const grossMarginPct =
    deliveredRevenue > 0 ? Math.round((grossProfit / deliveredRevenue) * 100) : 0;

  const variableCosts =
    deliveredShippingCost + deliveredPackagingCost + deliveredConfirmCost + totalRetourLoss;
  const contributionMargin = grossProfit - variableCosts;
  const contributionMarginPct =
    deliveredRevenue > 0 ? Math.round((contributionMargin / deliveredRevenue) * 100) : 0;

  const profitBeforeTax = contributionMargin - countedOpEx;

  // Moroccan Tax Reserve Calculation
  const taxRate = Math.max(0, Math.min(50, config.taxRatePercent || 0)) / 100;
  const estimatedTaxMad =
    config.taxRegime === 'sarl_is'
      ? Math.max(0, Math.round(profitBeforeTax * taxRate))
      : Math.round(deliveredRevenue * taxRate);

  const realizedNetProfit = profitBeforeTax - estimatedTaxMad;
  const netMarginPct =
    deliveredRevenue > 0 ? Math.round((realizedNetProfit / deliveredRevenue) * 100) : 0;

  const confirmRate =
    orders.length > 0 ? Math.round((confirmedPipeline.length / orders.length) * 100) : 0;
  const deliveryRate =
    confirmedPipeline.length > 0
      ? Math.round((deliveredOrders.length / confirmedPipeline.length) * 100)
      : 0;
  const retourRate =
    confirmedPipeline.length > 0
      ? Math.round((retourCount / confirmedPipeline.length) * 100)
      : 0;
  const cpd = deliveredOrders.length > 0 ? Math.round(adsSpend / deliveredOrders.length) : 0;

  return {
    totalOrders: orders.length,
    confirmedCount: confirmedPipeline.length,
    deliveredCount: deliveredOrders.length,
    deliveredCasaCount,
    retourCount,
    deliveredRevenue,
    pipelineRevenue,
    deliveredCogs,
    grossProfit,
    grossMarginPct,
    deliveredShippingCost,
    deliveredPackagingCost,
    deliveredConfirmCost,
    retourCourierLoss,
    retourPackagingLoss,
    retourConfirmLoss,
    totalRetourLoss,
    contributionMargin,
    contributionMarginPct,
    adsSpend,
    otherOpEx,
    excludedDoubleCountExpenses,
    totalLoggedExpenses,
    countedOpEx,
    profitBeforeTax,
    estimatedTaxMad,
    realizedNetProfit,
    netMarginPct,
    confirmRate,
    deliveryRate,
    retourRate,
    cpd,
  };
}

const TAX_REGIME_OPTIONS: Array<{
  id: MoroccanTaxRegime;
  ar: string;
  en: string;
  defaultRate: number;
  basisAr: string;
}> = [
  {
    id: 'auto_entrepreneur_trade',
    ar: 'مقاول ذاتي — تجارة (0.5% من رقم المعاملات)',
    en: 'Auto-Entrepreneur Trade (0.5% Revenue)',
    defaultRate: 0.5,
    basisAr: 'تُحسب على رقم المعاملات المُسلّم (CA)',
  },
  {
    id: 'auto_entrepreneur_service',
    ar: 'مقاول ذاتي — خدمات (1% من رقم المعاملات)',
    en: 'Auto-Entrepreneur Service (1% Revenue)',
    defaultRate: 1,
    basisAr: 'تُحسب على رقم المعاملات المُسلّم (CA)',
  },
  {
    id: 'sarl_is',
    ar: 'شركة SARL — مخصص ضريبة الأرباح (IS)',
    en: 'SARL — Corporate Profit Reserve (IS)',
    defaultRate: 15,
    basisAr: 'تُحسب على صافي الربح قبل الضريبة',
  },
  {
    id: 'custom',
    ar: 'نسبة مخصصة على رقم المعاملات',
    en: 'Custom Rate on Revenue',
    defaultRate: 2,
    basisAr: 'نسبة مخصصة قابلة للتعديل',
  },
];

const SUPPLIER_CAT_LABELS: Record<SupplierBillCategory, { ar: string; en: string }> = {
  oils: { ar: 'زيوت عطرية خام', en: 'Fragrance Oils' },
  bottles: { ar: 'قنينات وبخاخات (30/50/100ml)', en: 'Bottles & Sprayers' },
  packaging: { ar: 'علب وتغليف فاخر', en: 'Luxury Packaging' },
  labels: { ar: 'ملصقات وطباعة', en: 'Labels & Print' },
  other: { ar: 'توريدات أخرى', en: 'Other Supplies' },
};

function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

// ============================================================================
// 1. TREASURY, CASH FLOW, TRUE RETOUR LOSS, DOUBLE-COUNT GUARD & TAX RESERVE
// ============================================================================
interface AccountingTreasuryViewProps {
  lang: Language;
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  inventory: InventoryItem[];
  supplierBills: SupplierBillRecord[];
  capitalMovements: CapitalMovementRecord[];
  config: AccountingConfig;
  allTimeMetrics: AccountingPeriodMetrics;
  rangedMetrics: AccountingPeriodMetrics;
  onSaveConfig: (next: AccountingConfig) => Promise<void>;
  onSaveMovement: (params: {
    kind: CapitalMovementKind;
    title: string;
    amountMad: number;
    dateStr: string;
    notes?: string;
  }) => Promise<void>;
}

export function AccountingTreasuryView({
  lang,
  orders,
  expenses,
  inventory,
  supplierBills,
  capitalMovements,
  config,
  allTimeMetrics,
  rangedMetrics,
  onSaveConfig,
  onSaveMovement,
}: AccountingTreasuryViewProps) {
  const isAr = lang === 'ar';
  const [draft, setDraft] = useState<AccountingConfig>(config);
  const [savingConfig, setSavingConfig] = useState(false);
  const [payingTax, setPayingTax] = useState(false);

  // Sync draft when config changes remotely if user hasn't modified
  const syncFromConfig = () => setDraft(config);

  const treasury = useMemo(() => {
    const deliveredAll = orders.filter((o) => o.status === 'تم التسليم');
    const settledOrders = deliveredAll.filter((o) => Boolean(o.courierSettled));
    const unsettledOrders = deliveredAll.filter((o) => !o.courierSettled);

    // Cash received from settled orders (net of courier fee)
    const settledGrossMad = settledOrders.reduce((s, o) => s + o.total, 0);
    const settledCourierFeesMad = settledOrders.reduce((s, o) => s + computeOrderCourierFee(o), 0);
    const settledNetCashIn = Math.max(0, settledGrossMad - settledCourierFeesMad);

    // Receivables still sitting with couriers (expected net transfer)
    const pendingGrossMad = unsettledOrders.reduce((s, o) => s + o.total, 0);
    const pendingCourierFeesMad = unsettledOrders.reduce(
      (s, o) => s + computeOrderCourierFee(o),
      0
    );
    const pendingNetReceivable = Math.max(0, pendingGrossMad - pendingCourierFeesMad);

    // Inventory Valuation (capital frozen in stock)
    const inventoryValuationMad = inventory.reduce(
      (s, item) => s + Math.max(0, item.quantity) * Math.max(0, item.unitCostMad),
      0
    );

    // Supplier cash outflows & remaining credit payables
    const supplierCashPaid = supplierBills.reduce((s, b) => s + b.paidAmountMad, 0);
    const supplierCreditOwed = supplierBills.reduce(
      (s, b) => s + Math.max(0, b.totalAmountMad - b.paidAmountMad),
      0
    );

    // Expenses cash outflows
    const allExpensesCashOut = expenses.reduce((s, e) => s + e.amountMad, 0);

    // Capital injections, owner drawings, tax payments
    const totalInjections = capitalMovements
      .filter((m) => m.kind === 'capital_injection')
      .reduce((s, m) => s + m.amountMad, 0);
    const totalOwnerDraws = capitalMovements
      .filter((m) => m.kind === 'owner_draw')
      .reduce((s, m) => s + m.amountMad, 0);
    const totalTaxPaid = capitalMovements
      .filter((m) => m.kind === 'tax_payment')
      .reduce((s, m) => s + m.amountMad, 0);

    // Realized cash in Bank / Box right now
    const availableCashMad =
      config.openingCashMad +
      settledNetCashIn +
      totalInjections -
      allExpensesCashOut -
      supplierCashPaid -
      totalOwnerDraws -
      totalTaxPaid;

    // Net Business Equity / Assets (Cash + Receivables + Stock - Supplier Credit)
    const totalNetAssetsMad =
      availableCashMad + pendingNetReceivable + inventoryValuationMad - supplierCreditOwed;

    // Remaining Tax Reserve to set aside
    const taxRemainingDue = Math.max(0, allTimeMetrics.estimatedTaxMad - totalTaxPaid);

    return {
      settledCount: settledOrders.length,
      unsettledCount: unsettledOrders.length,
      settledNetCashIn,
      pendingGrossMad,
      pendingNetReceivable,
      inventoryValuationMad,
      supplierCreditOwed,
      totalOwnerDraws,
      totalTaxPaid,
      taxRemainingDue,
      availableCashMad,
      totalNetAssetsMad,
    };
  }, [orders, expenses, inventory, supplierBills, capitalMovements, config, allTimeMetrics.estimatedTaxMad]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await onSaveConfig(draft);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleDoubleGuard = async () => {
    const next = { ...config, doubleCountGuard: !config.doubleCountGuard };
    setDraft(next);
    await onSaveConfig(next);
  };

  const handleRecordTaxPayment = async () => {
    if (treasury.taxRemainingDue < 1) return;
    setPayingTax(true);
    try {
      await onSaveMovement({
        kind: 'tax_payment',
        title: isAr ? 'سداد دفعة ضريبية (تصريح مالي)' : 'Tax Reserve Payment',
        amountMad: Math.round(treasury.taxRemainingDue),
        dateStr: new Date().toISOString().slice(0, 10),
        notes: `${config.taxRegime} (${config.taxRatePercent}%)`,
      });
    } finally {
      setPayingTax(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. THREE-BOX TREASURY & LIQUIDITY OVERVIEW */}
      <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
            <Landmark className="w-4 h-4" />
            <span>
              {isAr
                ? 'لوحة الخزينة والتدفقات النقدية (الكاش الفعلي مقابل الأرباح الدفترية)'
                : 'Treasury & Real Cash Flow (3-Box Liquidity)'}
            </span>
          </div>
          <span className="text-[11px] font-bold text-theme-muted tabular-nums">
            {isAr ? 'صافي أصول المتجر:' : 'Net Business Equity:'}{' '}
            <strong className="text-theme-gold">{fmt(treasury.totalNetAssetsMad)} MAD</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Box 1: Real Available Cash */}
          <div
            className={`rounded-2xl border p-4 space-y-1.5 ${
              treasury.availableCashMad >= 0
                ? 'border-emerald-500/45 bg-emerald-500/8'
                : 'border-rose-500/45 bg-rose-500/8'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-500">
              <span>{isAr ? '1. الكاش المتاح فعلياً (البنك + الصندوق)' : '1. Available Cash'}</span>
              <Wallet className="w-4 h-4" />
            </div>
            <div
              className={`font-serif-luxury text-2xl font-bold tabular-nums ${
                treasury.availableCashMad >= 0 ? 'text-emerald-500' : 'text-rose-400'
              }`}
            >
              {fmt(treasury.availableCashMad)} MAD
            </div>
            <div className="text-[11px] text-theme-muted tabular-nums">
              {isAr
                ? `تحصيل مستلم (${treasury.settledCount} طلب): +${fmt(treasury.settledNetCashIn)} · مسحوبات: -${fmt(treasury.totalOwnerDraws)}`
                : `Settled (${treasury.settledCount}): +${fmt(treasury.settledNetCashIn)} · Draws: -${fmt(treasury.totalOwnerDraws)}`}
            </div>
          </div>

          {/* Box 2: Cash Stuck with Couriers */}
          <div className="rounded-2xl border border-amber-500/45 bg-amber-500/8 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-400">
              <span>{isAr ? '2. أموال عالقة عند شركات التوصيل' : '2. Pending Courier Cash'}</span>
              <Truck className="w-4 h-4" />
            </div>
            <div className="font-serif-luxury text-2xl font-bold text-amber-400 tabular-nums">
              {fmt(treasury.pendingNetReceivable)} MAD
            </div>
            <div className="text-[11px] text-theme-muted tabular-nums">
              {isAr
                ? `${treasury.unsettledCount} طلب مُسلّم لم يُحوّل (الإجمالي قبل التوصيل: ${fmt(treasury.pendingGrossMad)} MAD)`
                : `${treasury.unsettledCount} unsettled orders (Gross: ${fmt(treasury.pendingGrossMad)} MAD)`}
            </div>
          </div>

          {/* Box 3: Capital Frozen in Inventory */}
          <div className="rounded-2xl border border-[#D4AF37]/45 bg-[#D4AF37]/8 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-theme-gold">
              <span>{isAr ? '3. رأس المال المُجمّد في المخزون' : '3. Inventory Valuation'}</span>
              <Boxes className="w-4 h-4" />
            </div>
            <div className="font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
              {fmt(treasury.inventoryValuationMad)} MAD
            </div>
            <div className="text-[11px] text-theme-muted tabular-nums">
              {isAr
                ? `${inventory.length} صنف بالمخزون · كريدي الموردين المتبقي: ${fmt(treasury.supplierCreditOwed)} MAD`
                : `${inventory.length} stock SKUs · Supplier Payables: ${fmt(treasury.supplierCreditOwed)} MAD`}
            </div>
          </div>
        </div>
      </div>

      {/* 2. DOUBLE-COUNTING PROTECTION GUARD + TRUE RETOUR LOSS + MOROCCAN TAX RESERVE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Double-Counting Protection */}
        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-theme-gold">
                <ShieldCheck className="w-4 h-4" />
                <span>{isAr ? 'حماية منع الازدواجية المحاسبية' : 'Double-Counting Guard'}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleDoubleGuard()}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition-colors ${
                  config.doubleCountGuard
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                }`}
              >
                {config.doubleCountGuard
                  ? isAr
                    ? 'مُفعّل ✓'
                    : 'ON ✓'
                  : isAr
                    ? 'متوقف'
                    : 'OFF'}
              </button>
            </div>
            <p className="text-[11px] text-theme-secondary leading-relaxed">
              {config.doubleCountGuard
                ? isAr
                  ? 'تكلفة العطور (COGS) والتوصيل والتغليف والتأكيد تُخصم تلقائياً من كل طلب. لذلك يتم استبعاد قيود (المخزون/التوصيل/الفريق) اليدوية من خصم قائمة الأرباح وتُحسب في الكاش فقط لمنع الخصم المزدوج.'
                  : 'Automatic COD unit costs are active. Manual inventory/shipping/team entries affect Cash Flow only, preventing double-counting in Net Profit.'
                : isAr
                  ? 'التحذير: النظام يخصم حالياً التكاليف التلقائية للطلبات + جميع المصاريف اليدوية معاً. فعّل الحماية لتفادي الخصم المزدوج.'
                  : 'Warning: Both auto COD costs and manual inventory/shipping/team expenses are deducted together.'}
            </p>
          </div>
          <div className="rounded-xl border border-theme bg-theme-elevated px-3 py-2 flex items-center justify-between text-[11px] tabular-nums">
            <span className="text-theme-muted">
              {isAr ? 'مصاريف محمية من التكرار:' : 'Protected from double-count:'}
            </span>
            <span className="font-mono font-extrabold text-emerald-400">
              {fmt(rangedMetrics.excludedDoubleCountExpenses)} MAD
            </span>
          </div>
        </div>

        {/* True Retour Loss Card */}
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/6 p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-400">
                <TrendingDown className="w-4 h-4" />
                <span>{isAr ? 'خسائر الروتور الحقيقية (المُخصومة)' : 'True Retour Losses'}</span>
              </div>
              <span className="text-[11px] font-extrabold text-rose-400 tabular-nums">
                {rangedMetrics.retourCount} {isAr ? 'روتور' : 'retours'}
              </span>
            </div>
            <div className="font-serif-luxury text-2xl font-bold text-rose-400 tabular-nums">
              -{fmt(rangedMetrics.totalRetourLoss)} MAD
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] tabular-nums">
              <div className="rounded-lg bg-theme-card border border-theme p-1.5">
                <div className="font-bold text-theme-primary">
                  {fmt(rangedMetrics.retourPackagingLoss)}
                </div>
                <div className="text-theme-muted">{isAr ? 'تغليف' : 'Pack'}</div>
              </div>
              <div className="rounded-lg bg-theme-card border border-theme p-1.5">
                <div className="font-bold text-theme-primary">
                  {fmt(rangedMetrics.retourConfirmLoss)}
                </div>
                <div className="text-theme-muted">{isAr ? 'تأكيد' : 'Conf'}</div>
              </div>
              <div className="rounded-lg bg-theme-card border border-theme p-1.5">
                <div className="font-bold text-theme-primary">
                  {fmt(rangedMetrics.retourCourierLoss)}
                </div>
                <div className="text-theme-muted">{isAr ? 'رسوم إرجاع' : 'Ret Fee'}</div>
              </div>
            </div>
          </div>
          <div className="text-[10px] text-theme-muted">
            {isAr
              ? `كل طلب روتور يكلف فعلياً ${config.retourPackagingLossMad + config.retourConfirmLossMad + config.retourFeePerOrderMad} MAD ويُخصم تلقائياً من صافي الربح.`
              : `Each retour costs ${config.retourPackagingLossMad + config.retourConfirmLossMad + config.retourFeePerOrderMad} MAD and is deducted from true net profit.`}
          </div>
        </div>

        {/* Moroccan Tax Reserve Card */}
        <div className="rounded-2xl border border-sky-500/35 bg-sky-500/6 p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-400">
                <Scale className="w-4 h-4" />
                <span>{isAr ? 'مخصص الضرائب بالمغرب' : 'Moroccan Tax Reserve'}</span>
              </div>
              <span className="text-[10px] font-extrabold text-sky-400 tabular-nums">
                {config.taxRatePercent}%
              </span>
            </div>
            <div className="font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
              {fmt(treasury.taxRemainingDue)} MAD
            </div>
            <div className="text-[11px] text-theme-secondary tabular-nums space-y-0.5">
              <div>
                {isAr ? 'المخصص التراكمي:' : 'Accrued Total:'}{' '}
                <strong className="text-theme-primary">{fmt(allTimeMetrics.estimatedTaxMad)} MAD</strong>
              </div>
              <div>
                {isAr ? 'تم أداؤه:' : 'Paid so far:'}{' '}
                <strong className="text-emerald-400">{fmt(treasury.totalTaxPaid)} MAD</strong>
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={payingTax || treasury.taxRemainingDue < 1}
            onClick={() => void handleRecordTaxPayment()}
            className="w-full py-2 px-3 rounded-xl border border-sky-500/45 bg-sky-500/15 hover:bg-sky-500 hover:text-[#050505] text-sky-300 text-[11px] font-extrabold cursor-pointer disabled:opacity-40 transition-colors"
          >
            {payingTax
              ? isAr
                ? 'جاري التسجيل...'
                : 'Recording...'
              : isAr
                ? `تسجيل سداد الضريبة (${fmt(treasury.taxRemainingDue)} MAD)`
                : `Log Tax Payment (${fmt(treasury.taxRemainingDue)} MAD)`}
          </button>
        </div>
      </div>

      {/* 3. EDITABLE ACCOUNTING, RETOUR & TAX PARAMETERS */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
            <Coins className="w-4 h-4" />
            <span>
              {isAr
                ? 'إعدادات الخزينة، تكاليف الروتور، والنظام الضريبي (تُحفظ سحابياً للمالك فقط)'
                : 'Treasury, Retour Loss & Tax Configuration (Owner-Only Cloud Sync)'}
            </span>
          </div>
          <button
            type="button"
            onClick={syncFromConfig}
            className="text-[11px] text-theme-muted hover:text-theme-gold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>{isAr ? 'استعادة المحفوظ' : 'Reset'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1 text-[11px]">
            <span className="font-bold text-theme-secondary block">
              {isAr ? 'رصيد الصندوق/البنك الافتتاحي (MAD)' : 'Opening Cash Balance'}
            </span>
            <input
              type="number"
              value={draft.openingCashMad}
              onChange={(e) => setDraft((d) => ({ ...d, openingCashMad: Number(e.target.value) || 0 }))}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>

          <label className="space-y-1 text-[11px]">
            <span className="font-bold text-theme-secondary block">
              {isAr ? 'رأس المال المُستثمر (MAD)' : 'Initial Capital Invested'}
            </span>
            <input
              type="number"
              min={0}
              value={draft.initialCapitalMad}
              onChange={(e) =>
                setDraft((d) => ({ ...d, initialCapitalMad: Math.max(0, Number(e.target.value) || 0) }))
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>

          <label className="space-y-1 text-[11px]">
            <span className="font-bold text-theme-secondary block">
              {isAr ? 'رسوم الروتور / طلب (شركة التوصيل)' : 'Courier Retour Fee / Order'}
            </span>
            <input
              type="number"
              min={0}
              max={500}
              value={draft.retourFeePerOrderMad}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  retourFeePerOrderMad: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>

          <label className="space-y-1 text-[11px]">
            <span className="font-bold text-theme-secondary block">
              {isAr ? 'خسارة تغليف + تأكيد للروتور (MAD)' : 'Retour Pack + Confirm Loss'}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min={0}
                max={200}
                value={draft.retourPackagingLossMad}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    retourPackagingLossMad: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                title={isAr ? 'تغليف' : 'Packaging'}
                className="w-full px-2.5 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
              />
              <input
                type="number"
                min={0}
                max={200}
                value={draft.retourConfirmLossMad}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    retourConfirmLossMad: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                title={isAr ? 'تأكيد' : 'Confirm'}
                className="w-full px-2.5 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
              />
            </div>
          </label>

          <label className="space-y-1 text-[11px] sm:col-span-2">
            <span className="font-bold text-theme-secondary block">
              {isAr ? 'الوضع الضريبي القانوني بالمغرب' : 'Moroccan Tax Regime'}
            </span>
            <select
              value={draft.taxRegime}
              onChange={(e) => {
                const nextRegime = e.target.value as MoroccanTaxRegime;
                const found = TAX_REGIME_OPTIONS.find((t) => t.id === nextRegime);
                setDraft((d) => ({
                  ...d,
                  taxRegime: nextRegime,
                  taxRatePercent: found ? found.defaultRate : d.taxRatePercent,
                }));
              }}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
            >
              {TAX_REGIME_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {isAr ? t.ar : t.en}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-[11px]">
            <span className="font-bold text-theme-secondary block">
              {isAr ? 'نسبة الضريبة (%)' : 'Tax Rate (%)'}
            </span>
            <input
              type="number"
              step="0.1"
              min={0}
              max={50}
              value={draft.taxRatePercent}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  taxRatePercent: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={savingConfig}
              className="btn-gold w-full py-2 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>
                {savingConfig
                  ? isAr
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : isAr
                    ? 'حفظ الإعدادات المحاسبية'
                    : 'Save Settings'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 2. OFFICIAL MONTHLY P&L STATEMENT (CPC) + MoM COMPARISON + CSV/PDF EXPORT
// ============================================================================
interface AccountingPnlStatementViewProps {
  lang: Language;
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  config: AccountingConfig;
}

export function AccountingPnlStatementView({
  lang,
  orders,
  expenses,
  config,
}: AccountingPnlStatementViewProps) {
  const isAr = lang === 'ar';
  const currentMonthKey = new Date().toISOString().slice(0, 7);

  // Build available YYYY-MM list from orders + expenses + last 6 months
  const monthKeys = useMemo(() => {
    const set = new Set<string>();
    const now = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    for (const o of orders) {
      if (o.date && o.date.length >= 7) set.add(o.date.slice(0, 7));
    }
    for (const e of expenses) {
      if (e.dateStr && e.dateStr.length >= 7) set.add(e.dateStr.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [orders, expenses]);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);

  const prevMonthKey = useMemo(() => {
    const [yStr, mStr] = selectedMonth.split('-');
    const y = Number(yStr);
    const m = Number(mStr);
    if (!y || !m) return '';
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, [selectedMonth]);

  const computeForMonth = (monthKey: string) => {
    const mOrders =
      monthKey === 'ALL'
        ? orders
        : orders.filter((o) => o.date.slice(0, 7) === monthKey);
    const mExpenses =
      monthKey === 'ALL'
        ? expenses
        : expenses.filter((e) => e.dateStr.slice(0, 7) === monthKey);
    return computeAccountingMetrics(mOrders, mExpenses, config);
  };

  const currentPnl = useMemo(
    () => computeForMonth(selectedMonth),
    [selectedMonth, orders, expenses, config]
  );

  const prevPnl = useMemo(
    () => (selectedMonth === 'ALL' || !prevMonthKey ? null : computeForMonth(prevMonthKey)),
    [selectedMonth, prevMonthKey, orders, expenses, config]
  );

  const sixMonthSeries = useMemo(
    () =>
      monthKeys.slice(0, 6).map((mk) => ({
        month: mk,
        data: computeForMonth(mk),
      })),
    [monthKeys, orders, expenses, config]
  );

  const formatDelta = (curr: number, prev: number | undefined) => {
    if (prev === undefined || prev === 0) return null;
    const pct = Math.round(((curr - prev) / Math.abs(prev)) * 100);
    return pct;
  };

  const handleExportCsv = () => {
    const rows: Array<[string, string, string]> = [
      ['البند المحاسبي (CPC)', `الفترة (${selectedMonth}) MAD`, prevMonthKey && selectedMonth !== 'ALL' ? `الشهر السابق (${prevMonthKey}) MAD` : 'ملاحظات'],
      ['(+) مبيعات الطلبات المُسلّمة (Delivered Revenue)', String(currentPnl.deliveredRevenue), String(prevPnl?.deliveredRevenue ?? '')],
      ['(-) تكلفة البضاعة المباعة (COGS)', String(-currentPnl.deliveredCogs), String(prevPnl ? -prevPnl.deliveredCogs : '')],
      ['(=) هامش الربح الإجمالي (Gross Profit)', String(currentPnl.grossProfit), `${currentPnl.grossMarginPct}%`],
      ['(-) رسوم التوصيل (15 كازا / 40 باقي المدن)', String(-currentPnl.deliveredShippingCost), String(prevPnl ? -prevPnl.deliveredShippingCost : '')],
      ['(-) تكلفة التغليف (5 MAD)', String(-currentPnl.deliveredPackagingCost), String(prevPnl ? -prevPnl.deliveredPackagingCost : '')],
      ['(-) تكلفة التأكيد (10 MAD)', String(-currentPnl.deliveredConfirmCost), String(prevPnl ? -prevPnl.deliveredConfirmCost : '')],
      ['(-) خسائر الروتور المباشرة', String(-currentPnl.totalRetourLoss), String(prevPnl ? -prevPnl.totalRetourLoss : '')],
      ['(=) الهامش التشغيلي (Contribution Margin)', String(currentPnl.contributionMargin), `${currentPnl.contributionMarginPct}%`],
      ['(-) مصاريف الإعلانات (Meta / TikTok)', String(-currentPnl.adsSpend), String(prevPnl ? -prevPnl.adsSpend : '')],
      ['(-) مصاريف تشغيلية أخرى', String(-Math.max(0, currentPnl.countedOpEx - currentPnl.adsSpend)), ''],
      ['(-) مخصص الضرائب القانونية بالمغرب', String(-currentPnl.estimatedTaxMad), `${config.taxRatePercent}%`],
      ['(=) صافي الربح النهائي المحقّق (Net Profit)', String(currentPnl.realizedNetProfit), `${currentPnl.netMarginPct}%`],
    ];

    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MaisonHarmane-PnL-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pnlRows: Array<{
    labelAr: string;
    labelEn: string;
    curr: number;
    prev?: number;
    isSubtotal?: boolean;
    isTotal?: boolean;
    isExpense?: boolean;
    extraPct?: number;
  }> = [
    {
      labelAr: '(+) مبيعات الطلبات المُسلّمة فعلياً (Delivered Revenue)',
      labelEn: '(+) Delivered Sales Revenue',
      curr: currentPnl.deliveredRevenue,
      prev: prevPnl?.deliveredRevenue,
    },
    {
      labelAr: '(-) تكلفة البضاعة المباعة (COGS)',
      labelEn: '(-) Cost of Goods Sold (COGS)',
      curr: -currentPnl.deliveredCogs,
      prev: prevPnl ? -prevPnl.deliveredCogs : undefined,
      isExpense: true,
    },
    {
      labelAr: '(=) هامش الربح الإجمالي (Gross Profit)',
      labelEn: '(=) Gross Profit',
      curr: currentPnl.grossProfit,
      prev: prevPnl?.grossProfit,
      isSubtotal: true,
      extraPct: currentPnl.grossMarginPct,
    },
    {
      labelAr: '(-) رسوم شركات التوصيل (15 د.م كازا / 40 د.م باقي المدن)',
      labelEn: '(-) Courier Shipping Fees',
      curr: -currentPnl.deliveredShippingCost,
      prev: prevPnl ? -prevPnl.deliveredShippingCost : undefined,
      isExpense: true,
    },
    {
      labelAr: '(-) التغليف (5 د.م) + التأكيد (10 د.م) للطلبات المُسلّمة',
      labelEn: '(-) Packaging & Confirmation Costs',
      curr: -(currentPnl.deliveredPackagingCost + currentPnl.deliveredConfirmCost),
      prev: prevPnl
        ? -(prevPnl.deliveredPackagingCost + prevPnl.deliveredConfirmCost)
        : undefined,
      isExpense: true,
    },
    {
      labelAr: `(-) خسائر الروتور المباشرة (${currentPnl.retourCount} طلب راجع)`,
      labelEn: `(-) Direct Retour Losses (${currentPnl.retourCount} returned)`,
      curr: -currentPnl.totalRetourLoss,
      prev: prevPnl ? -prevPnl.totalRetourLoss : undefined,
      isExpense: true,
    },
    {
      labelAr: '(=) الهامش التشغيلي قبل الإعلانات (Contribution Margin)',
      labelEn: '(=) Operating Contribution Margin',
      curr: currentPnl.contributionMargin,
      prev: prevPnl?.contributionMargin,
      isSubtotal: true,
      extraPct: currentPnl.contributionMarginPct,
    },
    {
      labelAr: '(-) مصاريف الإعلانات (Meta / TikTok Ads)',
      labelEn: '(-) Advertising Spend',
      curr: -currentPnl.adsSpend,
      prev: prevPnl ? -prevPnl.adsSpend : undefined,
      isExpense: true,
    },
    {
      labelAr: config.doubleCountGuard
        ? '(-) مصاريف تشغيلية أخرى (مع حماية منع الازدواجية)'
        : '(-) مصاريف تشغيلية وإدارية أخرى',
      labelEn: '(-) Other Operating Expenses',
      curr: -Math.max(0, currentPnl.countedOpEx - currentPnl.adsSpend),
      prev: prevPnl
        ? -Math.max(0, prevPnl.countedOpEx - prevPnl.adsSpend)
        : undefined,
      isExpense: true,
    },
    {
      labelAr: `(-) مخصص الضرائب القانونية (${config.taxRatePercent}%)`,
      labelEn: `(-) Estimated Tax Reserve (${config.taxRatePercent}%)`,
      curr: -currentPnl.estimatedTaxMad,
      prev: prevPnl ? -prevPnl.estimatedTaxMad : undefined,
      isExpense: true,
    },
    {
      labelAr: '(=) صافي الربح المحاسبي النهائي (Net Profit)',
      labelEn: '(=) Final Net Profit',
      curr: currentPnl.realizedNetProfit,
      prev: prevPnl?.realizedNetProfit,
      isTotal: true,
      extraPct: currentPnl.netMarginPct,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Controls & Export Actions */}
      <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
            <FileSpreadsheet className="w-4 h-4" />
            <span>
              {isAr
                ? 'قائمة الدخل الشهرية الرسمية (CPC — الأرباح والخسائر)'
                : 'Official Monthly Profit & Loss Statement (CPC)'}
            </span>
          </div>
          <p className="text-[11px] text-theme-muted">
            {isAr
              ? 'تقرير محاسبي منظم جاهز للمراجعة الشهرية أو التصدير للمحاسب القانوني.'
              : 'Structured monthly P&L with Month-over-Month variance and CSV/PDF export.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary font-mono"
            dir="ltr"
          >
            <option value="ALL">{isAr ? 'كل الفترات (التراكمي)' : 'All Time'}</option>
            {monthKeys.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500 hover:text-[#050505] text-emerald-400 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isAr ? 'تصدير Excel (CSV)' : 'Export CSV'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-xl border border-theme-strong bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة / PDF' : 'Print PDF'}</span>
          </button>
        </div>
      </div>

      {/* Formal P&L Table */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-theme-elevated text-theme-gold border-b border-theme">
              <tr>
                <th className="p-3.5 text-start">{isAr ? 'البند المحاسبي' : 'Line Item'}</th>
                <th className="p-3.5 text-end font-mono" dir="ltr">
                  {selectedMonth === 'ALL' ? (isAr ? 'الإجمالي' : 'Total') : selectedMonth}
                </th>
                {prevPnl && (
                  <>
                    <th className="p-3.5 text-end font-mono" dir="ltr">
                      {prevMonthKey}
                    </th>
                    <th className="p-3.5 text-center">{isAr ? 'التغيّر MoM' : 'MoM %'}</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
              {pnlRows.map((row) => {
                const delta = formatDelta(Math.abs(row.curr), row.prev !== undefined ? Math.abs(row.prev) : undefined);
                return (
                  <tr
                    key={row.labelEn}
                    className={
                      row.isTotal
                        ? 'bg-[#D4AF37]/12 font-black'
                        : row.isSubtotal
                          ? 'bg-theme-elevated/70 font-extrabold'
                          : ''
                    }
                  >
                    <td className="p-3.5 text-theme-primary">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{isAr ? row.labelAr : row.labelEn}</span>
                        {row.extraPct !== undefined && (
                          <span className="px-1.5 py-0.5 rounded bg-theme-badge text-theme-gold text-[10px] font-mono font-bold">
                            {row.extraPct}%
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`p-3.5 text-end font-mono font-extrabold ${
                        row.isTotal
                          ? row.curr >= 0
                            ? 'text-theme-gold text-sm'
                            : 'text-rose-400 text-sm'
                          : row.isExpense
                            ? 'text-rose-400'
                            : 'text-emerald-500'
                      }`}
                      dir="ltr"
                    >
                      {row.curr > 0 ? '+' : ''}
                      {fmt(row.curr)} MAD
                    </td>
                    {prevPnl && (
                      <>
                        <td className="p-3.5 text-end font-mono text-theme-muted" dir="ltr">
                          {row.prev !== undefined ? `${fmt(row.prev)} MAD` : '—'}
                        </td>
                        <td className="p-3.5 text-center font-mono text-[11px] font-bold">
                          {delta === null ? (
                            <span className="text-theme-muted">—</span>
                          ) : (
                            <span
                              className={
                                (row.isExpense ? delta <= 0 : delta >= 0)
                                  ? 'text-emerald-500'
                                  : 'text-rose-400'
                              }
                            >
                              {delta > 0 ? `+${delta}%` : `${delta}%`}
                            </span>
                          )}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6-Month Comparative Ledger */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        <div className="p-4 border-b border-theme text-xs font-extrabold text-theme-gold flex items-center gap-2">
          <TrendingUp className="w-4 h-4" />
          <span>{isAr ? 'مقارنة الأداء المالي لآخر 6 أشهر' : '6-Month Comparative Performance'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start tabular-nums">
            <thead className="bg-theme-elevated text-theme-muted border-b border-theme">
              <tr>
                <th className="p-3 text-start">{isAr ? 'الشهر' : 'Month'}</th>
                <th className="p-3 text-center">{isAr ? 'مُسلّمة' : 'Delivered'}</th>
                <th className="p-3 text-end">{isAr ? 'المبيعات' : 'Revenue'}</th>
                <th className="p-3 text-end">{isAr ? 'خسائر الروتور' : 'Retour Loss'}</th>
                <th className="p-3 text-end">{isAr ? 'الإعلانات' : 'Ads'}</th>
                <th className="p-3 text-end">{isAr ? 'صافي الربح' : 'Net Profit'}</th>
                <th className="p-3 text-center">{isAr ? 'الهامش' : 'Margin'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {sixMonthSeries.map(({ month, data }) => (
                <tr
                  key={month}
                  onClick={() => setSelectedMonth(month)}
                  className={`cursor-pointer transition-colors hover:bg-theme-elevated/60 ${
                    selectedMonth === month ? 'bg-[#D4AF37]/8' : ''
                  }`}
                >
                  <td className="p-3 font-mono font-bold text-theme-primary" dir="ltr">
                    {month}
                  </td>
                  <td className="p-3 text-center text-theme-secondary font-bold">
                    {data.deliveredCount}
                  </td>
                  <td className="p-3 text-end font-bold text-theme-primary">
                    {fmt(data.deliveredRevenue)} MAD
                  </td>
                  <td className="p-3 text-end text-rose-400">
                    -{fmt(data.totalRetourLoss)} MAD
                  </td>
                  <td className="p-3 text-end text-sky-400">-{fmt(data.adsSpend)} MAD</td>
                  <td
                    className={`p-3 text-end font-extrabold ${
                      data.realizedNetProfit >= 0 ? 'text-emerald-500' : 'text-rose-400'
                    }`}
                  >
                    {data.realizedNetProfit >= 0 ? '+' : ''}
                    {fmt(data.realizedNetProfit)} MAD
                  </td>
                  <td className="p-3 text-center font-bold text-theme-gold">
                    {data.netMarginPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. COURIER BANK TRANSFER RECONCILIATION WIDGET (EMBEDDED IN SETTLEMENT TAB)
// ============================================================================
interface CourierReconciliationCardProps {
  lang: Language;
  courierName: string;
  unsettledOrders: OrderRecord[];
  retourCount: number;
  retourFeePerOrder: number;
  reconciliations: CapitalMovementRecord[];
  onSaveReconciliation: (params: {
    courierName: string;
    expectedNetMad: number;
    receivedBankMad: number;
    orderCount: number;
    notes?: string;
    alsoSettleOrders: boolean;
  }) => Promise<void>;
  onDeleteMovement: (id: string) => Promise<void>;
}

export function CourierReconciliationCard({
  lang,
  courierName,
  unsettledOrders,
  retourCount,
  retourFeePerOrder,
  reconciliations,
  onSaveReconciliation,
  onDeleteMovement,
}: CourierReconciliationCardProps) {
  const isAr = lang === 'ar';
  const [receivedBankStr, setReceivedBankStr] = useState('');
  const [retourDeductionCount, setRetourDeductionCount] = useState(retourCount);
  const [notes, setNotes] = useState('');
  const [alsoSettle, setAlsoSettle] = useState(true);
  const [saving, setSaving] = useState(false);

  const calc = useMemo(() => {
    const grossCod = unsettledOrders.reduce((s, o) => s + o.total, 0);
    const courierShippingFees = unsettledOrders.reduce(
      (s, o) => s + computeOrderCourierFee(o),
      0
    );
    const retourFees = Math.max(0, retourDeductionCount) * Math.max(0, retourFeePerOrder);
    const expectedNet = Math.max(0, grossCod - courierShippingFees - retourFees);
    const received = Number(receivedBankStr) || 0;
    const diff = received > 0 ? received - expectedNet : 0;
    return { grossCod, courierShippingFees, retourFees, expectedNet, received, diff };
  }, [unsettledOrders, retourDeductionCount, retourFeePerOrder, receivedBankStr]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (calc.received < 1) return;
    setSaving(true);
    try {
      await onSaveReconciliation({
        courierName,
        expectedNetMad: calc.expectedNet,
        receivedBankMad: calc.received,
        orderCount: unsettledOrders.length,
        notes: notes.trim() || undefined,
        alsoSettleOrders: alsoSettle && unsettledOrders.length > 0,
      });
      setReceivedBankStr('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
          <Scale className="w-4 h-4" />
          <span>
            {isAr
              ? `المطابقة البنكية لكشف شركة التوصيل (${courierName})`
              : `Bank Virement Reconciliation (${courierName})`}
          </span>
        </div>
        <span className="text-[11px] text-theme-muted tabular-nums">
          {isAr
            ? `الصافي المتوقع تحويله للبنك: ${fmt(calc.expectedNet)} MAD`
            : `Expected Net Virement: ${fmt(calc.expectedNet)} MAD`}
        </span>
      </div>

      {/* Expected Calculation Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
        <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
          <div className="text-[10px] text-theme-muted">{isAr ? 'تحصيل COD المعلّق' : 'Pending COD'}</div>
          <div className="font-mono font-extrabold text-theme-primary">{fmt(calc.grossCod)} MAD</div>
        </div>
        <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
          <div className="text-[10px] text-theme-muted">{isAr ? 'رسوم التوصيل (15/40)' : 'Courier Fees'}</div>
          <div className="font-mono font-extrabold text-rose-400">-{fmt(calc.courierShippingFees)} MAD</div>
        </div>
        <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
          <div className="text-[10px] text-theme-muted">{isAr ? 'خصم الروتور (قابل للتعديل)' : 'Retour Fees'}</div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <input
              type="number"
              min={0}
              max={500}
              value={retourDeductionCount}
              onChange={(e) => setRetourDeductionCount(Math.max(0, Number(e.target.value) || 0))}
              className="w-12 px-1.5 py-0.5 rounded bg-theme-input border border-theme text-[11px] font-bold text-center"
            />
            <span className="font-mono font-bold text-rose-400">-{fmt(calc.retourFees)}</span>
          </div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/10 p-2.5">
          <div className="text-[10px] text-theme-gold font-bold">{isAr ? 'الصافي المفترض بالبنك' : 'Expected Net'}</div>
          <div className="font-mono font-black text-theme-gold">{fmt(calc.expectedNet)} MAD</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <label className="sm:col-span-4 space-y-1 text-[11px]">
          <span className="font-bold text-theme-secondary block">
            {isAr ? 'المبلغ الفعلي الذي وصل للبنك (Virement MAD)' : 'Actual Bank Transfer Received'}
          </span>
          <input
            type="number"
            required
            min={1}
            value={receivedBankStr}
            onChange={(e) => setReceivedBankStr(e.target.value)}
            placeholder={String(calc.expectedNet || 1500)}
            className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-extrabold text-theme-primary tabular-nums"
          />
        </label>

        <label className="sm:col-span-5 space-y-1 text-[11px]">
          <span className="font-bold text-theme-secondary block">
            {isAr ? 'مرجع التحويل أو ملاحظة (اختياري)' : 'Virement Ref / Note'}
          </span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={isAr ? 'مثال: تحويل أسبوعي CIH / Attijari' : 'e.g. Weekly bank payout ref'}
            className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
        </label>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={saving || calc.received < 1}
            className="btn-gold w-full py-2 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isAr ? 'حفظ المطابقة' : 'Log Reconciliation'}</span>
          </button>
        </div>

        <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-[11px] text-theme-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={alsoSettle}
              onChange={(e) => setAlsoSettle(e.target.checked)}
              className="accent-[#D4AF37]"
            />
            <span>
              {isAr
                ? `تسوية الطلبات المعلّقة (${unsettledOrders.length}) تلقائياً عند الحفظ`
                : `Automatically mark ${unsettledOrders.length} pending orders settled`}
            </span>
          </label>

          {calc.received > 0 && (
            <div
              className={`px-3 py-1 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 tabular-nums ${
                Math.abs(calc.diff) <= 5
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                  : calc.diff < 0
                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/35'
                    : 'bg-sky-500/15 text-sky-400 border border-sky-500/35'
              }`}
            >
              {Math.abs(calc.diff) <= 5 ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'التحويل مطابق 100% ✓' : 'Exact Match ✓'}</span>
                </>
              ) : calc.diff < 0 ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? `تنبيه نقص في التحويل: ${fmt(calc.diff)} MAD — راجع الفواتير!`
                      : `Shortfall Alert: ${fmt(calc.diff)} MAD`}
                  </span>
                </>
              ) : (
                <>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>
                    {isAr ? `زيادة في التحويل: +${fmt(calc.diff)} MAD` : `Surplus: +${fmt(calc.diff)} MAD`}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </form>

      {/* Past Reconciliation Logs */}
      {reconciliations.length > 0 && (
        <div className="border-t border-theme pt-3 space-y-2">
          <div className="text-[11px] font-bold text-theme-muted">
            {isAr ? 'سجل المطابقات البنكية السابقة' : 'Recent Bank Reconciliations'}
          </div>
          <div className="space-y-1.5">
            {reconciliations.slice(0, 6).map((rec) => {
              const diff =
                rec.expectedAmountMad !== undefined ? rec.amountMad - rec.expectedAmountMad : 0;
              return (
                <div
                  key={rec.id}
                  className="rounded-xl border border-theme bg-theme-elevated px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums"
                >
                  <div>
                    <span className="font-bold text-theme-primary">{rec.courierName || rec.title}</span>
                    <span className="text-theme-muted mx-2 font-mono">{rec.dateStr}</span>
                    {rec.notes && <span className="text-theme-muted">· {rec.notes}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span>
                      {isAr ? 'وصل للبنك:' : 'Received:'}{' '}
                      <strong className="text-emerald-400">{fmt(rec.amountMad)} MAD</strong>
                    </span>
                    {rec.expectedAmountMad !== undefined && (
                      <span
                        className={`font-extrabold ${
                          Math.abs(diff) <= 5
                            ? 'text-emerald-400'
                            : diff < 0
                              ? 'text-rose-400'
                              : 'text-sky-400'
                        }`}
                      >
                        {Math.abs(diff) <= 5
                          ? isAr
                            ? 'مطابق ✓'
                            : 'Match ✓'
                          : `${diff > 0 ? '+' : ''}${fmt(diff)} MAD`}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => void onDeleteMovement(rec.id)}
                      className="text-red-400 hover:text-red-300 cursor-pointer"
                      aria-label="Delete reconciliation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. SUPPLIERS, CREDIT (ACCOUNTS PAYABLE) & WEIGHTED AVERAGE UNIT COST
// ============================================================================
interface AccountingSuppliersViewProps {
  lang: Language;
  bills: SupplierBillRecord[];
  onSaveBill: (params: {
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
  onRecordPayment: (billId: string, newPaidAmountMad: number, totalAmountMad: number) => Promise<void>;
  onDeleteBill: (billId: string) => Promise<void>;
}

export function AccountingSuppliersView({
  lang,
  bills,
  onSaveBill,
  onRecordPayment,
  onDeleteBill,
}: AccountingSuppliersViewProps) {
  const isAr = lang === 'ar';
  const [supplierName, setSupplierName] = useState('');
  const [itemCategory, setItemCategory] = useState<SupplierBillCategory>('oils');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('100');
  const [totalAmountMad, setTotalAmountMad] = useState('');
  const [paidAmountMad, setPaidAmountMad] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [payingBillId, setPayingBillId] = useState<string | null>(null);
  const [paymentDraft, setPaymentDraft] = useState('');

  const todayIso = new Date().toISOString().slice(0, 10);

  const summary = useMemo(() => {
    const totalPurchased = bills.reduce((s, b) => s + b.totalAmountMad, 0);
    const totalPaid = bills.reduce((s, b) => s + b.paidAmountMad, 0);
    const totalCreditOwed = bills.reduce(
      (s, b) => s + Math.max(0, b.totalAmountMad - b.paidAmountMad),
      0
    );
    const overdueCount = bills.filter(
      (b) => b.totalAmountMad > b.paidAmountMad && b.dueDate && b.dueDate < todayIso
    ).length;

    // Weighted Average Unit Cost per category
    const byCat = new Map<
      SupplierBillCategory,
      { qty: number; totalMad: number; billsCount: number }
    >();
    for (const b of bills) {
      const prev = byCat.get(b.itemCategory) || { qty: 0, totalMad: 0, billsCount: 0 };
      prev.qty += Math.max(1, b.quantity);
      prev.totalMad += b.totalAmountMad;
      prev.billsCount += 1;
      byCat.set(b.itemCategory, prev);
    }

    const avgUnitCosts = (Object.keys(SUPPLIER_CAT_LABELS) as SupplierBillCategory[])
      .map((cat) => {
        const stat = byCat.get(cat);
        return {
          cat,
          billsCount: stat?.billsCount || 0,
          qty: stat?.qty || 0,
          avgCost: stat && stat.qty > 0 ? Math.round((stat.totalMad / stat.qty) * 100) / 100 : 0,
        };
      })
      .filter((x) => x.billsCount > 0);

    return { totalPurchased, totalPaid, totalCreditOwed, overdueCount, avgUnitCosts };
  }, [bills, todayIso]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const total = Number(totalAmountMad);
    const paid = paidAmountMad === '' ? 0 : Number(paidAmountMad);
    const qty = Math.max(1, Number(quantity) || 1);
    if (supplierName.trim().length < 2 || description.trim().length < 2 || !total || total < 1) {
      return;
    }
    setSaving(true);
    try {
      await onSaveBill({
        supplierName: supplierName.trim(),
        itemCategory,
        description: description.trim(),
        quantity: qty,
        totalAmountMad: total,
        paidAmountMad: Math.min(total, Math.max(0, paid)),
        purchaseDate,
        dueDate: dueDate || undefined,
        notes: notes.trim() || undefined,
      });
      setSupplierName('');
      setDescription('');
      setTotalAmountMad('');
      setPaidAmountMad('');
      setDueDate('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 tabular-nums">
        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
          <div className="text-[11px] font-bold text-theme-muted flex items-center justify-between">
            <span>{isAr ? 'إجمالي مشتريات الموردين' : 'Total Supplier Purchases'}</span>
            <Building2 className="w-4 h-4 text-theme-gold" />
          </div>
          <div className="font-serif-luxury text-2xl font-bold text-theme-primary">
            {fmt(summary.totalPurchased)} MAD
          </div>
          <div className="text-[11px] text-theme-muted">
            {bills.length} {isAr ? 'فاتورة مسجلة' : 'logged invoices'}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/8 p-4 space-y-1">
          <div className="text-[11px] font-bold text-emerald-500 flex items-center justify-between">
            <span>{isAr ? 'المدفوع فعلياً للموردين' : 'Paid to Suppliers'}</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="font-serif-luxury text-2xl font-bold text-emerald-500">
            {fmt(summary.totalPaid)} MAD
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 space-y-1 ${
            summary.totalCreditOwed > 0
              ? 'border-amber-500/45 bg-amber-500/8'
              : 'border-theme bg-theme-card'
          }`}
        >
          <div className="text-[11px] font-bold text-amber-400 flex items-center justify-between">
            <span>{isAr ? 'الكريدي المتبقي بذمتك (آجل)' : 'Accounts Payable (Credit)'}</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="font-serif-luxury text-2xl font-bold text-amber-400">
            {fmt(summary.totalCreditOwed)} MAD
          </div>
          {summary.overdueCount > 0 && (
            <div className="text-[11px] font-bold text-rose-400">
              {isAr
                ? `تنبيه: ${summary.overdueCount} فاتورة تجاوزت تاريخ الاستحقاق!`
                : `Alert: ${summary.overdueCount} overdue bill(s)!`}
            </div>
          )}
        </div>
      </div>

      {/* Weighted Average Unit Cost Strip */}
      {summary.avgUnitCosts.length > 0 && (
        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2.5">
          <div className="text-xs font-extrabold text-theme-gold flex items-center gap-1.5">
            <Layers className="w-4 h-4" />
            <span>
              {isAr
                ? 'متوسط تكلفة الوحدة المرجّح تلقائياً (Weighted Average Cost)'
                : 'Weighted Average Unit Cost by Supply Category'}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
            {summary.avgUnitCosts.map((c) => (
              <div key={c.cat} className="rounded-xl border border-theme bg-theme-elevated p-3">
                <div className="text-[10px] text-theme-muted">
                  {isAr ? SUPPLIER_CAT_LABELS[c.cat].ar : SUPPLIER_CAT_LABELS[c.cat].en}
                </div>
                <div className="font-mono text-base font-black text-theme-gold mt-0.5">
                  {c.avgCost} MAD <span className="text-[10px] font-normal text-theme-muted">/ وحدة</span>
                </div>
                <div className="text-[10px] text-theme-muted">
                  {fmt(c.qty)} {isAr ? 'وحدة إجمالاً' : 'units total'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Supplier Bill Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3"
      >
        <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
          <Building2 className="w-4 h-4" />
          <span>{isAr ? 'تسجيل فاتورة مورد جديدة (نقداً أو بالكريدي)' : 'Log New Supplier Invoice'}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            placeholder={isAr ? 'اسم المورد (مثال: دار الزيوت غراس)' : 'Supplier Name'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
          <select
            value={itemCategory}
            onChange={(e) => setItemCategory(e.target.value as SupplierBillCategory)}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          >
            {(Object.keys(SUPPLIER_CAT_LABELS) as SupplierBillCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {isAr ? SUPPLIER_CAT_LABELS[cat].ar : SUPPLIER_CAT_LABELS[cat].en}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={isAr ? 'الوصف (مثال: 500 قنينة 30ml سوداء)' : 'Description (e.g. 500x 30ml bottles)'}
            className="lg:col-span-2 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />

          <input
            type="number"
            required
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder={isAr ? 'الكمية (وحدة / غرام)' : 'Quantity'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
          />
          <input
            type="number"
            required
            min={1}
            value={totalAmountMad}
            onChange={(e) => setTotalAmountMad(e.target.value)}
            placeholder={isAr ? 'إجمالي الفاتورة (MAD)' : 'Total Bill (MAD)'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
          />
          <input
            type="number"
            min={0}
            value={paidAmountMad}
            onChange={(e) => setPaidAmountMad(e.target.value)}
            placeholder={isAr ? 'المدفوع الآن (0 = كريدي كامل)' : 'Paid Now (MAD)'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
          />
          <input
            type="date"
            dir="ltr"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            title={isAr ? 'تاريخ استحقاق الكريدي (اختياري)' : 'Due Date (Optional)'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="date"
            dir="ltr"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            title={isAr ? 'تاريخ الشراء' : 'Purchase Date'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={isAr ? 'ملاحظات أو رقم الفاتورة (اختياري)...' : 'Invoice # or notes...'}
            className="flex-1 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
          <button
            type="submit"
            disabled={saving}
            className="btn-gold px-5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>{isAr ? 'حفظ فاتورة المورد' : 'Save Bill'}</span>
          </button>
        </div>
      </form>

      {/* Supplier Bills Table */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start tabular-nums">
            <thead className="bg-theme-elevated text-theme-gold border-b border-theme">
              <tr>
                <th className="p-3 text-start">{isAr ? 'المورد والتفاصيل' : 'Supplier & Item'}</th>
                <th className="p-3 text-center">{isAr ? 'تكلفة الوحدة' : 'Unit Cost'}</th>
                <th className="p-3 text-end">{isAr ? 'الإجمالي / المدفوع' : 'Total / Paid'}</th>
                <th className="p-3 text-end">{isAr ? 'المتبقي (كريدي)' : 'Remaining'}</th>
                <th className="p-3 text-center">{isAr ? 'سداد / حذف' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {bills.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-theme-muted">
                    {isAr
                      ? 'لا توجد فواتير موردين مسجلة بعد.'
                      : 'No supplier bills logged yet.'}
                  </td>
                </tr>
              ) : (
                bills.map((bill) => {
                  const remaining = Math.max(0, bill.totalAmountMad - bill.paidAmountMad);
                  const isOverdue = remaining > 0 && bill.dueDate && bill.dueDate < todayIso;
                  const unitCost =
                    bill.quantity > 0
                      ? Math.round((bill.totalAmountMad / bill.quantity) * 100) / 100
                      : 0;
                  return (
                    <tr key={bill.id}>
                      <td className="p-3">
                        <div className="font-bold text-theme-primary">{bill.supplierName}</div>
                        <div className="text-[11px] text-theme-secondary">
                          {bill.description} ·{' '}
                          <span className="text-theme-gold">
                            {isAr
                              ? SUPPLIER_CAT_LABELS[bill.itemCategory].ar
                              : SUPPLIER_CAT_LABELS[bill.itemCategory].en}
                          </span>
                        </div>
                        <div className="text-[10px] text-theme-muted font-mono">
                          {bill.purchaseDate}
                          {bill.dueDate && (
                            <span className={isOverdue ? ' text-rose-400 font-bold' : ''}>
                              {' '}
                              · {isAr ? 'الاستحقاق:' : 'Due:'} {bill.dueDate}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <div className="font-mono font-bold text-theme-primary">{unitCost} MAD</div>
                        <div className="text-[10px] text-theme-muted">×{fmt(bill.quantity)}</div>
                      </td>
                      <td className="p-3 text-end">
                        <div className="font-bold text-theme-primary">
                          {fmt(bill.totalAmountMad)} MAD
                        </div>
                        <div className="text-[11px] text-emerald-500">
                          {isAr ? 'مدفوع:' : 'Paid:'} {fmt(bill.paidAmountMad)}
                        </div>
                      </td>
                      <td className="p-3 text-end">
                        {remaining === 0 ? (
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 font-bold text-[11px]">
                            {isAr ? 'خالص ✓' : 'Paid ✓'}
                          </span>
                        ) : (
                          <span
                            className={`font-extrabold ${
                              isOverdue ? 'text-rose-400' : 'text-amber-400'
                            }`}
                          >
                            {fmt(remaining)} MAD
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {remaining > 0 && payingBillId === bill.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={1}
                                max={remaining}
                                value={paymentDraft}
                                onChange={(e) => setPaymentDraft(e.target.value)}
                                className="w-20 px-2 py-1 rounded-lg border border-theme bg-theme-input text-[11px] font-bold text-center"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const add = Math.max(0, Number(paymentDraft) || 0);
                                  if (add > 0) {
                                    await onRecordPayment(
                                      bill.id,
                                      bill.paidAmountMad + add,
                                      bill.totalAmountMad
                                    );
                                  }
                                  setPayingBillId(null);
                                  setPaymentDraft('');
                                }}
                                className="px-2 py-1 rounded-lg bg-emerald-500 text-[#050505] text-[10px] font-extrabold cursor-pointer"
                              >
                                ✓
                              </button>
                            </div>
                          ) : remaining > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingBillId(bill.id);
                                setPaymentDraft(String(remaining));
                              }}
                              className="px-2.5 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/12 text-emerald-400 hover:bg-emerald-500 hover:text-[#050505] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                            >
                              {isAr ? '+ دفعة سداد' : '+ Pay'}
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => void onDeleteBill(bill.id)}
                            aria-label="Delete bill"
                            className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. OWNER DRAWINGS, CAPITAL ROI & PROFIT RESERVE ALLOCATION
// ============================================================================
interface AccountingCapitalViewProps {
  lang: Language;
  config: AccountingConfig;
  allTimeNetProfit: number;
  movements: CapitalMovementRecord[];
  onSaveConfig: (next: AccountingConfig) => Promise<void>;
  onSaveMovement: (params: {
    kind: CapitalMovementKind;
    title: string;
    amountMad: number;
    dateStr: string;
    notes?: string;
  }) => Promise<void>;
  onDeleteMovement: (id: string) => Promise<void>;
}

export function AccountingCapitalView({
  lang,
  config,
  allTimeNetProfit,
  movements,
  onSaveConfig,
  onSaveMovement,
  onDeleteMovement,
}: AccountingCapitalViewProps) {
  const isAr = lang === 'ar';
  const [kind, setKind] = useState<'owner_draw' | 'capital_injection'>('owner_draw');
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [reinvestDraft, setReinvestDraft] = useState(config.reinvestReservePct);
  const [emergencyDraft, setEmergencyDraft] = useState(config.emergencyReservePct);
  const [savingSplit, setSavingSplit] = useState(false);

  const capitalStats = useMemo(() => {
    const injections = movements
      .filter((m) => m.kind === 'capital_injection')
      .reduce((s, m) => s + m.amountMad, 0);
    const draws = movements
      .filter((m) => m.kind === 'owner_draw')
      .reduce((s, m) => s + m.amountMad, 0);
    const totalInvestedCapital = config.initialCapitalMad + injections;
    const roiPct =
      totalInvestedCapital > 0
        ? Math.round((allTimeNetProfit / totalInvestedCapital) * 100)
        : 0;

    const positiveProfit = Math.max(0, allTimeNetProfit);
    const reinvestReserveMad = Math.round((positiveProfit * config.reinvestReservePct) / 100);
    const emergencyReserveMad = Math.round((positiveProfit * config.emergencyReservePct) / 100);
    const withdrawableSharePct = Math.max(
      0,
      100 - config.reinvestReservePct - config.emergencyReservePct
    );
    const grossWithdrawableMad = Math.max(
      0,
      positiveProfit - reinvestReserveMad - emergencyReserveMad
    );
    const safeRemainingToDrawMad = grossWithdrawableMad - draws;

    return {
      injections,
      draws,
      totalInvestedCapital,
      roiPct,
      reinvestReserveMad,
      emergencyReserveMad,
      withdrawableSharePct,
      grossWithdrawableMad,
      safeRemainingToDrawMad,
    };
  }, [movements, config, allTimeNetProfit]);

  const capitalOnlyMovements = useMemo(
    () => movements.filter((m) => m.kind === 'owner_draw' || m.kind === 'capital_injection'),
    [movements]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(amountStr);
    if (title.trim().length < 2 || !amt || amt < 1) return;
    setSaving(true);
    try {
      await onSaveMovement({
        kind,
        title: title.trim(),
        amountMad: amt,
        dateStr,
        notes: notes.trim() || undefined,
      });
      setTitle('');
      setAmountStr('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSplit = async () => {
    setSavingSplit(true);
    try {
      const clampedReinvest = Math.max(0, Math.min(100, reinvestDraft));
      const clampedEmergency = Math.max(0, Math.min(100 - clampedReinvest, emergencyDraft));
      await onSaveConfig({
        ...config,
        reinvestReservePct: clampedReinvest,
        emergencyReservePct: clampedEmergency,
      });
    } finally {
      setSavingSplit(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Capital ROI + Safe Draw Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 tabular-nums">
        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-theme-gold">
            <span>{isAr ? 'إجمالي رأس المال المستثمر' : 'Total Invested Capital'}</span>
            <PiggyBank className="w-4 h-4" />
          </div>
          <div className="font-serif-luxury text-2xl font-bold text-theme-primary">
            {fmt(capitalStats.totalInvestedCapital)} MAD
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-theme-muted">
              <span>{isAr ? 'نسبة استرداد رأس المال (ROI)' : 'Capital Payback ROI'}</span>
              <span className="font-extrabold text-theme-gold">{capitalStats.roiPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-theme-elevated overflow-hidden">
              <div
                style={{ width: `${Math.max(0, Math.min(100, capitalStats.roiPct))}%` }}
                className="h-full bg-[#D4AF37] transition-all"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-sky-400">
            <span>{isAr ? 'إجمالي المسحوبات الشخصية' : 'Total Owner Drawings'}</span>
            <ArrowDownLeft className="w-4 h-4" />
          </div>
          <div className="font-serif-luxury text-2xl font-bold text-sky-400">
            {fmt(capitalStats.draws)} MAD
          </div>
          <div className="text-[11px] text-theme-muted">
            {isAr
              ? 'مفصولة تماماً عن مصاريف المتجر ولا تُحتسب كخسارة.'
              : 'Isolated from operating expenses — never distorts Net Profit.'}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 space-y-1.5 ${
            capitalStats.safeRemainingToDrawMad >= 0
              ? 'border-emerald-500/40 bg-emerald-500/8'
              : 'border-rose-500/40 bg-rose-500/8'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-400">
            <span>{isAr ? 'الرصيد الآمن المتاح للسحب الشخصي' : 'Safe Withdrawable Balance'}</span>
            <Banknote className="w-4 h-4" />
          </div>
          <div
            className={`font-serif-luxury text-2xl font-bold ${
              capitalStats.safeRemainingToDrawMad >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {fmt(capitalStats.safeRemainingToDrawMad)} MAD
          </div>
          <div className="text-[11px] text-theme-muted">
            {isAr
              ? `بعد عزل ${config.reinvestReservePct}% للمخزون و ${config.emergencyReservePct}% للطوارئ`
              : `After reserving ${config.reinvestReservePct}% stock & ${config.emergencyReservePct}% emergency`}
          </div>
        </div>
      </div>

      {/* Smart Profit Allocation Buckets */}
      <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
            <Layers className="w-4 h-4" />
            <span>
              {isAr
                ? 'نظام توزيع الأرباح الذكي (المخزون / الطوارئ / السحب الشخصي)'
                : 'Smart Profit Reserve Split'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <label className="inline-flex items-center gap-1">
              <span className="text-theme-muted">{isAr ? 'تموين:' : 'Stock:'}</span>
              <input
                type="number"
                min={0}
                max={100}
                value={reinvestDraft}
                onChange={(e) => setReinvestDraft(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                className="w-14 px-2 py-1 rounded-lg border border-theme bg-theme-input text-center font-bold"
              />
              %
            </label>
            <label className="inline-flex items-center gap-1">
              <span className="text-theme-muted">{isAr ? 'طوارئ:' : 'Emerg:'}</span>
              <input
                type="number"
                min={0}
                max={100 - reinvestDraft}
                value={emergencyDraft}
                onChange={(e) =>
                  setEmergencyDraft(
                    Math.max(0, Math.min(100 - reinvestDraft, Number(e.target.value) || 0))
                  )
                }
                className="w-14 px-2 py-1 rounded-lg border border-theme bg-theme-input text-center font-bold"
              />
              %
            </label>
            <button
              type="button"
              disabled={savingSplit}
              onClick={() => void handleSaveSplit()}
              className="btn-gold px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer"
            >
              {isAr ? 'حفظ النسب' : 'Save Split'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          <div className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/8 p-3.5">
            <div className="text-[11px] font-bold text-theme-gold">
              {isAr ? `مخصص إعادة تموين المخزون (${config.reinvestReservePct}%)` : `Restock Reserve (${config.reinvestReservePct}%)`}
            </div>
            <div className="font-mono text-xl font-black text-theme-primary mt-1">
              {fmt(capitalStats.reinvestReserveMad)} MAD
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 p-3.5">
            <div className="text-[11px] font-bold text-amber-400">
              {isAr ? `احتياطي الطوارئ والتوسع (${config.emergencyReservePct}%)` : `Emergency Fund (${config.emergencyReservePct}%)`}
            </div>
            <div className="font-mono text-xl font-black text-theme-primary mt-1">
              {fmt(capitalStats.emergencyReserveMad)} MAD
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3.5">
            <div className="text-[11px] font-bold text-emerald-400">
              {isAr
                ? `حصة السحب الشخصي (${capitalStats.withdrawableSharePct}%)`
                : `Owner Draw Allocation (${capitalStats.withdrawableSharePct}%)`}
            </div>
            <div className="font-mono text-xl font-black text-emerald-400 mt-1">
              {fmt(capitalStats.grossWithdrawableMad)} MAD
            </div>
          </div>
        </div>
      </div>

      {/* Log Owner Draw or Capital Injection */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3"
      >
        <div className="text-xs font-extrabold text-theme-gold">
          {isAr ? 'تسجيل سحب شخصي أو ضخ رأس مال' : 'Log Owner Drawing or Capital Injection'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as 'owner_draw' | 'capital_injection')}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
          >
            <option value="owner_draw">{isAr ? 'سحب شخصي للمالك (-)' : 'Owner Draw (-)'}</option>
            <option value="capital_injection">{isAr ? 'ضخ رأس مال إضافي (+)' : 'Capital Injection (+)'}</option>
          </select>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isAr ? 'البيان (مثال: راتب/سحب شهري)' : 'Description'}
            className="lg:col-span-2 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
          <input
            type="number"
            required
            min={1}
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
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
        <div className="flex flex-col sm:flex-row gap-3">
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
            className="btn-gold px-5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{isAr ? 'تسجيل الحركة' : 'Record Movement'}</span>
          </button>
        </div>
      </form>

      {/* Movements Table */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start tabular-nums">
            <thead className="bg-theme-elevated text-theme-gold border-b border-theme">
              <tr>
                <th className="p-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="p-3 text-start">{isAr ? 'النوع' : 'Type'}</th>
                <th className="p-3 text-start">{isAr ? 'البيان' : 'Title'}</th>
                <th className="p-3 text-end">{isAr ? 'المبلغ' : 'Amount'}</th>
                <th className="p-3 text-center">{isAr ? 'حذف' : 'Del'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {capitalOnlyMovements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-theme-muted">
                    {isAr
                      ? 'لم يتم تسجيل مسحوبات شخصية أو ضخ رأس مال بعد.'
                      : 'No drawings or capital injections recorded yet.'}
                  </td>
                </tr>
              ) : (
                capitalOnlyMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="p-3 font-mono text-[11px]" dir="ltr">
                      {m.dateStr}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                          m.kind === 'capital_injection'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-sky-500/15 text-sky-400'
                        }`}
                      >
                        {m.kind === 'capital_injection'
                          ? isAr
                            ? 'ضخ رأس مال'
                            : 'Capital +'
                          : isAr
                            ? 'سحب شخصي'
                            : 'Owner Draw'}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-theme-primary">{m.title}</div>
                      {m.notes && <div className="text-[11px] text-theme-muted">{m.notes}</div>}
                    </td>
                    <td
                      className={`p-3 text-end font-extrabold ${
                        m.kind === 'capital_injection' ? 'text-emerald-400' : 'text-sky-400'
                      }`}
                    >
                      {m.kind === 'capital_injection' ? '+' : '-'}
                      {fmt(m.amountMad)} MAD
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => void onDeleteMovement(m.id)}
                        aria-label="Delete movement"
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
    </div>
  );
}
