import { useMemo, useState } from 'react';
import {
  Clock,
  Crown,
  Download,
  MessageCircle,
  Phone,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Language, OrderRecord } from '../../types/store';
import { buildWhatsAppUrl, normalizeMoroccanPhoneKey } from '../../utils/assetDb';

interface AdminCrmVipPanelProps {
  lang: Language;
  orders: OrderRecord[];
}

interface CustomerProfile {
  phoneKey: string;
  displayPhone: string;
  name: string;
  city: string;
  totalOrders: number;
  deliveredOrders: number;
  retourOrders: number;
  totalSpentMad: number;
  lastOrderDate: string;
  lastDeliveredDate: string | null;
  daysSinceLastDelivered: number | null;
  favoritePerfumes: string[];
  isVip: boolean;
  needsRefillReminder: boolean;
}

function daysBetween(dateStr: string): number {
  const iso = dateStr.includes(' ') ? dateStr.replace(' ', 'T') : dateStr;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24)));
}

export function AdminCrmVipPanel({ lang, orders }: AdminCrmVipPanelProps) {
  const isAr = lang === 'ar';
  const [segment, setSegment] = useState<'all' | 'vip' | 'refill'>('all');
  const [search, setSearch] = useState('');

  const profiles = useMemo<CustomerProfile[]>(() => {
    const map = new Map<
      string,
      {
        phoneKey: string;
        displayPhone: string;
        name: string;
        city: string;
        totalOrders: number;
        deliveredOrders: number;
        retourOrders: number;
        totalSpentMad: number;
        lastOrderDate: string;
        lastDeliveredDate: string | null;
        perfumeCounts: Map<string, number>;
      }
    >();

    for (const o of orders) {
      const key = normalizeMoroccanPhoneKey(o.customer.phone);
      if (key.length < 8) continue;
      const prev = map.get(key) || {
        phoneKey: key,
        displayPhone: o.customer.phone,
        name: o.customer.name,
        city: o.customer.city,
        totalOrders: 0,
        deliveredOrders: 0,
        retourOrders: 0,
        totalSpentMad: 0,
        lastOrderDate: o.date,
        lastDeliveredDate: null,
        perfumeCounts: new Map<string, number>(),
      };

      prev.totalOrders += 1;
      if (o.date > prev.lastOrderDate) {
        prev.lastOrderDate = o.date;
        if (o.customer.name) prev.name = o.customer.name;
        if (o.customer.city) prev.city = o.customer.city;
      }
      if (o.status === 'تم التسليم') {
        prev.deliveredOrders += 1;
        prev.totalSpentMad += o.total;
        if (!prev.lastDeliveredDate || o.date > prev.lastDeliveredDate) {
          prev.lastDeliveredDate = o.date;
        }
      }
      if (o.status === 'روتور') {
        prev.retourOrders += 1;
      }
      if (o.status !== 'ملغي') {
        for (const item of o.items) {
          const label = item.packSummary || item.name;
          prev.perfumeCounts.set(label, (prev.perfumeCounts.get(label) || 0) + item.qty);
        }
      }
      map.set(key, prev);
    }

    return Array.from(map.values())
      .map((entry) => {
        const days = entry.lastDeliveredDate ? daysBetween(entry.lastDeliveredDate) : null;
        const isVip =
          (entry.deliveredOrders >= 2 || entry.totalSpentMad >= 400) &&
          entry.retourOrders === 0;
        const needsRefillReminder =
          entry.deliveredOrders >= 1 &&
          entry.retourOrders === 0 &&
          days !== null &&
          days >= 25;
        const favoritePerfumes = Array.from(entry.perfumeCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([n]) => n);

        return {
          phoneKey: entry.phoneKey,
          displayPhone: entry.displayPhone,
          name: entry.name || 'زبون ميزون حرمن',
          city: entry.city || 'المغرب',
          totalOrders: entry.totalOrders,
          deliveredOrders: entry.deliveredOrders,
          retourOrders: entry.retourOrders,
          totalSpentMad: entry.totalSpentMad,
          lastOrderDate: entry.lastOrderDate,
          lastDeliveredDate: entry.lastDeliveredDate,
          daysSinceLastDelivered: days,
          favoritePerfumes,
          isVip,
          needsRefillReminder,
        };
      })
      .sort((a, b) => b.totalSpentMad - a.totalSpentMad || b.deliveredOrders - a.deliveredOrders);
  }, [orders]);

  const vipCount = useMemo(() => profiles.filter((p) => p.isVip).length, [profiles]);
  const refillCount = useMemo(
    () => profiles.filter((p) => p.needsRefillReminder).length,
    [profiles]
  );
  const totalVipRevenue = useMemo(
    () => profiles.filter((p) => p.isVip).reduce((s, p) => s + p.totalSpentMad, 0),
    [profiles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((p) => {
      if (segment === 'vip' && !p.isVip) return false;
      if (segment === 'refill' && !p.needsRefillReminder) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.displayPhone.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.favoritePerfumes.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [profiles, segment, search]);

  const buildRefillWhatsApp = (p: CustomerProfile) => {
    const fav = p.favoritePerfumes[0] || 'عطورك المفضلة';
    const msg =
      `السلام عليكم ${p.name} 👑\n` +
      `نشكرك على ثقتك الدائمة في Maison Harmane / ميزون حرمن!\n` +
      `مضت فترة على آخر طلبية لك (${fav})، وبصفتك من زبنائنا المميزين نقدم لك عرض الباك الملكي 4 × 30ml بـ 200 درهم مع توصيل مجاني وهدية بطاقة خاصة 🎁\n` +
      `هل تحب أن نجدد لك عطورك المفضلة أو نرشح لك إصداراً جديداً؟`;
    return buildWhatsAppUrl(p.displayPhone, msg);
  };

  const handleExportCsv = () => {
    const headers = [
      'Name',
      'Phone',
      'City',
      'Segment',
      'Total Orders',
      'Delivered',
      'Retours',
      'Total Spent MAD',
      'Last Delivered',
      'Favorites',
    ];
    const rows = filtered.map((p) => [
      p.name,
      p.displayPhone,
      p.city,
      p.isVip ? 'VIP' : p.needsRefillReminder ? 'Refill Due' : 'Standard',
      String(p.totalOrders),
      String(p.deliveredOrders),
      String(p.retourOrders),
      String(p.totalSpentMad),
      p.lastDeliveredDate || '',
      p.favoritePerfumes.join(' | '),
    ]);
    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maison-harmane-crm-${segment}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-theme bg-theme-card p-4">
          <div className="text-[11px] font-bold text-theme-muted flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-theme-gold" />
            <span>{isAr ? 'إجمالي قاعدة الزبناء' : 'Unique Customers'}</span>
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
            {profiles.length}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 p-4">
          <div className="text-[11px] font-extrabold text-theme-gold flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5" />
            <span>{isAr ? 'زبناء VIP (تكرار ≥ 2 أو ≥ 400 د.م)' : 'VIP Repeat Buyers'}</span>
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
            {vipCount}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/40 bg-theme-card p-4">
          <div className="text-[11px] font-bold text-emerald-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'مداخيل زبناء VIP المحققة' : 'VIP Realized Revenue'}</span>
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-emerald-500 tabular-nums">
            {totalVipRevenue.toLocaleString('en-US')} MAD
          </div>
        </div>

        <div className="rounded-2xl border border-amber-500/40 bg-theme-card p-4">
          <div className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{isAr ? 'جاهزون لتذكير التجديد (+25 يوم)' : '25d+ Refill Reminders'}</span>
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-amber-400 tabular-nums">
            {refillCount}
          </div>
        </div>
      </div>

      {/* Filters + Search + CSV */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', ar: 'جميع الزبناء', en: 'All Customers', count: profiles.length },
              { id: 'vip', ar: 'زبناء VIP فقط', en: 'VIP Only', count: vipCount },
              { id: 'refill', ar: 'تذكير إعادة الشراء (+25 يوم)', en: 'Refill Due (25d+)', count: refillCount },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSegment(t.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer tabular-nums transition-colors ${
                segment === t.id
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                  : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
              }`}
            >
              {isAr ? t.ar : t.en} ({t.count})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-theme-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث بالاسم، الهاتف، المدينة أو العطر...' : 'Search customer...'}
              className="w-full ps-8 pe-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-xs font-bold text-theme-gold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-theme-muted">
            {isAr
              ? 'لا يوجد زبناء مطابقون لهذا الفلتر حالياً.'
              : 'No matching customers in this segment yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="border-b border-theme bg-theme-elevated text-theme-gold">
                <tr>
                  <th className="p-3 text-start">{isAr ? 'الزبون والمدينة' : 'Customer'}</th>
                  <th className="p-3 text-center">{isAr ? 'الطلبات / التسليم' : 'Orders'}</th>
                  <th className="p-3 text-end">{isAr ? 'إجمالي الإنفاق' : 'LTV (MAD)'}</th>
                  <th className="p-3 text-start">{isAr ? 'العطور المفضلة' : 'Favorites'}</th>
                  <th className="p-3 text-center">{isAr ? 'إعادة الاستهداف' : 'Retarget'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-theme-secondary">
                {filtered.map((p) => (
                  <tr key={p.phoneKey}>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-theme-primary">{p.name}</span>
                        {p.isVip && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[10px] font-extrabold text-theme-gold">
                            <Crown className="w-3 h-3" />
                            VIP
                          </span>
                        )}
                        {p.needsRefillReminder && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-[10px] font-bold text-amber-400">
                            {isAr
                              ? `تجديد (${p.daysSinceLastDelivered} يوم)`
                              : `Refill (${p.daysSinceLastDelivered}d)`}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-theme-muted mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono" dir="ltr">
                          {p.displayPhone}
                        </span>
                        <span>·</span>
                        <span>{p.city}</span>
                      </div>
                    </td>
                    <td className="p-3 text-center tabular-nums">
                      <span className="font-bold text-theme-primary">{p.totalOrders}</span>
                      <span className="text-theme-muted"> · </span>
                      <span className="font-extrabold text-emerald-500">
                        {p.deliveredOrders} ✓
                      </span>
                      {p.retourOrders > 0 && (
                        <span className="text-rose-400 font-bold ms-1">
                          ({p.retourOrders} ↩)
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-end font-extrabold text-theme-gold tabular-nums">
                      {p.totalSpentMad.toLocaleString('en-US')} MAD
                    </td>
                    <td className="p-3 max-w-[240px]">
                      <div className="text-[11px] text-theme-primary truncate">
                        {p.favoritePerfumes.join(' · ') || '—'}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <a
                          href={`tel:${p.displayPhone.replace(/[^\d+]/g, '')}`}
                          className="p-1.5 rounded-lg border border-theme bg-theme-elevated hover:border-[#D4AF37] text-theme-gold"
                          title={isAr ? 'اتصال مباشر' : 'Call'}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={buildRefillWhatsApp(p)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500/20 text-[11px] font-bold text-emerald-500 inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{isAr ? 'عرض VIP واتساب' : 'VIP Offer'}</span>
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
