import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import type { Language, OrderRecord, OrderStatus } from '../../types/store';
import { normalizeMoroccanPhoneKey } from '../../utils/assetDb';

interface AdminBulkCourierImportModalProps {
  open: boolean;
  lang: Language;
  orders: OrderRecord[];
  onClose: () => void;
  onApplyBatchUpdates: (params: {
    updates: Array<{ order: OrderRecord; nextStatus: OrderStatus }>;
    settleDeliveredCash: boolean;
    courierName: string;
  }) => Promise<number>;
}

interface ParsedRow {
  lineNo: number;
  rawIdentifier: string;
  rawStatus: string;
  matchedOrder: OrderRecord | null;
  mappedStatus: OrderStatus | null;
  unchanged: boolean;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function mapCourierStatusText(raw: string): OrderStatus | null {
  const norm = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!norm) return null;

  // Delivered keywords (Arabic / French / English)
  if (
    norm.includes('تم التسليم') ||
    norm.includes('مسلم') ||
    norm.includes('مسلّم') ||
    norm.includes('livre') ||
    norm.includes('delivered') ||
    norm.includes('paye') ||
    norm.includes('paid') ||
    norm.includes('encaisse') ||
    norm.includes('recu')
  ) {
    return 'تم التسليم';
  }

  // Retour / Refused keywords
  if (
    norm.includes('روتور') ||
    norm.includes('مرتجع') ||
    norm.includes('رفض') ||
    norm.includes('retour') ||
    norm.includes('returned') ||
    norm.includes('refus') ||
    norm.includes('echec') ||
    norm.includes('failed') ||
    norm.includes('injoignable')
  ) {
    return 'روتور';
  }

  // Shipped / Out for delivery keywords
  if (
    norm.includes('قيد التوصيل') ||
    norm.includes('خرج للتوصيل') ||
    norm.includes('en cours') ||
    norm.includes('expedie') ||
    norm.includes('shipped') ||
    norm.includes('distribution') ||
    norm.includes('ramasse') ||
    norm.includes('mise en')
  ) {
    return 'قيد التوصيل';
  }

  // Cancelled keywords
  if (
    norm.includes('ملغي') ||
    norm.includes('annule') ||
    norm.includes('cancel')
  ) {
    return 'ملغي';
  }

  return null;
}

