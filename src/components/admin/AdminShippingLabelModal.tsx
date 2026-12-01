import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  MapPin,
  Package,
  Phone,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import { STORE_CONFIG } from '../../data/products';
import type { Language, OrderRecord } from '../../types/store';

interface AdminShippingLabelModalProps {
  order: OrderRecord | null;
  lang: Language;
  onClose: () => void;
  onPrinted?: (order: OrderRecord) => void;
}

/** Deterministic Code-style barcode bars from order ID */
function buildBarcodePattern(code: string): number[] {
  const bars: number[] = [2, 1, 2, 1, 1, 2];
  for (let i = 0; i < code.length; i += 1) {
    const ch = code.charCodeAt(i);
    bars.push((ch % 3) + 1);
    bars.push(((ch >> 2) % 2) + 1);
    bars.push(((ch >> 4) % 3) + 1);
    bars.push(1);
  }
  bars.push(2, 1, 1, 2, 2);
  return bars;
}

/** Extracts individual perfumes from a 4-pack summary string */
export function parsePackPerfumesList(packSummary?: string): string[] {
  if (!packSummary || !packSummary.trim()) return [];
  const cleaned = packSummary
    .replace(/^اختيارات الباك:\s*/i, '')
    .replace(/^Pack choices:\s*/i, '')
    .replace(/^Sélection:\s*/i, '')
    .trim();
  return cleaned
    .split(/[+،,|•]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function AdminShippingLabelModal({
  order,
  lang,
  onClose,
  onPrinted,
}: AdminShippingLabelModalProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!order) return;
    document.body.classList.add('mh-printing-shipping-label');
    return () => {
      document.body.classList.remove('mh-printing-shipping-label');
    };
  }, [order]);

  const barcodeBars = useMemo(
    () => (order ? buildBarcodePattern(order.id) : []),
    [order]
  );

  if (!order) return null;

  const totalBottles = order.items.reduce(
    (sum, item) => sum + (item.packSummary ? item.qty * 4 : item.qty),
    0
  );

  const handlePrint = () => {
    onPrinted?.(order);
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  const handleCopyLabelText = async () => {
    const lines = [
      `MAISON HARMANE / ميزون حرمن — بوليصة شحن COD`,
      `رقم الطلب: #${order.id}`,
      `التاريخ: ${order.date}`,
      `الزبون: ${order.customer.name}`,
      `الهاتف: ${order.customer.phone}`,
      `المدينة: ${order.customer.city}`,
      `الحي / العنوان: ${order.customer.address}`,
      `--- العطور المختارة (${totalBottles} قارورة) ---`,
      ...order.items.map((item) => {
        const packList = parsePackPerfumesList(item.packSummary);
        if (packList.length > 0) {
          return `• ${item.name} (${item.size} × ${item.qty}): ${packList.join(' + ')}`;
        }
        return `• ${item.name} (${item.size} × ${item.qty}) [${item.displaySku}]`;
      }),
      order.agentNote ? `ملاحظة التأكيد: ${order.agentNote}` : null,
      order.customer.giftNote ? `ملاحظة الزبون: ${order.customer.giftNote}` : null,
      `المبلغ الواجب تحصيله عند الاستلام (COD): ${order.total} درهم`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[94vh] rounded-3xl border border-[#D4AF37]/50 bg-[#0D0C0A] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Controls (Hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-[#D4AF37]/25 bg-[#12100D] print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <Package className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span className="text-xs sm:text-sm font-extrabold text-[#F5EFE6] truncate">
              {isAr
                ? `بوليصة شحن وملصق تحضير #${order.id}`
                : `Shipping Label #${order.id}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyLabelText()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 hover:bg-[#D4AF37]/20 text-[#E8CC75] text-xs font-bold cursor-pointer transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">
                    {isAr ? 'تم النسخ' : 'Copied'}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{isAr ? 'نسخ للموزّع' : 'Copy'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="btn-gold inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isAr ? 'طباعة البوليصة' : 'Print Label'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close shipping label"
              className="p-1.5 rounded-xl border border-[#D4AF37]/30 text-[#C8BDAE] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Label Surface */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#171410] print:p-0 print:bg-white">
          <div
            id="mh-printable-shipping-label"
            dir={isAr ? 'rtl' : 'ltr'}
            className="mx-auto max-w-[440px] bg-white text-[#141210] rounded-2xl border-2 border-[#141210] p-5 space-y-4 shadow-xl print:shadow-none print:rounded-none print:max-w-full"
          >
            {/* Brand Header + Order ID */}
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b-2 border-[#141210]">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/aistudio/download__1__15c95f50.png"
                  alt="Maison Harmane"
                  className="w-11 h-11 object-contain rounded-lg bg-[#0D0B08] p-1 border border-[#D4AF37] shrink-0"
                />
                <div>
                  <div className="font-serif-luxury text-base font-extrabold tracking-wider text-[#141210]">
                    MAISON HARMANE
                  </div>
                  <div className="text-[11px] font-bold text-[#7D5B0E]">
                    ميزون حرمن · Extrait de Parfum
                  </div>
                  <div className="text-[10px] text-[#5B5246] font-mono" dir="ltr">
                    {STORE_CONFIG.whatsappPrimaryDisplay}
                  </div>
                </div>
              </div>

              <div className="text-end">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#7D5B0E]">
                  {isAr ? 'بوليصة شحن COD' : 'COD SHIPPING LABEL'}
                </div>
                <div
                  className="font-mono text-sm font-black text-[#141210] tabular-nums mt-0.5"
                  dir="ltr"
                >
                  #{order.id}
                </div>
                <div className="text-[10px] font-mono text-[#5B5246] tabular-nums" dir="ltr">
                  {order.date}
                </div>
              </div>
            </div>

            {/* Destination City + Customer Contact Block */}
            <div className="grid grid-cols-1 gap-2.5 rounded-xl border-2 border-[#141210] bg-[#FAF7F0] p-3.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D8CCB8]">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7D5B0E]">
                  {isAr ? 'المدينة والوجهة' : 'DESTINATION CITY'}
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-[#141210] text-[#F5EFE6] text-xs font-extrabold">
                  {order.customer.city}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5B5246]">
                    {isAr ? 'الزبون:' : 'Recipient:'}
                  </span>
                  <span className="text-sm font-black text-[#141210]">
                    {order.customer.name}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5B5246] inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#7D5B0E]" />
                    <span>{isAr ? 'الهاتف:' : 'Phone:'}</span>
                  </span>
                  <span
                    className="font-mono text-sm font-black text-[#141210] tabular-nums"
                    dir="ltr"
                  >
                    {order.customer.phone}
                  </span>
                </div>

                <div className="pt-1.5 border-t border-dashed border-[#D8CCB8] flex items-start gap-1.5 text-xs text-[#2B251E] leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 text-[#7D5B0E] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold text-[#141210]">
                      {isAr ? 'الحي والعنوان: ' : 'Address: '}
                    </span>
                    <span>{order.customer.address}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Itemized Perfumes & 4-Pack Breakdown for Packing Team */}
            <div className="rounded-xl border border-[#C9B99B] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E5DAC6]">
                <span className="text-[11px] font-extrabold text-[#141210] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#9C7418]" />
                  <span>{isAr ? 'العطور المختارة للتحضير' : 'Selected Fragrances'}</span>
                </span>
                <span className="text-[10px] font-extrabold text-[#7D5B0E] tabular-nums">
                  {totalBottles} {isAr ? 'قارورة' : 'bottles'}
                </span>
              </div>

              <div className="space-y-2">
                {order.items.map((item, idx) => {
                  const packPerfumes = parsePackPerfumesList(item.packSummary);
                  return (
                    <div
                      key={`${item.displaySku}-${idx}`}
                      className="rounded-lg border border-[#E5DAC6] bg-[#FCF9F3] px-3 py-2 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div className="font-extrabold text-[#141210]">
                          {item.name}
                        </div>
                        <div
                          className="font-mono text-[11px] font-extrabold text-[#7D5B0E] whitespace-nowrap tabular-nums"
                          dir="ltr"
                        >
                          {item.size} × {item.qty}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-[#5B5246]">
                        <span className="font-mono" dir="ltr">
                          SKU: {item.displaySku}
                        </span>
                        <span>
                          {item.bottleColor === 'beige'
                            ? isAr
                              ? 'قنينة بيج'
                              : 'Beige'
                            : isAr
                              ? 'قنينة سوداء'
                              : 'Black'}
                        </span>
                      </div>

                      {packPerfumes.length > 0 && (
                        <div className="pt-1.5 border-t border-dashed border-[#DFC994] space-y-1">
                          <div className="text-[10px] font-extrabold text-[#7D5B0E]">
                            {isAr ? 'محتويات الباقة (عطور 30ml):' : 'Pack Contents:'}
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            {packPerfumes.map((perfName, pIdx) => (
                              <div
                                key={pIdx}
                                className="text-[11px] font-bold text-[#141210] bg-white border border-[#E8D7AC] rounded px-2 py-0.5 truncate"
                              >
                                {pIdx + 1}. {perfName}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {(order.agentNote || order.customer.giftNote) && (
                <div className="rounded-lg border border-[#D4AF37] bg-[#FAF4E4] px-3 py-2 text-[11px] text-[#3C352C] space-y-0.5">
                  {order.agentNote && (
                    <div>
                      <strong className="text-[#7D5B0E]">
                        {isAr ? 'ملاحظة التأكيد: ' : 'Note: '}
                      </strong>
                      {order.agentNote}
                    </div>
                  )}
                  {order.customer.giftNote && (
                    <div>
                      <strong className="text-[#7D5B0E]">
                        {isAr ? 'بطاقة إهداء: ' : 'Gift: '}
                      </strong>
                      {order.customer.giftNote}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* High-Contrast COD Amount to Collect Box */}
            <div className="rounded-xl bg-[#141210] text-white p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#E8CC75]">
                  {isAr ? 'المبلغ الواجب تحصيله عند الاستلام' : 'COD AMOUNT TO COLLECT'}
                </div>
                <div className="text-[11px] text-[#C8BDAE] mt-0.5">
                  {order.shipping === 0
                    ? isAr
                      ? 'شحن مجاني مشمول في العرض'
                      : 'Free shipping included'
                    : isAr
                      ? `شامل التوصيل (${order.shipping} درهم)`
                      : `Includes shipping (${order.shipping} MAD)`}
                </div>
              </div>
              <div
                className="font-mono text-2xl font-black text-[#F3D57C] tabular-nums whitespace-nowrap"
                dir="ltr"
              >
                {order.total} MAD
              </div>
            </div>

            {/* Barcode + Footer */}
            <div className="pt-2 border-t border-dashed border-[#C9B99B] flex flex-col items-center gap-1.5">
              <div
                className="flex items-stretch justify-center h-10 w-full max-w-[290px]"
                aria-hidden="true"
              >
                {barcodeBars.map((w, idx) => (
                  <span
                    key={idx}
                    style={{
                      flexGrow: w,
                      backgroundColor: idx % 2 === 0 ? '#141210' : 'transparent',
                    }}
                  />
                ))}
              </div>
              <div className="w-full flex items-center justify-between text-[10px] font-mono text-[#5B5246]" dir="ltr">
                <span>#{order.id}</span>
                <span>{STORE_CONFIG.websiteDisplay}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
