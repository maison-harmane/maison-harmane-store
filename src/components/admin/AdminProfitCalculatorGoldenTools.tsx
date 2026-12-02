import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Beaker,
  Check,
  CheckCircle2,
  Flame,
  Gauge,
  Percent,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { BottleSize, Language } from '../../types/store';

export interface CalculatorSharedParams {
  size: BottleSize;
  bottles: 1 | 2 | 3 | 4;
  sellingPrice: number;
  unitCost: number;
  packagingCost: number;
  confirmationCost: number;
  shippingCost: number;
  freeShippingForCustomer: boolean;
  customerShippingCharge: number;
  retourFee: number;
  cpa: number;
  confirmationRate: number;
  deliveryRate: number;
  simLeads: number;
  netProfitPerLead: number;
  netProfitPerDeliveredReal: number;
  collectedPerDelivered: number;
  cogsPerDelivered: number;
  deliveredUnitProfitBeforeCpa: number;
}

function fmt(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function simulateNetForLeads(
  params: CalculatorSharedParams,
  overrides?: Partial<{
    sellingPrice: number;
    bottles: 1 | 2 | 3 | 4;
    freeShippingForCustomer: boolean;
    cpa: number;
    deliveryRate: number;
    simLeads: number;
  }>
) {
  const bottles = overrides?.bottles ?? params.bottles;
  const sellingPrice = overrides?.sellingPrice ?? params.sellingPrice;
  const freeShip = overrides?.freeShippingForCustomer ?? params.freeShippingForCustomer;
  const cpa = overrides?.cpa ?? params.cpa;
  const delivPct = overrides?.deliveryRate ?? params.deliveryRate;
  const leads = overrides?.simLeads ?? params.simLeads;

  const c = Math.max(0.01, Math.min(1, params.confirmationRate / 100));
  const d = Math.max(0.01, Math.min(1, delivPct / 100));
  const collected = sellingPrice + (freeShip ? 0 : params.customerShippingCharge);
  const cogs = params.unitCost * bottles;

  const confirmed = leads * c;
  const delivered = confirmed * d;
  const returned = confirmed * (1 - d);

  const revenue = delivered * collected;
  const adSpend = leads * cpa;
  const totalCosts =
    adSpend +
    delivered * (cogs + params.shippingCost) +
    confirmed * (params.packagingCost + params.confirmationCost) +
    returned * params.retourFee;

  const netProfit = revenue - totalCosts;
  const netPerLead = leads > 0 ? netProfit / leads : 0;
  const netPerDelivered = delivered > 0 ? netProfit / delivered : 0;
  const marginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  return {
    confirmed,
    delivered,
    returned,
    revenue,
    adSpend,
    totalCosts,
    netProfit,
    netPerLead,
    netPerDelivered,
    marginPct,
  };
}

// ============================================================================
// VIEW 1: REVERSE MONTHLY GOAL PLANNER + FIXED OVERHEAD BREAK-EVEN + WORKING CAPITAL
// ============================================================================
interface GoalAndCashCycleViewProps {
  lang: Language;
  params: CalculatorSharedParams;
}

export function CalculatorGoalAndCashCycleView({
  lang,
  params,
}: GoalAndCashCycleViewProps) {
  const isAr = lang === 'ar';

  // Monthly Goal & Fixed Overheads
  const [targetMonthlyNetMad, setTargetMonthlyNetMad] = useState<number>(30000);
  const [monthlyRentMad, setMonthlyRentMad] = useState<number>(2000);
  const [monthlySalariesMad, setMonthlySalariesMad] = useState<number>(3000);
  const [monthlyToolsMiscMad, setMonthlyToolsMiscMad] = useState<number>(800);
  const [taxRatePct, setTaxRatePct] = useState<number>(0.5);

  // COD Cash-Cycle & Working Capital Inputs
  const [courierPayoutDays, setCourierPayoutDays] = useState<number>(10);
  const [stockBufferDays, setStockBufferDays] = useState<number>(14);

  const plan = useMemo(() => {
    const fixedOverheadMonthly =
      Math.max(0, monthlyRentMad) +
      Math.max(0, monthlySalariesMad) +
      Math.max(0, monthlyToolsMiscMad);

    const c = Math.max(0.01, Math.min(1, params.confirmationRate / 100));
    const d = Math.max(0.01, Math.min(1, params.deliveryRate / 100));
    const effectiveDeliveryPerLead = c * d;

    // Tax per lead (Moroccan Auto-Entrepreneur % on delivered revenue)
    const taxPerLead =
      effectiveDeliveryPerLead *
      params.collectedPerDelivered *
      (Math.max(0, taxRatePct) / 100);
    const afterTaxProfitPerLead = params.netProfitPerLead - taxPerLead;
    const afterTaxProfitPerDelivered =
      effectiveDeliveryPerLead > 0
        ? afterTaxProfitPerLead / effectiveDeliveryPerLead
        : 0;

    const feasible = afterTaxProfitPerLead > 0.5;

    // Fixed Overhead Break-Even (orders needed just to pay rent/salaries/tools = 0 profit)
    const breakEvenLeadsMonth = feasible
      ? Math.ceil(fixedOverheadMonthly / afterTaxProfitPerLead)
      : null;
    const breakEvenDeliveredMonth =
      breakEvenLeadsMonth !== null
        ? Math.ceil(breakEvenLeadsMonth * effectiveDeliveryPerLead)
        : null;
    const breakEvenDeliveredDay =
      breakEvenDeliveredMonth !== null ? breakEvenDeliveredMonth / 30 : null;

    // Total contribution needed = Target Net Profit + Fixed Overheads
    const totalContributionNeeded = Math.max(0, targetMonthlyNetMad) + fixedOverheadMonthly;
    const requiredLeadsMonth = feasible
      ? Math.ceil(totalContributionNeeded / afterTaxProfitPerLead)
      : null;
    const requiredLeadsDay =
      requiredLeadsMonth !== null ? requiredLeadsMonth / 30 : null;
    const requiredConfirmedMonth =
      requiredLeadsMonth !== null ? Math.ceil(requiredLeadsMonth * c) : null;
    const requiredDeliveredMonth =
      requiredLeadsMonth !== null
        ? Math.ceil(requiredLeadsMonth * effectiveDeliveryPerLead)
        : null;
    const requiredDeliveredDay =
      requiredDeliveredMonth !== null ? requiredDeliveredMonth / 30 : null;

    const monthlyAdBudget =
      requiredLeadsMonth !== null ? requiredLeadsMonth * params.cpa : null;
    const dailyAdBudget = monthlyAdBudget !== null ? monthlyAdBudget / 30 : null;
    const monthlyRevenue =
      requiredDeliveredMonth !== null
        ? requiredDeliveredMonth * params.collectedPerDelivered
        : null;
    const bottlesNeededMonth =
      requiredConfirmedMonth !== null
        ? requiredConfirmedMonth * params.bottles
        : null;
    const boxesNeededMonth = requiredConfirmedMonth;

    // COD Working Capital Needed during Courier Payout Delay + Stock Buffer
    const dailyConfirmed =
      requiredConfirmedMonth !== null ? requiredConfirmedMonth / 30 : 0;
    const dailyBottlesCost = dailyConfirmed * params.bottles * params.unitCost;
    const dailyOpsCash =
      (dailyAdBudget || 0) +
      dailyConfirmed * (params.packagingCost + params.confirmationCost);

    const adsAndOpsCycleCash = dailyOpsCash * Math.max(1, courierPayoutDays);
    const stockPrebuyCash = dailyBottlesCost * Math.max(1, stockBufferDays);
    const minWorkingCapitalMad = feasible
      ? Math.ceil((adsAndOpsCycleCash + stockPrebuyCash) * 1.15) // +15% safety cushion
      : null;

    return {
      fixedOverheadMonthly,
      afterTaxProfitPerLead,
      afterTaxProfitPerDelivered,
      feasible,
      breakEvenLeadsMonth,
      breakEvenDeliveredMonth,
      breakEvenDeliveredDay,
      requiredLeadsMonth,
      requiredLeadsDay,
      requiredConfirmedMonth,
      requiredDeliveredMonth,
      requiredDeliveredDay,
      monthlyAdBudget,
      dailyAdBudget,
      monthlyRevenue,
      bottlesNeededMonth,
      boxesNeededMonth,
      adsAndOpsCycleCash,
      stockPrebuyCash,
      minWorkingCapitalMad,
    };
  }, [
    targetMonthlyNetMad,
    monthlyRentMad,
    monthlySalariesMad,
    monthlyToolsMiscMad,
    taxRatePct,
    courierPayoutDays,
    stockBufferDays,
    params,
  ]);

  return (
    <div className="space-y-5">
      {/* Input Grid: Goal + Fixed Overheads + Cash Cycle */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl border border-theme bg-theme-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
            <Target className="w-4 h-4" />
            <span>
              {isAr
                ? '1. هدف الربح الشهري والمصاريف الثابتة للمكتب'
                : '1. Monthly Profit Goal & Fixed Overheads'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-theme-primary">
                {isAr ? 'صافي الربح الشهري المستهدف (درهم)' : 'Target Monthly Net Profit (MAD)'}
              </label>
              <span className="font-mono font-black text-theme-gold tabular-nums">
                {fmt(targetMonthlyNetMad)} MAD
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[10000, 20000, 30000, 50000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTargetMonthlyNetMad(preset)}
                  className={`py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer tabular-nums ${
                    targetMonthlyNetMad === preset
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                      : 'border-theme bg-theme-elevated text-theme-secondary hover:text-theme-gold'
                  }`}
                >
                  {(preset / 1000).toFixed(0)}k
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1000}
              step={1000}
              value={targetMonthlyNetMad}
              onChange={(e) =>
                setTargetMonthlyNetMad(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-sm font-extrabold text-theme-primary tabular-nums"
            />
          </div>

          <div className="pt-3 border-t border-theme space-y-2.5">
            <div className="text-[11px] font-extrabold text-theme-secondary">
              {isAr
                ? 'المصاريف الثابتة الشهرية (نقطة تعادل المكتب):'
                : 'Monthly Fixed Overheads (Break-Even):'}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-[11px]">
                <span className="text-theme-muted block">{isAr ? 'الكراء والمحل' : 'Rent'}</span>
                <input
                  type="number"
                  min={0}
                  value={monthlyRentMad}
                  onChange={(e) => setMonthlyRentMad(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-1.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="text-theme-muted block">{isAr ? 'رواتب ثابتة' : 'Fixed Salaries'}</span>
                <input
                  type="number"
                  min={0}
                  value={monthlySalariesMad}
                  onChange={(e) =>
                    setMonthlySalariesMad(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-1.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="text-theme-muted block">
                  {isAr ? 'إنترنت واشتراكات' : 'Tools & Bills'}
                </span>
                <input
                  type="number"
                  min={0}
                  value={monthlyToolsMiscMad}
                  onChange={(e) =>
                    setMonthlyToolsMiscMad(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-1.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="text-theme-muted block">{isAr ? 'ضريبة المغرب (%)' : 'Tax (%)'}</span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={0.5}
                  value={taxRatePct}
                  onChange={(e) =>
                    setTaxRatePct(Math.max(0, Math.min(30, Number(e.target.value) || 0)))
                  }
                  className="w-full px-3 py-1.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
                />
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-theme space-y-2.5">
            <div className="text-[11px] font-extrabold text-theme-gold">
              {isAr
                ? 'دورة تحويل شركة التوصيل ورأس المال العامل:'
                : 'COD Cash-Cycle & Stock Buffer:'}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-[11px]">
                <span className="text-theme-muted block">
                  {isAr ? 'مدة تحويل التوصيل (أيام)' : 'Courier Payout (Days)'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={45}
                  value={courierPayoutDays}
                  onChange={(e) =>
                    setCourierPayoutDays(Math.max(1, Math.min(45, Number(e.target.value) || 1)))
                  }
                  className="w-full px-3 py-1.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
                />
              </label>
              <label className="space-y-1 text-[11px]">
                <span className="text-theme-muted block">
                  {isAr ? 'مخزون أمان مسبق (أيام)' : 'Stock Buffer (Days)'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={stockBufferDays}
                  onChange={(e) =>
                    setStockBufferDays(Math.max(1, Math.min(60, Number(e.target.value) || 1)))
                  }
                  className="w-full px-3 py-1.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Right Output Blueprint */}
        <div className="lg:col-span-7 space-y-4">
          {!plan.feasible ? (
            <div className="rounded-2xl border border-rose-500/45 bg-rose-500/10 p-5 flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-sm font-extrabold text-rose-400">
                  {isAr
                    ? 'السيناريو الحالي خاسر — لا يمكن تحقيق الهدف بهذه الأرقام!'
                    : 'Current scenario is unprofitable — goal cannot be reached!'}
                </div>
                <p className="text-xs text-theme-secondary leading-relaxed">
                  {isAr
                    ? 'صافي الربح لكل طلبية بعد الضريبة سالب حالياً. انتقل إلى «الحاسبة الأساسية» وفعّل باقة 4 عطور بـ 200 درهم أو خفّض تكلفة الإعلان (CPA) حتى يصبح ربح الطلبية موجباً.'
                    : 'Net profit per lead after tax is negative. Switch to the 4-Pack or lower CPA in the Core Calculator first.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Reverse Monthly Plan Cards */}
              <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#D4AF37]/8 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-theme-gold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {isAr
                        ? `خطة الوصول إلى +${fmt(targetMonthlyNetMad)} درهم صافي شهرياً (بعد المصاريف الثابتة والضريبة)`
                        : `Blueprint to reach +${fmt(targetMonthlyNetMad)} MAD/mo Net Profit`}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-theme-muted tabular-nums">
                    {isAr ? 'مصاريف ثابتة:' : 'Fixed Overhead:'} {fmt(plan.fixedOverheadMonthly)} MAD
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                  <div className="rounded-xl border border-theme bg-theme-card p-3">
                    <div className="text-[10px] text-theme-muted">
                      {isAr ? 'الطلبيات اليومية المطلوبة' : 'Leads / Day'}
                    </div>
                    <div className="font-serif-luxury text-xl font-black text-theme-gold mt-0.5">
                      {fmt(plan.requiredLeadsDay || 0, 1)}
                    </div>
                    <div className="text-[10px] text-theme-muted">
                      {fmt(plan.requiredLeadsMonth || 0)} {isAr ? 'طلب/شهر' : '/mo'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-theme bg-theme-card p-3">
                    <div className="text-[10px] text-theme-muted">
                      {isAr ? 'تسليمات يومية مطلوبة' : 'Deliveries / Day'}
                    </div>
                    <div className="font-serif-luxury text-xl font-black text-emerald-500 mt-0.5">
                      {fmt(plan.requiredDeliveredDay || 0, 1)}
                    </div>
                    <div className="text-[10px] text-theme-muted">
                      {fmt(plan.requiredDeliveredMonth || 0)} {isAr ? 'تسليم/شهر' : '/mo'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-theme bg-theme-card p-3">
                    <div className="text-[10px] text-theme-muted">
                      {isAr ? 'ميزانية الإعلان اليومية' : 'Daily Ad Budget'}
                    </div>
                    <div className="font-serif-luxury text-xl font-black text-sky-400 mt-0.5">
                      {fmt(plan.dailyAdBudget || 0)} <span className="text-xs">MAD</span>
                    </div>
                    <div className="text-[10px] text-theme-muted">
                      {fmt(plan.monthlyAdBudget || 0)} {isAr ? 'د.م/شهر' : '/mo'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-theme bg-theme-card p-3">
                    <div className="text-[10px] text-theme-muted">
                      {isAr ? 'مخزون القنينات الشهري' : 'Bottles Stock / Mo'}
                    </div>
                    <div className="font-serif-luxury text-xl font-black text-theme-primary mt-0.5">
                      {fmt(plan.bottlesNeededMonth || 0)}
                    </div>
                    <div className="text-[10px] text-theme-muted">
                      {fmt(plan.boxesNeededMonth || 0)} {isAr ? 'علبة شحن' : 'boxes'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Fixed Overhead Break-Even + COD Working Capital */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 tabular-nums">
                <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-400">
                    <Gauge className="w-4 h-4" />
                    <span>
                      {isAr ? 'نقطة تعادل المصاريف الثابتة (المكتب)' : 'Fixed Overhead Break-Even'}
                    </span>
                  </div>
                  <div className="font-serif-luxury text-2xl font-bold text-theme-primary">
                    {fmt(plan.breakEvenDeliveredDay || 0, 1)}{' '}
                    <span className="text-xs font-sans text-theme-muted">
                      {isAr ? 'تسليم / يوم' : 'deliveries / day'}
                    </span>
                  </div>
                  <p className="text-[11px] text-theme-secondary leading-relaxed">
                    {isAr
                      ? `تحتاج إلى ${fmt(plan.breakEvenDeliveredMonth || 0)} تسليم شهرياً (${fmt(plan.breakEvenLeadsMonth || 0)} طلبية واردة) فقط لتغطية مصاريفك الثابتة (${fmt(plan.fixedOverheadMonthly)} MAD). كل تسليم بعد هذا الرقم هو ربح صافي لك!`
                      : `You need ${fmt(plan.breakEvenDeliveredMonth || 0)} delivered orders/mo to cover ${fmt(plan.fixedOverheadMonthly)} MAD fixed costs before pure profit starts.`}
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/8 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-400">
                    <Banknote className="w-4 h-4" />
                    <span>
                      {isAr
                        ? 'أقل سيولة (كاش) مطلوبة لدورة الـ COD'
                        : 'Minimum Working Capital Needed'}
                    </span>
                  </div>
                  <div className="font-serif-luxury text-2xl font-bold text-emerald-400">
                    {fmt(plan.minWorkingCapitalMad || 0)} MAD
                  </div>
                  <p className="text-[11px] text-theme-secondary leading-relaxed">
                    {isAr
                      ? `لتغطية إعلانات وتغليف ${courierPayoutDays} أيام أثناء انتظار تحويل التوصيل (${fmt(plan.adsAndOpsCycleCash)} د.م) + شراء مخزون ${stockBufferDays} يوماً مسبقاً (${fmt(plan.stockPrebuyCash)} د.م) + 15% احتياطي أمان.`
                      : `Covers ${courierPayoutDays}d of ads/ops during courier payout lag (${fmt(plan.adsAndOpsCycleCash)} MAD) + ${stockBufferDays}d stock pre-buy (${fmt(plan.stockPrebuyCash)} MAD) + 15% buffer.`}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// VIEW 2: STRESS-TEST HEATMAP (KILL SWITCH) + TARGET MARGIN REVERSE PRICER
// ============================================================================
interface StressTestAndPricerViewProps {
  lang: Language;
  params: CalculatorSharedParams;
  onApplySellingPrice: (price: number) => void;
  onApplyCpaAndDelivery: (cpa: number, deliveryRate: number) => void;
}

export function CalculatorStressTestAndPricerView({
  lang,
  params,
  onApplySellingPrice,
  onApplyCpaAndDelivery,
}: StressTestAndPricerViewProps) {
  const isAr = lang === 'ar';

  // Target Margin Reverse Pricer State
  const [priceMode, setPriceMode] = useState<'margin_pct' | 'fixed_mad'>('margin_pct');
  const [targetMarginPct, setTargetMarginPct] = useState<number>(30);
  const [targetNetPerDeliveredMad, setTargetNetPerDeliveredMad] = useState<number>(50);
  const [appliedFlash, setAppliedFlash] = useState(false);

  // Stress-Test Axes
  const deliveryCols = [50, 60, 70, 80, 90];
  const cpaRows = useMemo(() => {
    const base = [10, 15, 20, 25, 30, 40];
    if (!base.includes(params.cpa) && params.cpa > 0 && params.cpa <= 80) {
      return [...base.slice(0, 5), params.cpa].sort((a, b) => a - b);
    }
    return base;
  }, [params.cpa]);

  // Exact Reverse Pricing Formula:
  // Net profit per delivered = collected - cogs - shipping - (confirm+pack)/d - ((1-d)/d)*retourFee - cpa/(c*d)
  const reversePrice = useMemo(() => {
    const c = Math.max(0.01, Math.min(1, params.confirmationRate / 100));
    const d = Math.max(0.01, Math.min(1, params.deliveryRate / 100));
    const fullCostPerDelivered =
      params.cogsPerDelivered +
      params.shippingCost +
      (params.confirmationCost + params.packagingCost) / d +
      ((1 - d) / d) * params.retourFee +
      params.cpa / (c * d);

    let requiredCollected = 0;
    let impossible = false;
    if (priceMode === 'margin_pct') {
      const m = Math.max(0, Math.min(85, targetMarginPct)) / 100;
      if (1 - m <= 0.05) {
        impossible = true;
      } else {
        requiredCollected = fullCostPerDelivered / (1 - m);
      }
    } else {
      requiredCollected = fullCostPerDelivered + Math.max(0, targetNetPerDeliveredMad);
    }

    const customerShip = params.freeShippingForCustomer ? 0 : params.customerShippingCharge;
    const suggestedSellingPrice = Math.max(
      10,
      Math.ceil((requiredCollected - customerShip) / 5) * 5
    );
    const diffFromCurrent = suggestedSellingPrice - params.sellingPrice;

    return {
      fullCostPerDelivered,
      suggestedSellingPrice,
      diffFromCurrent,
      impossible,
    };
  }, [params, priceMode, targetMarginPct, targetNetPerDeliveredMad]);

  return (
    <div className="space-y-5">
      {/* 1. TARGET MARGIN REVERSE PRICER */}
      <div className="rounded-2xl border border-theme-strong bg-theme-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
            <Sparkles className="w-4 h-4" />
            <span>
              {isAr
                ? 'حاسبة السعر الذهبي العكسية (حدد الربح ← احصل على أقل سعر بيع آمن)'
                : 'Target Margin Reverse Pricer'}
            </span>
          </div>
          <span className="text-[11px] text-theme-muted tabular-nums">
            {isAr ? 'التكلفة الحقيقية الكاملة لكل تسليم:' : 'Full True Cost / Delivered:'}{' '}
            <strong className="text-theme-primary">{fmt(reversePrice.fullCostPerDelivered, 1)} MAD</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'طريقة تحديد الهدف:' : 'Target Mode:'}
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border border-theme bg-theme-elevated">
                <button
                  type="button"
                  onClick={() => setPriceMode('margin_pct')}
                  className={`py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                    priceMode === 'margin_pct'
                      ? 'bg-[#D4AF37] text-[#050505]'
                      : 'text-theme-secondary'
                  }`}
                >
                  {isAr ? 'هامش ربح (%)' : 'Margin (%)'}
                </button>
                <button
                  type="button"
                  onClick={() => setPriceMode('fixed_mad')}
                  className={`py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                    priceMode === 'fixed_mad'
                      ? 'bg-[#D4AF37] text-[#050505]'
                      : 'text-theme-secondary'
                  }`}
                >
                  {isAr ? 'ربح ثابت (د.م)' : 'Fixed (MAD)'}
                </button>
              </div>
            </div>

            {priceMode === 'margin_pct' ? (
              <label className="space-y-1.5">
                <span className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'هامش الربح الصافي المستهدف (%)' : 'Target Net Margin (%)'}
                </span>
                <input
                  type="number"
                  min={5}
                  max={75}
                  value={targetMarginPct}
                  onChange={(e) =>
                    setTargetMarginPct(Math.max(1, Math.min(75, Number(e.target.value) || 0)))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-sm font-extrabold text-theme-primary tabular-nums"
                />
              </label>
            ) : (
              <label className="space-y-1.5">
                <span className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'الربح الصافي المطلوب لكل تسليم (د.م)' : 'Target Net / Delivered (MAD)'}
                </span>
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={targetNetPerDeliveredMad}
                  onChange={(e) =>
                    setTargetNetPerDeliveredMad(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-sm font-extrabold text-theme-primary tabular-nums"
                />
              </label>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#D4AF37]/45 bg-[#D4AF37]/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="tabular-nums">
              <div className="text-[10px] font-bold text-theme-gold">
                {isAr ? 'السعر الذهبي المقترح للبيع' : 'Recommended Safe Price'}
              </div>
              <div className="font-serif-luxury text-2xl font-black text-theme-primary">
                {fmt(reversePrice.suggestedSellingPrice)} MAD
              </div>
              <div className="text-[11px] text-theme-muted">
                {reversePrice.diffFromCurrent <= 0
                  ? isAr
                    ? `سعرك الحالي (${params.sellingPrice} د.م) ممتاز ويحقق الهدف ✓`
                    : `Current price (${params.sellingPrice} MAD) already beats target ✓`
                  : isAr
                    ? `أعلى من سعرك الحالي بـ +${fmt(reversePrice.diffFromCurrent)} د.م`
                    : `+${fmt(reversePrice.diffFromCurrent)} MAD above current price`}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onApplySellingPrice(reversePrice.suggestedSellingPrice);
                setAppliedFlash(true);
                window.setTimeout(() => setAppliedFlash(false), 2000);
              }}
              className="btn-gold px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {appliedFlash ? <Check className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
              <span>{appliedFlash ? (isAr ? 'تم التطبيق ✓' : 'Applied ✓') : isAr ? 'تطبيق السعر' : 'Apply Price'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. STRESS-TEST HEATMAP (CPA × DELIVERY RATE KILL SWITCH) */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-theme flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
              <Flame className="w-4 h-4" />
              <span>
                {isAr
                  ? `مصفوفة اختبار الضغط والـ Kill Switch (صافي ربح ${params.simLeads} طلبية)`
                  : `CPA × Delivery Stress-Test Heatmap (Net Profit per ${params.simLeads} Leads)`}
              </span>
            </div>
            <p className="text-[11px] text-theme-muted">
              {isAr
                ? 'اضغط على أي خلية لتطبيق أرقامها فوراً. الأخضر = توسع (Scale) · الذهبي = حذر · الأحمر = أوقف الحملة فوراً (Kill Switch).'
                : 'Click any cell to load its CPA & Delivery Rate. Green = Scale, Gold = Caution, Red = Kill Switch.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">Scale</span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400">
              {isAr ? 'تعادل/حذر' : 'Caution'}
            </span>
            <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400">Kill Switch</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-center tabular-nums">
            <thead className="bg-theme-elevated border-b border-theme text-theme-muted">
              <tr>
                <th className="p-3 text-start font-extrabold text-theme-gold">
                  {isAr ? 'CPA ↓ / التسليم →' : 'CPA ↓ / Deliv →'}
                </th>
                {deliveryCols.map((d) => (
                  <th key={d} className="p-3 font-extrabold">
                    {d}%
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {cpaRows.map((rowCpa) => (
                <tr key={rowCpa}>
                  <td className="p-3 text-start font-mono font-extrabold text-theme-primary bg-theme-elevated/40 whitespace-nowrap">
                    {rowCpa} MAD
                  </td>
                  {deliveryCols.map((colDeliv) => {
                    const sim = simulateNetForLeads(params, {
                      cpa: rowCpa,
                      deliveryRate: colDeliv,
                    });
                    const isCurrent =
                      Math.abs(rowCpa - params.cpa) < 1 &&
                      Math.abs(colDeliv - params.deliveryRate) <= 4;
                    const cellTone =
                      sim.netProfit < 0
                        ? 'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25'
                        : sim.marginPct >= 18
                          ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                          : 'bg-amber-500/12 text-amber-400 hover:bg-amber-500/22';

                    return (
                      <td key={colDeliv} className="p-1.5">
                        <button
                          type="button"
                          onClick={() => onApplyCpaAndDelivery(rowCpa, colDeliv)}
                          className={`w-full py-2.5 px-2 rounded-xl transition-all cursor-pointer ${cellTone} ${
                            isCurrent ? 'ring-2 ring-[#D4AF37]' : ''
                          }`}
                        >
                          <div className="font-mono font-extrabold text-xs" dir="ltr">
                            {sim.netProfit >= 0 ? '+' : ''}
                            {fmt(sim.netProfit)}
                          </div>
                          <div className="text-[10px] opacity-80 font-bold">
                            {sim.netProfit < 0
                              ? 'KILL'
                              : `${fmt(sim.marginPct, 0)}%`}
                          </div>
                        </button>
                      </td>
                    );
                  })}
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
// VIEW 3: EXTRAIT DE PARFUM BOM COST BUILDER + COUPON IMPACT + UPSELL SIMULATOR
// ============================================================================
interface FormulaAndPromoViewProps {
  lang: Language;
  params: CalculatorSharedParams;
  onApplyUnitCost: (cost: number, size: BottleSize) => void;
}

export function CalculatorFormulaAndPromoView({
  lang,
  params,
  onApplyUnitCost,
}: FormulaAndPromoViewProps) {
  const isAr = lang === 'ar';

  // 1. Extrait de Parfum BOM Formula Builder
  const [oilPricePerLiterMad, setOilPricePerLiterMad] = useState<number>(1100);
  const [concentrationPct, setConcentrationPct] = useState<number>(30);
  const [alcoholPricePerLiterMad, setAlcoholPricePerLiterMad] = useState<number>(65);
  const [bottleCapPrice30, setBottleCapPrice30] = useState<number>(5.5);
  const [labelAndShrinkMad, setLabelAndShrinkMad] = useState<number>(1.5);
  const [appliedBomSize, setAppliedBomSize] = useState<BottleSize | null>(null);

  // 2. Promo / Coupon Impact State
  const [discountPct, setDiscountPct] = useState<number>(10);

  // 3. Upsell Simulator State (Single 30ml -> 4-Pack 200 MAD)
  const [monthlySingleLeads, setMonthlySingleLeads] = useState<number>(300);
  const [upsellRatePct, setUpsellRatePct] = useState<number>(25);

  const bomTable = useMemo(() => {
    const sizes: Array<{ size: BottleSize; ml: number; bottleCost: number }> = [
      { size: '30ml', ml: 30, bottleCost: bottleCapPrice30 },
      { size: '50ml', ml: 50, bottleCost: bottleCapPrice30 + 2.5 },
      { size: '100ml', ml: 100, bottleCost: bottleCapPrice30 + 5.5 },
    ];
    const conc = Math.max(5, Math.min(60, concentrationPct)) / 100;
    return sizes.map((s) => {
      const oilMl = s.ml * conc;
      const alcMl = s.ml * (1 - conc);
      const oilCost = (oilMl / 1000) * Math.max(0, oilPricePerLiterMad);
      const alcCost = (alcMl / 1000) * Math.max(0, alcoholPricePerLiterMad);
      const totalExact = oilCost + alcCost + Math.max(0, s.bottleCost) + Math.max(0, labelAndShrinkMad);
      return {
        ...s,
        oilMl,
        oilCost,
        alcCost,
        totalExact,
        rounded: Math.round(totalExact * 10) / 10,
      };
    });
  }, [oilPricePerLiterMad, concentrationPct, alcoholPricePerLiterMad, bottleCapPrice30, labelAndShrinkMad]);

  const couponImpact = useMemo(() => {
    const discAmount = (params.sellingPrice * Math.max(0, Math.min(50, discountPct))) / 100;
    const discountedPrice = Math.max(0, params.sellingPrice - discAmount);
    const before = simulateNetForLeads(params);
    const after = simulateNetForLeads(params, { sellingPrice: discountedPrice });

    const profitDropPerOrder = before.netPerDelivered - after.netPerDelivered;
    const extraVolumePctNeeded =
      before.netProfit > 0 && after.netProfit > 0
        ? Math.round(((before.netProfit / after.netProfit) - 1) * 100)
        : null;

    return {
      discAmount,
      discountedPrice,
      before,
      after,
      profitDropPerOrder,
      extraVolumePctNeeded,
    };
  }, [params, discountPct]);

  const upsellImpact = useMemo(() => {
    const singleSim = simulateNetForLeads(params, {
      bottles: 1,
      sellingPrice: params.size === '30ml' ? 50 : params.size === '50ml' ? 80 : 120,
      freeShippingForCustomer: false,
      simLeads: monthlySingleLeads,
    });
    const packSim = simulateNetForLeads(params, {
      bottles: 4,
      sellingPrice: params.size === '30ml' ? 200 : params.size === '50ml' ? 280 : 420,
      freeShippingForCustomer: true,
      simLeads: monthlySingleLeads,
    });

    const u = Math.max(0, Math.min(100, upsellRatePct)) / 100;
    const blendedMonthlyProfit = singleSim.netProfit * (1 - u) + packSim.netProfit * u;
    const extraFreeProfit = blendedMonthlyProfit - singleSim.netProfit;
    const upselledCount = Math.round(monthlySingleLeads * (params.confirmationRate / 100) * u);

    return {
      singleMonthlyProfit: singleSim.netProfit,
      blendedMonthlyProfit,
      extraFreeProfit,
      upselledCount,
    };
  }, [params, monthlySingleLeads, upsellRatePct]);

  return (
    <div className="space-y-5">
      {/* 1. EXTRAIT DE PARFUM BOM COST BUILDER */}
      <div className="rounded-2xl border border-theme-strong bg-theme-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
            <Beaker className="w-4 h-4" />
            <span>
              {isAr
                ? 'حاسبة تكلفة التركيب من الصفر (Extrait de Parfum BOM)'
                : 'Extrait de Parfum Manufacturing Cost Builder (BOM)'}
            </span>
          </div>
          <span className="text-[11px] text-theme-muted">
            {isAr
              ? 'احسب التكلفة الدقيقة للزيت والكحول والقنينة وطبّقها بضغطة زر'
              : 'Calculate exact oil + alcohol + bottle + label cost per ml'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-[11px]">
          <label className="space-y-1">
            <span className="font-bold text-theme-muted block">
              {isAr ? 'سعر لتر الزيت (د.م)' : 'Oil / Liter (MAD)'}
            </span>
            <input
              type="number"
              min={100}
              step={50}
              value={oilPricePerLiterMad}
              onChange={(e) => setOilPricePerLiterMad(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-theme-muted block">
              {isAr ? 'التركيز Extrait (%)' : 'Concentration (%)'}
            </span>
            <input
              type="number"
              min={10}
              max={50}
              value={concentrationPct}
              onChange={(e) =>
                setConcentrationPct(Math.max(10, Math.min(50, Number(e.target.value) || 20)))
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-theme-muted block">
              {isAr ? 'سعر لتر الكحول (د.م)' : 'Alcohol / L (MAD)'}
            </span>
            <input
              type="number"
              min={10}
              value={alcoholPricePerLiterMad}
              onChange={(e) =>
                setAlcoholPricePerLiterMad(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-theme-muted block">
              {isAr ? 'قنينة 30ml + بخاخ' : '30ml Bottle+Pump'}
            </span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={bottleCapPrice30}
              onChange={(e) => setBottleCapPrice30(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>
          <label className="space-y-1 col-span-2 sm:col-span-1">
            <span className="font-bold text-theme-muted block">
              {isAr ? 'ملصق وهدر (د.م)' : 'Label & Waste'}
            </span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={labelAndShrinkMad}
              onChange={(e) => setLabelAndShrinkMad(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          {bomTable.map((row) => (
            <div
              key={row.size}
              className="rounded-2xl border border-theme bg-theme-elevated p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-theme-gold">{row.size}</span>
                  <span className="text-[10px] text-theme-muted">
                    {fmt(row.oilMl, 1)}ml {isAr ? 'زيت خام' : 'oil'}
                  </span>
                </div>
                <div className="font-serif-luxury text-2xl font-black text-theme-primary">
                  {fmt(row.rounded, 1)} <span className="text-xs font-sans text-theme-muted">MAD</span>
                </div>
                <div className="text-[10px] text-theme-muted">
                  {isAr
                    ? `زيت: ${fmt(row.oilCost, 1)} · كحول: ${fmt(row.alcCost, 1)} · قنينة: ${fmt(row.bottleCost, 1)} · ملصق: ${fmt(labelAndShrinkMad, 1)}`
                    : `Oil ${fmt(row.oilCost, 1)} + Alc ${fmt(row.alcCost, 1)} + Bottle ${fmt(row.bottleCost, 1)}`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onApplyUnitCost(Math.round(row.rounded), row.size);
                  setAppliedBomSize(row.size);
                  window.setTimeout(() => setAppliedBomSize(null), 2000);
                }}
                className="w-full py-2 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/12 hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-extrabold cursor-pointer transition-colors"
              >
                {appliedBomSize === row.size
                  ? isAr
                    ? 'تم التطبيق في الحاسبة ✓'
                    : 'Applied ✓'
                  : isAr
                    ? `تطبيق (${Math.round(row.rounded)} د.م) في الحاسبة`
                    : `Use ${Math.round(row.rounded)} MAD`}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. COUPON DISCOUNT IMPACT & UPSELL SIMULATOR */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Coupon / Discount Reality Check */}
        <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-400">
              <Percent className="w-4 h-4" />
              <span>{isAr ? 'حاسبة أثر الكوبونات والخصومات على الربح' : 'Coupon & Discount Profit Impact'}</span>
            </div>
            <span className="text-xs font-mono font-black text-amber-400">-{discountPct}%</span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[5, 10, 15, 20].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setDiscountPct(pct)}
                className={`py-1.5 rounded-xl border text-xs font-bold cursor-pointer tabular-nums ${
                  discountPct === pct
                    ? 'border-amber-400 bg-amber-400 text-[#050505]'
                    : 'border-theme bg-theme-elevated text-theme-secondary'
                }`}
              >
                -{pct}%
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="rounded-xl border border-theme bg-theme-elevated p-3">
              <div className="text-[10px] text-theme-muted">{isAr ? 'السعر بعد الخصم' : 'Discounted Price'}</div>
              <div className="font-mono text-lg font-extrabold text-theme-primary">
                {fmt(couponImpact.discountedPrice)} MAD
              </div>
              <div className="text-[10px] text-rose-400">
                -{fmt(couponImpact.discAmount)} MAD / {isAr ? 'طلب' : 'order'}
              </div>
            </div>
            <div className="rounded-xl border border-theme bg-theme-elevated p-3">
              <div className="text-[10px] text-theme-muted">
                {isAr ? `الربح بعد الخصم (${params.simLeads} طلب)` : `Net After Promo`}
              </div>
              <div
                className={`font-mono text-lg font-extrabold ${
                  couponImpact.after.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {couponImpact.after.netProfit >= 0 ? '+' : ''}
                {fmt(couponImpact.after.netProfit)} MAD
              </div>
              <div className="text-[10px] text-theme-muted">
                {isAr ? 'قبل الخصم:' : 'Before:'} {fmt(couponImpact.before.netProfit)} MAD
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 text-xs leading-relaxed flex items-start gap-2 ${
              couponImpact.extraVolumePctNeeded === null
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                : 'border-amber-500/35 bg-amber-500/8 text-theme-secondary'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              {couponImpact.extraVolumePctNeeded === null
                ? isAr
                  ? `تحذير محاسبي: خصم ${discountPct}% يمحو هامش الربح بالكامل ويحوّل الحملة إلى خسارة!`
                  : `Warning: A ${discountPct}% discount wipes out your entire profit margin!`
                : isAr
                  ? `خصم ${discountPct}% فقط يعني أنك تحتاج لزيادة مبيعاتك بنسبة +${couponImpact.extraVolumePctNeeded}% لمجرد تعويض نفس الربح السابق! استبدل الخصم بـ «شحن مجاني للباقة» كلما أمكن.`
                  : `A ${discountPct}% discount requires +${couponImpact.extraVolumePctNeeded}% more sales volume just to keep the exact same profit!`}
            </span>
          </div>
        </div>

        {/* Upsell Simulator (1 Bottle -> 4-Pack) */}
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/6 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-400">
              <TrendingUp className="w-4 h-4" />
              <span>
                {isAr
                  ? 'محاكي الـ Upsell (تحويل العطر الواحد إلى باقة 4 عطور)'
                  : 'Phone Upsell Simulator (1 Bottle → 4-Pack)'}
              </span>
            </div>
            <span className="text-xs font-mono font-black text-emerald-400">{upsellRatePct}%</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[11px]">
            <label className="space-y-1">
              <span className="text-theme-muted font-bold block">
                {isAr ? 'طلبيات العطر الواحد شهرياً' : 'Monthly 1-Bottle Leads'}
              </span>
              <input
                type="number"
                min={30}
                step={50}
                value={monthlySingleLeads}
                onChange={(e) => setMonthlySingleLeads(Math.max(10, Number(e.target.value) || 100))}
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-theme-muted font-bold block">
                {isAr ? 'نسبة نجاح الترقية بالهاتف (%)' : 'Upsell Success Rate (%)'}
              </span>
              <input
                type="range"
                min={0}
                max={80}
                step={5}
                value={upsellRatePct}
                onChange={(e) => setUpsellRatePct(Number(e.target.value))}
                className="w-full accent-emerald-400 mt-2"
              />
            </label>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-theme-card p-4 space-y-1 tabular-nums">
            <div className="text-[11px] font-bold text-emerald-400">
              {isAr
                ? 'الربح الإضافي الصافي شهرياً (بصفر درهم إعلانات إضافية!)'
                : 'Extra Pure Monthly Profit (0 MAD Extra Ad Spend!)'}
            </div>
            <div className="font-serif-luxury text-2xl font-black text-emerald-400">
              {upsellImpact.extraFreeProfit >= 0 ? '+' : ''}
              {fmt(upsellImpact.extraFreeProfit)} MAD
            </div>
            <div className="text-[11px] text-theme-muted flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {isAr
                  ? `ترقية ${upsellImpact.upselledCount} زبون فقط شهرياً ترفع ربحك من ${fmt(upsellImpact.singleMonthlyProfit)} إلى ${fmt(upsellImpact.blendedMonthlyProfit)} MAD.`
                  : `Upselling ${upsellImpact.upselledCount} orders/mo lifts profit from ${fmt(upsellImpact.singleMonthlyProfit)} to ${fmt(upsellImpact.blendedMonthlyProfit)} MAD.`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
