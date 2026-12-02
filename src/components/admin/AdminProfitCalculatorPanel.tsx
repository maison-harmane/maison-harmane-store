import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Beaker,
  Calculator,
  CheckCircle2,
  Flame,
  Lightbulb,
  MapPin,
  RefreshCw,
  Scale,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { STORE_CONFIG } from '../../data/products';
import type { BottleSize, Language, OrderRecord } from '../../types/store';
import {
  CalculatorFormulaAndPromoView,
  CalculatorGoalAndCashCycleView,
  CalculatorStressTestAndPricerView,
  type CalculatorSharedParams,
} from './AdminProfitCalculatorGoldenTools';

interface AdminProfitCalculatorPanelProps {
  lang: Language;
  orders?: OrderRecord[];
}

type BottleCountScenario = 1 | 2 | 3 | 4;
type ShippingZone = 'casablanca' | 'other' | 'mixed';
type CalculatorViewTab = 'core' | 'goals' | 'heatmap' | 'formula';

interface SizeDefaults {
  unitPrice: number;
  unitCost: number;
  pack4Price: number;
}

const SIZE_DEFAULTS: Record<BottleSize, SizeDefaults> = {
  '30ml': {
    unitPrice: STORE_CONFIG.prices['30ml'], // 50 MAD
    unitCost: 20,
    pack4Price: STORE_CONFIG.pack4Prices['30ml'].price, // 200 MAD
  },
  '50ml': {
    unitPrice: STORE_CONFIG.prices['50ml'], // 80 MAD
    unitCost: 30,
    pack4Price: STORE_CONFIG.pack4Prices['50ml'].price, // 280 MAD
  },
  '100ml': {
    unitPrice: STORE_CONFIG.prices['100ml'], // 120 MAD
    unitCost: 45,
    pack4Price: STORE_CONFIG.pack4Prices['100ml'].price, // 420 MAD
  },
};

const SHIPPING_ZONE_COST: Record<'casablanca' | 'other', number> = {
  casablanca: 15,
  other: 40,
};

interface ScenarioComputation {
  bottles: BottleCountScenario;
  sellingPrice: number;
  freeShippingForCustomer: boolean;
  customerPaidShipping: number;
  collectedPerDelivered: number;
  cogsPerDelivered: number;
  directDeliveredCost: number;
  deliveredUnitProfitBeforeCpa: number;
  deliveredUnitProfitAfterCpa: number;
  deliveredMarginPct: number;
  // Funnel over N incoming leads
  simLeads: number;
  confirmedCount: number;
  deliveredCount: number;
  returnedCount: number;
  totalRevenue: number;
  totalAdSpend: number;
  totalCogs: number;
  totalPackaging: number;
  totalConfirmation: number;
  totalCourierDelivery: number;
  totalRetourFees: number;
  totalCosts: number;
  netProfitTotal: number;
  netProfitPerLead: number;
  netProfitPerDeliveredReal: number;
  realMarginPct: number;
  roas: number;
  // Break-even metrics
  maxCpa: number;
  minDeliveryRatePct: number | null; // null if impossible (negative unit contribution)
  minDeliveryImpossible: boolean;
}

function getDefaultSellingPrice(
  size: BottleSize,
  bottles: BottleCountScenario
): number {
  const cfg = SIZE_DEFAULTS[size];
  if (bottles === 4) return cfg.pack4Price;
  return cfg.unitPrice * bottles;
}

function computeScenario(params: {
  bottles: BottleCountScenario;
  sellingPrice: number;
  freeShippingForCustomer: boolean;
  customerShippingCharge: number;
  unitCost: number;
  packagingCost: number;
  confirmationCost: number;
  shippingCost: number;
  retourFee: number;
  cpa: number;
  confirmationRatePct: number;
  deliveryRatePct: number;
  simLeads: number;
}): ScenarioComputation {
  const {
    bottles,
    sellingPrice,
    freeShippingForCustomer,
    customerShippingCharge,
    unitCost,
    packagingCost,
    confirmationCost,
    shippingCost,
    retourFee,
    cpa,
    confirmationRatePct,
    deliveryRatePct,
    simLeads,
  } = params;

  const c = Math.max(0.01, Math.min(1, confirmationRatePct / 100));
  const d = Math.max(0.01, Math.min(1, deliveryRatePct / 100));

  const customerPaidShipping = freeShippingForCustomer ? 0 : customerShippingCharge;
  const collectedPerDelivered = sellingPrice + customerPaidShipping;
  const cogsPerDelivered = unitCost * bottles;

  // Direct costs on a single delivered order
  const directDeliveredCost =
    cogsPerDelivered + packagingCost + confirmationCost + shippingCost;
  const deliveredUnitProfitBeforeCpa = collectedPerDelivered - directDeliveredCost;
  const deliveredUnitProfitAfterCpa = deliveredUnitProfitBeforeCpa - cpa;
  const deliveredMarginPct =
    collectedPerDelivered > 0
      ? (deliveredUnitProfitAfterCpa / collectedPerDelivered) * 100
      : 0;

  // Full COD funnel over `simLeads` incoming orders
  const confirmedCount = simLeads * c;
  const deliveredCount = confirmedCount * d;
  const returnedCount = confirmedCount * (1 - d);

  const totalRevenue = deliveredCount * collectedPerDelivered;
  const totalAdSpend = simLeads * cpa;
  const totalCogs = deliveredCount * cogsPerDelivered;
  const totalPackaging = confirmedCount * packagingCost;
  const totalConfirmation = confirmedCount * confirmationCost;
  const totalCourierDelivery = deliveredCount * shippingCost;
  const totalRetourFees = returnedCount * retourFee;

  const totalCosts =
    totalAdSpend +
    totalCogs +
    totalPackaging +
    totalConfirmation +
    totalCourierDelivery +
    totalRetourFees;

  const netProfitTotal = totalRevenue - totalCosts;
  const netProfitPerLead = simLeads > 0 ? netProfitTotal / simLeads : 0;
  const netProfitPerDeliveredReal =
    deliveredCount > 0 ? netProfitTotal / deliveredCount : 0;
  const realMarginPct =
    totalRevenue > 0 ? (netProfitTotal / totalRevenue) * 100 : 0;
  const roas = totalAdSpend > 0 ? totalRevenue / totalAdSpend : 0;

  // Break-even Max CPA per incoming lead:
  // maxCpa = c*d*(collected - cogs - shipping) - c*(confirm + pack) - c*(1-d)*retourFee
  const maxCpa =
    c * d * (collectedPerDelivered - cogsPerDelivered - shippingCost) -
    c * (confirmationCost + packagingCost) -
    c * (1 - d) * retourFee;

  // Break-even Min Delivery Rate (%):
  // d_min = (cpa + c*(confirm + pack + retourFee)) / (c*(collected - cogs - shipping + retourFee))
  const deliveryUnitContribution =
    collectedPerDelivered - cogsPerDelivered - shippingCost + retourFee;
  let minDeliveryRatePct: number | null = null;
  let minDeliveryImpossible = false;

  if (deliveryUnitContribution <= 0) {
    minDeliveryRatePct = null;
    minDeliveryImpossible = true;
  } else {
    const rawMinD =
      (cpa + c * (confirmationCost + packagingCost + retourFee)) /
      (c * deliveryUnitContribution);
    minDeliveryRatePct = Math.max(0, rawMinD * 100);
    minDeliveryImpossible = rawMinD > 1;
  }

  return {
    bottles,
    sellingPrice,
    freeShippingForCustomer,
    customerPaidShipping,
    collectedPerDelivered,
    cogsPerDelivered,
    directDeliveredCost,
    deliveredUnitProfitBeforeCpa,
    deliveredUnitProfitAfterCpa,
    deliveredMarginPct,
    simLeads,
    confirmedCount,
    deliveredCount,
    returnedCount,
    totalRevenue,
    totalAdSpend,
    totalCogs,
    totalPackaging,
    totalConfirmation,
    totalCourierDelivery,
    totalRetourFees,
    totalCosts,
    netProfitTotal,
    netProfitPerLead,
    netProfitPerDeliveredReal,
    realMarginPct,
    roas,
    maxCpa,
    minDeliveryRatePct,
    minDeliveryImpossible,
  };
}

