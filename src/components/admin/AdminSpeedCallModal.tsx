import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  MapPin,
  Phone,
  PhoneOff,
  Sparkles,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  BlacklistEntry,
  Language,
  OrderRecord,
  OrderStatus,
  StaffRole,
} from '../../types/store';
import {
  formatMoroccanPhoneForWhatsApp,
  normalizeMoroccanPhoneKey,
} from '../../utils/assetDb';
import { WhatsAppIcon } from '../WhatsAppIcon';
import { parsePackPerfumesList } from './AdminShippingLabelModal';

interface AdminSpeedCallModalProps {
  open: boolean;
  lang: Language;
  orders: OrderRecord[];
  blacklist: BlacklistEntry[];
  role: StaffRole;
  actorName: string;
  actorEmail: string;
  onClose: () => void;
  onEditOrder: (order: OrderRecord) => void;
  onUpdateOrder: (
    orderId: string,
    status: OrderStatus,
    meta?: {
      agentNote?: string;
      existingLog?: OrderRecord['activityLog'];
      stockDeducted?: boolean;
      assignedToEmail?: string;
      assignedToName?: string;
      callbackAt?: string;
    }
  ) => Promise<void>;
}

const CALL_QUEUE_STATUSES: OrderStatus[] = [
  'جديد',
  'قيد التأكيد',
  'لا يجيب 1',
  'لا يجيب 2',
  'لا يجيب 3',
  'مؤجّل',
];

