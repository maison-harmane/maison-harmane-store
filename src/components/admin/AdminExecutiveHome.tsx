import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Boxes,
  Calculator,
  Check,
  Clock,
  Copy,
  MapPin,
  Package,
  PlusCircle,
  Settings2,
  ShoppingCart,
  Sparkles,
  SunMedium,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { WhatsAppIcon } from '../WhatsAppIcon';
import type {
  AbandonedCartRecord,
  AdminStudioTab,
  DynamicPerfumeRecord,
  ExpenseRecord,
  InventoryItem,
  Language,
  OrderRecord,
  StaffRole,
  StudioTargetsConfig,
} from '../../types/store';

interface AdminExecutiveHomeProps {
  lang: Language;
  role: StaffRole;
  orders: OrderRecord[];
  abandonedCarts?: AbandonedCartRecord[];
  expenses: ExpenseRecord[];
  inventory: InventoryItem[];
  dynamicPerfumes: DynamicPerfumeRecord[];
  targets: StudioTargetsConfig;
  onSaveTargets: (next: StudioTargetsConfig) => Promise<void>;
  onNavigateTab: (tab: AdminStudioTab) => void;
  onJumpToOrder: (orderId: string) => void;
  onOpenManualOrder: () => void;
  onShowToast?: (msg: string) => void;
}

