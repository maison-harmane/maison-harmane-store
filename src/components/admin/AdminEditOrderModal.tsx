import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  MapPin,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { PERFUMES, STORE_CONFIG } from '../../data/products';
import type {
  BottleColor,
  BottleSize,
  Language,
  OrderRecord,
} from '../../types/store';

const SIZE_PRICES = STORE_CONFIG.prices;

interface AdminEditOrderModalProps {
  order: OrderRecord | null;
  lang: Language;
  defaultShippingFee: number;
  onClose: () => void;
  onSaveOrderEdit: (params: {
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
}

const MOROCCAN_CITIES = [
  'الدار البيضاء',
  'الرباط',
  'مراكش',
  'طنجة',
  'فاس',
  'أكادير',
  'مكناس',
  'وجدة',
  'القنيطرة',
  'تطوان',
  'سلا',
  'المحمدية',
  'الجديدة',
  'بني ملال',
  'الناظور',
  'آسفي',
  'خريبكة',
  'سطات',
];

function computeSmartShipping(city: string, subtotal: number, fallbackFee: number): number {
  if (subtotal >= 200) return 0;
  const c = city.trim().toLowerCase();
  if (
    c.includes('دار البيضاء') ||
    c.includes('الدار البيضاء') ||
    c.includes('casablanca') ||
    c === 'casa'
  ) {
    return 15;
  }
  return fallbackFee > 0 ? fallbackFee : 40;
}

export function AdminEditOrderModal({
  order,
  lang,
  defaultShippingFee,
  onClose,
  onSaveOrderEdit,
}: AdminEditOrderModalProps) {
  const isAr = lang === 'ar';

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [giftNote, setGiftNote] = useState('');
  const [items, setItems] = useState<OrderRecord['items']>([]);
  const [shippingOverride, setShippingOverride] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  // Add single perfume controls
  const [addSku, setAddSku] = useState(PERFUMES[0]?.sku || '');
  const [addSize, setAddSize] = useState<BottleSize>('30ml');

  // 1-Click 4-Pack Upsell Builder
  const [showUpsellBuilder, setShowUpsellBuilder] = useState(false);
  const [upsellPicks, setUpsellPicks] = useState<string[]>([]);

  useEffect(() => {
    if (!order) return;
    setCustomerName(order.customer.name);
    setCustomerPhone(order.customer.phone);
    setCustomerCity(order.customer.city);
    setCustomerAddress(order.customer.address);
    setGiftNote(order.customer.giftNote || '');
    setItems(order.items.map((item) => ({ ...item })));
    setShippingOverride(null);
    setShowUpsellBuilder(false);

    // Pre-populate first ordered perfume in upsell picks
    const firstItemName = order.items[0]?.name || '';
    const matchedPerf = PERFUMES.find(
      (p) =>
        p.name.toLowerCase() === firstItemName.toLowerCase() ||
        p.sku === order.items[0]?.displaySku
    );
    const defaultTop = [
      matchedPerf?.sku || PERFUMES[0].sku,
      PERFUMES[1]?.sku || PERFUMES[0].sku,
      PERFUMES[2]?.sku || PERFUMES[0].sku,
      PERFUMES[3]?.sku || PERFUMES[0].sku,
    ];
    setUpsellPicks(defaultTop);
  }, [order]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
    [items]
  );

  const autoShipping = useMemo(
    () => computeSmartShipping(customerCity, subtotal, defaultShippingFee),
    [customerCity, subtotal, defaultShippingFee]
  );

  const shipping = shippingOverride !== null ? shippingOverride : autoShipping;
  const discount = order?.couponCode
    ? Math.min(subtotal, Math.max(0, Math.round(order.discount || 0)))
    : 0;
  const total = Math.max(0, subtotal - discount + shipping);

  if (!order) return null;

  const handleAddSingleItem = () => {
    const perf = PERFUMES.find((p) => p.sku === addSku);
    if (!perf) return;
    const price = SIZE_PRICES[addSize] || 50;
    setItems((prev) => [
      ...prev,
      {
        name: perf.name,
        displaySku: perf.displaySku || perf.sku,
        size: addSize,
        bottleColor: perf.defaultBottle,
        qty: 1,
        unitPrice: price,
      },
    ]);
    setShippingOverride(null);
  };

  const handleApplyUpsellPack = () => {
    const selectedNames = upsellPicks
      .slice(0, 4)
      .map((sku) => PERFUMES.find((p) => p.sku === sku)?.name || sku);
    const packItem: OrderRecord['items'][number] = {
      name: 'باقة 4 عطور × 30ml (ترقية هاتفية)',
      displaySku: 'PACK-4X30',
      size: '30ml',
      bottleColor: 'black',
      qty: 1,
      unitPrice: 200,
      packSummary: selectedNames.join(' + '),
    };
    setItems([packItem]);
    setShippingOverride(0);
    setShowUpsellBuilder(false);
  };

  const handleUpdateItemSize = (idx: number, nextSize: BottleSize) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const isPack = Boolean(item.packSummary);
        return {
          ...item,
          size: nextSize,
          unitPrice: isPack ? item.unitPrice : SIZE_PRICES[nextSize] || item.unitPrice,
        };
      })
    );
    setShippingOverride(null);
  };

  const handleUpdateItemColor = (idx: number, nextColor: BottleColor) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, bottleColor: nextColor } : item))
    );
  };

  const handleUpdateItemQty = (idx: number, delta: number) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, qty: Math.max(1, Math.min(20, item.qty + delta)) } : item
      )
    );
    setShippingOverride(null);
  };

  const handleRemoveItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setShippingOverride(null);
  };

  const handleSave = async () => {
    if (
      customerName.trim().length < 2 ||
      customerPhone.trim().length < 8 ||
      customerCity.trim().length < 2 ||
      customerAddress.trim().length < 2 ||
      items.length === 0 ||
      subtotal < 50
    ) {
      return;
    }

    const hadPack = order.items.some((i) => Boolean(i.packSummary));
    const hasPackNow = items.some((i) => Boolean(i.packSummary));
    const upsellDiff = total - order.total;
    const changeSummary =
      !hadPack && hasPackNow
        ? `ترقية هاتفية لباقة 4×30ml (${order.total} ← ${total} MAD)`
        : upsellDiff !== 0
          ? `تعديل الطلب (${order.total} ← ${total} MAD · ${customerCity.trim()})`
          : `تصحيح بيانات الزبون/العنوان (${customerCity.trim()})`;

    setSaving(true);
    try {
      await onSaveOrderEdit({
        order,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerCity: customerCity.trim(),
        customerAddress: customerAddress.trim(),
        giftNote: giftNote.trim(),
        items,
        subtotal,
        shipping,
        discount,
        changeSummary,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const canSave =
    customerName.trim().length >= 2 &&
    customerPhone.trim().length >= 8 &&
    customerCity.trim().length >= 2 &&
    customerAddress.trim().length >= 2 &&
    items.length > 0 &&
    subtotal >= 50;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-3xl border border-theme-strong bg-theme-card shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-theme bg-theme-elevated flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-extrabold text-theme-gold">
              {isAr ? 'تعديل الطلب والـ Upsell أثناء المكالمة' : 'Edit Order & Phone Upsell'}
            </div>
            <h3 className="font-mono text-sm sm:text-base font-black text-theme-primary" dir="ltr">
              #{order.id}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* 1-Click Phone Upsell Callout */}
          <div className="rounded-2xl border border-[#D4AF37]/45 bg-[#D4AF37]/8 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {isAr
                    ? 'ترقية سريعة أثناء الاتصال: باقة 4 عطور × 30ml بـ 200 درهم + شحن مجاني!'
                    : '1-Click Phone Upsell: 4×30ml Pack for 200 MAD + Free Shipping!'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowUpsellBuilder((v) => !v)}
                className="btn-gold px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer"
              >
                {showUpsellBuilder
                  ? isAr
                    ? 'إخفاء اختيار العطور'
                    : 'Hide Picker'
                  : isAr
                    ? 'ترقية إلى باقة 4×30ml ✦'
                    : 'Upgrade to 4-Pack ✦'}
              </button>
            </div>

            {showUpsellBuilder && (
              <div className="pt-2 border-t border-[#D4AF37]/25 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[0, 1, 2, 3].map((slotIdx) => (
                    <label key={slotIdx} className="space-y-1">
                      <span className="text-[10px] font-bold text-theme-muted">
                        {isAr ? `العطر #${slotIdx + 1} (30ml)` : `Perfume #${slotIdx + 1}`}
                      </span>
                      <select
                        value={upsellPicks[slotIdx] || PERFUMES[0].sku}
                        onChange={(e) =>
                          setUpsellPicks((prev) =>
                            prev.map((val, i) => (i === slotIdx ? e.target.value : val))
                          )
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
                      >
                        {PERFUMES.map((p) => (
                          <option key={p.sku} value={p.sku}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleApplyUpsellPack}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? 'اعتماد باقة 4×30ml (200 MAD + شحن مجاني)'
                        : 'Apply 4×30ml Pack (200 MAD)'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Customer Details */}
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold text-theme-primary flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-theme-gold" />
              <span>{isAr ? 'بيانات الزبون والعنوان' : 'Customer & Delivery Info'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-theme-muted">
                  {isAr ? 'الاسم الكامل' : 'Customer Name'}
                </span>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-bold text-theme-muted flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  <span>{isAr ? 'رقم الهاتف' : 'Phone'}</span>
                </span>
                <input
                  type="tel"
                  dir="ltr"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary focus:outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-bold text-theme-muted flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>{isAr ? 'المدينة المغربية' : 'Moroccan City'}</span>
                </span>
                <input
                  type="text"
                  list="mh-moroccan-cities"
                  value={customerCity}
                  onChange={(e) => {
                    setCustomerCity(e.target.value);
                    setShippingOverride(null);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
                />
                <datalist id="mh-moroccan-cities">
                  {MOROCCAN_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-bold text-theme-muted">
                  {isAr ? 'العنوان / الحي بالتفصيل' : 'Street / Neighborhood'}
                </span>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'بطاقة إهداء (اختياري)' : 'Gift Card Note (Optional)'}
              </span>
              <input
                type="text"
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                placeholder={isAr ? 'رسالة إهداء مرفقة مع الطرد...' : 'Optional gift message...'}
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
              />
            </label>
          </div>

          {/* Items Editor */}
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold text-theme-primary">
              {isAr ? `العطور المختارة (${items.length})` : `Order Items (${items.length})`}
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => {
                const isPack = Boolean(item.packSummary);
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-theme bg-theme-elevated p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-theme-primary">{item.name}</div>
                      {item.packSummary && (
                        <div className="text-[11px] text-theme-gold mt-0.5">
                          {item.packSummary}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {!isPack && (
                        <select
                          value={item.size}
                          onChange={(e) =>
                            handleUpdateItemSize(idx, e.target.value as BottleSize)
                          }
                          className="px-2 py-1 rounded-lg border border-theme bg-theme-input text-[11px] font-bold text-theme-primary"
                        >
                          <option value="30ml">30ml (50 MAD)</option>
                          <option value="50ml">50ml (80 MAD)</option>
                          <option value="100ml">100ml (120 MAD)</option>
                        </select>
                      )}

                      <select
                        value={item.bottleColor}
                        onChange={(e) =>
                          handleUpdateItemColor(idx, e.target.value as BottleColor)
                        }
                        className="px-2 py-1 rounded-lg border border-theme bg-theme-input text-[11px] font-bold text-theme-secondary"
                      >
                        <option value="black">{isAr ? 'قنينة سوداء' : 'Black'}</option>
                        <option value="beige">{isAr ? 'قنينة بيج' : 'Beige'}</option>
                      </select>

                      <div className="inline-flex items-center rounded-lg border border-theme bg-theme-card">
                        <button
                          type="button"
                          onClick={() => handleUpdateItemQty(idx, -1)}
                          className="px-2 py-1 text-xs font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-2 font-mono text-xs font-bold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateItemQty(idx, 1)}
                          className="px-2 py-1 text-xs font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <span className="font-mono font-extrabold text-theme-gold tabular-nums min-w-[68px] text-end">
                        {item.unitPrice * item.qty} MAD
                      </span>

                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Another Perfume */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <select
                value={addSku}
                onChange={(e) => setAddSku(e.target.value)}
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
              >
                {PERFUMES.map((p) => (
                  <option key={p.sku} value={p.sku}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={addSize}
                onChange={(e) => setAddSize(e.target.value as BottleSize)}
                className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
              >
                <option value="30ml">30ml — 50 MAD</option>
                <option value="50ml">50ml — 80 MAD</option>
                <option value="100ml">100ml — 120 MAD</option>
              </select>
              <button
                type="button"
                onClick={handleAddSingleItem}
                className="px-3.5 py-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/12 text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة عطر' : 'Add Perfume'}</span>
              </button>
            </div>
          </div>

          {/* Totals & Shipping Summary */}
          <div className="rounded-2xl border border-theme-strong bg-theme-elevated p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <div className="text-[10px] text-theme-muted">{isAr ? 'المجموع الفرعي' : 'Subtotal'}</div>
              <div className="font-mono text-base font-extrabold text-theme-primary tabular-nums mt-0.5">
                {subtotal} MAD
              </div>
            </div>
            <div>
              <div className="text-[10px] text-theme-muted">{isAr ? 'رسوم التوصيل (MAD)' : 'Shipping (MAD)'}</div>
              <input
                type="number"
                min={0}
                max={200}
                value={shipping}
                onChange={(e) =>
                  setShippingOverride(Math.max(0, Math.min(200, Number(e.target.value) || 0)))
                }
                className="mt-0.5 w-24 px-2 py-1 rounded-lg border border-theme bg-theme-input font-mono text-xs font-extrabold text-theme-primary tabular-nums"
              />
            </div>
            <div>
              <div className="text-[10px] text-theme-muted">{isAr ? 'السابق / الجديد' : 'Old → New'}</div>
              <div className="font-mono text-sm font-bold text-theme-secondary tabular-nums mt-1">
                {order.total} →{' '}
                <span className={total > order.total ? 'text-emerald-500' : 'text-theme-gold'}>
                  {total} MAD
                </span>
              </div>
            </div>
            <div className="text-end">
              <div className="text-[10px] text-theme-gold font-bold">
                {isAr ? 'الإجمالي عند الاستلام (COD)' : 'Total COD Payable'}
              </div>
              <div className="font-serif-luxury text-xl font-black text-theme-gold tabular-nums">
                {total} MAD
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-theme bg-theme-elevated flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-primary cursor-pointer"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!canSave || saving}
            onClick={() => void handleSave()}
            className="btn-gold px-5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <Check className="w-4 h-4" />
            <span>
              {saving
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : isAr
                  ? 'حفظ تعديلات الطلب والفاتورة'
                  : 'Save Order Changes'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
