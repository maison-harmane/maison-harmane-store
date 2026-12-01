import { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ClipboardList,
  Download,
  Gift,
  Package,
  Printer,
  Square,
  Truck,
} from 'lucide-react';
import { STORE_CONFIG } from '../../data/products';
import type {
  Language,
  MoroccanCourierPreset,
  OrderRecord,
} from '../../types/store';
import { exportOrdersToCsv } from '../../utils/assetDb';
import { parsePackPerfumesList } from './AdminShippingLabelModal';

interface AdminFulfillmentPanelProps {
  lang: Language;
  orders: OrderRecord[];
  preselectedOrderIds?: string[];
  onClearPreselection?: () => void;
  onLogBatchPrint?: (ordersPrinted: OrderRecord[]) => void;
  onMoveOrdersToStage?: (
    orderIds: string[],
    nextStatus: 'قيد التغليف' | 'قيد التوصيل'
  ) => Promise<void>;
  onShowToast: (msg: string) => void;
}

const COURIER_PRESETS: Array<{ id: MoroccanCourierPreset; label: string; descAr: string; descEn: string }> = [
  { id: 'ozons', label: 'Ozons Express', descAr: 'أوزون إكسبريس', descEn: 'Ozons CSV' },
  { id: 'cathedis', label: 'Cathedis', descAr: 'كاتيديس', descEn: 'Cathedis CSV' },
  { id: 'sendit', label: 'Sendit', descAr: 'سنديت', descEn: 'Sendit CSV' },
  { id: 'ameex', label: 'Ameex', descAr: 'أميكس', descEn: 'Ameex CSV' },
  { id: 'standard', label: 'Excel CSV', descAr: 'ملف شامل', descEn: 'Standard CSV' },
];

/**
 * Deterministic crisp Code-39-inspired vector barcode for thermal shipping labels.
 */
function OrderBarcodeSvg({ code }: { code: string }) {
  const bars = useMemo(() => {
    const clean = code.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const result: Array<{ x: number; w: number }> = [];
    let cursor = 6;
    // Start guard bars
    result.push({ x: cursor, w: 2 });
    cursor += 4;
    result.push({ x: cursor, w: 1 });
    cursor += 3;

    for (let i = 0; i < clean.length; i++) {
      const charCode = clean.charCodeAt(i);
      const pattern = [
        (charCode & 1) ? 2.6 : 1.2,
        (charCode & 2) ? 2.2 : 1.1,
        (charCode & 4) ? 2.8 : 1.2,
        (charCode & 8) ? 2.0 : 1.1,
      ];
      for (let j = 0; j < pattern.length; j++) {
        const w = pattern[j];
        result.push({ x: cursor, w });
        cursor += w + ((charCode + j) % 2 === 0 ? 1.5 : 2.3);
      }
    }

    // End guard bars
    result.push({ x: cursor, w: 1 });
    cursor += 3;
    result.push({ x: cursor, w: 2 });
    cursor += 8;
    return { items: result, totalWidth: Math.max(180, cursor) };
  }, [code]);

  return (
    <svg
      viewBox={`0 0 ${bars.totalWidth} 38`}
      className="w-full h-10"
      preserveAspectRatio="none"
      aria-label={`Barcode ${code}`}
    >
      {bars.items.map((b, idx) => (
        <rect key={idx} x={b.x} y={2} width={b.w} height={34} fill="#141210" />
      ))}
    </svg>
  );
}

