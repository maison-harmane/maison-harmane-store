import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Boxes,
  Check,
  Flame,
  Minus,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PERFUMES } from '../../data/products';
import type {
  InventoryCategory,
  InventoryItem,
  Language,
  OrderRecord,
} from '../../types/store';
import { parsePackPerfumesList } from './AdminShippingLabelModal';

interface AdminInventoryPanelProps {
  lang: Language;
  items: InventoryItem[];
  orders: OrderRecord[];
  onSaveItem: (params: {
    id?: string;
    name: string;
    sku?: string;
    category: InventoryCategory;
    quantity: number;
    unit: string;
    minThreshold: number;
    unitCostMad: number;
    notes?: string;
  }) => Promise<void>;
  onAdjustQty: (itemId: string, newQuantity: number) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  autoStockEnabled?: boolean;
  canToggleAutoStock?: boolean;
  onToggleAutoStock?: (enabled: boolean) => Promise<void>;
}

const CATEGORY_LABELS: Record<InventoryCategory, { ar: string; en: string }> = {
  perfume: { ar: 'عطر جاهز', en: 'Finished Perfume' },
  bottle_30: { ar: 'قنينات 30ml فارغة', en: '30ml Empty Bottles' },
  bottle_50: { ar: 'قنينات 50ml فارغة', en: '50ml Empty Bottles' },
  bottle_100: { ar: 'قنينات 100ml فارغة', en: '100ml Empty Bottles' },
  packaging: { ar: 'علب وتغليف فاخر', en: 'Luxury Boxes & Wrap' },
  oil: { ar: 'زيوت عطرية خام (مل/غ)', en: 'Fragrance Oils (ml/g)' },
  other: { ar: 'مستلزمات أخرى', en: 'Other Supplies' },
};

const STARTER_PRESETS: Array<{
  name: string;
  sku: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  minThreshold: number;
  unitCostMad: number;
}> = [
  {
    name: 'قنينات فارغة 30ml (ملصق أسود)',
    sku: 'BTL-30-BLK',
    category: 'bottle_30',
    quantity: 120,
    unit: 'قنينة',
    minThreshold: 25,
    unitCostMad: 6,
  },
  {
    name: 'قنينات فارغة 50ml (ملصق أسود)',
    sku: 'BTL-50-BLK',
    category: 'bottle_50',
    quantity: 100,
    unit: 'قنينة',
    minThreshold: 20,
    unitCostMad: 8,
  },
  {
    name: 'قنينات فارغة 100ml (ملصق أسود)',
    sku: 'BTL-100-BLK',
    category: 'bottle_100',
    quantity: 60,
    unit: 'قنينة',
    minThreshold: 15,
    unitCostMad: 11,
  },
  {
    name: 'قنينات فارغة 50ml (ملصق بيج)',
    sku: 'BTL-50-BGE',
    category: 'bottle_50',
    quantity: 80,
    unit: 'قنينة',
    minThreshold: 20,
    unitCostMad: 8,
  },
  {
    name: 'علب التغليف الملكية Maison Harmane',
    sku: 'PKG-BOX-MH',
    category: 'packaging',
    quantity: 150,
    unit: 'علبة',
    minThreshold: 30,
    unitCostMad: 5,
  },
  {
    name: 'زيت خام — Baccarat Rouge 540',
    sku: 'OIL-BAC-32',
    category: 'oil',
    quantity: 500,
    unit: 'مل',
    minThreshold: 100,
    unitCostMad: 1.5,
  },
];

