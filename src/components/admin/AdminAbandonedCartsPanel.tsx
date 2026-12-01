import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Phone,
  PlusCircle,
  RefreshCw,
  ShoppingCart,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  AbandonedCartRecord,
  AbandonedCartStatus,
  Language,
  OrderRecord,
} from '../../types/store';
import { buildWhatsAppUrl, normalizeMoroccanPhoneKey } from '../../utils/assetDb';

interface AdminAbandonedCartsPanelProps {
  lang: Language;
  carts: AbandonedCartRecord[];
  orders: OrderRecord[];
  canDelete: boolean;
  onUpdateStatus: (
    cartId: string,
    status: AbandonedCartStatus,
    agentNote?: string
  ) => Promise<void>;
  onDeleteCart: (cartId: string) => Promise<void>;
  onConvertToManualOrder: (cart: AbandonedCartRecord) => void;
}

const STATUS_META: Record<
  AbandonedCartStatus,
  { ar: string; en: string; cls: string }
> = {
  open: {
    ar: 'سلة متروكة (تحتاج اتصال)',
    en: 'Open (Needs Follow-up)',
    cls: 'border-amber-500/45 bg-amber-500/12 text-amber-400',
  },
  contacted: {
    ar: 'تم التواصل عبر واتساب/هاتف',
    en: 'Contacted',
    cls: 'border-sky-500/45 bg-sky-500/12 text-sky-400',
  },
  recovered: {
    ar: 'تم الاسترجاع ✓',
    en: 'Recovered ✓',
    cls: 'border-emerald-500/45 bg-emerald-500/12 text-emerald-500',
  },
  dismissed: {
    ar: 'تم الإغلاق / ملغاة',
    en: 'Dismissed',
    cls: 'border-theme bg-theme-elevated text-theme-muted',
  },
};