export function AdminFulfillmentPanel({
  lang,
  orders,
  preselectedOrderIds,
  onClearPreselection,
  onLogBatchPrint,
  onMoveOrdersToStage,
  onShowToast,
}: AdminFulfillmentPanelProps) {
  const isAr = lang === 'ar';
  const [subView, setSubView] = useState<'picklist' | 'labels'>(
    preselectedOrderIds && preselectedOrderIds.length > 0 ? 'labels' : 'picklist'
  );
  const [statusScope, setStatusScope] = useState<
    'confirmed' | 'packaging' | 'confirmed_and_shipping' | 'new_and_confirmed'
  >('confirmed');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [packedKeys, setPackedKeys] = useState<Record<string, boolean>>({});
  const [printMode, setPrintMode] = useState<'none' | 'labels' | 'picklist'>('none');
  const [movingStage, setMovingStage] = useState(false);

  const eligibleOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusScope === 'confirmed') {
        return o.status === 'تم التأكيد' || o.status === 'قيد التغليف';
      }
      if (statusScope === 'packaging') return o.status === 'قيد التغليف';
      if (statusScope === 'confirmed_and_shipping') {
        return (
          o.status === 'تم التأكيد' ||
          o.status === 'قيد التغليف' ||
          o.status === 'قيد التوصيل'
        );
      }
      return (
        o.status === 'جديد' ||
        o.status === 'قيد التأكيد' ||
        o.status === 'تم التأكيد' ||
        o.status === 'قيد التغليف'
      );
    });
  }, [orders, statusScope]);

  // Sync preselected orders from Orders Hub when user clicks "Bulk Print Labels"
  useEffect(() => {
    if (preselectedOrderIds && preselectedOrderIds.length > 0) {
      setSelectedIds(preselectedOrderIds);
      setSubView('labels');
    }
  }, [preselectedOrderIds]);

  // Toggle body print mode cleanly
  useEffect(() => {
    if (printMode === 'none') return;
    const cls = printMode === 'labels' ? 'mh-printing-labels' : 'mh-printing-picklist';
    document.body.classList.add(cls);
    const timer = window.setTimeout(() => {
      window.print();
    }, 120);
    const onAfterPrint = () => {
      document.body.classList.remove(cls);
      setPrintMode('none');
    };
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', onAfterPrint);
      document.body.classList.remove(cls);
    };
  }, [printMode]);

  const activeOrders = useMemo(() => {
    if (selectedIds.length > 0) {
      const idSet = new Set(selectedIds);
      const matched = orders.filter((o) => idSet.has(o.id));
      if (matched.length > 0) return matched;
    }
    return eligibleOrders;
  }, [orders, eligibleOrders, selectedIds]);

  // Daily Pick & Pack Aggregation
  const pickSummary = useMemo(() => {
    const skuMap = new Map<
      string,
      {
        key: string;
        name: string;
        displaySku: string;
        size: string;
        bottleColor: 'black' | 'beige';
        qty: number;
        isPack: boolean;
        packSummary?: string;
        orderCodes: string[];
      }
    >();

    const sizeTotals = { '30ml': 0, '50ml': 0, '100ml': 0 };
    const giftNotes: Array<{ orderId: string; customerName: string; note: string }> = [];
    let totalBottles = 0;

    for (const order of activeOrders) {
      if (order.customer.giftNote && order.customer.giftNote.trim()) {
        giftNotes.push({
          orderId: order.id,
          customerName: order.customer.name,
          note: order.customer.giftNote.trim(),
        });
      }
      for (const item of order.items) {
        const isPack = Boolean(item.packSummary);
        const key = `${item.name}__${item.size}__${item.bottleColor}__${item.packSummary || ''}`;
        const prev = skuMap.get(key) || {
          key,
          name: item.name,
          displaySku: item.displaySku,
          size: item.size,
          bottleColor: item.bottleColor,
          qty: 0,
          isPack,
          packSummary: item.packSummary,
          orderCodes: [],
        };
        prev.qty += item.qty;
        if (!prev.orderCodes.includes(order.id)) prev.orderCodes.push(order.id);
        skuMap.set(key, prev);

        const bottleMultiplier = isPack ? 4 : 1;
        const bottles = item.qty * bottleMultiplier;
        totalBottles += bottles;
        if (item.size === '30ml' || item.size === '50ml' || item.size === '100ml') {
          sizeTotals[item.size] += bottles;
        }
      }
    }

    const lines = Array.from(skuMap.values()).sort((a, b) => b.qty - a.qty);
    return { lines, sizeTotals, totalBottles, giftNotes, totalParcels: activeOrders.length };
  }, [activeOrders]);

  const packedCount = useMemo(
    () => pickSummary.lines.filter((l) => packedKeys[l.key]).length,
    [pickSummary.lines, packedKeys]
  );

  const toggleSelectOrder = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllEligible = () => {
    if (selectedIds.length === eligibleOrders.length && eligibleOrders.length > 0) {
      setSelectedIds([]);
      onClearPreselection?.();
    } else {
      setSelectedIds(eligibleOrders.map((o) => o.id));
    }
  };

  const handleCourierExport = (preset: MoroccanCourierPreset) => {
    if (activeOrders.length === 0) return;
    exportOrdersToCsv(activeOrders, preset);
    onShowToast(
      isAr
        ? `تم تصدير ${activeOrders.length} طلب بصيغة ${preset.toUpperCase()} بنجاح.`
        : `Exported ${activeOrders.length} orders for ${preset.toUpperCase()}.`
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Mode & Scope Bar */}
      <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-theme bg-theme-elevated self-start">
          <button
            type="button"
            onClick={() => setSubView('picklist')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              subView === 'picklist'
                ? 'bg-[#D4AF37] text-[#050505]'
                : 'text-theme-secondary hover:text-theme-gold'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>{isAr ? 'ورقة تحضير المخزن اليومية' : 'Daily Pick & Pack'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('labels')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              subView === 'labels'
                ? 'bg-[#D4AF37] text-[#050505]'
                : 'text-theme-secondary hover:text-theme-gold'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'ملصقات الشحن الحرارية 10×15' : 'Bulk 10×15 Labels'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusScope}
            onChange={(e) => {
              setStatusScope(e.target.value as typeof statusScope);
              setSelectedIds([]);
              onClearPreselection?.();
            }}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="confirmed">
              {isAr
                ? 'المؤكدة + قيد التغليف (جاهزة للتحضير)'
                : 'Confirmed + Packaging'}
            </option>
            <option value="packaging">
              {isAr ? 'قيد التغليف فقط' : 'Packaging Only'}
            </option>
            <option value="confirmed_and_shipping">
              {isAr ? 'المؤكدة + التغليف + قيد التوصيل' : 'Confirmed + Pack + Delivery'}
            </option>
            <option value="new_and_confirmed">
              {isAr ? 'الجديدة + المؤكدة' : 'New + Confirmed'}
            </option>
          </select>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                onClearPreselection?.();
              }}
              className="px-3 py-2 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/10 text-theme-gold text-xs font-bold cursor-pointer"
            >
              {isAr
                ? `مُحدد يدويًا (${selectedIds.length}) · إلغاء`
                : `Selected (${selectedIds.length}) · Clear`}
            </button>
          )}
        </div>
      </div>

      {/* Moroccan Courier 1-Click Export Strip */}
      <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
            <Truck className="w-4 h-4 shrink-0" />
            <span>
              {isAr
                ? `تصدير فوري لشركات التوصيل المغربية (${activeOrders.length} طرد جاهز)`
                : `Moroccan Courier CSV Export (${activeOrders.length} parcels)`}
            </span>
          </div>
          <span className="text-[11px] text-theme-muted">
            {isAr
              ? 'ملف CSV منسّق بالأعمدة المطلوبة للرفع المباشر'
              : 'Pre-formatted columns ready for direct upload'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {COURIER_PRESETS.map((courier) => (
            <button
              key={courier.id}
              type="button"
              disabled={activeOrders.length === 0}
              onClick={() => handleCourierExport(courier.id)}
              className="px-3.5 py-2 rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] hover:text-theme-gold text-xs font-bold text-theme-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-theme-gold" />
              <span>{courier.label}</span>
              <span className="text-[10px] text-theme-muted font-normal">
                · {isAr ? courier.descAr : courier.descEn}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-VIEW 1: DAILY PICK & PACK LIST                                */}
      {/* ================================================================= */}
      {subView === 'picklist' && (
        <div className="space-y-4">
          {/* Supply Totals Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-2xl border border-theme-strong bg-theme-card p-4">
              <div className="text-[11px] font-bold text-theme-gold">
                {isAr ? 'الطرود الجاهزة' : 'Total Parcels'}
              </div>
              <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
                {pickSummary.totalParcels}
              </div>
            </div>
            <div className="rounded-2xl border border-theme bg-theme-card p-4">
              <div className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'إجمالي القنينات' : 'Total Bottles'}
              </div>
              <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
                {pickSummary.totalBottles}
              </div>
            </div>
            <div className="rounded-2xl border border-theme bg-theme-card p-4">
              <div className="text-[11px] font-bold text-theme-muted">30ml</div>
              <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
                {pickSummary.sizeTotals['30ml']}
              </div>
            </div>
            <div className="rounded-2xl border border-theme bg-theme-card p-4">
              <div className="text-[11px] font-bold text-theme-muted">50ml</div>
              <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
                {pickSummary.sizeTotals['50ml']}
              </div>
            </div>
            <div className="rounded-2xl border border-theme bg-theme-card p-4 col-span-2 sm:col-span-1">
              <div className="text-[11px] font-bold text-theme-muted">100ml</div>
              <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
                {pickSummary.sizeTotals['100ml']}
              </div>
            </div>
          </div>

          {/* Printable Pick List Card */}
          <div
            id="mh-printable-picklist"
            className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-theme">
              <div>
                <h2 className="text-sm font-extrabold text-theme-primary flex items-center gap-2">
                  <Package className="w-4 h-4 text-theme-gold" />
                  <span>
                    {isAr
                      ? 'قائمة التحضير والتعبئة اليومية (Pick & Pack)'
                      : 'Daily Warehouse Pick & Pack Sheet'}
                  </span>
                </h2>
                <p className="text-[11px] text-theme-muted mt-0.5 tabular-nums">
                  {isAr
                    ? `تم تجهيز ${packedCount} من ${pickSummary.lines.length} أصناف · ${pickSummary.totalParcels} طرد · ${pickSummary.totalBottles} قنينة`
                    : `${packedCount}/${pickSummary.lines.length} lines packed · ${pickSummary.totalParcels} parcels · ${pickSummary.totalBottles} bottles`}
                </p>
              </div>
              <button
                type="button"
                disabled={pickSummary.lines.length === 0}
                onClick={() => setPrintMode('picklist')}
                className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 print:hidden"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isAr ? 'طباعة ورقة التحضير' : 'Print Pick List'}</span>
              </button>
            </div>

            {pickSummary.lines.length === 0 ? (
              <div className="py-10 text-center text-xs text-theme-muted">
                {isAr
                  ? 'لا توجد طلبات مؤكدة جاهزة للتحضير حالياً. قم بتأكيد الطلبات من مركز التأكيد لتظهر هنا تلقائياً.'
                  : 'No confirmed orders ready to pack yet.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {pickSummary.lines.map((line) => {
                  const checked = Boolean(packedKeys[line.key]);
                  return (
                    <div
                      key={line.key}
                      onClick={() =>
                        setPackedKeys((p) => ({ ...p, [line.key]: !p[line.key] }))
                      }
                      className={`py-3 flex items-center justify-between gap-3 cursor-pointer transition-opacity ${
                        checked ? 'opacity-50' : 'opacity-100'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="mt-0.5 text-theme-gold shrink-0 print:hidden">
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-bold text-theme-primary ${
                              checked ? 'line-through' : ''
                            }`}
                          >
                            {line.name}
                          </div>
                          <div className="text-[11px] text-theme-muted flex flex-wrap items-center gap-2 mt-0.5">
                            <span className="font-mono" dir="ltr">
                              {line.displaySku}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-theme-gold">{line.size}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {line.bottleColor === 'beige'
                                ? isAr
                                  ? 'زجاجة بيج'
                                  : 'Beige Bottle'
                                : isAr
                                  ? 'زجاجة سوداء'
                                  : 'Black Bottle'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[10px]" dir="ltr">
                              {line.orderCodes.slice(0, 4).join(', ')}
                              {line.orderCodes.length > 4
                                ? ` +${line.orderCodes.length - 4}`
                                : ''}
                            </span>
                          </div>
                          {line.packSummary && (
                            <div className="text-[11px] text-theme-gold mt-1">
                              {line.packSummary}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-end shrink-0">
                        <div className="font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
                          ×{line.qty}
                        </div>
                        <div className="text-[10px] text-theme-muted">
                          {line.isPack
                            ? isAr
                              ? 'باقة (4 قنينات)'
                              : '4-Pack'
                            : isAr
                              ? 'قنينة'
                              : 'bottle(s)'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Gift Cards to Handwrite */}
            {pickSummary.giftNotes.length > 0 && (
              <div className="pt-4 border-t border-theme space-y-2">
                <div className="text-xs font-extrabold text-theme-gold flex items-center gap-1.5">
                  <Gift className="w-4 h-4" />
                  <span>
                    {isAr
                      ? `بطاقات إهداء للكتابة اليدوية (${pickSummary.giftNotes.length})`
                      : `Gift Cards to Write (${pickSummary.giftNotes.length})`}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {pickSummary.giftNotes.map((g) => (
                    <div
                      key={g.orderId}
                      className="rounded-xl border border-theme bg-theme-elevated p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] text-theme-muted">
                        <span className="font-bold text-theme-primary">{g.customerName}</span>
                        <span className="font-mono" dir="ltr">
                          #{g.orderId}
                        </span>
                      </div>
                      <p className="text-theme-gold leading-relaxed">“{g.note}”</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-VIEW 2: BULK THERMAL 10x15 SHIPPING LABELS                    */}
      {/* ================================================================= */}
      {subView === 'labels' && (
        <div className="space-y-4">
          {/* Selector & Print Toolbar */}
          <div className="rounded-2xl border border-theme bg-theme-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSelectAllEligible}
                className="px-3 py-1.5 rounded-xl border border-theme bg-theme-elevated text-xs font-bold text-theme-primary hover:border-[#D4AF37] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5 text-theme-gold" />
                <span>
                  {selectedIds.length === eligibleOrders.length && eligibleOrders.length > 0
                    ? isAr
                      ? 'إلغاء تحديد الكل'
                      : 'Deselect All'
                    : isAr
                      ? `تحديد الكل (${eligibleOrders.length})`
                      : `Select All (${eligibleOrders.length})`}
                </span>
              </button>
              <span className="text-xs text-theme-muted tabular-nums">
                {isAr
                  ? `سيتم طباعة ${activeOrders.length} ملصق شحن 10×15 سم`
                  : `${activeOrders.length} thermal 10×15 labels ready`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onMoveOrdersToStage && activeOrders.length > 0 && (
                <>
                  <button
                    type="button"
                    disabled={movingStage}
                    onClick={async () => {
                      setMovingStage(true);
                      await onMoveOrdersToStage(
                        activeOrders.map((o) => o.id),
                        'قيد التغليف'
                      );
                      setMovingStage(false);
                    }}
                    className="px-3 py-2 rounded-xl border border-teal-500/40 bg-teal-500/12 text-teal-400 hover:bg-teal-500/20 text-xs font-bold cursor-pointer disabled:opacity-45"
                  >
                    {isAr ? 'نقل إلى قيد التغليف' : 'Mark Packaging'}
                  </button>
                  <button
                    type="button"
                    disabled={movingStage}
                    onClick={async () => {
                      setMovingStage(true);
                      await onMoveOrdersToStage(
                        activeOrders.map((o) => o.id),
                        'قيد التوصيل'
                      );
                      setMovingStage(false);
                    }}
                    className="px-3 py-2 rounded-xl border border-indigo-500/40 bg-indigo-500/12 text-indigo-400 hover:bg-indigo-500/20 text-xs font-bold cursor-pointer disabled:opacity-45"
                  >
                    {isAr ? 'نقل إلى قيد التوصيل' : 'Mark Shipped'}
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={activeOrders.length === 0}
                onClick={() => {
                  onLogBatchPrint?.(activeOrders);
                  setPrintMode('labels');
                }}
                className="btn-gold px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Printer className="w-4 h-4" />
                <span>
                  {isAr
                    ? `طباعة ${activeOrders.length} بوليصة دفعة واحدة`
                    : `Print ${activeOrders.length} Labels`}
                </span>
              </button>
            </div>
          </div>

          {/* Quick Selection Checklist */}
          {eligibleOrders.length > 0 && (
            <div className="rounded-2xl border border-theme bg-theme-card p-3.5 flex flex-wrap items-center gap-2">
              {eligibleOrders.map((o) => {
                const checked = selectedIds.length === 0 || selectedIds.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => toggleSelectOrder(o.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-theme-gold'
                        : 'border-theme bg-theme-elevated text-theme-muted'
                    }`}
                  >
                    <span className="font-mono" dir="ltr">
                      #{o.id}
                    </span>
                    <span>· {o.customer.city}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Thermal 10x15 Printable Labels Grid */}
          {activeOrders.length === 0 ? (
            <div className="rounded-2xl border border-theme bg-theme-card p-10 text-center text-xs text-theme-muted">
              {isAr
                ? 'لا توجد طلبات محددة لطباعة الملصقات.'
                : 'No orders selected for thermal labels.'}
            </div>
          ) : (
            <div
              id="mh-printable-labels"
              className="grid grid-cols-1 md:grid-cols-2 gap-4 print:block"
            >
              {activeOrders.map((order) => (
                <div
                  key={order.id}
                  dir="rtl"
                  className="mh-thermal-label-page bg-white text-[#141210] rounded-xl border-2 border-[#141210] p-4 space-y-3 shadow-sm print:rounded-none print:shadow-none print:mb-0 print:w-[100mm] print:min-h-[145mm] print:mx-auto"
                >
                  {/* Header: Brand + City */}
                  <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-[#141210]">
                    <div>
                      <div className="font-serif-luxury text-base font-extrabold tracking-widest text-[#141210]">
                        MAISON HARMANE
                      </div>
                      <div className="text-[10px] font-mono text-[#4A4238]" dir="ltr">
                        {STORE_CONFIG.whatsappPrimaryDisplay} · {order.date.slice(0, 10)}
                      </div>
                    </div>
                    <div className="px-2.5 py-1 bg-[#141210] text-white text-xs font-extrabold rounded">
                      {order.customer.city}
                    </div>
                  </div>

                  {/* Barcode + Order ID */}
                  <div className="space-y-1 text-center border-b border-dashed border-[#141210]/40 pb-2">
                    <OrderBarcodeSvg code={order.id} />
                    <div className="font-mono text-sm font-extrabold tracking-widest" dir="ltr">
                      #{order.id}
                    </div>
                  </div>

                  {/* Recipient Details */}
                  <div className="space-y-1 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] font-bold text-[#5B5246]">المرسل إليه:</span>
                      <span className="text-sm font-extrabold text-[#141210]">
                        {order.customer.name}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] font-bold text-[#5B5246]">الهاتف:</span>
                      <span className="font-mono text-sm font-extrabold text-[#141210]" dir="ltr">
                        {order.customer.phone}
                      </span>
                    </div>
                    <div className="pt-1 text-xs font-semibold text-[#141210] leading-snug">
                      {order.customer.city} — {order.customer.address}
                    </div>
                  </div>

                  {/* Items List + Full 4-Pack Perfumes Breakdown */}
                  <div className="border-t border-b border-[#141210]/30 py-2 space-y-1.5 text-[11px]">
                    <div className="font-extrabold text-[#5B5246]">
                      المحتوى والعطور المختارة (مسموح بالفتح):
                    </div>
                    {order.items.map((item, idx) => {
                      const packPerfumes = parsePackPerfumesList(item.packSummary);
                      return (
                        <div key={idx} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span className="truncate">
                              {item.name} ({item.size})
                            </span>
                            <span className="font-mono shrink-0" dir="ltr">
                              ×{item.qty}
                            </span>
                          </div>
                          {packPerfumes.length > 0 && (
                            <div className="text-[10px] font-bold text-[#3C352C] bg-[#F5EFE6] px-2 py-1 rounded border border-[#D4AF37]/50">
                              {packPerfumes.map((p, i) => `${i + 1}. ${p}`).join(' · ')}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {(order.agentNote || order.customer.giftNote) && (
                      <div className="text-[10px] text-[#4A4238] pt-1">
                        ملاحظة: {order.agentNote || order.customer.giftNote}
                      </div>
                    )}
                  </div>

                  {/* Prominent COD Box */}
                  <div className="flex items-center justify-between bg-[#141210] text-white px-3.5 py-2.5 rounded-lg">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                        COD · الدفع عند الاستلام
                      </div>
                      <div className="text-[10px] opacity-80">
                        {order.shipping === 0 ? 'توصيل مجاني' : `شامل التوصيل (${order.shipping} MAD)`}
                      </div>
                    </div>
                    <div className="font-mono text-xl font-extrabold tabular-nums" dir="ltr">
                      {order.total} MAD
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
