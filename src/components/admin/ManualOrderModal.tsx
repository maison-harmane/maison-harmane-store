import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import { MOROCCAN_CITIES, PERFUMES, STORE_CONFIG } from '../../data/products';
import type {
  AbandonedCartRecord,
  BlacklistEntry,
  BottleColor,
  BottleSize,
  Language,
  OrderRecord,
  OrderSource,
} from '../../types/store';
import { normalizeMoroccanPhoneKey } from '../../utils/assetDb';

interface ManualOrderModalProps {
  open: boolean;
  lang: Language;
  defaultShippingFee: number;
  blacklist: BlacklistEntry[];
  existingOrders: OrderRecord[];
  prefillCart?: AbandonedCartRecord | null;
  onClose: () => void;
  onCreateOrder: (params: {
    order: OrderRecord;
    orderSource: OrderSource;
    initialStatus: 'جديد' | 'تم التأكيد';
    agentNote?: string;
    recoveredCartId?: string;
  }) => Promise<void>;
}

interface DraftLine {
  sku: string;
  size: BottleSize;
  bottleColor: BottleColor;
  qty: number;
  unitPrice: number;
}

const SOURCE_OPTIONS: Array<{ id: OrderSource; ar: string; en: string }> = [
  { id: 'whatsapp', ar: 'واتساب', en: 'WhatsApp' },
  { id: 'instagram', ar: 'إنستغرام', en: 'Instagram' },
  { id: 'tiktok', ar: 'تيك توك', en: 'TikTok' },
  { id: 'phone', ar: 'مكالمة هاتفية', en: 'Phone Call' },
  { id: 'storefront', ar: 'المتجر', en: 'Storefront' },
];

