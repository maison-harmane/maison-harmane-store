import { useEffect, useState } from 'react';
import { Check, Copy, MapPin, Phone, Printer, ShieldCheck, X } from 'lucide-react';
import { STORE_CONFIG } from '../data/products';
import type { Language, OrderRecord } from '../types/store';
import { MaisonHarmaneWordmark } from './BrandVisuals';
import { withBuildVersion } from '../utils/assetVersion';

interface OrderInvoiceModalProps {
  order: OrderRecord | null;
  lang: Language;
  onClose: () => void;
}

export function OrderInvoiceModal({
  order,
  lang,
  onClose,
}: OrderInvoiceModalProps) {
  const [copiedSlip, setCopiedSlip] = useState(false);

  // Toggle body print class while invoice modal is open so @media print prints ONLY this sheet
  useEffect(() => {
    if (!order) return;
    document.body.classList.add('mh-printing-invoice');
    return () => {
      document.body.classList.remove('mh-printing-invoice');
    };
  }, [order]);

  if (!order) return null;

  const isAr = lang === 'ar';
  const isFr = lang === 'fr';

  const handlePrint = () => {
    window.print();
  };

  const handleCopyCourierSlip = async () => {
    const itemsLines = order.items
      .map(
        (item) =>
          `- ${item.name} (${item.size} × ${item.qty}) [${item.displaySku}]${
            item.packSummary ? ` => ${item.packSummary}` : ''
          }`
      )
      .join('\n');

    const slipText = [
      `MAISON HARMANE — بطاقة التجهيز والتوصيل`,
      `رقم الطلب: #${order.id}`,
      `التاريخ: ${order.date}`,
      `الزبون: ${order.customer.name}`,
      `الهاتف: ${order.customer.phone}`,
      `المدينة: ${order.customer.city}`,
      `العنوان: ${order.customer.address}`,
      order.customer.giftNote ? `ملاحظة / إهداء: ${order.customer.giftNote}` : null,
      `--- المنتجات ---`,
      itemsLines,
      `----------------`,
      `المجموع الفرعي: ${order.subtotal} MAD`,
      order.discount && order.discount > 0
        ? `الخصم (${order.couponCode || ''}): -${order.discount} MAD`
        : null,
      `التوصيل: ${order.shipping === 0 ? 'مجاني (0 MAD)' : `${order.shipping} MAD`}`,
      `المبلغ المطلوب عند الاستلام (COD): ${order.total} MAD`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(slipText);
      setCopiedSlip(true);
      window.setTimeout(() => setCopiedSlip(false), 2600);
    } catch {
      setCopiedSlip(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto mh-invoice-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] rounded-3xl border border-[#D4AF37]/50 bg-[#110F0C] shadow-2xl flex flex-col overflow-hidden mh-invoice-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Action Toolbar (Hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 border-b border-[#D4AF37]/25 bg-[#16130E] print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <Printer className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-[#F5EFE6] truncate">
              {isAr
                ? `فاتورة وبطاقة تجهيز الطلب #${order.id}`
                : isFr
                  ? `Facture & Bon de livraison #${order.id}`
                  : `Invoice & Packing Slip #${order.id}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyCourierSlip()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/10 hover:bg-[#D4AF37]/20 text-[#E8CC75] text-xs font-bold transition-colors cursor-pointer"
            >
              {copiedSlip ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">
                    {isAr
                      ? 'تم النسخ للموزّع ✓'
                      : isFr
                        ? 'Copié ✓'
                        : 'Copied ✓'}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'نسخ بطاقة الموزّع'
                      : isFr
                        ? 'Copier bon livreur'
                        : 'Copy Courier Slip'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="btn-gold inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {isAr
                  ? 'طباعة الفاتورة / حفظ PDF'
                  : isFr
                    ? 'Imprimer / Enregistrer PDF'
                    : 'Print / Save PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-2 rounded-xl border border-[#D4AF37]/30 text-[#C8BDAE] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Luxury White-Paper Invoice Canvas */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-[#1C1813] print:p-0 print:bg-white">
          <div
            id="mh-printable-invoice"
            dir={isAr ? 'rtl' : 'ltr'}
            className="mx-auto max-w-[740px] bg-white text-[#141210] rounded-2xl border border-[#D4AF37]/45 shadow-xl p-5 sm:p-8 space-y-6"
          >
            {/* Brand & Invoice Meta Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 border-[#D4AF37]">
              <div className="flex items-center gap-3.5">
                <img
                  src={withBuildVersion('/assets/hero/monogram.webp')}
                  alt="Maison Harmane Monogram"
                  className="w-14 h-14 object-contain rounded-xl bg-[#0D0B08] p-1.5 border border-[#D4AF37]/60 shrink-0"
                />
                <div>
                  <MaisonHarmaneWordmark className="h-10 sm:h-11 w-auto text-[#141210]" />
                  <div className="text-[11px] font-bold text-[#9C7418] tracking-wide mt-0.5">
                    {isAr
                      ? 'دار حرمن · عطور مغربية فاخرة · Extrait de Parfum'
                      : 'Haute Parfumerie Marocaine · Extrait de Parfum'}
                  </div>
                  <div
                    className="text-[11px] text-[#5B5246] mt-0.5 flex flex-wrap items-center gap-2"
                    dir="ltr"
                  >
                    <span>{STORE_CONFIG.websiteDisplay}</span>
                    <span>·</span>
                    <span>{STORE_CONFIG.whatsappPrimaryDisplay}</span>
                  </div>
                </div>
              </div>

              <div className="text-start sm:text-end space-y-1">
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#9C7418]">
                  {isAr
                    ? 'فاتورة رسمية وبطاقة تجهيز'
                    : isFr
                      ? 'FACTURE & BON DE LIVRAISON'
                      : 'OFFICIAL INVOICE & PACKING SLIP'}
                </div>
                <div
                  className="font-mono text-lg font-extrabold text-[#141210] tabular-nums"
                  dir="ltr"
                >
                  #{order.id}
                </div>
                <div
                  className="text-[11px] text-[#5B5246] font-mono tabular-nums"
                  dir="ltr"
                >
                  {order.date}
                </div>
                <div className="inline-block px-2.5 py-0.5 rounded-md border border-[#D4AF37] bg-[#FAF4E4] text-[11px] font-extrabold text-[#7D5B0E]">
                  {order.status}
                </div>
              </div>
            </div>

            {/* Customer & Courier COD Dispatch Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#E5DAC6] bg-[#FCF9F3] p-4 space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#9C7418]">
                  {isAr
                    ? 'بيانات الزبون وعنوان التوصيل'
                    : isFr
                      ? 'Destinataire & Livraison'
                      : 'Recipient & Delivery'}
                </div>
                <div className="text-sm font-extrabold text-[#141210]">
                  {order.customer.name}
                </div>
                <div
                  className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#141210]"
                  dir="ltr"
                >
                  <Phone className="w-3.5 h-3.5 text-[#9C7418] shrink-0" />
                  <span>{order.customer.phone}</span>
                </div>
                <div className="flex items-start gap-1.5 text-xs text-[#3C352C] leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 text-[#9C7418] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#141210]">{order.customer.city}</strong> —{' '}
                    {order.customer.address}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#D4AF37]/70 bg-[#FAF4E4] p-4 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7D5B0E]">
                    {isAr
                      ? 'طريقة الدفع والتحصيل للموزّع'
                      : isFr
                        ? 'Paiement à la livraison (COD)'
                        : 'Cash on Delivery (COD)'}
                  </div>
                  <div className="text-xs text-[#4A4238] mt-1 font-semibold">
                    {isAr
                      ? 'الدفع نقداً عند الاستلام بعد المعاينة'
                      : isFr
                        ? 'Paiement en espèces à la réception'
                        : 'Cash upon delivery after inspection'}
                  </div>
                </div>
                <div className="pt-2 border-t border-[#D4AF37]/40 flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold text-[#4A4238]">
                    {isAr
                      ? 'المبلغ المطلوب تحصيله:'
                      : isFr
                        ? 'Montant à encaisser :'
                        : 'Amount to Collect:'}
                  </span>
                  <span
                    className="font-mono text-2xl font-extrabold text-[#141210] tabular-nums"
                    dir="ltr"
                  >
                    {order.total} MAD
                  </span>
                </div>
              </div>
            </div>

            {/* Highlighted Gift Note / Reward Tag if Present */}
            {order.customer.giftNote && (
              <div className="rounded-xl border border-[#D4AF37]/60 bg-[#FDF9EE] px-4 py-3 text-xs text-[#3C352C] leading-relaxed">
                <span className="font-extrabold text-[#7D5B0E]">
                  {isAr
                    ? '✦ بطاقة الإهداء / ملاحظات التجهيز: '
                    : isFr
                      ? '✦ Carte cadeau / Note : '
                      : '✦ Gift Card / Packing Note: '}
                </span>
                <span>{order.customer.giftNote}</span>
              </div>
            )}

            {/* Order Items Table */}
            <div className="overflow-hidden rounded-xl border border-[#E5DAC6]">
              <table className="w-full text-xs text-start border-collapse">
                <thead>
                  <tr className="bg-[#141210] text-[#F5EFE6]">
                    <th className="py-2.5 px-3 text-start font-bold">
                      {isAr ? 'العطر / الباقة' : isFr ? 'Produit' : 'Item'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold">
                      {isAr ? 'الحجم والقنينة' : isFr ? 'Format' : 'Size / Bottle'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold">
                      {isAr ? 'الكمية' : isFr ? 'Qté' : 'Qty'}
                    </th>
                    <th className="py-2.5 px-3 text-end font-bold">
                      {isAr ? 'السعر' : isFr ? 'Prix' : 'Price'}
                    </th>
                    <th className="py-2.5 px-3 text-end font-bold">
                      {isAr ? 'المجموع' : isFr ? 'Total' : 'Total'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE4D4]">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.displaySku}-${idx}`} className="bg-white">
                      <td className="py-3 px-3 align-top">
                        <div className="font-bold text-[#141210]">{item.name}</div>
                        <div
                          className="text-[10px] font-mono text-[#706557] mt-0.5"
                          dir="ltr"
                        >
                          SKU: {item.displaySku}
                        </div>
                        {item.packSummary && (
                          <div className="text-[11px] text-[#7D5B0E] bg-[#FAF4E4] border border-[#E8D7AC] rounded-lg px-2 py-1 mt-1.5 leading-snug">
                            {item.packSummary}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center align-top whitespace-nowrap text-[#3C352C] font-semibold">
                        <div>{item.size}</div>
                        <div className="text-[10px] text-[#706557]">
                          {item.bottleColor === 'beige'
                            ? isAr
                              ? 'زجاجة بيج'
                              : 'Beige'
                            : isAr
                              ? 'زجاجة سوداء'
                              : 'Noir'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center align-top font-bold tabular-nums text-[#141210]">
                        ×{item.qty}
                      </td>
                      <td
                        className="py-3 px-3 text-end align-top tabular-nums text-[#3C352C] whitespace-nowrap"
                        dir="ltr"
                      >
                        {item.unitPrice} MAD
                      </td>
                      <td
                        className="py-3 px-3 text-end align-top font-extrabold tabular-nums text-[#141210] whitespace-nowrap"
                        dir="ltr"
                      >
                        {item.unitPrice * item.qty} MAD
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Totals Summary */}
            <div className="flex justify-end">
              <div className="w-full sm:w-72 rounded-xl border border-[#E5DAC6] bg-[#FCF9F3] p-4 space-y-2 text-xs tabular-nums">
                <div className="flex items-center justify-between text-[#4A4238]">
                  <span>
                    {isAr
                      ? 'المجموع الفرعي'
                      : isFr
                        ? 'Sous-total'
                        : 'Subtotal'}
                  </span>
                  <span className="font-bold text-[#141210]" dir="ltr">
                    {order.subtotal} MAD
                  </span>
                </div>

                {order.discount && order.discount > 0 && (
                  <div className="flex items-center justify-between text-[#0F7A43] font-bold">
                    <span>
                      {isAr ? 'خصم الكوبون' : isFr ? 'Remise' : 'Discount'}{' '}
                      {order.couponCode ? `(${order.couponCode})` : ''}
                    </span>
                    <span dir="ltr">-{order.discount} MAD</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[#4A4238]">
                  <span>
                    {isAr ? 'رسوم التوصيل' : isFr ? 'Livraison' : 'Shipping'}
                  </span>
                  <span
                    className={`font-bold ${
                      order.shipping === 0 ? 'text-[#0F7A43]' : 'text-[#141210]'
                    }`}
                  >
                    {order.shipping === 0
                      ? isAr
                        ? 'مجاني (0 MAD)'
                        : isFr
                          ? 'Gratuite (0 MAD)'
                          : 'Free (0 MAD)'
                      : `${order.shipping} MAD`}
                  </span>
                </div>

                <div className="pt-2 border-t border-[#D4AF37]/50 flex items-center justify-between text-sm font-extrabold text-[#141210]">
                  <span>
                    {isAr
                      ? 'الإجمالي النهائي (COD)'
                      : isFr
                        ? 'Total à payer (COD)'
                        : 'Grand Total (COD)'}
                  </span>
                  <span className="text-[#7D5B0E] text-base" dir="ltr">
                    {order.total} MAD
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Guarantee & Tracking Note */}
            <div className="pt-4 border-t border-[#E5DAC6] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#5B5246]">
              <div className="inline-flex items-center gap-1.5 font-semibold text-[#141210]">
                <ShieldCheck className="w-4 h-4 text-[#9C7418] shrink-0" />
                <span>
                  {isAr
                    ? 'ضمان دار حرمن: تركيز Extrait de Parfum (30%) · استبدال مضمون خلال 48 ساعة.'
                    : isFr
                      ? 'Garantie Maison Harmane : Extrait de Parfum (30%) · Échange garanti sous 48h.'
                      : 'Maison Harmane Guarantee: Extrait de Parfum (30%) · 48h Exchange Guarantee.'}
                </span>
              </div>
              <div className="font-mono text-[10px] text-[#706557]" dir="ltr">
                {STORE_CONFIG.website}/?track={order.id}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