export function AdminExecutiveHome({
  lang,
  role,
  orders,
  abandonedCarts = [],
  expenses,
  inventory,
  dynamicPerfumes,
  targets,
  onSaveTargets,
  onNavigateTab,
  onJumpToOrder,
  onOpenManualOrder,
  onShowToast,
}: AdminExecutiveHomeProps) {
  const isAr = lang === 'ar';
  const [chartDays, setChartDays] = useState<7 | 14>(7);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [editingTargets, setEditingTargets] = useState(false);
  const [dailyDraft, setDailyDraft] = useState(String(targets.dailySalesTargetMad));
  const [monthlyDraft, setMonthlyDraft] = useState(String(targets.monthlySalesTargetMad));
  const [savingTargets, setSavingTargets] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthPrefix = todayIso.slice(0, 7);

  const metrics = useMemo(() => {
    const newOrdersCount = orders.filter(
      (o) => o.status === 'جديد' || o.status === 'قيد التأكيد'
    ).length;
    const confirmedPipeline = orders.filter(
      (o) =>
        o.status === 'تم التأكيد' ||
        o.status === 'قيد التغليف' ||
        o.status === 'قيد التوصيل' ||
        o.status === 'تم التسليم'
    );
    const deliveredOrders = orders.filter((o) => o.status === 'تم التسليم');
    const deliveredRev = deliveredOrders.reduce((s, o) => s + o.total, 0);
    const totalExp = expenses.reduce((s, e) => s + e.amountMad, 0);
    const confirmRate =
      orders.length > 0 ? Math.round((confirmedPipeline.length / orders.length) * 100) : 0;

    // Daily & Monthly sales progress (confirmed + packaging + in-delivery + delivered orders)
    const todayRevenue = confirmedPipeline
      .filter((o) => o.date.slice(0, 10) === todayIso)
      .reduce((s, o) => s + o.total, 0);
    const monthRevenue = confirmedPipeline
      .filter((o) => o.date.slice(0, 7) === monthPrefix)
      .reduce((s, o) => s + o.total, 0);

    const lowStockCount = inventory.filter((i) => i.quantity <= i.minThreshold).length;
    const readyToPackCount = orders.filter(
      (o) => o.status === 'تم التأكيد' || o.status === 'قيد التغليف'
    ).length;

    // Postponed callbacks sorted chronologically
    const callbacks = orders
      .filter(
        (o) =>
          o.callbackAt &&
          o.status !== 'تم التسليم' &&
          o.status !== 'ملغي' &&
          o.status !== 'روتور'
      )
      .sort((a, b) => (a.callbackAt || '').localeCompare(b.callbackAt || ''));

    // Top 5 Moroccan Cities by order volume
    const cityMap = new Map<
      string,
      { city: string; total: number; delivered: number; retours: number; revenue: number }
    >();
    for (const o of orders) {
      const city = o.customer.city.trim() || 'غير محدد';
      const prev = cityMap.get(city) || {
        city,
        total: 0,
        delivered: 0,
        retours: 0,
        revenue: 0,
      };
      prev.total += 1;
      if (o.status === 'تم التسليم') {
        prev.delivered += 1;
        prev.revenue += o.total;
      }
      if (o.status === 'روتور') prev.retours += 1;
      cityMap.set(city, prev);
    }
    const topCities = Array.from(cityMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    const openAbandonedCount = abandonedCarts.filter(
      (c) => c.status === 'open' || c.status === 'contacted'
    ).length;
    const unsettledCourierOrders = deliveredOrders.filter((o) => !o.courierSettled);
    const pendingCourierCash = unsettledCourierOrders.reduce((s, o) => s + o.total, 0);

    return {
      newOrdersCount,
      confirmRate,
      deliveredRev,
      netProfit: deliveredRev - totalExp,
      todayRevenue,
      monthRevenue,
      lowStockCount,
      readyToPackCount,
      callbacks,
      topCities,
      openAbandonedCount,
      unsettledCourierCount: unsettledCourierOrders.length,
      pendingCourierCash,
    };
  }, [orders, abandonedCarts, expenses, inventory, todayIso, monthPrefix]);

  // 7-day / 14-day Trend Data
  const trendSeries = useMemo(() => {
    const days: Array<{
      iso: string;
      label: string;
      ordersCount: number;
      revenue: number;
      deliveredRevenue: number;
    }> = [];
    const now = new Date();
    for (let i = chartDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      const dayOrders = orders.filter((o) => o.date.slice(0, 10) === iso);
      const revenue = dayOrders
        .filter((o) => o.status !== 'ملغي' && o.status !== 'روتور')
        .reduce((s, o) => s + o.total, 0);
      const deliveredRevenue = dayOrders
        .filter((o) => o.status === 'تم التسليم')
        .reduce((s, o) => s + o.total, 0);
      days.push({
        iso,
        label,
        ordersCount: dayOrders.length,
        revenue,
        deliveredRevenue,
      });
    }
    const maxRevenue = Math.max(500, ...days.map((d) => d.revenue));
    return { days, maxRevenue };
  }, [orders, chartDays]);

  const dailyPct =
    targets.dailySalesTargetMad > 0
      ? Math.min(100, Math.round((metrics.todayRevenue / targets.dailySalesTargetMad) * 100))
      : 0;
  const monthlyPct =
    targets.monthlySalesTargetMad > 0
      ? Math.min(100, Math.round((metrics.monthRevenue / targets.monthlySalesTargetMad) * 100))
      : 0;

  const handleSaveTargetsClick = async () => {
    setSavingTargets(true);
    await onSaveTargets({
      ...targets,
      dailySalesTargetMad: Math.max(0, Number(dailyDraft) || 0),
      monthlySalesTargetMad: Math.max(0, Number(monthlyDraft) || 0),
    });
    setSavingTargets(false);
    setEditingTargets(false);
  };

  const nowIsoTime = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const dailyWhatsAppDigest = useMemo(() => {
    const todayOrders = orders.filter((o) => o.date.slice(0, 10) === todayIso);
    const todayConfirmed = todayOrders.filter(
      (o) =>
        o.status === 'تم التأكيد' ||
        o.status === 'قيد التغليف' ||
        o.status === 'قيد التوصيل' ||
        o.status === 'تم التسليم'
    );
    const todayConfirmRate =
      todayOrders.length > 0
        ? Math.round((todayConfirmed.length / todayOrders.length) * 100)
        : metrics.confirmRate;

    const todayPacksCount = todayOrders.reduce(
      (sum, o) =>
        sum +
        o.items.reduce((s, item) => s + (item.packSummary ? item.qty : 0), 0),
      0
    );

    const todayExpensesMad = expenses
      .filter((e) => e.dateStr.slice(0, 10) === todayIso)
      .reduce((s, e) => s + e.amountMad, 0);

    const agentMap = new Map<string, number>();
    for (const o of todayConfirmed) {
      const agent = o.confirmedByName || o.assignedToName;
      if (!agent) continue;
      agentMap.set(agent, (agentMap.get(agent) || 0) + 1);
    }
    const topAgentEntry = Array.from(agentMap.entries()).sort((a, b) => b[1] - a[1])[0];

    const lines = [
      `✦ *التقرير اليومي — ميزون حرمن (Maison Harmane)*`,
      `📅 التاريخ: ${todayIso}`,
      `━━━━━━━━━━━━━━━`,
      `📦 طلبات اليوم: *${todayOrders.length}* (مؤكدة: ${todayConfirmed.length} · نسبة التأكيد: ${todayConfirmRate}%)`,
      `🎁 باقات 4×30ml اليوم: *${todayPacksCount}* باقة`,
      `💰 مبيعات اليوم المؤكدة: *${metrics.todayRevenue.toLocaleString('en-US')} MAD* (الهدف اليومي: ${dailyPct}%)`,
      `⏳ بانتظار الاتصال الآن: *${metrics.newOrdersCount}* طلب | جاهز للتغليف: *${metrics.readyToPackCount}* طرد`,
      `🛒 سلال متروكة مفتوحة: *${metrics.openAbandonedCount}* سلة`,
      `📦 نواقص المخزون: *${metrics.lowStockCount}* صنف`,
    ];

    if (role === 'owner') {
      lines.push(
        `💵 إجمالي المسلّم نقداً: *${metrics.deliveredRev.toLocaleString('en-US')} MAD*`,
        `🚚 كاش عالق لدى التوصيل: *${metrics.pendingCourierCash.toLocaleString('en-US')} MAD* (${metrics.unsettledCourierCount} طلب)`,
        `🧾 مصاريف اليوم المسجلة: *${todayExpensesMad.toLocaleString('en-US')} MAD*`
      );
    }

    if (topAgentEntry) {
      lines.push(`🏆 أفضل مؤكّد اليوم: *${topAgentEntry[0]}* (${topAgentEntry[1]} طلب مؤكد)`);
    }

    lines.push(`━━━━━━━━━━━━━━━`, `Maison Harmane Studio`);
    return lines.join('\n');
  }, [orders, expenses, todayIso, metrics, dailyPct, role]);

  const handleCopyDailyDigest = () => {
    navigator.clipboard?.writeText(dailyWhatsAppDigest).catch(() => {});
    onShowToast?.(
      isAr
        ? 'تم نسخ التقرير اليومي الجاهز لواتساب ✦'
        : 'Copied daily WhatsApp digest ✦'
    );
  };

  return (
    <div className="space-y-6">
      {/* Daily Operations Briefing Banner */}
      <div className="rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#D4AF37]/10 via-theme-card to-theme-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-theme-gold shrink-0">
              <SunMedium className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-theme-primary">
                {isAr ? 'ملخّص عمل اليوم — ماذا يحتاج انتباهك الآن؟' : 'Daily Operations Briefing'}
              </h2>
              <p className="text-[11px] text-theme-muted">
                {isAr
                  ? 'اضغط على أي بطاقة للانتقال مباشرة إلى الإجراء المطلوب وتقليص وقت الاستجابة.'
                  : 'Click any item below to jump straight to action.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold text-theme-gold tabular-nums" dir="ltr">
              {todayIso}
            </span>
            <button
              type="button"
              onClick={handleCopyDailyDigest}
              className="px-2.5 py-1.5 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-gold text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{isAr ? 'نسخ تقرير اليوم' : 'Copy Digest'}</span>
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(dailyWhatsAppDigest)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>{isAr ? 'إرسال لواتساب' : 'WhatsApp Digest'}</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="rounded-xl border border-amber-500/30 bg-theme-elevated/90 hover:border-amber-500 p-3 text-start flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-amber-500">
                {isAr ? 'طلبات تنتظر الاتصال' : 'Pending Calls'}
              </div>
              <div className="text-sm font-extrabold text-theme-primary tabular-nums mt-0.5">
                {metrics.newOrdersCount} {isAr ? 'طلب' : 'orders'}
              </div>
            </div>
            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('abandoned')}
            className="rounded-xl border border-sky-500/30 bg-theme-elevated/90 hover:border-sky-500 p-3 text-start flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-sky-400">
                {isAr ? 'سلال متروكة للاسترجاع' : 'Abandoned Carts'}
              </div>
              <div className="text-sm font-extrabold text-theme-primary tabular-nums mt-0.5">
                {metrics.openAbandonedCount} {isAr ? 'سلة مفتوحة' : 'open'}
              </div>
            </div>
            <ShoppingCart className="w-4 h-4 text-sky-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className={`rounded-xl border bg-theme-elevated/90 p-3 text-start flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              metrics.lowStockCount > 0
                ? 'border-rose-500/40 hover:border-rose-500'
                : 'border-theme hover:border-[#D4AF37]'
            }`}
          >
            <div className="min-w-0">
              <div className={`text-[10px] font-bold ${metrics.lowStockCount > 0 ? 'text-rose-400' : 'text-theme-muted'}`}>
                {isAr ? 'نواقص المخزون' : 'Low Stock Items'}
              </div>
              <div className="text-sm font-extrabold text-theme-primary tabular-nums mt-0.5">
                {metrics.lowStockCount} {isAr ? 'صنف منخفض' : 'alerts'}
              </div>
            </div>
            <AlertTriangle className={`w-4 h-4 shrink-0 ${metrics.lowStockCount > 0 ? 'text-rose-400' : 'text-theme-muted'}`} />
          </button>

          {role === 'owner' ? (
            <button
              type="button"
              onClick={() => onNavigateTab('finance')}
              className="rounded-xl border border-emerald-500/30 bg-theme-elevated/90 hover:border-emerald-500 p-3 text-start flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-emerald-500">
                  {isAr ? 'كاش عالق لدى التوصيل' : 'Pending Courier COD'}
                </div>
                <div className="text-sm font-extrabold text-theme-primary tabular-nums mt-0.5">
                  {metrics.pendingCourierCash.toLocaleString('en-US')} MAD
                </div>
              </div>
              <Banknote className="w-4 h-4 text-emerald-500 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateTab('fulfillment')}
              className="rounded-xl border border-theme-strong bg-theme-elevated/90 hover:border-[#D4AF37] p-3 text-start flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-theme-gold">
                  {isAr ? 'طرود جاهزة للتغليف' : 'Ready to Pack'}
                </div>
                <div className="text-sm font-extrabold text-theme-primary tabular-nums mt-0.5">
                  {metrics.readyToPackCount} {isAr ? 'طرد' : 'parcels'}
                </div>
              </div>
              <Package className="w-4 h-4 text-theme-gold shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* Row 1: 4-Column Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
          <div className="text-[11px] font-bold text-amber-500">
            {isAr ? 'تنتظر التأكيد الآن' : 'Awaiting Confirmation'}
          </div>
          <div className="font-serif-luxury text-2xl sm:text-3xl font-bold text-amber-500 tabular-nums">
            {metrics.newOrdersCount}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-[11px] font-bold text-theme-gold hover:underline cursor-pointer"
          >
            {isAr ? 'افتح مركز التأكيد ←' : 'Open Orders Hub →'}
          </button>
        </div>

        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
          <div className="text-[11px] font-bold text-emerald-500">
            {isAr ? 'نسبة التأكيد الإجمالية' : 'Confirmation Rate'}
          </div>
          <div className="font-serif-luxury text-2xl sm:text-3xl font-bold text-emerald-500 tabular-nums">
            {metrics.confirmRate}%
          </div>
          <div className="text-[11px] text-theme-muted tabular-nums">
            {metrics.readyToPackCount}{' '}
            {isAr ? 'طرد جاهز للتغليف اليوم' : 'parcels ready to pack'}
          </div>
        </div>

        {role === 'owner' ? (
          <div className="rounded-2xl border border-[#D4AF37]/45 bg-[#D4AF37]/8 p-4 space-y-1">
            <div className="text-[11px] font-extrabold text-theme-gold flex items-center justify-between">
              <span>{isAr ? 'صافي الربح (المُسلّم)' : 'Real Net Profit'}</span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-gold tabular-nums">
              {metrics.netProfit.toLocaleString('en-US')} MAD
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('finance')}
              className="text-[11px] font-bold text-theme-primary hover:underline cursor-pointer"
            >
              {isAr ? 'تحليلات المدن والأرباح ←' : 'Finance & City Analytics →'}
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
            <div className="text-[11px] font-bold text-theme-gold">
              {isAr ? 'الكتالوج النشط' : 'Active Catalog'}
            </div>
            <div className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-gold tabular-nums">
              {33 + dynamicPerfumes.filter((p) => p.isCustom).length}
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('perfumes')}
              className="text-[11px] font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
            >
              {isAr ? 'إدارة العطور ←' : 'Manage Perfumes →'}
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
          <div className="text-[11px] font-bold text-theme-muted">
            {isAr ? 'تنبيهات نفاذ المخزون' : 'Low Stock Alerts'}
          </div>
          <div
            className={`font-serif-luxury text-2xl sm:text-3xl font-bold tabular-nums ${
              metrics.lowStockCount > 0 ? 'text-rose-400' : 'text-theme-primary'
            }`}
          >
            {metrics.lowStockCount}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className="text-[11px] font-bold text-theme-gold hover:underline cursor-pointer"
          >
            {isAr ? 'فحص المخزون ←' : 'Inspect Inventory →'}
          </button>
        </div>
      </div>

      {/* Row 2: Sales Targets Progress + 7/14-Day Interactive Revenue Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Revenue Trend Chart (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-theme bg-theme-card p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-extrabold text-theme-gold">
                {isAr ? 'منحنى المبيعات اليومي (MAD)' : 'Daily Sales Trend (MAD)'}
              </h2>
              <p className="text-[11px] text-theme-muted mt-0.5 tabular-nums">
                {hoveredIdx !== null && trendSeries.days[hoveredIdx]
                  ? `${trendSeries.days[hoveredIdx].iso} · ${trendSeries.days[hoveredIdx].ordersCount} ${isAr ? 'طلبات' : 'orders'} · ${trendSeries.days[hoveredIdx].revenue.toLocaleString('en-US')} MAD`
                  : isAr
                    ? 'مرّر على أي يوم لمشاهدة عدد الطلبات والمداخيل'
                    : 'Hover any day to inspect orders and revenue'}
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-theme bg-theme-elevated">
              <button
                type="button"
                onClick={() => setChartDays(7)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  chartDays === 7
                    ? 'bg-[#D4AF37] text-[#050505]'
                    : 'text-theme-secondary hover:text-theme-gold'
                }`}
              >
                {isAr ? '7 أيام' : '7D'}
              </button>
              <button
                type="button"
                onClick={() => setChartDays(14)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  chartDays === 14
                    ? 'bg-[#D4AF37] text-[#050505]'
                    : 'text-theme-secondary hover:text-theme-gold'
                }`}
              >
                {isAr ? '14 يوم' : '14D'}
              </button>
            </div>
          </div>

          {/* Crisp SVG Column Chart */}
          <div className="w-full pt-2">
            <div className="grid items-end gap-1.5 h-44" style={{ gridTemplateColumns: `repeat(${trendSeries.days.length}, minmax(0, 1fr))` }}>
              {trendSeries.days.map((day, idx) => {
                const hPct = Math.max(4, Math.round((day.revenue / trendSeries.maxRevenue) * 100));
                const delivPct = Math.round((day.deliveredRevenue / trendSeries.maxRevenue) * 100);
                const isHovered = hoveredIdx === idx;
                return (
                  <div
                    key={day.iso}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="h-full flex flex-col justify-end items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="text-[9px] font-mono font-bold text-theme-gold tabular-nums h-3">
                      {day.ordersCount > 0 ? day.ordersCount : ''}
                    </div>
                    <div className="w-full flex-1 flex items-end justify-center relative">
                      <div
                        className={`w-full max-w-[30px] rounded-t-md transition-all relative overflow-hidden ${
                          isHovered ? 'bg-[#D4AF37]' : 'bg-[#D4AF37]/30 group-hover:bg-[#D4AF37]/60'
                        }`}
                        style={{ height: `${hPct}%` }}
                      >
                        {delivPct > 0 && (
                          <div
                            className="absolute inset-x-0 bottom-0 bg-emerald-500/80"
                            style={{ height: `${Math.min(100, Math.round((delivPct / hPct) * 100))}%` }}
                          />
                        )}
                      </div>
                    </div>
                    <div className="text-[9px] font-mono text-theme-muted tabular-nums" dir="ltr">
                      {day.label}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 pt-2.5 border-t border-theme flex items-center justify-between text-[10px] text-theme-muted">
              <span>{isAr ? 'الذهبي: إجمالي المبيعات · الأخضر: المُسلّم نقداً' : 'Gold: Gross Sales · Green: Delivered Cash'}</span>
              <span className="font-mono tabular-nums" dir="ltr">
                Max: {trendSeries.maxRevenue.toLocaleString('en-US')} MAD
              </span>
            </div>
          </div>
        </div>

        {/* Daily & Monthly Targets Card (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-theme bg-theme-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-theme-gold">
              <Target className="w-4 h-4" />
              <span>{isAr ? 'أهداف المبيعات (اليومي والشهري)' : 'Sales Targets'}</span>
            </div>
            {role === 'owner' && (
              <button
                type="button"
                onClick={() => {
                  setDailyDraft(String(targets.dailySalesTargetMad));
                  setMonthlyDraft(String(targets.monthlySalesTargetMad));
                  setEditingTargets((v) => !v);
                }}
                className="text-[11px] font-bold text-theme-secondary hover:text-theme-gold inline-flex items-center gap-1 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تعديل' : 'Edit'}</span>
              </button>
            )}
          </div>

          {editingTargets && role === 'owner' ? (
            <div className="space-y-3 rounded-xl border border-theme bg-theme-elevated p-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'الهدف اليومي (MAD)' : 'Daily Target (MAD)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={dailyDraft}
                  onChange={(e) => setDailyDraft(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'الهدف الشهري (MAD)' : 'Monthly Target (MAD)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={monthlyDraft}
                  onChange={(e) => setMonthlyDraft(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
                />
              </div>
              <button
                type="button"
                disabled={savingTargets}
                onClick={() => void handleSaveTargetsClick()}
                className="w-full btn-gold py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isAr ? 'حفظ الأهداف' : 'Save Targets'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Daily Progress */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs tabular-nums">
                  <span className="font-bold text-theme-primary">
                    {isAr ? 'هدف اليوم' : 'Today Target'}
                  </span>
                  <span className="font-extrabold text-theme-gold">{dailyPct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-theme-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B8891E] to-[#E8CC75] transition-all"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-theme-muted tabular-nums">
                  <span>{metrics.todayRevenue.toLocaleString('en-US')} MAD</span>
                  <span>
                    {isAr ? 'الهدف:' : 'Goal:'} {targets.dailySalesTargetMad.toLocaleString('en-US')} MAD
                  </span>
                </div>
              </div>

              {/* Monthly Progress */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs tabular-nums">
                  <span className="font-bold text-theme-primary">
                    {isAr ? 'هدف الشهر الحالي' : 'Monthly Target'}
                  </span>
                  <span className="font-extrabold text-emerald-500">{monthlyPct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-theme-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${monthlyPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-theme-muted tabular-nums">
                  <span>{metrics.monthRevenue.toLocaleString('en-US')} MAD</span>
                  <span>
                    {isAr ? 'الهدف:' : 'Goal:'} {targets.monthlySalesTargetMad.toLocaleString('en-US')} MAD
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Primary Quick Actions */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-theme">
            <button
              type="button"
              onClick={onOpenManualOrder}
              className="btn-gold py-2 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{isAr ? 'طلب يدوي سريع' : 'Manual Order'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('fulfillment')}
              className="py-2 px-3 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-xs font-bold text-theme-primary inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Package className="w-3.5 h-3.5 text-theme-gold" />
              <span>
                {isAr ? `تغليف اليوم (${metrics.readyToPackCount})` : `Pack (${metrics.readyToPackCount})`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: Callbacks / Latest Orders + Top Cities & Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Callbacks & Incoming Queue (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-theme bg-theme-card p-5 space-y-4">
          {metrics.callbacks.length > 0 && (
            <div className="space-y-2 pb-3 border-b border-theme">
              <div className="flex items-center justify-between text-xs font-extrabold text-sky-400">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {isAr
                    ? `مواعيد إعادة الاتصال المجدولة (${metrics.callbacks.length})`
                    : `Scheduled Callbacks (${metrics.callbacks.length})`}
                </span>
              </div>
              <div className="space-y-1.5">
                {metrics.callbacks.slice(0, 3).map((cb) => {
                  const overdue = (cb.callbackAt || '') <= nowIsoTime;
                  return (
                    <button
                      key={cb.id}
                      type="button"
                      onClick={() => onJumpToOrder(cb.id)}
                      className={`w-full text-start rounded-xl border px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        overdue
                          ? 'border-rose-500/45 bg-rose-500/10'
                          : 'border-theme bg-theme-elevated hover:border-theme-strong'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-theme-primary truncate">
                          {cb.customer.name} · {cb.customer.city}
                        </div>
                        <div className="text-[11px] font-mono text-theme-muted" dir="ltr">
                          #{cb.id} · {cb.customer.phone}
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <div
                          className={`text-[11px] font-mono font-extrabold tabular-nums ${
                            overdue ? 'text-rose-400' : 'text-sky-400'
                          }`}
                          dir="ltr"
                        >
                          {cb.callbackAt}
                        </div>
                        <div className="text-[10px] text-theme-muted">
                          {overdue
                            ? isAr
                              ? 'مستحق الآن!'
                              : 'Overdue!'
                            : isAr
                              ? 'موعد متابعة'
                              : 'Scheduled'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-theme-gold">
              {isAr ? 'آخر الطلبات الواردة' : 'Latest Incoming Orders'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-[11px] font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
            >
              {isAr ? 'عرض الكل' : 'View All'}
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="py-8 text-center text-xs text-theme-muted">
              {isAr ? 'لا توجد طلبات بعد.' : 'No orders yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {orders.slice(0, 6).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onJumpToOrder(o.id)}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-start hover:opacity-80 cursor-pointer transition-opacity"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-theme-primary truncate">
                      {o.customer.name}{' '}
                      <span className="text-theme-muted font-normal">
                        · {o.customer.city}
                      </span>
                    </div>
                    <div className="text-[11px] text-theme-muted flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono" dir="ltr">
                        #{o.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{o.status}</span>
                      {o.orderSource && o.orderSource !== 'storefront' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-theme-gold font-semibold">{o.orderSource}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-extrabold text-theme-gold tabular-nums shrink-0">
                    {o.total} MAD
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Top Cities & Ops Shortcuts (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold text-theme-gold inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>{isAr ? 'أكثر المدن طلباً' : 'Top Moroccan Cities'}</span>
              </h2>
              {role === 'owner' && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('finance')}
                  className="text-[11px] font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
                >
                  {isAr ? 'تحليل مفصّل' : 'Full Analytics'}
                </button>
              )}
            </div>

            {metrics.topCities.length === 0 ? (
              <div className="text-xs text-theme-muted py-4 text-center">
                {isAr ? 'ستظهر بيانات المدن مع أول طلب.' : 'City insights appear with orders.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {metrics.topCities.map((c) => {
                  const delivPct = c.total > 0 ? Math.round((c.delivered / c.total) * 100) : 0;
                  const retourPct = c.total > 0 ? Math.round((c.retours / c.total) * 100) : 0;
                  return (
                    <div key={c.city} className="space-y-1">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="font-bold text-theme-primary">{c.city}</span>
                        <span className="text-[11px] text-theme-muted">
                          {c.total} {isAr ? 'طلب' : 'ord'} ·{' '}
                          <span className="text-emerald-500 font-bold">{delivPct}%</span>
                          {retourPct > 0 && (
                            <>
                              {' · '}
                              <span className="text-rose-400 font-bold">{retourPct}% R</span>
                            </>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-theme-elevated overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#D4AF37]"
                          style={{
                            width: `${Math.max(8, Math.round((c.total / metrics.topCities[0].total) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-3">
            <h2 className="text-xs font-extrabold text-theme-gold">
              {isAr ? 'اختصارات سريعة' : 'Quick Navigation'}
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateTab('perfumes')}
                className="rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] p-3 text-start space-y-1 cursor-pointer transition-colors"
              >
                <Sparkles className="w-4 h-4 text-theme-gold" />
                <div className="text-xs font-bold text-theme-primary">
                  {isAr ? 'استوديو العطور' : 'Perfumes'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('inventory')}
                className="rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] p-3 text-start space-y-1 cursor-pointer transition-colors"
              >
                <Boxes className="w-4 h-4 text-theme-gold" />
                <div className="text-xs font-bold text-theme-primary">
                  {isAr ? 'جرد المخزون' : 'Inventory'}
                </div>
              </button>
              {role === 'owner' && (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('calculator')}
                    className="rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] p-3 text-start space-y-1 cursor-pointer transition-colors"
                  >
                    <Calculator className="w-4 h-4 text-theme-gold" />
                    <div className="text-xs font-bold text-theme-primary">
                      {isAr ? 'حاسبة الأرباح' : 'Profit Calc'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('finance')}
                    className="rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] p-3 text-start space-y-1 cursor-pointer transition-colors"
                  >
                    <Wallet className="w-4 h-4 text-theme-gold" />
                    <div className="text-xs font-bold text-theme-primary">
                      {isAr ? 'الأرباح والعمولات' : 'Finance'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('team')}
                    className="rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] p-3 text-start space-y-1 cursor-pointer transition-colors"
                  >
                    <Users className="w-4 h-4 text-theme-gold" />
                    <div className="text-xs font-bold text-theme-primary">
                      {isAr ? 'الفريق والصلاحيات' : 'Team Roles'}
                    </div>
                  </button>
                </>
              )}
            </div>

            {metrics.lowStockCount > 0 && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 flex items-center gap-2 text-xs text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>
                  {isAr
                    ? `${metrics.lowStockCount} أصناف قاربت على النفاد في المخزون.`
                    : `${metrics.lowStockCount} stock items are running low.`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