export function ManualOrderModal({
  open,
  lang,
  defaultShippingFee,
  blacklist,
  existingOrders,
  prefillCart,
  onClose,
  onCreateOrder,
}: ManualOrderModalProps) {
  const isAr = lang === 'ar';
  const [source, setSource] = useState<OrderSource>('whatsapp');
  const [initialStatus, setInitialStatus] = useState<'جديد' | 'تم التأكيد'>('تم التأكيد');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCity, setCustomerCity] = useState(MOROCCAN_CITIES[0] || 'الدار البيضاء');
  const [customerAddress, setCustomerAddress] = useState('');
  const [giftNote, setGiftNote] = useState('');
  const [agentNote, setAgentNote] = useState('');
  const [shipping, setShipping] = useState<number>(defaultShippingFee);
  const [saving, setSaving] = useState(false);

  const firstPerfume = PERFUMES[0];
  const [lines, setLines] = useState<DraftLine[]>([
    {
      sku: firstPerfume?.sku || 'MH-01',
      size: '50ml',
      bottleColor: firstPerfume?.defaultBottle || 'black',
      qty: 1,
      unitPrice: STORE_CONFIG.prices['50ml'],
    },
  ]);

  useEffect(() => {
    if (!open || !prefillCart) return;
    setSource('whatsapp');
    setInitialStatus('تم التأكيد');
    setCustomerName(prefillCart.customerName || '');
    setCustomerPhone(prefillCart.customerPhone || '');
    if (prefillCart.customerCity) setCustomerCity(prefillCart.customerCity);
    setAgentNote(
      prefillCart.items
        .map((i) => i.packSummary)
        .filter(Boolean)
        .join(' | ') || 'مسترجع من السلة المتروكة'
    );
    if (prefillCart.items.length > 0) {
      setLines(
        prefillCart.items.map((item) => {
          const matched = PERFUMES.find(
            (p) =>
              p.sku === item.displaySku ||
              p.displaySku === item.displaySku ||
              p.name.toLowerCase() === item.name.toLowerCase()
          );
          return {
            sku: matched?.sku || firstPerfume?.sku || 'MH-01',
            size: item.size,
            bottleColor: item.bottleColor,
            qty: Math.max(1, item.qty),
            unitPrice: item.unitPrice,
          };
        })
      );
      setShipping(prefillCart.subtotal >= STORE_CONFIG.freeShippingThreshold ? 0 : defaultShippingFee);
    }
  }, [open, prefillCart, defaultShippingFee, firstPerfume]);

  const phoneRisk = useMemo(() => {
    const key = normalizeMoroccanPhoneKey(customerPhone);
    if (key.length < 8) return null;
    const blocked = blacklist.find((b) => b.phoneKey === key);
    const past = existingOrders.filter(
      (o) => normalizeMoroccanPhoneKey(o.customer.phone) === key
    );
    const retours = past.filter((o) => o.status === 'روتور').length;
    const delivered = past.filter((o) => o.status === 'تم التسليم').length;
    if (!blocked && past.length === 0) return null;
    return { blocked, total: past.length, retours, delivered };
  }, [customerPhone, blacklist, existingOrders]);

  if (!open) return null;

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const totalBottles = lines.reduce((sum, l) => sum + l.qty, 0);
  const effectiveShipping = Math.max(0, Math.min(200, Math.round(shipping)));
  const total = subtotal + effectiveShipping;

  const updateLine = (idx: number, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const next = { ...line, ...patch };
        if (patch.size && patch.unitPrice === undefined) {
          next.unitPrice = STORE_CONFIG.prices[patch.size];
        }
        return next;
      })
    );
  };

  const addLine = () => {
    const nextPerfume = PERFUMES[lines.length % PERFUMES.length] || firstPerfume;
    setLines((prev) => [
      ...prev,
      {
        sku: nextPerfume?.sku || 'MH-01',
        size: '50ml',
        bottleColor: nextPerfume?.defaultBottle || 'black',
        qty: 1,
        unitPrice: STORE_CONFIG.prices['50ml'],
      },
    ]);
    if (totalBottles + 1 >= 2) {
      setShipping(0);
    }
  };

  const removeLine = (idx: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      customerName.trim().length < 2 ||
      customerPhone.trim().length < 8 ||
      customerAddress.trim().length < 2 ||
      subtotal < 50
    ) {
      return;
    }

    setSaving(true);
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const channelPrefix =
      source === 'whatsapp'
        ? 'WA'
        : source === 'instagram'
          ? 'IG'
          : source === 'tiktok'
            ? 'TT'
            : source === 'phone'
              ? 'PH'
              : 'MN';
    const orderId = `MH-${channelPrefix}-${suffix}`;

    const items: OrderRecord['items'] = lines.map((line) => {
      const p = PERFUMES.find((item) => item.sku === line.sku);
      return {
        name: p?.name || line.sku,
        displaySku: p?.displaySku || line.sku,
        size: line.size,
        bottleColor: line.bottleColor,
        qty: Math.max(1, line.qty),
        unitPrice: Math.max(0, Math.round(line.unitPrice)),
      };
    });

    const newOrder: OrderRecord = {
      id: orderId,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      customer: {
        name: customerName.trim(),
        phone: customerPhone.trim(),
        city: customerCity.trim(),
        address: customerAddress.trim(),
        giftNote: giftNote.trim() || undefined,
      },
      items,
      subtotal,
      shipping: effectiveShipping,
      total,
      status: initialStatus,
      orderSource: source,
    };

    try {
      await onCreateOrder({
        order: newOrder,
        orderSource: source,
        initialStatus,
        agentNote: agentNote.trim() || undefined,
        recoveredCartId: prefillCart?.id,
      });
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setGiftNote('');
      setAgentNote('');
      setShipping(defaultShippingFee);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-theme-strong bg-theme-card p-5 sm:p-6 space-y-5 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-theme">
          <div>
            <h2 className="text-base font-extrabold text-theme-primary">
              {isAr ? 'تسجيل طلب يدوي سريع (واتساب / سوشيال)' : 'Quick Manual COD Order'}
            </h2>
            <p className="text-[11px] text-theme-muted mt-0.5">
              {isAr
                ? 'يندمج تلقائياً في المخزون، ملصقات الشحن، وحساب صافي الربح.'
                : 'Syncs live with inventory, thermal labels, and net profit.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl border border-theme text-theme-secondary hover:text-theme-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Channel & Initial Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'مصدر الطلب' : 'Order Channel'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SOURCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSource(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                    source === opt.id
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                      : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                  }`}
                >
                  {isAr ? opt.ar : opt.en}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'حالة الطلب عند الحفظ' : 'Initial Status'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setInitialStatus('تم التأكيد')}
                className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  initialStatus === 'تم التأكيد'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                    : 'border-theme bg-theme-elevated text-theme-secondary'
                }`}
              >
                {isAr ? 'تم التأكيد مباشرة' : 'Confirmed Now'}
              </button>
              <button
                type="button"
                onClick={() => setInitialStatus('جديد')}
                className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  initialStatus === 'جديد'
                    ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                    : 'border-theme bg-theme-elevated text-theme-secondary'
                }`}
              >
                {isAr ? 'جديد (ينتظر اتصال)' : 'New (Pending)'}
              </button>
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'اسم الزبون *' : 'Customer Name *'}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={isAr ? 'الاسم الكامل' : 'Full name'}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'رقم الهاتف / الواتساب *' : 'Phone / WhatsApp *'}
            </label>
            <input
              type="tel"
              required
              minLength={8}
              dir="ltr"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="06 XX XX XX XX"
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'المدينة *' : 'City *'}
            </label>
            <input
              type="text"
              list="mh-manual-cities"
              required
              value={customerCity}
              onChange={(e) => setCustomerCity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />
            <datalist id="mh-manual-cities">
              {MOROCCAN_CITIES.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'العنوان بالتفصيل *' : 'Delivery Address *'}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              placeholder={isAr ? 'الحي، الشارع، رقم العمارة...' : 'Neighborhood, street...'}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        {/* Instant Phone Radar Alert */}
        {phoneRisk && (
          <div
            className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
              phoneRisk.blocked || phoneRisk.retours > 0
                ? 'border-rose-500/50 bg-rose-500/12 text-rose-400'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
            }`}
          >
            {phoneRisk.blocked ? (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>
              {phoneRisk.blocked
                ? isAr
                  ? `تحذير: هذا الرقم موجود في القائمة السوداء (${phoneRisk.blocked.reason})!`
                  : `WARNING: Number is BLACKLISTED (${phoneRisk.blocked.reason})!`
                : isAr
                  ? `زبون سابق: ${phoneRisk.total} طلبات (${phoneRisk.delivered} مُسلّم · ${phoneRisk.retours} روتور)`
                  : `Returning customer: ${phoneRisk.total} orders (${phoneRisk.delivered} delivered · ${phoneRisk.retours} retours)`}
            </span>
          </div>
        )}

        {/* Perfume Lines */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-theme-gold">
              {isAr ? 'العطور والأحجام' : 'Perfumes & Sizes'}
            </label>
            <button
              type="button"
              onClick={addLine}
              className="px-2.5 py-1 rounded-lg border border-theme-strong bg-theme-elevated text-[11px] font-bold text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>{isAr ? 'إضافة عطر آخر' : 'Add Item'}</span>
            </button>
          </div>

          <div className="space-y-2">
            {lines.map((line, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-theme bg-theme-elevated p-3 grid grid-cols-12 gap-2 items-center"
              >
                <select
                  value={line.sku}
                  onChange={(e) => updateLine(idx, { sku: e.target.value })}
                  className="col-span-12 sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                >
                  {PERFUMES.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.name} ({p.displaySku || p.sku})
                    </option>
                  ))}
                </select>

                <select
                  value={line.size}
                  onChange={(e) => updateLine(idx, { size: e.target.value as BottleSize })}
                  className="col-span-4 sm:col-span-2 px-2 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                >
                  <option value="30ml">30ml</option>
                  <option value="50ml">50ml</option>
                  <option value="100ml">100ml</option>
                </select>

                <select
                  value={line.bottleColor}
                  onChange={(e) =>
                    updateLine(idx, { bottleColor: e.target.value as BottleColor })
                  }
                  className="col-span-4 sm:col-span-2 px-2 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                >
                  <option value="black">{isAr ? 'سوداء' : 'Black'}</option>
                  <option value="beige">{isAr ? 'بيج' : 'Beige'}</option>
                </select>

                <input
                  type="number"
                  min={1}
                  max={50}
                  value={line.qty}
                  onChange={(e) => updateLine(idx, { qty: Math.max(1, Number(e.target.value) || 1) })}
                  className="col-span-4 sm:col-span-1 px-2 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-center text-theme-primary tabular-nums"
                  title={isAr ? 'الكمية' : 'Qty'}
                />

                <div className="col-span-10 sm:col-span-2 flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={line.unitPrice}
                    onChange={(e) =>
                      updateLine(idx, { unitPrice: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-gold font-bold tabular-nums"
                    title={isAr ? 'سعر الوحدة MAD' : 'Unit Price MAD'}
                  />
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(idx)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Shipping + Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'رسوم التوصيل (MAD)' : 'Shipping (MAD)'}
            </label>
            <input
              type="number"
              min={0}
              max={200}
              value={shipping}
              onChange={(e) => setShipping(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'رسالة إهداء (اختياري)' : 'Gift Note (optional)'}
            </label>
            <input
              type="text"
              value={giftNote}
              onChange={(e) => setGiftNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-theme-muted block">
              {isAr ? 'ملاحظة للموزّع / الفريق' : 'Internal / Courier Note'}
            </label>
            <input
              type="text"
              value={agentNote}
              onChange={(e) => setAgentNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
            />
          </div>
        </div>

        {/* Summary & Submit */}
        <div className="pt-3 border-t border-theme flex flex-wrap items-center justify-between gap-3">
          <div className="tabular-nums">
            <div className="text-[11px] text-theme-muted">
              {isAr ? 'الإجمالي عند الاستلام (COD)' : 'Grand Total (COD)'}
            </div>
            <div className="font-serif-luxury text-2xl font-bold text-theme-gold">
              {total.toLocaleString('en-US')} MAD
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-primary cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving || subtotal < 50}
              className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>
                {saving
                  ? isAr
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : isAr
                    ? 'حفظ الطلب في النظام'
                    : 'Save COD Order'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