function formatOffset(hoursFromNow: number): string {
  const d = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatTomorrowMorning(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 10:00`;
}

export function AdminSpeedCallModal({
  open,
  lang,
  orders,
  blacklist,
  role,
  actorName,
  actorEmail,
  onClose,
  onEditOrder,
  onUpdateOrder,
}: AdminSpeedCallModalProps) {
  const isAr = lang === 'ar';
  const actorEmailLower = actorEmail.trim().toLowerCase();

  const [queueScope, setQueueScope] = useState<'mine' | 'all'>(
    role === 'confirmer' ? 'mine' : 'all'
  );
  const [cursorIndex, setCursorIndex] = useState(0);
  const [handledInSession, setHandledInSession] = useState(0);
  const [noteInput, setNoteInput] = useState('');
  const [busy, setBusy] = useState(false);

  const blacklistMap = useMemo(() => {
    const map = new Map<string, BlacklistEntry>();
    blacklist.forEach((b) => map.set(b.phoneKey, b));
    return map;
  }, [blacklist]);

  const retourCountByPhone = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      if (o.status !== 'روتور') continue;
      const key = normalizeMoroccanPhoneKey(o.customer.phone);
      if (key.length >= 8) {
        map.set(key, (map.get(key) || 0) + 1);
      }
    }
    return map;
  }, [orders]);

  const queue = useMemo(() => {
    const openCallOrders = orders.filter((o) => CALL_QUEUE_STATUSES.includes(o.status));
    const filtered =
      queueScope === 'mine'
        ? openCallOrders.filter(
            (o) =>
              (o.assignedToEmail || '').toLowerCase() === actorEmailLower ||
              !o.assignedToEmail
          )
        : openCallOrders;

    // Prioritize brand new orders first, then callbacks, then no-answer retries
    const priority: Record<string, number> = {
      'جديد': 0,
      'قيد التأكيد': 1,
      'مؤجّل': 2,
      'لا يجيب 1': 3,
      'لا يجيب 2': 4,
      'لا يجيب 3': 5,
    };
    return [...filtered].sort(
      (a, b) => (priority[a.status] ?? 9) - (priority[b.status] ?? 9)
    );
  }, [orders, queueScope, actorEmailLower]);

  const safeIdx = queue.length > 0 ? Math.min(cursorIndex, queue.length - 1) : 0;
  const currentOrder = queue[safeIdx] || null;

  useEffect(() => {
    if (currentOrder) {
      setNoteInput(currentOrder.agentNote || '');
    } else {
      setNoteInput('');
    }
  }, [currentOrder?.id]);

  if (!open) return null;

  const handleDecision = async (
    nextStatus: OrderStatus,
    callbackAt?: string
  ) => {
    if (!currentOrder || busy) return;
    setBusy(true);
    try {
      await onUpdateOrder(currentOrder.id, nextStatus, {
        agentNote: noteInput.trim(),
        existingLog: currentOrder.activityLog,
        stockDeducted: currentOrder.stockDeducted,
        assignedToEmail: currentOrder.assignedToEmail || actorEmailLower,
        assignedToName: currentOrder.assignedToName || actorName,
        callbackAt:
          nextStatus === 'تم التأكيد' || nextStatus === 'ملغي'
            ? ''
            : callbackAt ?? currentOrder.callbackAt,
      });
      setHandledInSession((c) => c + 1);
      // If status stays inside CALL_QUEUE_STATUSES, step forward so agent sees next lead
      if (CALL_QUEUE_STATUSES.includes(nextStatus)) {
        setCursorIndex((i) => (i + 1 < queue.length ? i + 1 : 0));
      }
    } finally {
      setBusy(false);
    }
  };

  const buildWaUrl = (order: OrderRecord, type: 'confirm' | 'no_answer') => {
    const waPhone = formatMoroccanPhoneForWhatsApp(order.customer.phone);
    const itemsSummary = order.items
      .map((i) => `${i.name} (${i.size} × ${i.qty})`)
      .join(' + ');
    const text =
      type === 'confirm'
        ? `السلام عليكم ${order.customer.name} ✦\nمعك فريق *ميزون حرمن (Maison Harmane)*.\nنؤكد طلبك رقم *#${order.id}*:\n• ${itemsSummary}\n• الإجمالي عند الاستلام: *${order.total} MAD*\n• العنوان: ${order.customer.city} — ${order.customer.address}\nهل المعلومات صحيحة لتأكيد الشحن؟`
        : `السلام عليكم ${order.customer.name}،\nحاولنا الاتصال بك من *ميزون حرمن* لتأكيد طلبك رقم *#${order.id}* (${itemsSummary}). المرجو الرد بكلمة "نعم" لتجهيز شحنتك.`;
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
  };

  const phoneKey = currentOrder ? normalizeMoroccanPhoneKey(currentOrder.customer.phone) : '';
  const blacklisted = phoneKey ? blacklistMap.get(phoneKey) : undefined;
  const priorRetours = phoneKey ? retourCountByPhone.get(phoneKey) || 0 : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-3xl border border-[#D4AF37]/45 bg-theme-card shadow-2xl overflow-hidden my-auto">
        {/* Top Focus Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-theme bg-theme-elevated flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#D4AF37] text-[#050505] flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-extrabold text-theme-primary flex items-center gap-2">
                <span>{isAr ? 'وضع التأكيد السريع' : 'Speed-Call Focus Mode'}</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 text-[10px] font-extrabold tabular-nums">
                  {isAr ? `أنجزت: ${handledInSession}` : `Handled: ${handledInSession}`}
                </span>
              </div>
              <div className="text-[11px] text-theme-muted tabular-nums">
                {queue.length > 0
                  ? isAr
                    ? `الطلب ${safeIdx + 1} من ${queue.length} في قائمة الانتظار`
                    : `Lead ${safeIdx + 1} of ${queue.length} in queue`
                  : isAr
                    ? 'قائمة الانتظار فارغة — عمل رائع!'
                    : 'Queue empty — great job!'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-theme bg-theme-card p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setQueueScope('mine');
                  setCursorIndex(0);
                }}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  queueScope === 'mine'
                    ? 'bg-[#D4AF37] text-[#050505]'
                    : 'text-theme-secondary'
                }`}
              >
                {isAr ? 'طلباتي' : 'My Queue'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setQueueScope('all');
                  setCursorIndex(0);
                }}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  queueScope === 'all'
                    ? 'bg-[#D4AF37] text-[#050505]'
                    : 'text-theme-secondary'
                }`}
              >
                {isAr ? 'الكل' : 'All Open'}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Focus Card */}
        {!currentOrder ? (
          <div className="p-10 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h4 className="text-base font-extrabold text-theme-primary">
              {isAr ? 'لا توجد طلبات بانتظار الاتصال الآن ✦' : 'No pending leads to call ✦'}
            </h4>
            <p className="text-xs text-theme-muted">
              {isAr
                ? `تمت معالجة ${handledInSession} طلبات في هذه الجلسة.`
                : `You processed ${handledInSession} order(s) in this session.`}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              {isAr ? 'العودة لمركز الطلبات' : 'Back to Orders Hub'}
            </button>
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-4">
            {/* Risk Warning Banner */}
            {(blacklisted || priorRetours > 0) && (
              <div className="rounded-2xl border border-rose-500/55 bg-rose-500/12 px-4 py-3 text-xs font-extrabold text-rose-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {blacklisted
                    ? isAr
                      ? `تحذير: رقم محظور في القائمة السوداء (${blacklisted.reason})!`
                      : `Warning: Blacklisted phone (${blacklisted.reason})!`
                    : isAr
                      ? `تنبيه مخاطر COD: هذا الرقم لديه (${priorRetours}) طلب مرتجع سابق — تحقّق بدقة من الجدية والعنوان.`
                      : `COD Risk: ${priorRetours} prior returned order(s) on this phone.`}
                </span>
              </div>
            )}

            {/* Customer Hero Strip */}
            <div className="rounded-2xl border border-theme bg-theme-elevated p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-theme-gold" dir="ltr">
                      #{currentOrder.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-md border border-amber-500/40 bg-amber-500/12 text-amber-400 text-[10px] font-extrabold">
                      {currentOrder.status}
                    </span>
                    <span className="text-[11px] text-theme-muted font-mono" dir="ltr">
                      {currentOrder.date}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-lg sm:text-xl font-extrabold text-theme-primary">
                    {currentOrder.customer.name}
                  </h3>
                  <div className="mt-1 text-xs text-theme-secondary flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                    <span className="font-bold text-theme-primary">
                      {currentOrder.customer.city}
                    </span>
                    <span>— {currentOrder.customer.address}</span>
                  </div>
                </div>

                <div className="text-end">
                  <div className="text-[10px] font-bold text-theme-muted">
                    {isAr ? 'المبلغ عند الاستلام' : 'COD Total'}
                  </div>
                  <div className="font-serif-luxury text-2xl font-black text-theme-gold tabular-nums">
                    {currentOrder.total} MAD
                  </div>
                  <div className="text-[10px] text-theme-muted">
                    {currentOrder.shipping === 0
                      ? isAr
                        ? 'شحن مجاني ✓'
                        : 'Free Shipping ✓'
                      : `${isAr ? 'شحن:' : 'Ship:'} ${currentOrder.shipping} MAD`}
                  </div>
                </div>
              </div>

              {/* Instant Call / WhatsApp / Upsell Action Row */}
              <div className="pt-2.5 border-t border-theme flex flex-wrap items-center gap-2">
                <a
                  href={`tel:${currentOrder.customer.phone}`}
                  className="flex-1 min-w-[155px] btn-gold px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  <span dir="ltr" className="font-mono">
                    {currentOrder.customer.phone}
                  </span>
                </a>

                <a
                  href={buildWaUrl(currentOrder, 'confirm')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl border border-emerald-500/45 bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-500 text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>{isAr ? 'واتساب تأكيد' : 'WA Confirm'}</span>
                </a>

                <a
                  href={buildWaUrl(currentOrder, 'no_answer')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl border border-orange-500/45 bg-orange-500/12 hover:bg-orange-500/20 text-orange-400 text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>{isAr ? 'واتساب لا يجيب' : 'WA No-Ans'}</span>
                </a>

                <button
                  type="button"
                  onClick={() => onEditOrder(currentOrder)}
                  className="px-3.5 py-2.5 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/12 hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تعديل / Upsell باقة' : 'Edit / Upsell'}</span>
                </button>
              </div>
            </div>

            {/* Ordered Items + 4-Pack Scent List */}
            <div className="space-y-2">
              {currentOrder.items.map((item, idx) => {
                const packList = parsePackPerfumesList(item.packSummary);
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-3.5 text-xs ${
                      packList.length > 0
                        ? 'border-[#D4AF37]/45 bg-[#D4AF37]/8'
                        : 'border-theme bg-theme-elevated'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-extrabold text-theme-primary">
                      <span>{item.name}</span>
                      <span className="text-theme-gold tabular-nums">
                        {item.size} × {item.qty} ({item.unitPrice * item.qty} MAD)
                      </span>
                    </div>
                    {packList.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-[#D4AF37]/25 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {packList.map((scent, sIdx) => (
                          <div
                            key={sIdx}
                            className="rounded-lg bg-theme-card border border-theme px-2.5 py-1.5 text-[11px] font-bold text-theme-primary truncate"
                          >
                            <span className="text-theme-gold me-1">{sIdx + 1}.</span>
                            {scent}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {currentOrder.customer.giftNote && (
                <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/6 px-3 py-2 text-xs text-theme-gold font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{currentOrder.customer.giftNote}</span>
                </div>
              )}
            </div>

            {/* Quick Note */}
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={
                isAr
                  ? 'ملاحظة سريعة للموزّع أو المتابعة (مثال: يتصل بعد 17:00)...'
                  : 'Quick note for courier or follow-up...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />

            {/* Large 1-Tap Decision Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDecision('تم التأكيد')}
                className="col-span-2 sm:col-span-1 py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-lg"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isAr ? 'تأكيد الطلب ✓' : 'Confirm Order ✓'}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void handleDecision(
                    currentOrder.status === 'لا يجيب 1'
                      ? 'لا يجيب 2'
                      : currentOrder.status === 'لا يجيب 2'
                        ? 'لا يجيب 3'
                        : 'لا يجيب 1'
                  )
                }
                className="py-3.5 px-4 rounded-2xl border border-orange-500/50 bg-orange-500/15 hover:bg-orange-500/25 text-orange-400 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <PhoneOff className="w-4 h-4" />
                <span>
                  {currentOrder.status === 'لا يجيب 1'
                    ? isAr
                      ? 'لا يجيب (2)'
                      : 'No Answer 2'
                    : currentOrder.status === 'لا يجيب 2'
                      ? isAr
                        ? 'لا يجيب (3)'
                        : 'No Answer 3'
                      : isAr
                        ? 'لا يجيب (1)'
                        : 'No Answer 1'}
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDecision('مؤجّل', formatOffset(3))}
                className="py-3.5 px-4 rounded-2xl border border-sky-500/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Clock className="w-4 h-4" />
                <span>{isAr ? 'مؤجّل (+3 ساعات)' : 'Call +3h'}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDecision('مؤجّل', formatTomorrowMorning())}
                className="py-3 px-4 rounded-2xl border border-sky-500/35 bg-theme-elevated hover:border-sky-500 text-sky-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{isAr ? 'مؤجّل (غداً 10:00)' : 'Tomorrow 10:00'}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDecision('ملغي')}
                className="py-3 px-4 rounded-2xl border border-rose-500/45 bg-rose-500/12 hover:bg-rose-500/22 text-rose-400 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                <span>{isAr ? 'إلغاء الطلب ✕' : 'Cancel Order ✕'}</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={queue.length <= 1}
                  onClick={() =>
                    setCursorIndex((i) => (i - 1 + queue.length) % queue.length)
                  }
                  className="flex-1 py-3 px-3 rounded-2xl border border-theme bg-theme-elevated hover:border-theme-strong text-theme-secondary text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>{isAr ? 'السابق' : 'Prev'}</span>
                </button>
                <button
                  type="button"
                  disabled={queue.length <= 1}
                  onClick={() => setCursorIndex((i) => (i + 1) % queue.length)}
                  className="flex-1 py-3 px-3 rounded-2xl border border-theme bg-theme-elevated hover:border-theme-strong text-theme-secondary text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <span>{isAr ? 'تخطي' : 'Skip'}</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