export function AdminInventoryPanel({
  lang,
  items,
  orders,
  onSaveItem,
  onAdjustQty,
  onDeleteItem,
  autoStockEnabled = true,
  canToggleAutoStock = false,
  onToggleAutoStock,
}: AdminInventoryPanelProps) {
  const isAr = lang === 'ar';
  const [catFilter, setCatFilter] = useState<'all' | 'low_only' | InventoryCategory>('all');
  const [globalAlertThreshold, setGlobalAlertThreshold] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('mh_stock_alert_threshold'));
      return Number.isFinite(saved) && saved >= 1 ? saved : 15;
    } catch {
      return 15;
    }
  });
  const [useGlobalThreshold, setUseGlobalThreshold] = useState<boolean>(false);
  const [editingThresholdId, setEditingThresholdId] = useState<string | null>(null);
  const [thresholdDraft, setThresholdDraft] = useState<string>('15');
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('bottle_50');
  const [quantity, setQuantity] = useState<number>(50);
  const [unit, setUnit] = useState('قنينة');
  const [minThreshold, setMinThreshold] = useState<number>(15);
  const [unitCostMad, setUnitCostMad] = useState<number>(20);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const getEffectiveThreshold = (item: InventoryItem) =>
    useGlobalThreshold ? globalAlertThreshold : item.minThreshold;

  const getStockSeverity = (item: InventoryItem): 'critical' | 'warning' | 'healthy' => {
    const threshold = getEffectiveThreshold(item);
    if (item.quantity <= threshold) return 'critical';
    if (item.quantity <= Math.ceil(threshold * 1.4)) return 'warning';
    return 'healthy';
  };

  const criticalItems = useMemo(
    () => items.filter((item) => getStockSeverity(item) === 'critical'),
    [items, globalAlertThreshold, useGlobalThreshold]
  );

  const warningItems = useMemo(
    () => items.filter((item) => getStockSeverity(item) === 'warning'),
    [items, globalAlertThreshold, useGlobalThreshold]
  );

  // Most-Ordered Perfumes inside 4 x 30ml Packs (for proactive restocking across the 33 perfumes)
  const topPackPerfumes = useMemo(() => {
    const counts = new Map<string, { name: string; packCount: number; single30Count: number }>();
    let totalPackPicks = 0;

    for (const order of orders) {
      if (order.status === 'ملغي') continue;
      for (const item of order.items) {
        const packList = parsePackPerfumesList(item.packSummary);
        if (packList.length > 0) {
          for (const rawName of packList) {
            const clean = rawName.trim();
            if (!clean) continue;
            const key = clean.toLowerCase();
            const prev = counts.get(key) || { name: clean, packCount: 0, single30Count: 0 };
            prev.packCount += item.qty;
            counts.set(key, prev);
            totalPackPicks += item.qty;
          }
        } else if (item.size === '30ml') {
          const clean = item.name.trim();
          const key = clean.toLowerCase();
          const prev = counts.get(key) || { name: clean, packCount: 0, single30Count: 0 };
          prev.single30Count += item.qty;
          counts.set(key, prev);
        }
      }
    }

    return {
      totalPackPicks,
      list: Array.from(counts.values())
        .map((entry) => {
          const matchedStock = items.find(
            (inv) =>
              (inv.category === 'perfume' || inv.category === 'oil') &&
              inv.name.toLowerCase().includes(entry.name.toLowerCase())
          );
          return {
            ...entry,
            total30Units: entry.packCount + entry.single30Count,
            sharePct:
              totalPackPicks > 0 ? Math.round((entry.packCount / totalPackPicks) * 100) : 0,
            stockItem: matchedStock,
          };
        })
        .sort((a, b) => b.packCount - a.packCount || b.total30Units - a.total30Units)
        .slice(0, 10),
    };
  }, [orders, items]);

  const totalValuationMad = useMemo(
    () =>
      Math.round(
        items.reduce((sum, item) => sum + item.quantity * item.unitCostMad, 0)
      ),
    [items]
  );

  const filtered = useMemo(() => {
    if (catFilter === 'all') return items;
    if (catFilter === 'low_only') {
      return items.filter((item) => getStockSeverity(item) !== 'healthy');
    }
    return items.filter((item) => item.category === catFilter);
  }, [items, catFilter, globalAlertThreshold, useGlobalThreshold]);

  const handleGlobalThresholdChange = (nextVal: number) => {
    const clamped = Math.max(1, Math.min(500, Math.round(nextVal || 1)));
    setGlobalAlertThreshold(clamped);
    setMinThreshold(clamped);
    try {
      localStorage.setItem('mh_stock_alert_threshold', String(clamped));
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveItemThreshold = async (item: InventoryItem) => {
    const parsed = Math.max(0, Math.min(1000, Math.round(Number(thresholdDraft) || 0)));
    await onSaveItem({
      id: item.id,
      name: item.name,
      sku: item.sku,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      minThreshold: parsed,
      unitCostMad: item.unitCostMad,
      notes: item.notes,
    });
    setEditingThresholdId(null);
  };

  const handleQuickTrackPerfume = (perfumeName: string) => {
    const catalogMatch = PERFUMES.find(
      (p) => p.name.toLowerCase() === perfumeName.toLowerCase()
    );
    setName(`${perfumeName} — 30ml Extrait`);
    setSku(catalogMatch?.sku || '');
    setCategory('perfume');
    setUnit('قنينة');
    setQuantity(25);
    setMinThreshold(globalAlertThreshold);
    setUnitCostMad(20);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setSaving(true);
    await onSaveItem({
      name: name.trim(),
      sku: sku.trim() || undefined,
      category,
      quantity,
      unit: unit.trim() || 'قطعة',
      minThreshold,
      unitCostMad,
      notes: notes.trim() || undefined,
    });
    setSaving(false);
    setName('');
    setSku('');
    setNotes('');
  };

  const handleSeedStarterKit = async () => {
    setSeeding(true);
    for (const preset of STARTER_PRESETS) {
      await onSaveItem(preset);
    }
    setSeeding(false);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-theme bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-muted">
            {isAr ? 'أصناف المخزون المتتبّعة' : 'Tracked SKUs'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
            {items.length}
            <span className="text-xs font-sans text-theme-muted ms-1.5">
              / {PERFUMES.length} {isAr ? 'عطر بالكتالوج' : 'catalog'}
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-rose-500/35 bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-rose-400">
            {isAr ? 'تنبيه حرج (أحمر) / قريب (ذهبي)' : 'Critical (Red) / Warning (Gold)'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold tabular-nums">
            <span className="text-rose-400">{criticalItems.length}</span>
            <span className="text-theme-muted mx-1.5 text-base">/</span>
            <span className="text-theme-gold">{warningItems.length}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-theme-strong bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-gold">
            {isAr ? 'القيمة الإجمالية للمخزون' : 'Stock Valuation'}
          </div>
          <div className="mt-1 font-serif-luxury text-xl sm:text-2xl font-bold text-theme-gold tabular-nums">
            {totalValuationMad.toLocaleString('en-US')} MAD
          </div>
        </div>
        <div className="rounded-2xl border border-theme bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-muted">
            {isAr ? 'إجمالي الوحدات المتوفرة' : 'Total Units'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
            {Math.round(items.reduce((s, i) => s + i.quantity, 0)).toLocaleString('en-US')}
          </div>
        </div>
      </div>

      {/* Automatic Stock Deduction & Retour Restoration Engine Banner */}
      <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/6 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-theme-gold shrink-0 mt-0.5">
            <RefreshCw className="w-4 h-4" />
          </div>
          <div className="text-xs min-w-0">
            <div className="font-extrabold text-theme-primary">
              {isAr
                ? 'خصم وإرجاع المخزون تلقائياً مع دورة الطلبات'
                : 'Automatic Stock Deduction & Retour Restoration'}
            </div>
            <p className="text-[11px] text-theme-muted mt-0.5 leading-relaxed">
              {isAr
                ? 'عند تأكيد أي طلب أو نقله للتغليف تُخصم القنينات والعلبة تلقائياً من المخزون؛ وإذا تحول الطلب إلى «روتور» أو «ملغي» يُرجَع الستوك تلقائياً.'
                : 'Automatically deducts bottles & boxes on Confirmed/Packaging orders, and restores them to stock if an order becomes Retour or Cancelled.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!canToggleAutoStock || !onToggleAutoStock}
          onClick={() => void onToggleAutoStock?.(!autoStockEnabled)}
          className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold shrink-0 transition-colors ${
            canToggleAutoStock && onToggleAutoStock ? 'cursor-pointer' : 'cursor-default opacity-85'
          } ${
            autoStockEnabled
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
              : 'border-amber-500/50 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
          }`}
        >
          {autoStockEnabled
            ? isAr
              ? 'الخصم والإرجاع التلقائي: مُفعّل ✓'
              : 'Auto-Stock: ON ✓'
            : isAr
              ? 'الخصم التلقائي: متوقف'
              : 'Auto-Stock: OFF'}
        </button>
      </div>

      {/* Smart Alert Threshold Control Bar */}
      <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="w-4 h-4 text-theme-gold shrink-0" />
          <div className="text-xs">
            <div className="font-extrabold text-theme-primary">
              {isAr ? 'حد التنبيه الذكي للمخزون (قابل للتعديل)' : 'Editable Low-Stock Alert Threshold'}
            </div>
            <div className="text-[11px] text-theme-muted">
              {isAr
                ? 'تنبيه أحمر عند النزول تحت الحد، وتنبيه ذهبي عند الاقتراب (+40%) للعطور الـ 33 وسعات 30/50/100ml والتغليف'
                : 'Red alert at/below threshold, Gold warning within +40% across all 33 perfumes, sizes & packaging'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-theme-secondary">
            <span>{isAr ? 'حد التنبيه:' : 'Threshold:'}</span>
            <input
              type="number"
              min={1}
              max={500}
              value={globalAlertThreshold}
              onChange={(e) => handleGlobalThresholdChange(Number(e.target.value))}
              className="w-20 px-2.5 py-1.5 rounded-xl border border-theme-strong bg-theme-input text-xs font-extrabold text-theme-gold text-center tabular-nums focus:outline-none focus:border-[#D4AF37]"
            />
            <span className="text-[11px] text-theme-muted">{isAr ? 'وحدة' : 'units'}</span>
          </label>

          <button
            type="button"
            onClick={() => setUseGlobalThreshold((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
              useGlobalThreshold
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
            }`}
          >
            {useGlobalThreshold
              ? isAr
                ? `مُطبّق على الكل (${globalAlertThreshold}) ✓`
                : `Applied Globally (${globalAlertThreshold}) ✓`
              : isAr
                ? 'تطبيق هذا الحد على كل الأصناف'
                : 'Apply Globally'}
          </button>
        </div>
      </div>

      {/* Dual-Tier Smart Low Stock Alert Banners (Red Critical + Gold Warning) */}
      {(criticalItems.length > 0 || warningItems.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {criticalItems.length > 0 && (
            <div className="rounded-2xl border border-rose-500/45 bg-rose-500/10 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-300 space-y-1 min-w-0">
                <div className="font-extrabold">
                  {isAr
                    ? `تنبيه أحمر حرج: ${criticalItems.length} أصناف وصلت للحد الأدنى وتحتاج إعادة تزويد فورية!`
                    : `Critical Red Alert: ${criticalItems.length} items need immediate restock!`}
                </div>
                <div className="text-[11px] opacity-90 leading-relaxed">
                  {criticalItems
                    .slice(0, 6)
                    .map((i) => `${i.name} (${i.quantity} ${i.unit})`)
                    .join(' · ')}
                </div>
              </div>
            </div>
          )}

          {warningItems.length > 0 && (
            <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-theme-gold shrink-0 mt-0.5" />
              <div className="text-xs text-theme-gold space-y-1 min-w-0">
                <div className="font-extrabold">
                  {isAr
                    ? `تنبيه ذهبي استباقي: ${warningItems.length} أصناف تقترب من حد النقص`
                    : `Gold Early Warning: ${warningItems.length} items approaching threshold`}
                </div>
                <div className="text-[11px] text-theme-secondary leading-relaxed">
                  {warningItems
                    .slice(0, 6)
                    .map((i) => `${i.name} (${i.quantity} ${i.unit})`)
                    .join(' · ')}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top Most-Ordered Perfumes inside 4 x 30ml Packs */}
      <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-theme-gold shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold text-theme-primary">
                {isAr
                  ? 'أكثر العطور طلباً داخل باقات 4 × 30ml (أولوية إعادة التزويد)'
                  : 'Most-Ordered Perfumes in 4 × 30ml Packs (Restock Priority)'}
              </h3>
              <p className="text-[11px] text-theme-muted">
                {isAr
                  ? 'تحليل حي لاختيارات الزبناء في الباقات لتجهيز الزيوت وقنينات 30ml قبل نفادها'
                  : 'Live demand ranking from 4×30ml pack selections so you restock fast-movers first'}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-theme-gold tabular-nums">
            {topPackPerfumes.totalPackPicks} {isAr ? 'اختيار داخل الباقات' : 'pack picks'}
          </span>
        </div>

        {topPackPerfumes.list.length === 0 ? (
          <div className="rounded-xl border border-theme bg-theme-elevated p-4 text-xs text-theme-muted text-center">
            {isAr
              ? 'ستظهر هنا أكثر العطور طلباً داخل باقات 4 × 30ml تلقائياً بمجرد وصول طلبات الباقات.'
              : 'Top perfumes chosen in 4×30ml packs will appear here automatically from orders.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {topPackPerfumes.list.map((entry, idx) => {
              const stockSeverity = entry.stockItem
                ? getStockSeverity(entry.stockItem)
                : null;
              return (
                <div
                  key={entry.name}
                  className={`rounded-xl border p-3 space-y-2 ${
                    stockSeverity === 'critical'
                      ? 'border-rose-500/50 bg-rose-500/8'
                      : stockSeverity === 'warning'
                        ? 'border-[#D4AF37]/50 bg-[#D4AF37]/8'
                        : 'border-theme bg-theme-elevated'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="font-mono text-[10px] font-black text-theme-gold tabular-nums">
                      #{idx + 1}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-theme-primary tabular-nums">
                      {entry.packCount}× {isAr ? 'باك' : 'pack'}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-theme-primary truncate">
                    {entry.name}
                  </div>
                  <div className="text-[10px] text-theme-muted tabular-nums">
                    {entry.sharePct}% {isAr ? 'من اختيارات 4×30ml' : 'of pack picks'}
                    {entry.single30Count > 0
                      ? ` · +${entry.single30Count} ${isAr ? 'فردي' : 'single'}`
                      : ''}
                  </div>
                  {entry.stockItem ? (
                    <div className="flex items-center justify-between pt-1 border-t border-theme text-[10px]">
                      <span
                        className={`font-extrabold tabular-nums ${
                          stockSeverity === 'critical'
                            ? 'text-rose-400'
                            : stockSeverity === 'warning'
                              ? 'text-theme-gold'
                              : 'text-emerald-500'
                        }`}
                      >
                        {isAr ? 'المتوفر:' : 'Stock:'} {entry.stockItem.quantity}{' '}
                        {entry.stockItem.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void onAdjustQty(
                            entry.stockItem!.id,
                            entry.stockItem!.quantity + 20
                          )
                        }
                        className="font-extrabold text-theme-gold hover:underline cursor-pointer"
                      >
                        +20
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleQuickTrackPerfume(entry.name)}
                      className="w-full py-1 rounded-lg border border-theme-strong bg-theme-card text-[10px] font-bold text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] transition-colors cursor-pointer"
                    >
                      {isAr ? '+ تتبع مخزون 30ml' : '+ Track 30ml Stock'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Inventory Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
            <Boxes className="w-4 h-4" />
            <span>
              {isAr
                ? 'إضافة صنف للمخزون (العطور الـ 33، قنينات 30/50/100ml، زيوت عطرية، أو علب التغليف)'
                : 'Add Inventory Item (33 Perfumes, 30/50/100ml Bottles, Oils, Packaging)'}
            </span>
          </div>
          {items.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedStarterKit()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-[11px] font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {seeding
                  ? lang === 'ar'
                    ? 'جاري الإنشاء...'
                    : 'Creating...'
                  : lang === 'ar'
                    ? 'تجهيز مخزون افتراضي جاهز بضغطة'
                    : 'Create Starter Perfumery Stock'}
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              lang === 'ar'
                ? 'اسم الصنف (مثال: قنينات 50ml سوداء)'
                : 'Item name (e.g. 50ml Black Bottles)'
            }
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
          <select
            value={category}
            onChange={(e) => {
              const next = e.target.value as InventoryCategory;
              setCategory(next);
              if (next === 'oil') setUnit('مل');
              else if (next === 'packaging') setUnit('علبة');
              else setUnit('قنينة');
            }}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          >
            {(Object.keys(CATEGORY_LABELS) as InventoryCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {lang === 'ar' ? CATEGORY_LABELS[cat].ar : CATEGORY_LABELS[cat].en}
              </option>
            ))}
          </select>
          <input
            type="text"
            dir="ltr"
            value={sku}
            onChange={(e) => setSku(e.target.value.toUpperCase())}
            placeholder={lang === 'ar' ? 'الكود (اختياري)' : 'SKU (optional)'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary"
          />
          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder={lang === 'ar' ? 'الوحدة (قنينة / مل / علبة)' : 'Unit (pcs / ml)'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-theme-muted">
              {lang === 'ar' ? 'الكمية الحالية' : 'Quantity'}
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-theme-muted">
              {lang === 'ar' ? 'حد التنبيه الأدنى' : 'Low Alert At'}
            </label>
            <input
              type="number"
              min={0}
              value={minThreshold}
              onChange={(e) => setMinThreshold(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-theme-muted">
              {lang === 'ar' ? 'تكلفة الوحدة (MAD)' : 'Unit Cost (MAD)'}
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={unitCostMad}
              onChange={(e) => setUnitCostMad(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إضافة للمخزون' : 'Add to Stock'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Category Filter + Low-Stock Quick Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCatFilter('all')}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
            catFilter === 'all'
              ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
              : 'border-theme bg-theme-card text-theme-secondary'
          }`}
        >
          {isAr ? 'الكل' : 'All'} ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setCatFilter('low_only')}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer tabular-nums ${
            catFilter === 'low_only'
              ? 'border-rose-500 bg-rose-500 text-white'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
          }`}
        >
          {isAr ? 'تنبيهات النقص فقط' : 'Low Stock Only'} (
          {criticalItems.length + warningItems.length})
        </button>
        {(Object.keys(CATEGORY_LABELS) as InventoryCategory[]).map((cat) => {
          const count = items.filter((i) => i.category === cat).length;
          if (count === 0) return null;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                catFilter === cat
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                  : 'border-theme bg-theme-card text-theme-secondary'
              }`}
            >
              {isAr ? CATEGORY_LABELS[cat].ar : CATEGORY_LABELS[cat].en} ({count})
            </button>
          );
        })}
      </div>

      {/* Inventory Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-theme bg-theme-card p-10 text-center text-xs text-theme-muted">
          {isAr
            ? 'لا توجد أصناف مخزون مطابقة لهذا الفلتر.'
            : 'No inventory items match this filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((item) => {
            const severity = getStockSeverity(item);
            const effectiveThreshold = getEffectiveThreshold(item);
            const totalValue = Math.round(item.quantity * item.unitCostMad);
            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-theme-card p-4 space-y-3 ${
                  severity === 'critical'
                    ? 'border-rose-500/55'
                    : severity === 'warning'
                      ? 'border-[#D4AF37]/55'
                      : 'border-theme'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="font-bold text-theme-gold">
                        {isAr
                          ? CATEGORY_LABELS[item.category].ar
                          : CATEGORY_LABELS[item.category].en}
                      </span>
                      {item.sku && (
                        <span className="font-mono text-theme-muted" dir="ltr">
                          · {item.sku}
                        </span>
                      )}
                      {severity === 'critical' && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400 font-extrabold">
                          {isAr ? 'حرج: مخزون منخفض!' : 'Critical Low!'}
                        </span>
                      )}
                      {severity === 'warning' && (
                        <span className="px-2 py-0.5 rounded-md bg-[#D4AF37]/15 text-theme-gold font-extrabold">
                          {isAr ? 'تنبيه: قريب من الحد' : 'Approaching Limit'}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 text-sm font-extrabold text-theme-primary">
                      {item.name}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onDeleteItem(item.id)}
                    aria-label="Delete inventory item"
                    className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Big Quantity Display + Quick +/- Controls */}
                <div className="flex items-center justify-between gap-2 rounded-xl border border-theme bg-theme-elevated px-3.5 py-2.5">
                  <div>
                    <div
                      className={`font-serif-luxury text-2xl font-bold tabular-nums ${
                        severity === 'critical'
                          ? 'text-rose-400'
                          : severity === 'warning'
                            ? 'text-theme-gold'
                            : 'text-theme-primary'
                      }`}
                    >
                      {item.quantity}{' '}
                      <span className="text-xs font-sans text-theme-muted">
                        {item.unit}
                      </span>
                    </div>
                    <div className="text-[10px] text-theme-muted tabular-nums flex flex-wrap items-center gap-1.5 mt-0.5">
                      {editingThresholdId === item.id ? (
                        <span className="inline-flex items-center gap-1">
                          <span>{isAr ? 'الحد:' : 'Min:'}</span>
                          <input
                            type="number"
                            min={0}
                            value={thresholdDraft}
                            onChange={(e) => setThresholdDraft(e.target.value)}
                            className="w-12 px-1 py-0.5 rounded border border-[#D4AF37] bg-theme-input text-[10px] text-theme-primary text-center"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveItemThreshold(item)}
                            className="text-emerald-500 font-extrabold cursor-pointer"
                          >
                            ✓
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingThresholdId(item.id);
                            setThresholdDraft(String(item.minThreshold));
                          }}
                          className="hover:text-theme-gold underline decoration-dotted cursor-pointer"
                          title={isAr ? 'تعديل حد التنبيه لهذا الصنف' : 'Edit alert threshold'}
                        >
                          {isAr ? 'حد التنبيه:' : 'Min:'} {effectiveThreshold}
                        </button>
                      )}
                      <span>·</span>
                      <span>
                        {isAr ? 'القيمة:' : 'Value:'} {totalValue} MAD
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        void onAdjustQty(item.id, Math.max(0, item.quantity - 1))
                      }
                      className="w-8 h-8 rounded-lg border border-theme bg-theme-card hover:border-rose-400 text-theme-primary flex items-center justify-center cursor-pointer"
                      title="-1"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onAdjustQty(item.id, item.quantity + 1)}
                      className="w-8 h-8 rounded-lg border border-theme bg-theme-card hover:border-emerald-400 text-theme-primary flex items-center justify-center cursor-pointer"
                      title="+1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void onAdjustQty(
                          item.id,
                          item.quantity + (item.category === 'oil' ? 100 : 10)
                        )
                      }
                      className="px-2 h-8 rounded-lg border border-theme-strong bg-theme-badge text-theme-gold text-[11px] font-extrabold hover:bg-[#D4AF37] hover:text-[#050505] cursor-pointer tabular-nums"
                    >
                      +{item.category === 'oil' ? 100 : 10}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