export function AdminAbandonedCartsPanel({
  lang,
  carts,
  orders,
  canDelete,
  onUpdateStatus,
  onDeleteCart,
  onConvertToManualOrder,
}: AdminAbandonedCartsPanelProps) {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<'all' | AbandonedCartStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Detect carts whose shopper subsequently submitted a real COD order
  const orderedPhoneDates = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of orders) {
      if (o.status === 'ملغي') continue;
      const key = normalizeMoroccanPhoneKey(o.customer.phone);
      if (key.length < 8) continue;
      const existing = map.get(key);
      if (!existing || o.date > existing) {
        map.set(key, o.date);
      }
    }
    return map;
  }, [orders]);

  const enrichedCarts = useMemo(() => {
    return carts.map((cart) => {
      const key = normalizeMoroccanPhoneKey(cart.customerPhone);
      const laterOrderDate = key.length >= 8 ? orderedPhoneDates.get(key) : undefined;
      const autoRecovered =
        cart.status !== 'recovered' &&
        Boolean(laterOrderDate && laterOrderDate >= cart.createdAt.slice(0, 16));
      const effectiveStatus: AbandonedCartStatus = autoRecovered
        ? 'recovered'
        : cart.status;
      return {
        ...cart,
        autoRecovered,
        effectiveStatus,
      };
    });
  }, [carts, orderedPhoneDates]);

  const stats = useMemo(() => {
    let open = 0;
    let contacted = 0;
    let recovered = 0;
    let potentialMad = 0;
    let recoveredMad = 0;
    for (const c of enrichedCarts) {
      if (c.effectiveStatus === 'open') {
        open += 1;
        potentialMad += c.subtotal;
      } else if (c.effectiveStatus === 'contacted') {
        contacted += 1;
        potentialMad += c.subtotal;
      } else if (c.effectiveStatus === 'recovered') {
        recovered += 1;
        recoveredMad += c.subtotal;
      }
    }
    const recoveryRate =
      enrichedCarts.length > 0
        ? Math.round((recovered / enrichedCarts.length) * 100)
        : 0;
    return { open, contacted, recovered, potentialMad, recoveredMad, recoveryRate };
  }, [enrichedCarts]);

  const filtered = useMemo(() => {
    if (filter === 'all') return enrichedCarts;
    return enrichedCarts.filter((c) => c.effectiveStatus === filter);
  }, [enrichedCarts, filter]);

  const buildRecoveryWhatsApp = (cart: AbandonedCartRecord) => {
    const itemsText = cart.items
      .map((i) => `• ${i.name} (${i.size} × ${i.qty})${i.packSummary ? ` — ${i.packSummary}` : ''}`)
      .join('\n');
    const msg =
      `السلام عليكم ${cart.customerName || 'أخي/أختي الكريم(ة)'} 🌿\n` +
      `معك فريق Maison Harmane / ميزون حرمن.\n` +
      `لاحظنا أنك تركت عطورك المختارة في السلة قبل إتمام الطلب:\n${itemsText}\n` +
      `القيمة: ${cart.subtotal} درهم ${cart.subtotal >= 200 ? '(مع توصيل مجاني بالمغرب 🎁)' : ''}\n` +
      `هل ترغب أن نؤكد لك الطلب الآن مع الدفع عند الاستلام وفحص الطرد قبل الأداء؟`;
    return buildWhatsAppUrl(cart.customerPhone, msg);
  };

  const handleStatusChange = async (cartId: string, status: AbandonedCartStatus) => {
    setBusyId(cartId);
    try {
      await onUpdateStatus(cartId, status);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-amber-500/40 bg-theme-card p-4">
          <div className="text-[11px] font-bold text-amber-400">
            {isAr ? 'سلال متروكة مفتوحة' : 'Open Abandoned Carts'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
            {stats.open}
          </div>
          <div className="text-[11px] text-theme-muted tabular-nums">
            {isAr
              ? `قيمة محتملة: ${stats.potentialMad.toLocaleString('en-US')} MAD`
              : `Potential: ${stats.potentialMad.toLocaleString('en-US')} MAD`}
          </div>
        </div>

        <div className="rounded-2xl border border-sky-500/35 bg-theme-card p-4">
          <div className="text-[11px] font-bold text-sky-400">
            {isAr ? 'تم التواصل معهم' : 'Contacted'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-sky-400 tabular-nums">
            {stats.contacted}
          </div>
          <div className="text-[11px] text-theme-muted">
            {isAr ? 'بانتظار رد الزبون' : 'Awaiting reply'}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/40 bg-theme-card p-4">
          <div className="text-[11px] font-bold text-emerald-500">
            {isAr ? 'تم استرجاعها بنجاح' : 'Recovered Orders'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-emerald-500 tabular-nums">
            {stats.recovered}
          </div>
          <div className="text-[11px] text-theme-muted tabular-nums">
            +{stats.recoveredMad.toLocaleString('en-US')} MAD
          </div>
        </div>

        <div className="rounded-2xl border border-theme-strong bg-theme-card p-4">
          <div className="text-[11px] font-bold text-theme-gold">
            {isAr ? 'نسبة استرجاع السلال' : 'Recovery Rate'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
            {stats.recoveryRate}%
          </div>
          <div className="text-[11px] text-theme-muted tabular-nums">
            {isAr ? `من أصل ${enrichedCarts.length} سلة` : `Out of ${enrichedCarts.length} carts`}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', ar: 'الكل', en: 'All', count: enrichedCarts.length },
              { id: 'open', ar: 'جديدة (مفتوحة)', en: 'Open', count: stats.open },
              { id: 'contacted', ar: 'تم التواصل', en: 'Contacted', count: stats.contacted },
              { id: 'recovered', ar: 'مسترجعة', en: 'Recovered', count: stats.recovered },
              {
                id: 'dismissed',
                ar: 'مغلقة',
                en: 'Dismissed',
                count: enrichedCarts.filter((c) => c.effectiveStatus === 'dismissed').length,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer tabular-nums transition-colors ${
                filter === tab.id
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                  : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
              }`}
            >
              {isAr ? tab.ar : tab.en} ({tab.count})
            </button>
          ))}
        </div>

        <div className="text-[11px] text-theme-muted flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5 text-theme-gold" />
          <span>
            {isAr
              ? 'يُلتقط رقم الزبون تلقائياً عند إدخاله في سلة المتجر قبل إغلاق الصفحة'
              : 'Auto-captured when shoppers type their phone in storefront checkout'}
          </span>
        </div>
      </div>

      {/* Carts List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-theme bg-theme-card p-10 text-center space-y-2">
          <ShoppingCart className="w-8 h-8 text-theme-muted mx-auto opacity-60" />
          <div className="text-sm font-bold text-theme-primary">
            {isAr ? 'لا توجد سلال متروكة في هذا التصنيف حالياً' : 'No abandoned carts here yet'}
          </div>
          <p className="text-xs text-theme-muted max-w-md mx-auto">
            {isAr
              ? 'بمجرد أن يضيف أي زائر عطوراً للسلة ويكتب رقم هاتفه المغربي دون إكمال الطلب، سيظهر هنا فوراً لاسترجاعه عبر واتساب أو مكالمة.'
              : 'Whenever a shopper enters their Moroccan phone in checkout without submitting, their cart appears here immediately.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((cart) => {
            const meta = STATUS_META[cart.effectiveStatus];
            const waUrl = buildRecoveryWhatsApp(cart);
            const telHref = `tel:${cart.customerPhone.replace(/[^\d+]/g, '')}`;
            return (
              <div
                key={cart.id}
                className="rounded-2xl border border-theme bg-theme-card p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-theme-primary">
                          {cart.customerName || (isAr ? 'زائر بدون اسم' : 'Unnamed Shopper')}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${meta.cls}`}
                        >
                          {isAr ? meta.ar : meta.en}
                        </span>
                        {cart.autoRecovered && (
                          <span className="text-[10px] font-bold text-emerald-500">
                            {isAr ? '· أتمّ طلباً لاحقاً' : '· Ordered later'}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-theme-muted">
                        <span className="font-mono font-bold text-theme-gold" dir="ltr">
                          {cart.customerPhone}
                        </span>
                        {cart.customerCity && (
                          <>
                            <span>·</span>
                            <span>{cart.customerCity}</span>
                          </>
                        )}
                        <span>·</span>
                        <span className="font-mono text-[10px]" dir="ltr">
                          {cart.createdAt}
                        </span>
                      </div>
                    </div>

                    <div className="text-end shrink-0 tabular-nums">
                      <div className="font-serif-luxury text-lg font-bold text-theme-gold">
                        {cart.subtotal.toLocaleString('en-US')} MAD
                      </div>
                      <div className="text-[10px] text-theme-muted">
                        {cart.items.length} {isAr ? 'منتج' : 'item(s)'}
                      </div>
                    </div>
                  </div>

                  {/* Abandoned Items */}
                  <div className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-1.5 text-xs">
                    {cart.items.map((item, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2 font-bold text-theme-primary">
                          <span className="truncate">
                            {item.name} ({item.size})
                          </span>
                          <span className="font-mono text-theme-gold shrink-0" dir="ltr">
                            ×{item.qty} · {item.unitPrice * item.qty} MAD
                          </span>
                        </div>
                        {item.packSummary && (
                          <div className="text-[11px] text-theme-muted leading-snug">
                            {item.packSummary}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2.5 border-t border-theme flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={telHref}
                      className="px-2.5 py-1.5 rounded-lg border border-theme bg-theme-elevated hover:border-[#D4AF37] text-[11px] font-bold text-theme-primary inline-flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-theme-gold" />
                      <span>{isAr ? 'اتصال' : 'Call'}</span>
                    </a>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (cart.status === 'open') {
                          void handleStatusChange(cart.id, 'contacted');
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500/20 text-[11px] font-bold text-emerald-500 inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{isAr ? 'واتساب استرجاع' : 'WhatsApp'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onConvertToManualOrder(cart)}
                      className="px-2.5 py-1.5 rounded-lg btn-gold text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تحويل إلى طلب' : 'Create Order'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {cart.effectiveStatus !== 'recovered' && (
                      <button
                        type="button"
                        disabled={busyId === cart.id}
                        onClick={() => void handleStatusChange(cart.id, 'recovered')}
                        title={isAr ? 'تحديد كمسترجعة' : 'Mark Recovered'}
                        className="p-1.5 rounded-lg border border-emerald-500/35 text-emerald-500 hover:bg-emerald-500/12 cursor-pointer disabled:opacity-45"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {cart.effectiveStatus !== 'dismissed' && (
                      <button
                        type="button"
                        disabled={busyId === cart.id}
                        onClick={() => void handleStatusChange(cart.id, 'dismissed')}
                        title={isAr ? 'إغلاق السلة' : 'Dismiss'}
                        className="p-1.5 rounded-lg border border-theme text-theme-muted hover:text-theme-primary cursor-pointer disabled:opacity-45"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        disabled={busyId === cart.id}
                        onClick={() => void onDeleteCart(cart.id)}
                        title={isAr ? 'حذف' : 'Delete'}
                        className="p-1.5 rounded-lg border border-rose-500/35 text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-45"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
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