export function AdminBulkCourierImportModal({
  open,
  lang,
  orders,
  onClose,
  onApplyBatchUpdates,
}: AdminBulkCourierImportModalProps) {
  const isAr = lang === 'ar';
  const [rawText, setRawText] = useState('');
  const [courierName, setCourierName] = useState('Ozons Express');
  const [settleDeliveredCash, setSettleDeliveredCash] = useState(true);
  const [applying, setApplying] = useState(false);

  const orderIndexes = useMemo(() => {
    const byCode = new Map<string, OrderRecord>();
    const byPhone = new Map<string, OrderRecord>();
    for (const o of orders) {
      byCode.set(o.id.toUpperCase(), o);
      const pKey = normalizeMoroccanPhoneKey(o.customer.phone);
      // Keep the most recent non-cancelled order for each phone
      if (pKey.length >= 8 && !byPhone.has(pKey)) {
        byPhone.set(pKey, o);
      }
    }
    return { byCode, byPhone };
  }, [orders]);

  const parsedRows = useMemo<ParsedRow[]>(() => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return [];

    // Auto-detect delimiter from first non-empty line
    const sample = lines[0];
    const delimiter =
      sample.includes('\t')
        ? '\t'
        : sample.split(';').length > sample.split(',').length
          ? ';'
          : ',';

    const rows: ParsedRow[] = [];
    const seenOrderIds = new Set<string>();

    lines.forEach((line, idx) => {
      const cells = splitCsvLine(line, delimiter);
      if (cells.length === 0) return;

      // Skip obvious header line
      const joinedLower = line.toLowerCase();
      if (
        idx === 0 &&
        (joinedLower.includes('destinataire') ||
          joinedLower.includes('order_code') ||
          joinedLower.includes('statut') ||
          joinedLower.includes('رقم الطلب'))
      ) {
        return;
      }

      // Find order code (MH-...) or Moroccan phone across all columns
      let matchedOrder: OrderRecord | null = null;
      let rawIdentifier = cells[0] || '';

      for (const cell of cells) {
        const codeMatch = cell.toUpperCase().match(/MH-[A-Z0-9-]+/);
        if (codeMatch) {
          rawIdentifier = codeMatch[0];
          const found = orderIndexes.byCode.get(codeMatch[0]);
          if (found) {
            matchedOrder = found;
            break;
          }
        }
      }

      if (!matchedOrder) {
        for (const cell of cells) {
          const pKey = normalizeMoroccanPhoneKey(cell);
          if (pKey.length >= 9) {
            const found = orderIndexes.byPhone.get(pKey);
            if (found) {
              rawIdentifier = cell;
              matchedOrder = found;
              break;
            }
          }
        }
      }

      // Find status across all columns
      let mappedStatus: OrderStatus | null = null;
      let rawStatus = '';
      for (const cell of cells) {
        const mapped = mapCourierStatusText(cell);
        if (mapped) {
          mappedStatus = mapped;
          rawStatus = cell;
          break;
        }
      }

      if (matchedOrder && seenOrderIds.has(matchedOrder.id)) {
        return;
      }
      if (matchedOrder) {
        seenOrderIds.add(matchedOrder.id);
      }

      rows.push({
        lineNo: idx + 1,
        rawIdentifier,
        rawStatus: rawStatus || cells[cells.length - 1] || '—',
        matchedOrder,
        mappedStatus,
        unchanged: Boolean(matchedOrder && mappedStatus && matchedOrder.status === mappedStatus),
      });
    });

    return rows;
  }, [rawText, orderIndexes]);

  const actionableUpdates = useMemo(
    () =>
      parsedRows
        .filter((r) => r.matchedOrder && r.mappedStatus && !r.unchanged)
        .map((r) => ({
          order: r.matchedOrder!,
          nextStatus: r.mappedStatus!,
        })),
    [parsedRows]
  );

  const summary = useMemo(() => {
    let delivered = 0;
    let returned = 0;
    let shipped = 0;
    let unmatched = 0;
    let unchanged = 0;

    for (const r of parsedRows) {
      if (!r.matchedOrder || !r.mappedStatus) {
        unmatched += 1;
      } else if (r.unchanged) {
        unchanged += 1;
      } else if (r.mappedStatus === 'تم التسليم') {
        delivered += 1;
      } else if (r.mappedStatus === 'روتور') {
        returned += 1;
      } else if (r.mappedStatus === 'قيد التوصيل') {
        shipped += 1;
      }
    }
    return { delivered, returned, shipped, unmatched, unchanged };
  }, [parsedRows]);

  if (!open) return null;

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApply = async () => {
    if (actionableUpdates.length === 0) return;
    setApplying(true);
    try {
      await onApplyBatchUpdates({
        updates: actionableUpdates,
        settleDeliveredCash,
        courierName,
      });
      setRawText('');
      onClose();
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-3xl border border-theme-strong bg-theme-card shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-theme bg-theme-elevated flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-theme-gold shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-theme-primary">
                {isAr
                  ? 'استيراد حالات شركة التوصيل دفعة واحدة (Bulk CSV Import)'
                  : 'Bulk Courier Status Import (CSV / Excel)'}
              </h3>
              <p className="text-[11px] text-theme-muted">
                {isAr
                  ? 'ارفع ملف Ozons / Cathedis / Sendit / Ameex أو الصق الصفوف لتحديث حالات «تم التسليم» و«روتور» تلقائياً.'
                  : 'Upload or paste rows from Ozons, Cathedis, Sendit, or Ameex to update Delivered & Retour statuses in bulk.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {/* Controls Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#D4AF37]/60 bg-[#D4AF37]/8 text-theme-gold text-xs font-extrabold cursor-pointer hover:bg-[#D4AF37]/15 transition-colors">
              <Upload className="w-4 h-4" />
              <span>{isAr ? 'اختر ملف CSV / TXT' : 'Upload CSV / TXT File'}</span>
              <input
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <select
              value={courierName}
              onChange={(e) => setCourierName(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
            >
              <option value="Ozons Express">Ozons Express</option>
              <option value="Cathedis">Cathedis</option>
              <option value="Sendit">Sendit</option>
              <option value="Ameex">Ameex</option>
              <option value="توصيل مباشر">توصيل مباشر</option>
            </select>

            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-theme bg-theme-elevated text-xs font-bold text-theme-primary cursor-pointer">
              <input
                type="checkbox"
                checked={settleDeliveredCash}
                onChange={(e) => setSettleDeliveredCash(e.target.checked)}
                className="accent-[#D4AF37] w-4 h-4"
              />
              <span className="leading-tight">
                {isAr
                  ? 'تسوية الكاش تلقائياً للمُسلّمة'
                  : 'Auto-settle COD cash on Delivered'}
              </span>
            </label>
          </div>

          {/* Paste Area */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-theme-muted">
              <span>
                {isAr
                  ? 'أو الصق البيانات مباشرة (رقم الطلب MH-... أو رقم الهاتف + الحالة: Livré / Retour / تم التسليم / روتور):'
                  : 'Or paste lines directly (Order Code MH-... or Phone + Status: Livré / Retour / Delivered):'}
              </span>
              {rawText && (
                <button
                  type="button"
                  onClick={() => setRawText('')}
                  className="text-rose-400 hover:underline cursor-pointer font-bold"
                >
                  {isAr ? 'مسح' : 'Clear'}
                </button>
              )}
            </div>
            <textarea
              rows={5}
              dir="ltr"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`MH-2601-1234, Livré\n0612345678, Retour\nMH-2601-9988; تم التسليم`}
              className="w-full rounded-2xl border border-theme bg-theme-input p-3 text-xs font-mono text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {/* Live Analysis Preview */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-2.5">
                  <div className="text-[10px] text-emerald-400 font-bold">
                    {isAr ? 'سيصبح تم التسليم' : 'To Delivered'}
                  </div>
                  <div className="font-mono text-lg font-black text-emerald-500 tabular-nums">
                    {summary.delivered}
                  </div>
                </div>
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-2.5">
                  <div className="text-[10px] text-rose-400 font-bold">
                    {isAr ? 'سيصبح روتور' : 'To Retour'}
                  </div>
                  <div className="font-mono text-lg font-black text-rose-400 tabular-nums">
                    {summary.returned}
                  </div>
                </div>
                <div className="rounded-xl border border-indigo-500/35 bg-indigo-500/10 p-2.5">
                  <div className="text-[10px] text-indigo-400 font-bold">
                    {isAr ? 'قيد التوصيل' : 'To Shipped'}
                  </div>
                  <div className="font-mono text-lg font-black text-indigo-400 tabular-nums">
                    {summary.shipped}
                  </div>
                </div>
                <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
                  <div className="text-[10px] text-theme-muted font-bold">
                    {isAr ? 'محدّث مسبقاً' : 'Unchanged'}
                  </div>
                  <div className="font-mono text-lg font-black text-theme-secondary tabular-nums">
                    {summary.unchanged}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5">
                  <div className="text-[10px] text-amber-400 font-bold">
                    {isAr ? 'غير مطابق' : 'Unmatched'}
                  </div>
                  <div className="font-mono text-lg font-black text-amber-400 tabular-nums">
                    {summary.unmatched}
                  </div>
                </div>
              </div>

              <div className="max-h-56 overflow-y-auto rounded-xl border border-theme">
                <table className="w-full text-xs text-start border-collapse">
                  <thead className="bg-theme-elevated border-b border-theme text-[11px] text-theme-muted sticky top-0">
                    <tr>
                      <th className="p-2.5 text-start">#</th>
                      <th className="p-2.5 text-start">{isAr ? 'المعرّف / الطلب' : 'Order'}</th>
                      <th className="p-2.5 text-start">{isAr ? 'الزبون' : 'Customer'}</th>
                      <th className="p-2.5 text-start">{isAr ? 'الحالة الحالية' : 'Current'}</th>
                      <th className="p-2.5 text-start">{isAr ? 'الحالة الجديدة' : 'New Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {parsedRows.slice(0, 80).map((row) => (
                      <tr
                        key={`${row.lineNo}-${row.rawIdentifier}`}
                        className={
                          !row.matchedOrder || !row.mappedStatus
                            ? 'bg-amber-500/5 text-theme-muted'
                            : row.unchanged
                              ? 'opacity-60'
                              : ''
                        }
                      >
                        <td className="p-2 font-mono text-[10px] text-theme-muted">{row.lineNo}</td>
                        <td className="p-2 font-mono font-bold text-theme-primary" dir="ltr">
                          {row.matchedOrder ? `#${row.matchedOrder.id}` : row.rawIdentifier}
                        </td>
                        <td className="p-2 text-theme-secondary">
                          {row.matchedOrder
                            ? `${row.matchedOrder.customer.name} (${row.matchedOrder.customer.city})`
                            : isAr
                              ? 'لم يتم العثور على الطلب'
                              : 'Not found'}
                        </td>
                        <td className="p-2 text-theme-muted">
                          {row.matchedOrder?.status || '—'}
                        </td>
                        <td className="p-2 font-bold">
                          {row.mappedStatus ? (
                            <span
                              className={
                                row.unchanged
                                  ? 'text-theme-muted'
                                  : row.mappedStatus === 'تم التسليم'
                                    ? 'text-emerald-500'
                                    : row.mappedStatus === 'روتور'
                                      ? 'text-rose-400'
                                      : 'text-theme-gold'
                              }
                            >
                              {row.mappedStatus}
                              {row.unchanged ? (isAr ? ' (نفس الحالة)' : ' (same)') : ''}
                            </span>
                          ) : (
                            <span className="text-amber-400 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{row.rawStatus}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-theme bg-theme-elevated flex items-center justify-between gap-3">
          <div className="text-[11px] text-theme-muted">
            {isAr
              ? `سيتم تحديث ${actionableUpdates.length} طلب فعلياً وتجاهل الباقي.`
              : `${actionableUpdates.length} order(s) ready to update.`}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-theme text-xs font-bold text-theme-secondary cursor-pointer"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
            <button
              type="button"
              disabled={actionableUpdates.length === 0 || applying}
              onClick={() => void handleApply()}
              className="btn-gold px-5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {applying
                  ? isAr
                    ? 'جاري التطبيق...'
                    : 'Updating...'
                  : isAr
                    ? `تطبيق التحديثات (${actionableUpdates.length})`
                    : `Apply Updates (${actionableUpdates.length})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