function fmtMad(value: number, decimals = 0): string {
  const fixed = Number.isFinite(value) ? value : 0;
  return fixed.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function AdminProfitCalculatorPanel({
  lang,
  orders = [],
}: AdminProfitCalculatorPanelProps) {
  const isAr = lang === 'ar';

  // Active CFO Tool Tab
  const [calcTab, setCalcTab] = useState<CalculatorViewTab>('core');

  // Editable Pricing & Scenario State
  const [size, setSize] = useState<BottleSize>('30ml');
  const [scenario, setScenario] = useState<BottleCountScenario>(4);
  const [sellingPrice, setSellingPrice] = useState<number>(200);
  const [unitCost, setUnitCost] = useState<number>(20);
  const [packagingCost, setPackagingCost] = useState<number>(5);
  const [confirmationCost, setConfirmationCost] = useState<number>(10);
  const [shippingZone, setShippingZone] = useState<ShippingZone>('other');
  const [casaMixPct, setCasaMixPct] = useState<number>(35);
  const [shippingCost, setShippingCost] = useState<number>(40);
  const [freeShippingForCustomer, setFreeShippingForCustomer] =
    useState<boolean>(true);
  const [customerShippingCharge, setCustomerShippingCharge] =
    useState<number>(40);
  const [retourFee, setRetourFee] = useState<number>(10);

  // Ads & COD Funnel State
  const [cpa, setCpa] = useState<number>(25);
  const [confirmationRate, setConfirmationRate] = useState<number>(65);
  const [deliveryRate, setDeliveryRate] = useState<number>(70);
  const [simLeads, setSimLeads] = useState<number>(100);
  const [syncedNotice, setSyncedNotice] = useState<string | null>(null);

  const flashNotice = (msg: string) => {
    setSyncedNotice(msg);
    window.setTimeout(() => setSyncedNotice(null), 4000);
  };

  // Live store rates + real Casablanca geographic share available to import in 1 click
  const liveStoreStats = useMemo(() => {
    if (orders.length < 3) return null;
    const confirmed = orders.filter(
      (o) =>
        o.status === 'تم التأكيد' ||
        o.status === 'قيد التغليف' ||
        o.status === 'قيد التوصيل' ||
        o.status === 'تم التسليم' ||
        o.status === 'روتور'
    );
    const delivered = orders.filter((o) => o.status === 'تم التسليم');
    const finalShipped = orders.filter(
      (o) => o.status === 'تم التسليم' || o.status === 'روتور'
    );
    const casaOrders = orders.filter((o) => {
      const c = (o.customer.city || '').toLowerCase();
      return c.includes('الدار البيضاء') || c.includes('دار البيضاء') || c.includes('casa') || c.includes('كازا');
    });
    const liveConfirmPct = Math.round((confirmed.length / orders.length) * 100);
    const liveDeliveryPct =
      finalShipped.length > 0
        ? Math.round((delivered.length / finalShipped.length) * 100)
        : 70;
    const liveCasaPct = Math.round((casaOrders.length / orders.length) * 100);
    return {
      totalOrders: orders.length,
      confirmPct: Math.max(10, Math.min(100, liveConfirmPct)),
      deliveryPct: Math.max(10, Math.min(100, liveDeliveryPct)),
      casaPct: Math.max(0, Math.min(100, liveCasaPct)),
    };
  }, [orders]);

  // Handlers that keep defaults smart & synchronized
  const handleSelectSize = (nextSize: BottleSize) => {
    setSize(nextSize);
    const nextPrice = getDefaultSellingPrice(nextSize, scenario);
    setSellingPrice(nextPrice);
    setUnitCost(SIZE_DEFAULTS[nextSize].unitCost);
    setFreeShippingForCustomer(
      scenario === 4 || nextPrice >= STORE_CONFIG.freeShippingThreshold
    );
  };

  const handleSelectScenario = (nextBottles: BottleCountScenario) => {
    setScenario(nextBottles);
    const nextPrice = getDefaultSellingPrice(size, nextBottles);
    setSellingPrice(nextPrice);
    setFreeShippingForCustomer(
      nextBottles === 4 || nextPrice >= STORE_CONFIG.freeShippingThreshold
    );
  };

  const handleSellingPriceChange = (raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    setSellingPrice(val);
    setFreeShippingForCustomer(
      scenario === 4 || val >= STORE_CONFIG.freeShippingThreshold
    );
  };

  const applyMixedShipping = (pct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    setCasaMixPct(clamped);
    const weightedCourier =
      Math.round(((clamped / 100) * 15 + ((100 - clamped) / 100) * 40) * 10) / 10;
    const weightedCustomer =
      Math.round(((clamped / 100) * 20 + ((100 - clamped) / 100) * 40) * 10) / 10;
    setShippingCost(weightedCourier);
    setCustomerShippingCharge(weightedCustomer);
  };

  const handleSelectShippingZone = (zone: ShippingZone) => {
    setShippingZone(zone);
    if (zone === 'mixed') {
      applyMixedShipping(casaMixPct);
    } else {
      const fee = SHIPPING_ZONE_COST[zone];
      setShippingCost(fee);
      setCustomerShippingCharge(zone === 'casablanca' ? 20 : 40);
    }
  };

  const handleResetDefaults = () => {
    setSize('30ml');
    setScenario(4);
    setSellingPrice(200);
    setUnitCost(20);
    setPackagingCost(5);
    setConfirmationCost(10);
    setShippingZone('other');
    setCasaMixPct(35);
    setShippingCost(40);
    setFreeShippingForCustomer(true);
    setCustomerShippingCharge(40);
    setRetourFee(10);
    setCpa(25);
    setConfirmationRate(65);
    setDeliveryRate(70);
    setSimLeads(100);
    setSyncedNotice(null);
  };

  const handleImportLiveRates = () => {
    if (!liveStoreStats) return;
    setConfirmationRate(liveStoreStats.confirmPct);
    setDeliveryRate(liveStoreStats.deliveryPct);
    setShippingZone('mixed');
    applyMixedShipping(liveStoreStats.casaPct);
    flashNotice(
      isAr
        ? `تم سحب نسب متجرك الفعلية (${liveStoreStats.confirmPct}% تأكيد · ${liveStoreStats.deliveryPct}% تسليم · ${liveStoreStats.casaPct}% الدار البيضاء من ${liveStoreStats.totalOrders} طلب).`
        : `Imported live rates (${liveStoreStats.confirmPct}% conf · ${liveStoreStats.deliveryPct}% deliv · ${liveStoreStats.casaPct}% Casa).`
    );
  };

  // Current scenario computation
  const current = useMemo(
    () =>
      computeScenario({
        bottles: scenario,
        sellingPrice,
        freeShippingForCustomer,
        customerShippingCharge,
        unitCost,
        packagingCost,
        confirmationCost,
        shippingCost,
        retourFee,
        cpa,
        confirmationRatePct: confirmationRate,
        deliveryRatePct: deliveryRate,
        simLeads,
      }),
    [
      scenario,
      sellingPrice,
      freeShippingForCustomer,
      customerShippingCharge,
      unitCost,
      packagingCost,
      confirmationCost,
      shippingCost,
      retourFee,
      cpa,
      confirmationRate,
      deliveryRate,
      simLeads,
    ]
  );

  // Side-by-side comparison across 1, 2, 3, and 4 bottles (Pack)
  const comparisonRows = useMemo(() => {
    const counts: BottleCountScenario[] = [1, 2, 3, 4];
    return counts.map((count) => {
      const price =
        count === scenario ? sellingPrice : getDefaultSellingPrice(size, count);
      const isFreeShip =
        count === scenario
          ? freeShippingForCustomer
          : count === 4 || price >= STORE_CONFIG.freeShippingThreshold;
      return computeScenario({
        bottles: count,
        sellingPrice: price,
        freeShippingForCustomer: isFreeShip,
        customerShippingCharge,
        unitCost,
        packagingCost,
        confirmationCost,
        shippingCost,
        retourFee,
        cpa,
        confirmationRatePct: confirmationRate,
        deliveryRatePct: deliveryRate,
        simLeads,
      });
    });
  }, [
    size,
    scenario,
    sellingPrice,
    freeShippingForCustomer,
    customerShippingCharge,
    unitCost,
    packagingCost,
    confirmationCost,
    shippingCost,
    retourFee,
    cpa,
    confirmationRate,
    deliveryRate,
    simLeads,
  ]);

  const pack4Comp = comparisonRows[3];
  const bestScenarioRow = useMemo(() => {
    return comparisonRows.reduce((best, row) =>
      row.netProfitTotal > best.netProfitTotal ? row : best
    );
  }, [comparisonRows]);

  // What-if deltas for Smart Diagnostics Panel
  const diagnostics = useMemo(() => {
    const isLoss = current.netProfitTotal < -1;
    const isBreakEven = !isLoss && current.realMarginPct < 10;
    const status: 'loss' | 'breakeven' | 'healthy' = isLoss
      ? 'loss'
      : isBreakEven
        ? 'breakeven'
        : 'healthy';

    const tips: Array<{
      id: string;
      severity: 'critical' | 'warning' | 'opportunity';
      title: string;
      body: string;
      actionLabel?: string;
      onAction?: () => void;
    }> = [];

    // 1. CPA vs Max CPA check
    const cpaDiff = current.maxCpa - cpa;
    if (cpaDiff < 0) {
      tips.push({
        id: 'cpa-over',
        severity: 'critical',
        title: isAr
          ? `تكلفة الإعلان (CPA) تتجاوز الحد المسموح بـ ${fmtMad(Math.abs(cpaDiff), 1)} درهم`
          : `CPA exceeds Break-Even Max CPA by ${fmtMad(Math.abs(cpaDiff), 1)} MAD`,
        body: isAr
          ? `أقصى تكلفة إعلان مسموحة لهذا السيناريو هي ${fmtMad(Math.max(0, current.maxCpa), 1)} درهم فقط. خفّض CPA عبر تحسين الكرياتيف أو ارفع قيمة السلة إلى الباقة الرباعية.`
          : `Max break-even CPA here is ${fmtMad(Math.max(0, current.maxCpa), 1)} MAD. Lower CPA or shift customers to the 4-Pack.`,
      });
    } else if (cpaDiff < 8) {
      tips.push({
        id: 'cpa-tight',
        severity: 'warning',
        title: isAr
          ? `هامش أمان الإعلانات ضيق (${fmtMad(cpaDiff, 1)} درهم فقط تحت الحد الأقصى)`
          : `Thin CPA safety buffer (${fmtMad(cpaDiff, 1)} MAD below max)`,
        body: isAr
          ? `أي ارتفاع بسيط في سعر الإعلان على Meta أو TikTok سيحول الحملة إلى خسارة. استهدف CPA أقل من ${fmtMad(Math.max(0, current.maxCpa * 0.75), 0)} درهم لربحية مريحة.`
          : `Any slight increase in ad costs will flip this campaign negative. Target under ${fmtMad(Math.max(0, current.maxCpa * 0.75), 0)} MAD.`,
      });
    }

    // 2. Delivery Rate vs Min Delivery check
    if (
      current.minDeliveryImpossible ||
      (current.minDeliveryRatePct !== null &&
        deliveryRate < current.minDeliveryRatePct)
    ) {
      tips.push({
        id: 'delivery-low',
        severity: 'critical',
        title: isAr
          ? 'نسبة التسليم الحالية أقل من نقطة التعادل'
          : 'Delivery rate is below break-even threshold',
        body: current.minDeliveryImpossible
          ? isAr
            ? 'حتى مع نسبة تسليم 100% لا يغطي هذا السيناريو تكاليفه! الحل الفوري هو رفع متوسط السلة إلى باقة 4 عطور (200 درهم) أو خفض CPA.'
            : 'Even 100% delivery cannot cover costs at this price & CPA. Push the 4-Pack (200 MAD) or reduce CPA.'
          : isAr
            ? `تحتاج على الأقل ${fmtMad(current.minDeliveryRatePct || 0, 1)}% تسليم لتجنب الخسارة (حالتك الحالية ${deliveryRate}%). فعّل رسالة واتساب قبل خروج الموزّع وتصفية أرقام الروتور.`
            : `You need at least ${fmtMad(current.minDeliveryRatePct || 0, 1)}% delivery to break even (currently ${deliveryRate}%).`,
      });
    }

    // 3. Push 4-Pack Opportunity (if not already on 4-Pack)
    if (scenario !== 4 && pack4Comp.netProfitTotal > current.netProfitTotal) {
      const gainPerSim = pack4Comp.netProfitTotal - current.netProfitTotal;
      tips.push({
        id: 'pack4-upsell',
        severity: 'opportunity',
        title: isAr
          ? `التركيز على باقة 4 عطور يرفع ربحك بـ +${fmtMad(gainPerSim)} درهم لكل ${simLeads} طلبية`
          : `Shifting to the 4-Pack adds +${fmtMad(gainPerSim)} MAD per ${simLeads} leads`,
        body: isAr
          ? `نفس تكلفة الإعلان (${cpa} د.م) والتأكيد (${confirmationCost} د.م) والتغليف (${packagingCost} د.م) تتحقق عليها مبيعات ${pack4Comp.sellingPrice} درهم بدلاً من ${sellingPrice} درهم — مع حد أقصى للإعلان يصل إلى ${fmtMad(Math.max(0, pack4Comp.maxCpa), 1)} درهم!`
          : `Same CPA (${cpa} MAD), confirmation, and packaging generate ${pack4Comp.sellingPrice} MAD revenue with Max CPA up to ${fmtMad(Math.max(0, pack4Comp.maxCpa), 1)} MAD.`,
        actionLabel: isAr ? 'جرّب سيناريو الباقة (4 عطور)' : 'Preview 4-Pack',
        onAction: () => handleSelectScenario(4),
      });
    }

    // 4. Confirmation Rate Lift Simulation (+10%)
    if (confirmationRate <= 85) {
      const boostedConfirm = Math.min(100, confirmationRate + 10);
      const simConfirm = computeScenario({
        bottles: scenario,
        sellingPrice,
        freeShippingForCustomer,
        customerShippingCharge,
        unitCost,
        packagingCost,
        confirmationCost,
        shippingCost,
        retourFee,
        cpa,
        confirmationRatePct: boostedConfirm,
        deliveryRatePct: deliveryRate,
        simLeads,
      });
      const lift = simConfirm.netProfitTotal - current.netProfitTotal;
      if (lift > 50) {
        tips.push({
          id: 'confirm-lift',
          severity: 'opportunity',
          title: isAr
            ? `رفع التأكيد إلى ${boostedConfirm}% يضيف +${fmtMad(lift)} درهم صافي لكل ${simLeads} طلبية`
            : `Raising confirmation to ${boostedConfirm}% adds +${fmtMad(lift)} MAD per ${simLeads} leads`,
          body: isAr
            ? 'الاتصال بالزبون خلال أول 15 دقيقة من وصول الطلب وتفعيل رسائل متابعة "لا يجيب" عبر واتساب يرفعان نسبة التأكيد بدون أي درهم إضافي في الإعلانات.'
            : 'Calling within 15 minutes and sending WhatsApp follow-ups lifts confirmation with zero extra ad spend.',
        });
      }
    }

    // 5. Delivery Rate Lift Simulation (+10%)
    if (deliveryRate <= 85) {
      const boostedDeliv = Math.min(100, deliveryRate + 10);
      const simDeliv = computeScenario({
        bottles: scenario,
        sellingPrice,
        freeShippingForCustomer,
        customerShippingCharge,
        unitCost,
        packagingCost,
        confirmationCost,
        shippingCost,
        retourFee,
        cpa,
        confirmationRatePct: confirmationRate,
        deliveryRatePct: boostedDeliv,
        simLeads,
      });
      const lift = simDeliv.netProfitTotal - current.netProfitTotal;
      if (lift > 50) {
        tips.push({
          id: 'delivery-lift',
          severity: 'opportunity',
          title: isAr
            ? `تحسين التسليم إلى ${boostedDeliv}% يحقق +${fmtMad(lift)} درهم إضافية`
            : `Improving delivery to ${boostedDeliv}% adds +${fmtMad(lift)} MAD`,
          body: isAr
            ? 'راجع سجل الروتور داخل بطاقة الطلب، وتأكد من الحي والوقت المناسب للتسليم قبل الشحن خاصة لباقي المدن (40 درهم توصيل).'
            : 'Use the COD Retour Risk badge and confirm exact district & delivery slot before shipping.',
        });
      }
    }

    // 6. Casablanca vs Other Cities tip
    if (shippingZone === 'other' && shippingCost >= 35) {
      const casaSim = computeScenario({
        bottles: scenario,
        sellingPrice,
        freeShippingForCustomer,
        customerShippingCharge: 20,
        unitCost,
        packagingCost,
        confirmationCost,
        shippingCost: 15,
        retourFee,
        cpa,
        confirmationRatePct: confirmationRate,
        deliveryRatePct: deliveryRate,
        simLeads,
      });
      const casaExtra = casaSim.netProfitTotal - current.netProfitTotal;
      if (casaExtra > 100 && freeShippingForCustomer) {
        tips.push({
          id: 'casa-geo',
          severity: 'opportunity',
          title: isAr
            ? `حملات الدار البيضاء (توصيل 15 د.م) تضيف +${fmtMad(casaExtra)} درهم ربح لكل ${simLeads} طلبية`
            : `Casablanca campaigns (15 MAD ship) add +${fmtMad(casaExtra)} MAD per ${simLeads} leads`,
          body: isAr
            ? 'لأن التوصيل في الدار البيضاء يكلف 15 درهماً فقط مقابل 40 درهماً لباقي المدن، خصّص حملة إعلانية منفصلة لمحور الدار البيضاء لرفع صافي الربح وتسريع استلام الكاش.'
            : 'Casablanca shipping is 15 MAD vs 40 MAD nationwide—run a dedicated Casablanca ad set to maximize margin.',
        });
      }
    }

    return { status, tips };
  }, [
    current,
    pack4Comp,
    cpa,
    deliveryRate,
    confirmationRate,
    scenario,
    sellingPrice,
    freeShippingForCustomer,
    customerShippingCharge,
    unitCost,
    packagingCost,
    confirmationCost,
    shippingCost,
    shippingZone,
    retourFee,
    simLeads,
    isAr,
  ]);

  // Visual progress ratio for CPA safety meter
  const cpaUsagePct =
    current.maxCpa > 0
      ? Math.min(100, Math.max(0, Math.round((cpa / current.maxCpa) * 100)))
      : 100;

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="rounded-2xl border border-theme bg-theme-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5 text-theme-gold" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-base sm:text-lg font-extrabold text-theme-primary">
              {isAr
                ? 'حاسبة الأرباح والتسعير ونقطة التعادل (COD)'
                : 'COD Profit, Pricing & Break-Even Calculator'}
            </h2>
            <p className="text-xs text-theme-muted leading-relaxed">
              {isAr
                ? 'محاكاة دقيقة لاقتصاديات متجر ميزون حرمن (30ml · 50ml · 100ml وباقة 4 عطور بـ 200 درهم) مع احتساب التأكيد، التسليم، التوصيل، الإعلانات ونقطة التعادل.'
                : 'Simulate Maison Harmane unit economics across 1–4 bottles, 30/50/100ml sizes, shipping zones, CPA, confirmation, delivery, and break-even thresholds.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {liveStoreStats && (
            <button
              type="button"
              onClick={handleImportLiveRates}
              className="px-3.5 py-2 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/12 hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isAr
                  ? `استيراد نسب المتجر (${liveStoreStats.confirmPct}% / ${liveStoreStats.deliveryPct}%)`
                  : `Use Live Rates (${liveStoreStats.confirmPct}%/${liveStoreStats.deliveryPct}%)`}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2 rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة الافتراضي' : 'Reset Defaults'}</span>
          </button>
        </div>
      </div>

      {syncedNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{syncedNotice}</span>
        </div>
      )}

      {/* Golden CFO Tools Navigation Strip */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border border-theme bg-theme-card">
        {(
          [
            {
              id: 'core',
              ar: 'الحاسبة الأساسية ونقطة التعادل',
              en: 'Core Calculator & Break-Even',
              icon: Calculator,
            },
            {
              id: 'goals',
              ar: 'هدف الربح الشهري ورأس المال',
              en: 'Goal Planner & Cash Cycle',
              icon: Target,
            },
            {
              id: 'heatmap',
              ar: 'مصفوفة الضغط والسعر الذهبي',
              en: 'Stress-Test & Safe Pricer',
              icon: Flame,
            },
            {
              id: 'formula',
              ar: 'تكلفة التركيب والـ Upsell والكوبونات',
              en: 'Extrait BOM, Promo & Upsell',
              icon: Beaker,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = calcTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCalcTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#D4AF37] text-[#050505]'
                  : 'text-theme-secondary hover:text-theme-gold'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? tab.ar : tab.en}</span>
            </button>
          );
        })}
      </div>

      {/* GOLDEN CFO SUB-VIEWS */}
      {(() => {
        const sharedParams: CalculatorSharedParams = {
          size,
          bottles: scenario,
          sellingPrice,
          unitCost,
          packagingCost,
          confirmationCost,
          shippingCost,
          freeShippingForCustomer,
          customerShippingCharge,
          retourFee,
          cpa,
          confirmationRate,
          deliveryRate,
          simLeads,
          netProfitPerLead: current.netProfitPerLead,
          netProfitPerDeliveredReal: current.netProfitPerDeliveredReal,
          collectedPerDelivered: current.collectedPerDelivered,
          cogsPerDelivered: current.cogsPerDelivered,
          deliveredUnitProfitBeforeCpa: current.deliveredUnitProfitBeforeCpa,
        };
        if (calcTab === 'goals') {
          return <CalculatorGoalAndCashCycleView lang={lang} params={sharedParams} />;
        }
        if (calcTab === 'heatmap') {
          return (
            <CalculatorStressTestAndPricerView
              lang={lang}
              params={sharedParams}
              onApplySellingPrice={(price) => {
                handleSellingPriceChange(String(price));
                setCalcTab('core');
                flashNotice(
                  isAr
                    ? `تم تطبيق السعر الذهبي (${price} درهم) في الحاسبة ✓`
                    : `Applied safe selling price (${price} MAD) ✓`
                );
              }}
              onApplyCpaAndDelivery={(nextCpa, nextDeliv) => {
                setCpa(nextCpa);
                setDeliveryRate(nextDeliv);
                setCalcTab('core');
                flashNotice(
                  isAr
                    ? `تم تطبيق سيناريو اختبار الضغط (CPA: ${nextCpa} د.م · التسليم: ${nextDeliv}%) ✓`
                    : `Loaded stress-test cell (CPA ${nextCpa} MAD · Delivery ${nextDeliv}%) ✓`
                );
              }}
            />
          );
        }
        if (calcTab === 'formula') {
          return (
            <CalculatorFormulaAndPromoView
              lang={lang}
              params={sharedParams}
              onApplyUnitCost={(cost, targetSize) => {
                setSize(targetSize);
                setUnitCost(cost);
                const nextPrice = getDefaultSellingPrice(targetSize, scenario);
                setSellingPrice(nextPrice);
                setCalcTab('core');
                flashNotice(
                  isAr
                    ? `تم تطبيق تكلفة التركيب (${cost} درهم لسعة ${targetSize}) في الحاسبة ✓`
                    : `Applied BOM unit cost (${cost} MAD for ${targetSize}) ✓`
                );
              }}
            />
          );
        }
        return null;
      })()}

      {/* Main 2-Column Workspace: Controls (5 cols) + Results & Diagnostics (7 cols) */}
      {calcTab === 'core' && (
      <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* INPUTS PANEL */}
        <div className="lg:col-span-5 rounded-2xl border border-theme bg-theme-card p-5 space-y-5">
          {/* Section 1: Size & Scenario */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-theme-gold">
                {isAr ? '1. السعة وسيناريو البيع' : '1. Bottle Size & Scenario'}
              </h3>
              <span className="text-[11px] text-theme-muted tabular-nums">
                {size} · {scenario === 4 ? (isAr ? 'باقة 4 عطور' : '4-Pack') : `${scenario}×`}
              </span>
            </div>

            {/* Bottle Size Selector */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border border-theme bg-theme-elevated">
              {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                const active = size === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => handleSelectSize(sz)}
                    className={`py-2 px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      active
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'text-theme-secondary hover:text-theme-primary'
                    }`}
                  >
                    {sz} · {SIZE_DEFAULTS[sz].unitPrice} {isAr ? 'د.م' : 'MAD'}
                  </button>
                );
              })}
            </div>

            {/* Quantity Scenario Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
              {(
                [
                  { count: 1 as const, ar: 'عطر واحد (1)', en: '1 Bottle' },
                  { count: 2 as const, ar: 'عطران (2)', en: '2 Bottles' },
                  { count: 3 as const, ar: '3 عطور', en: '3 Bottles' },
                  {
                    count: 4 as const,
                    ar: `الباقة (4 عطور · ${SIZE_DEFAULTS[size].pack4Price} د.م)`,
                    en: `4-Pack (${SIZE_DEFAULTS[size].pack4Price} MAD)`,
                  },
                ] as const
              ).map((item) => {
                const active = scenario === item.count;
                return (
                  <button
                    key={item.count}
                    type="button"
                    onClick={() => handleSelectScenario(item.count)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer text-center tabular-nums ${
                      active
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-theme-gold'
                        : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                    }`}
                  >
                    {isAr ? item.ar : item.en}
                  </button>
                );
              })}
            </div>

            {/* Editable Selling Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'سعر البيع الإجمالي (درهم)' : 'Selling Price (MAD)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={sellingPrice}
                  onChange={(e) => handleSellingPriceChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/50 bg-theme-input text-sm font-extrabold text-theme-gold tabular-nums focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'تكلفة العطر الواحد (درهم)' : 'Unit Perfume Cost (MAD)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={unitCost}
                  onChange={(e) => setUnitCost(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-sm font-bold text-theme-primary tabular-nums focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>
          </div>

          {/* Section 2: COD Operational & Delivery Costs */}
          <div className="pt-4 border-t border-theme space-y-3">
            <h3 className="text-xs font-extrabold text-theme-gold">
              {isAr ? '2. تكاليف التغليف والتأكيد والتوصيل' : '2. Fulfillment & COD Costs'}
            </h3>

            {/* Casablanca vs Other Cities vs Geographic Mix Selector */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectShippingZone('casablanca')}
                className={`px-2 py-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors tabular-nums ${
                  shippingZone === 'casablanca'
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-elevated text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{isAr ? 'كازا · 15' : 'Casa · 15'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectShippingZone('other')}
                className={`px-2 py-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors tabular-nums ${
                  shippingZone === 'other'
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-elevated text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{isAr ? 'المدن · 40' : 'Other · 40'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectShippingZone('mixed')}
                className={`px-2 py-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors tabular-nums ${
                  shippingZone === 'mixed'
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-elevated text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{isAr ? 'مزيج جغرافي' : 'Geo Mix %'}</span>
              </button>
            </div>

            {shippingZone === 'mixed' && (
              <div className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/8 p-3 space-y-2 text-[11px] tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-theme-gold">
                    {isAr
                      ? `الدار البيضاء: ${casaMixPct}% · باقي المدن: ${100 - casaMixPct}%`
                      : `Casablanca: ${casaMixPct}% · Other: ${100 - casaMixPct}%`}
                  </span>
                  <span className="font-mono font-extrabold text-theme-primary">
                    {isAr ? 'المتوسط:' : 'Avg:'} {shippingCost} MAD
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={casaMixPct}
                  onChange={(e) => applyMixedShipping(Number(e.target.value))}
                  className="w-full accent-[#D4AF37]"
                />
                {liveStoreStats && (
                  <button
                    type="button"
                    onClick={() => applyMixedShipping(liveStoreStats.casaPct)}
                    className="text-[10px] font-bold text-theme-gold hover:underline cursor-pointer"
                  >
                    {isAr
                      ? `← استخدام نسبة الدار البيضاء الحقيقية بمتجرك (${liveStoreStats.casaPct}%)`
                      : `← Use live store Casablanca share (${liveStoreStats.casaPct}%)`}
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'التوصيل (د.م)' : 'Courier (MAD)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={shippingCost}
                  onChange={(e) =>
                    setShippingCost(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'التغليف (د.م)' : 'Packaging (MAD)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={packagingCost}
                  onChange={(e) =>
                    setPackagingCost(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="space-y-1 col-span-2 sm:col-span-1">
                <label className="text-[11px] font-bold text-theme-muted block">
                  {isAr ? 'التأكيد (د.م)' : 'Confirm (MAD)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={confirmationCost}
                  onChange={(e) =>
                    setConfirmationCost(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            {/* Free Shipping Policy Toggle + Optional Retour Fee */}
            <div className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={freeShippingForCustomer}
                  onChange={(e) => setFreeShippingForCustomer(e.target.checked)}
                  className="mt-0.5 accent-[#D4AF37] w-4 h-4 shrink-0 cursor-pointer"
                />
                <span className="leading-snug">
                  <span className="font-bold text-theme-primary block">
                    {isAr
                      ? 'شحن مجاني للزبون (تُخصم تكلفة التوصيل من المتجر)'
                      : 'Free shipping for customer (store absorbs courier fee)'}
                  </span>
                  <span className="text-[11px] text-theme-muted">
                    {freeShippingForCustomer
                      ? isAr
                        ? `الزبون يدفع ${sellingPrice} د.م فقط، والمتجر يتحمل ${shippingCost} د.م لشركة التوصيل.`
                        : `Customer pays ${sellingPrice} MAD; store pays ${shippingCost} MAD courier fee.`
                      : isAr
                        ? `الزبون يدفع ${sellingPrice} د.م + ${customerShippingCharge} د.م توصيل عند الاستلام.`
                        : `Customer pays ${sellingPrice} MAD + ${customerShippingCharge} MAD shipping COD.`}
                  </span>
                </span>
              </label>

              <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-theme/70">
                {!freeShippingForCustomer && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-theme-muted block">
                      {isAr ? 'التوصيل المدفوع من الزبون (د.م)' : 'Customer Ship Fee'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={customerShippingCharge}
                      onChange={(e) =>
                        setCustomerShippingCharge(
                          Math.max(0, Number(e.target.value) || 0)
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                )}
                <div className={`space-y-1 ${freeShippingForCustomer ? 'col-span-2' : ''}`}>
                  <label className="text-[10px] font-bold text-theme-muted block">
                    {isAr
                      ? 'رسوم المرتجع/الروتور لدى الشركة (اختياري · د.م)'
                      : 'Courier Retour Fee (optional · MAD)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={retourFee}
                    onChange={(e) =>
                      setRetourFee(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Ads CPA + Confirmation & Delivery Funnel Rates */}
          <div className="pt-4 border-t border-theme space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-theme-gold">
                {isAr ? '3. الإعلانات ونسب التأكيد والتسليم' : '3. Ads CPA & COD Funnel'}
              </h3>
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-theme bg-theme-elevated">
                {[50, 100, 300].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSimLeads(n)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer tabular-nums ${
                      simLeads === n
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'text-theme-muted hover:text-theme-primary'
                    }`}
                  >
                    {n} {isAr ? 'طلب' : 'leads'}
                  </button>
                ))}
              </div>
            </div>

            {/* CPA Slider + Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="font-bold text-theme-primary">
                  {isAr ? 'تكلفة الإعلان للطلبية (CPA)' : 'Ad Cost per Lead (CPA)'}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={300}
                    step={1}
                    value={cpa}
                    onChange={(e) => setCpa(Math.max(0, Number(e.target.value) || 0))}
                    className="w-20 px-2.5 py-1 rounded-lg border border-theme bg-theme-input text-xs font-extrabold text-theme-gold text-center tabular-nums focus:outline-none focus:border-[#D4AF37]"
                  />
                  <span className="text-[11px] text-theme-muted">MAD</span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                step={1}
                value={Math.min(120, cpa)}
                onChange={(e) => setCpa(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
            </div>

            {/* Confirmation Rate Slider + Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="font-bold text-theme-primary">
                  {isAr ? 'نسبة التأكيد (Confirmation Rate)' : 'Confirmation Rate'}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={5}
                    max={100}
                    step={1}
                    value={confirmationRate}
                    onChange={(e) =>
                      setConfirmationRate(
                        Math.max(5, Math.min(100, Number(e.target.value) || 5))
                      )
                    }
                    className="w-20 px-2.5 py-1 rounded-lg border border-theme bg-theme-input text-xs font-extrabold text-sky-400 text-center tabular-nums focus:outline-none focus:border-[#D4AF37]"
                  />
                  <span className="text-[11px] text-theme-muted">%</span>
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={1}
                value={confirmationRate}
                onChange={(e) => setConfirmationRate(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
            </div>

            {/* Delivery Rate Slider + Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="font-bold text-theme-primary">
                  {isAr ? 'نسبة التسليم (Delivery Rate)' : 'Delivery Rate'}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={5}
                    max={100}
                    step={1}
                    value={deliveryRate}
                    onChange={(e) =>
                      setDeliveryRate(
                        Math.max(5, Math.min(100, Number(e.target.value) || 5))
                      )
                    }
                    className="w-20 px-2.5 py-1 rounded-lg border border-theme bg-theme-input text-xs font-extrabold text-emerald-500 text-center tabular-nums focus:outline-none focus:border-[#D4AF37]"
                  />
                  <span className="text-[11px] text-theme-muted">%</span>
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={1}
                value={deliveryRate}
                onChange={(e) => setDeliveryRate(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* RESULTS, BREAK-EVEN & DIAGNOSTICS COLUMN */}
        <div className="lg:col-span-7 space-y-5">
          {/* 4-Card KPI Summary Strip */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Delivered Order Unit Profit */}
            <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
              <div className="text-[11px] font-bold text-theme-muted">
                {isAr
                  ? 'صافي الربح للطلبية المُسلّمة الواحدة'
                  : 'Delivered Order Unit Profit'}
              </div>
              <div
                className={`font-serif-luxury text-2xl sm:text-3xl font-bold tabular-nums ${
                  current.deliveredUnitProfitAfterCpa >= 0
                    ? 'text-emerald-500'
                    : 'text-rose-400'
                }`}
              >
                {current.deliveredUnitProfitAfterCpa >= 0 ? '+' : ''}
                {fmtMad(current.deliveredUnitProfitAfterCpa, 1)}{' '}
                <span className="text-sm font-sans">MAD</span>
              </div>
              <div className="text-[11px] text-theme-muted tabular-nums">
                {isAr
                  ? `التحصيل: ${fmtMad(current.collectedPerDelivered)} د.م · قبل الإعلان: ${fmtMad(current.deliveredUnitProfitBeforeCpa)} د.م`
                  : `Collected: ${fmtMad(current.collectedPerDelivered)} · Pre-Ad: ${fmtMad(current.deliveredUnitProfitBeforeCpa)} MAD`}
              </div>
            </div>

            {/* Real Funnel Net Profit per 100 Leads */}
            <div
              className={`rounded-2xl border p-4 space-y-1 ${
                diagnostics.status === 'loss'
                  ? 'border-rose-500/50 bg-rose-500/8'
                  : diagnostics.status === 'breakeven'
                    ? 'border-amber-500/45 bg-amber-500/8'
                    : 'border-[#D4AF37]/55 bg-[#D4AF37]/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                <span
                  className={
                    diagnostics.status === 'loss'
                      ? 'text-rose-400'
                      : diagnostics.status === 'breakeven'
                        ? 'text-amber-500'
                        : 'text-theme-gold'
                  }
                >
                  {isAr
                    ? `صافي الربح الحقيقي (لكل ${simLeads} طلبية)`
                    : `Real Funnel Profit (${simLeads} Leads)`}
                </span>
                {diagnostics.status === 'loss' ? (
                  <TrendingDown className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <TrendingUp className="w-4 h-4 text-theme-gold shrink-0" />
                )}
              </div>
              <div
                className={`font-serif-luxury text-2xl sm:text-3xl font-bold tabular-nums ${
                  diagnostics.status === 'loss'
                    ? 'text-rose-400'
                    : diagnostics.status === 'breakeven'
                      ? 'text-amber-500'
                      : 'text-theme-gold'
                }`}
              >
                {current.netProfitTotal >= 0 ? '+' : ''}
                {fmtMad(current.netProfitTotal)}{' '}
                <span className="text-sm font-sans">MAD</span>
              </div>
              <div className="text-[11px] text-theme-secondary tabular-nums">
                {isAr
                  ? `للطلبية الواردة: ${current.netProfitPerLead >= 0 ? '+' : ''}${fmtMad(current.netProfitPerLead, 1)} د.م · للمُسلّمة فعلياً: ${current.netProfitPerDeliveredReal >= 0 ? '+' : ''}${fmtMad(current.netProfitPerDeliveredReal, 1)} د.م`
                  : `Per lead: ${fmtMad(current.netProfitPerLead, 1)} · Per delivered: ${fmtMad(current.netProfitPerDeliveredReal, 1)} MAD`}
              </div>
            </div>

            {/* Real Profit Margin (%) */}
            <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
              <div className="text-[11px] font-bold text-theme-muted">
                {isAr
                  ? 'هامش الربح الصافي بعد التأكيد والتسليم'
                  : 'True Net Profit Margin'}
              </div>
              <div
                className={`font-serif-luxury text-2xl sm:text-3xl font-bold tabular-nums ${
                  current.realMarginPct >= 15
                    ? 'text-emerald-500'
                    : current.realMarginPct >= 0
                      ? 'text-amber-500'
                      : 'text-rose-400'
                }`}
              >
                {fmtMad(current.realMarginPct, 1)}%
              </div>
              <div className="text-[11px] text-theme-muted tabular-nums">
                {isAr
                  ? `العائد الإعلاني ROAS: ${fmtMad(current.roas, 2)}x · مُسلّم: ${fmtMad(current.deliveredCount, 1)} / ${simLeads}`
                  : `ROAS: ${fmtMad(current.roas, 2)}x · Delivered: ${fmtMad(current.deliveredCount, 1)}/${simLeads}`}
              </div>
            </div>

            {/* Break-Even Highlights Card */}
            <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1">
              <div className="text-[11px] font-bold text-theme-gold flex items-center justify-between">
                <span>{isAr ? 'نقطة التعادل (Break-Even)' : 'Break-Even Limits'}</span>
                <Scale className="w-3.5 h-3.5" />
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-0.5">
                <div>
                  <div className="text-[10px] text-theme-muted">
                    {isAr ? 'أقصى CPA مسموح' : 'Max CPA'}
                  </div>
                  <div
                    className={`font-mono text-lg font-extrabold tabular-nums ${
                      current.maxCpa >= cpa ? 'text-emerald-500' : 'text-rose-400'
                    }`}
                  >
                    {fmtMad(Math.max(0, current.maxCpa), 1)} MAD
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-[10px] text-theme-muted">
                    {isAr ? 'أقل نسبة تسليم' : 'Min Delivery'}
                  </div>
                  <div
                    className={`font-mono text-lg font-extrabold tabular-nums ${
                      !current.minDeliveryImpossible &&
                      current.minDeliveryRatePct !== null &&
                      deliveryRate >= current.minDeliveryRatePct
                        ? 'text-emerald-500'
                        : 'text-rose-400'
                    }`}
                  >
                    {current.minDeliveryRatePct === null
                      ? '∞'
                      : current.minDeliveryImpossible
                        ? `>100% (${fmtMad(current.minDeliveryRatePct, 0)}%)`
                        : `${fmtMad(current.minDeliveryRatePct, 1)}%`}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Break-Even Gauges + Funnel Cash Breakdown */}
          <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-theme">
              <h3 className="text-xs font-extrabold text-theme-gold">
                {isAr
                  ? `تفصيل حسابات الـ ${simLeads} طلبية ومؤشرات نقطة التعادل`
                  : `${simLeads}-Lead Funnel Breakdown & Break-Even Meters`}
              </h3>
              <div className="text-[11px] text-theme-muted tabular-nums">
                {simLeads} {isAr ? 'واردة' : 'leads'} →{' '}
                <span className="text-sky-400 font-bold">
                  {fmtMad(current.confirmedCount, 0)} {isAr ? 'مؤكدة' : 'conf'}
                </span>{' '}
                →{' '}
                <span className="text-emerald-500 font-bold">
                  {fmtMad(current.deliveredCount, 1)} {isAr ? 'مُسلّمة' : 'deliv'}
                </span>{' '}
                ·{' '}
                <span className="text-rose-400 font-bold">
                  {fmtMad(current.returnedCount, 1)} {isAr ? 'مرتجع' : 'retour'}
                </span>
              </div>
            </div>

            {/* CPA Ceiling Meter */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="font-bold text-theme-primary">
                  {isAr ? 'استهلاك سقف الإعلانات (CPA الحالي مقابل الأقصى)' : 'CPA Budget Consumption'}
                </span>
                <span
                  className={`font-mono font-extrabold ${
                    cpa > current.maxCpa
                      ? 'text-rose-400'
                      : cpaUsagePct >= 80
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                  }`}
                >
                  {fmtMad(cpa)} / {fmtMad(Math.max(0, current.maxCpa), 1)} MAD
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-theme-elevated overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    cpa > current.maxCpa
                      ? 'bg-rose-500'
                      : cpaUsagePct >= 80
                        ? 'bg-amber-500'
                        : 'bg-gradient-to-r from-[#B8891E] to-[#E8CC75]'
                  }`}
                  style={{ width: `${cpaUsagePct}%` }}
                />
              </div>
            </div>

            {/* Itemized P&L Grid for N Leads */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs tabular-nums">
              <div className="rounded-xl border border-theme bg-theme-elevated px-3 py-2.5">
                <div className="text-[10px] text-theme-muted">
                  {isAr ? 'إجمالي المداخيل المُسلّمة' : 'Delivered Revenue'}
                </div>
                <div className="font-mono font-extrabold text-theme-gold mt-0.5">
                  {fmtMad(current.totalRevenue)} MAD
                </div>
              </div>
              <div className="rounded-xl border border-theme bg-theme-elevated px-3 py-2.5">
                <div className="text-[10px] text-theme-muted">
                  {isAr ? 'تكلفة العطور (COGS)' : 'Perfumes COGS'}
                </div>
                <div className="font-mono font-bold text-theme-primary mt-0.5">
                  -{fmtMad(current.totalCogs)} MAD
                </div>
              </div>
              <div className="rounded-xl border border-theme bg-theme-elevated px-3 py-2.5">
                <div className="text-[10px] text-theme-muted">
                  {isAr ? 'مصروف الإعلانات الكلي' : 'Total Ad Spend'}
                </div>
                <div className="font-mono font-bold text-theme-primary mt-0.5">
                  -{fmtMad(current.totalAdSpend)} MAD
                </div>
              </div>
              <div className="rounded-xl border border-theme bg-theme-elevated px-3 py-2.5">
                <div className="text-[10px] text-theme-muted">
                  {isAr ? 'التوصيل + المرتجعات' : 'Courier + Returns'}
                </div>
                <div className="font-mono font-bold text-theme-primary mt-0.5">
                  -{fmtMad(current.totalCourierDelivery + current.totalRetourFees)} MAD
                </div>
              </div>
              <div className="rounded-xl border border-theme bg-theme-elevated px-3 py-2.5">
                <div className="text-[10px] text-theme-muted">
                  {isAr ? 'التأكيد + التغليف' : 'Confirm + Packaging'}
                </div>
                <div className="font-mono font-bold text-theme-primary mt-0.5">
                  -{fmtMad(current.totalConfirmation + current.totalPackaging)} MAD
                </div>
              </div>
              <div className="rounded-xl border border-theme-strong bg-theme-elevated px-3 py-2.5">
                <div className="text-[10px] text-theme-muted">
                  {isAr ? 'إجمالي المصاريف' : 'Total Costs'}
                </div>
                <div className="font-mono font-extrabold text-rose-400 mt-0.5">
                  -{fmtMad(current.totalCosts)} MAD
                </div>
              </div>
            </div>
          </div>

          {/* SMART PROFIT & LOSS DIAGNOSTICS PANEL */}
          <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span>
                  {isAr
                    ? 'تشخيص الربح والخسارة والنصائح العملية الذكية'
                    : 'Smart Profit/Loss Diagnosis & Actionable Advice'}
                </span>
              </div>
              <span
                className={`text-[11px] font-extrabold ${
                  diagnostics.status === 'loss'
                    ? 'text-rose-400'
                    : diagnostics.status === 'breakeven'
                      ? 'text-amber-500'
                      : 'text-emerald-500'
                }`}
              >
                {diagnostics.status === 'loss'
                  ? isAr
                    ? 'تحذير: حالة خسارة'
                    : 'Status: Loss Alert'
                  : diagnostics.status === 'breakeven'
                    ? isAr
                      ? 'تنبيه: منطقة التعادل'
                      : 'Status: Break-Even Zone'
                    : isAr
                      ? 'حالة ربحية صحية'
                      : 'Status: Profitable'}
              </span>
            </div>

            {/* Dynamic Verdict Banner */}
            <div
              className={`rounded-xl border p-3.5 flex items-start gap-3 text-xs leading-relaxed ${
                diagnostics.status === 'loss'
                  ? 'border-rose-500/45 bg-rose-500/10 text-rose-200'
                  : diagnostics.status === 'breakeven'
                    ? 'border-amber-500/45 bg-amber-500/10 text-amber-200'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              {diagnostics.status === 'loss' ? (
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              ) : diagnostics.status === 'breakeven' ? (
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="font-extrabold text-theme-primary">
                  {diagnostics.status === 'loss'
                    ? isAr
                      ? `تنبيه خسارة: تخسر ${fmtMad(Math.abs(current.netProfitTotal))} درهم لكل ${simLeads} طلبية بهذه الأرقام!`
                      : `Loss Warning: Losing ${fmtMad(Math.abs(current.netProfitTotal))} MAD per ${simLeads} leads.`
                    : diagnostics.status === 'breakeven'
                      ? isAr
                        ? `منطقة تعادل حسّاسة: هامش ربحك (${fmtMad(current.realMarginPct, 1)}%) منخفض وأي ارتفاع في الروتور أو CPA سيؤدي للخسارة.`
                        : `Break-even zone: Your margin (${fmtMad(current.realMarginPct, 1)}%) leaves minimal safety room.`
                      : isAr
                        ? `أرقام ممتازة وقابلة للتوسّع: تربح +${fmtMad(current.netProfitTotal)} درهم صافي لكل ${simLeads} طلبية بهامش ${fmtMad(current.realMarginPct, 1)}% وفائض أمان CPA قدره ${fmtMad(current.maxCpa - cpa, 1)} درهم.`
                        : `Scalable economics: +${fmtMad(current.netProfitTotal)} MAD net per ${simLeads} leads (${fmtMad(current.realMarginPct, 1)}% margin).`}
                </div>
                <p className="text-[11px] text-theme-secondary">
                  {diagnostics.status === 'loss'
                    ? isAr
                      ? 'لا تضاعف ميزانية الإعلانات قبل تطبيق واحدة من التوصيات أدناه لرفع الربح فوق نقطة التعادل.'
                      : 'Pause scaling ad spend until applying one of the fixes below.'
                    : diagnostics.status === 'breakeven'
                      ? isAr
                        ? 'ركّز على رفع نسبة التحويل للباقة الرباعية (200 درهم) وتحسين التسليم بـ 5–10% للانتقال لمنطقة الربح الآمن.'
                        : 'Push 4-Pack upsells and lift delivery by 5–10% to reach safe profit.'
                      : isAr
                        ? 'يمكنك رفع الميزانية الإعلانية تدريجياً مع مراقبة بقاء CPA تحت الحد الأقصى المسموح.'
                        : 'You can safely scale ad budgets while keeping CPA below your Max CPA ceiling.'}
                </p>
              </div>
            </div>

            {/* Dynamic Actionable Recommendations */}
            {diagnostics.tips.length > 0 && (
              <div className="divide-y divide-[var(--border-subtle)] border-t border-theme pt-1">
                {diagnostics.tips.slice(0, 4).map((tip) => (
                  <div
                    key={tip.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-extrabold text-theme-primary flex items-center gap-1.5">
                        <span
                          className={
                            tip.severity === 'critical'
                              ? 'text-rose-400'
                              : tip.severity === 'warning'
                                ? 'text-amber-500'
                                : 'text-theme-gold'
                          }
                        >
                          {tip.severity === 'critical'
                            ? '!'
                            : tip.severity === 'warning'
                              ? '▲'
                              : '✦'}
                        </span>
                        <span>{tip.title}</span>
                      </div>
                      <p className="text-[11px] text-theme-secondary leading-relaxed">
                        {tip.body}
                      </p>
                    </div>
                    {tip.actionLabel && tip.onAction && (
                      <button
                        type="button"
                        onClick={tip.onAction}
                        className="btn-gold px-3 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap self-start sm:self-center"
                      >
                        <span>{tip.actionLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FULL-WIDTH SCENARIO COMPARISON MATRIX (1 vs 2 vs 3 vs 4-Pack) */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        <div className="px-5 py-4 border-b border-theme flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-theme-gold">
              {isAr
                ? `مقارنة الربحية السريعة: 1 عطر مقابل 2 و3 عطور وباقة 4 عطور (${size})`
                : `Quick Profit Comparison: 1 vs 2 vs 3 Bottles vs 4-Pack (${size})`}
            </h3>
            <p className="text-[11px] text-theme-muted mt-0.5">
              {isAr
                ? `محسوبة على نفس الإعدادات: CPA = ${cpa} د.م · التأكيد ${confirmationRate}% · التسليم ${deliveryRate}% · التوصيل ${shippingCost} د.م — اضغط على أي صف لاختياره.`
                : `Using current rates: CPA ${cpa} MAD · ${confirmationRate}% confirm · ${deliveryRate}% delivery · ${shippingCost} MAD courier. Click any row to select.`}
            </p>
          </div>
          <span className="text-[11px] font-bold text-emerald-500 tabular-nums">
            {isAr
              ? `الأعلى ربحاً: ${bestScenarioRow.bottles === 4 ? 'باقة 4 عطور' : `${bestScenarioRow.bottles} عطور`} (+${fmtMad(bestScenarioRow.netProfitTotal)} MAD)`
              : `Best: ${bestScenarioRow.bottles}x (+${fmtMad(bestScenarioRow.netProfitTotal)} MAD)`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-theme-elevated border-b border-theme text-[11px] text-theme-muted">
              <tr>
                <th className="py-3 px-4 text-start font-bold">
                  {isAr ? 'السيناريو' : 'Scenario'}
                </th>
                <th className="py-3 px-3 text-end font-bold">
                  {isAr ? 'سعر البيع' : 'Price'}
                </th>
                <th className="py-3 px-3 text-end font-bold">
                  {isAr ? 'التكلفة المباشرة' : 'Direct Cost'}
                </th>
                <th className="py-3 px-3 text-end font-bold">
                  {isAr ? 'ربح الطلبية المُسلّمة' : 'Unit Profit'}
                </th>
                <th className="py-3 px-3 text-end font-bold">
                  {isAr ? `صافي الربح (${simLeads} طلب)` : `Net (${simLeads} Leads)`}
                </th>
                <th className="py-3 px-3 text-end font-bold">
                  {isAr ? 'الهامش %' : 'Margin %'}
                </th>
                <th className="py-3 px-3 text-end font-bold">
                  {isAr ? 'أقصى CPA' : 'Max CPA'}
                </th>
                <th className="py-3 px-4 text-end font-bold">
                  {isAr ? 'أقل تسليم' : 'Min Deliv.'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
              {comparisonRows.map((row) => {
                const isSelected = row.bottles === scenario;
                const isBest = row.bottles === bestScenarioRow.bottles;
                const label =
                  row.bottles === 1
                    ? isAr
                      ? 'عطر واحد (1)'
                      : '1 Bottle'
                    : row.bottles === 2
                      ? isAr
                        ? 'عطران (2)'
                        : '2 Bottles'
                      : row.bottles === 3
                        ? isAr
                          ? '3 عطور'
                          : '3 Bottles'
                        : isAr
                          ? 'باقة 4 عطور (شحن مجاني)'
                          : '4-Pack (Free Ship)';
                return (
                  <tr
                    key={row.bottles}
                    onClick={() => handleSelectScenario(row.bottles)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#D4AF37]/12'
                        : 'hover:bg-theme-elevated/60'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-extrabold text-theme-primary whitespace-nowrap">
                      <span>{label}</span>
                      {isBest && (
                        <span className="ms-2 text-[10px] font-bold text-theme-gold">
                          ★ {isAr ? 'الأفضل ربحاً' : 'Best'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-end font-mono font-bold text-theme-primary whitespace-nowrap">
                      {fmtMad(row.sellingPrice)} MAD
                      <span className="block text-[10px] font-sans text-theme-muted">
                        {row.freeShippingForCustomer
                          ? isAr
                            ? 'شحن مجاني للزبون'
                            : 'Free customer ship'
                          : `+${fmtMad(row.customerPaidShipping)} ${isAr ? 'شحن' : 'ship'}`}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-end font-mono text-theme-secondary whitespace-nowrap">
                      {fmtMad(row.directDeliveredCost)} MAD
                    </td>
                    <td
                      className={`py-3.5 px-3 text-end font-mono font-bold whitespace-nowrap ${
                        row.deliveredUnitProfitAfterCpa >= 0
                          ? 'text-emerald-500'
                          : 'text-rose-400'
                      }`}
                    >
                      {row.deliveredUnitProfitAfterCpa >= 0 ? '+' : ''}
                      {fmtMad(row.deliveredUnitProfitAfterCpa, 1)} MAD
                    </td>
                    <td
                      className={`py-3.5 px-3 text-end font-mono font-extrabold whitespace-nowrap ${
                        row.netProfitTotal >= 0
                          ? 'text-theme-gold'
                          : 'text-rose-400'
                      }`}
                    >
                      {row.netProfitTotal >= 0 ? '+' : ''}
                      {fmtMad(row.netProfitTotal)} MAD
                    </td>
                    <td
                      className={`py-3.5 px-3 text-end font-mono font-bold whitespace-nowrap ${
                        row.realMarginPct >= 15
                          ? 'text-emerald-500'
                          : row.realMarginPct >= 0
                            ? 'text-amber-500'
                            : 'text-rose-400'
                      }`}
                    >
                      {fmtMad(row.realMarginPct, 1)}%
                    </td>
                    <td className="py-3.5 px-3 text-end font-mono font-bold text-theme-primary whitespace-nowrap">
                      {fmtMad(Math.max(0, row.maxCpa), 1)} MAD
                    </td>
                    <td
                      className={`py-3.5 px-4 text-end font-mono font-bold whitespace-nowrap ${
                        !row.minDeliveryImpossible &&
                        row.minDeliveryRatePct !== null &&
                        deliveryRate >= row.minDeliveryRatePct
                          ? 'text-emerald-500'
                          : 'text-rose-400'
                      }`}
                    >
                      {row.minDeliveryRatePct === null
                        ? '∞'
                        : row.minDeliveryImpossible
                          ? '>100%'
                          : `${fmtMad(row.minDeliveryRatePct, 1)}%`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      </div>
      )}
    </div>
  );
}
