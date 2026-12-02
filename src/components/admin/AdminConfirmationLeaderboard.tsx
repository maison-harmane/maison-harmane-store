import { useMemo, useState } from 'react';
import { Award, CheckCircle2, PhoneOff, TrendingUp, Trophy, Users } from 'lucide-react';
import type { Language, OrderRecord, StaffMember } from '../../types/store';

interface AdminConfirmationLeaderboardProps {
  lang: Language;
  orders: OrderRecord[];
  staff: StaffMember[];
  compact?: boolean;
  ownerInConfirmPool?: boolean;
  ownerEmail?: string;
  ownerName?: string;
}

type TimeframeFilter = 'today' | 'week' | 'all';

interface AgentRow {
  key: string;
  name: string;
  email: string;
  roleLabel: string;
  assigned: number;
  confirmed: number;
  delivered: number;
  cancelledOrNoAnswer: number;
  returned: number;
  confirmationRate: number;
  deliveryRate: number;
  deliveredRevenue: number;
}

const CONFIRMED_OR_BEYOND = new Set([
  'تم التأكيد',
  'قيد التغليف',
  'قيد التوصيل',
  'تم التسليم',
  'روتور',
]);

const CANCELLED_OR_NO_ANSWER = new Set([
  'لا يجيب 1',
  'لا يجيب 2',
  'لا يجيب 3',
  'ملغي',
]);

function parseOrderDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const isoCandidate = dateStr.includes('T')
    ? dateStr
    : dateStr.replace(' ', 'T');
  const d = new Date(isoCandidate);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function AdminConfirmationLeaderboard({
  lang,
  orders,
  staff,
  compact = false,
  ownerInConfirmPool = false,
  ownerEmail,
  ownerName,
}: AdminConfirmationLeaderboardProps) {
  const isAr = lang === 'ar';
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('all');

  const filteredOrders = useMemo(() => {
    if (timeframe === 'all') return orders;
    const now = new Date();
    const todayPrefix = now.toISOString().slice(0, 10);
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - 6);

    return orders.filter((order) => {
      if (timeframe === 'today') {
        return order.date.startsWith(todayPrefix);
      }
      const parsed = parseOrderDate(order.date);
      if (!parsed) return order.date.slice(0, 10) >= weekStart.toISOString().slice(0, 10);
      return parsed >= weekStart;
    });
  }, [orders, timeframe]);

  const rows = useMemo<AgentRow[]>(() => {
    const map = new Map<string, AgentRow>();

    const staffByEmail = new Map<string, StaffMember>();
    staff.forEach((m) => {
      const emailKey = m.email.trim().toLowerCase();
      staffByEmail.set(emailKey, m);
      if (m.active && (m.role === 'confirmer' || m.role === 'manager')) {
        map.set(emailKey, {
          key: emailKey,
          name: m.name,
          email: emailKey,
          roleLabel:
            m.role === 'manager'
              ? isAr
                ? 'مدير'
                : 'Manager'
              : isAr
                ? 'مؤكّد طلبات'
                : 'Confirmer',
          assigned: 0,
          confirmed: 0,
          delivered: 0,
          cancelledOrNoAnswer: 0,
          returned: 0,
          confirmationRate: 0,
          deliveryRate: 0,
          deliveredRevenue: 0,
        });
      }
    });

    if (ownerInConfirmPool && ownerEmail) {
      const oEmail = ownerEmail.trim().toLowerCase();
      if (!map.has(oEmail)) {
        map.set(oEmail, {
          key: oEmail,
          name: ownerName?.trim() || (isAr ? 'المالك الرئيسي' : 'Primary Owner'),
          email: oEmail,
          roleLabel: isAr ? 'مالك + مؤكّد' : 'Owner + Confirmer',
          assigned: 0,
          confirmed: 0,
          delivered: 0,
          cancelledOrNoAnswer: 0,
          returned: 0,
          confirmationRate: 0,
          deliveryRate: 0,
          deliveredRevenue: 0,
        });
      }
    }

    filteredOrders.forEach((order) => {
      const rawEmail = (order.assignedToEmail || order.confirmedByEmail || '')
        .trim()
        .toLowerCase();
      const rawName = (order.assignedToName || order.confirmedByName || '').trim();
      if (!rawEmail && !rawName) return;

      const key = rawEmail || `name:${rawName.toLowerCase()}`;
      const matchedStaff = rawEmail ? staffByEmail.get(rawEmail) : undefined;

      const cur =
        map.get(key) ||
        {
          key,
          name: matchedStaff?.name || rawName || rawEmail.split('@')[0] || 'Staff',
          email: rawEmail,
          roleLabel:
            matchedStaff?.role === 'owner'
              ? isAr
                ? 'مالك'
                : 'Owner'
              : matchedStaff?.role === 'manager'
                ? isAr
                  ? 'مدير'
                  : 'Manager'
                : isAr
                  ? 'مؤكّد طلبات'
                  : 'Confirmer',
          assigned: 0,
          confirmed: 0,
          delivered: 0,
          cancelledOrNoAnswer: 0,
          returned: 0,
          confirmationRate: 0,
          deliveryRate: 0,
          deliveredRevenue: 0,
        };

      cur.assigned += 1;
      if (CONFIRMED_OR_BEYOND.has(order.status)) {
        cur.confirmed += 1;
      }
      if (order.status === 'تم التسليم') {
        cur.delivered += 1;
        cur.deliveredRevenue += order.total;
      }
      if (CANCELLED_OR_NO_ANSWER.has(order.status)) {
        cur.cancelledOrNoAnswer += 1;
      }
      if (order.status === 'روتور') {
        cur.returned += 1;
      }

      map.set(key, cur);
    });

    return Array.from(map.values())
      .map((r) => ({
        ...r,
        confirmationRate:
          r.assigned > 0 ? Math.round((r.confirmed / r.assigned) * 100) : 0,
        deliveryRate:
          r.confirmed > 0 ? Math.round((r.delivered / r.confirmed) * 100) : 0,
      }))
      .sort((a, b) => {
        if (b.confirmed !== a.confirmed) return b.confirmed - a.confirmed;
        if (b.confirmationRate !== a.confirmationRate)
          return b.confirmationRate - a.confirmationRate;
        if (b.deliveryRate !== a.deliveryRate) return b.deliveryRate - a.deliveryRate;
        return b.assigned - a.assigned;
      });
  }, [filteredOrders, staff, isAr, ownerInConfirmPool, ownerEmail, ownerName]);

  const teamSummary = useMemo(() => {
    const totalAssigned = rows.reduce((s, r) => s + r.assigned, 0);
    const totalConfirmed = rows.reduce((s, r) => s + r.confirmed, 0);
    const totalDelivered = rows.reduce((s, r) => s + r.delivered, 0);
    const totalFailed = rows.reduce((s, r) => s + r.cancelledOrNoAnswer, 0);
    return {
      totalAssigned,
      totalConfirmed,
      totalDelivered,
      totalFailed,
      avgConfirmRate:
        totalAssigned > 0 ? Math.round((totalConfirmed / totalAssigned) * 100) : 0,
      avgDeliveryRate:
        totalConfirmed > 0 ? Math.round((totalDelivered / totalConfirmed) * 100) : 0,
    };
  }, [rows]);

  const displayedRows = compact ? rows.slice(0, 6) : rows;

  return (
    <section className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-4">
      {/* Header + Timeframe Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4 text-theme-gold" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-theme-primary">
              {isAr ? 'لوحة أداء عمال التأكيد' : 'Confirmation Team Leaderboard'}
            </h2>
            <p className="text-[11px] text-theme-muted">
              {isAr
                ? 'ترتيب الأداء حسب الطلبات المؤكدة، نسبة التأكيد، ونسبة التوصيل الناجح'
                : 'Ranked by confirmed orders, confirmation rate %, and delivery rate %'}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center rounded-xl border border-theme bg-theme-elevated p-1 self-start sm:self-auto">
          {(
            [
              { id: 'today', ar: 'اليوم', en: 'Today' },
              { id: 'week', ar: 'هذا الأسبوع', en: 'This Week' },
              { id: 'all', ar: 'الكل', en: 'All Time' },
            ] as Array<{ id: TimeframeFilter; ar: string; en: string }>
          ).map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTimeframe(tf.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                timeframe === tf.id
                  ? 'bg-[#D4AF37] text-[#050505]'
                  : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              {isAr ? tf.ar : tf.en}
            </button>
          ))}
        </div>
      </div>

      {/* Team Aggregate KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-theme bg-theme-elevated p-3">
          <div className="text-[11px] text-theme-muted flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-theme-gold" />
            <span>{isAr ? 'الطلبات المسندة' : 'Assigned Orders'}</span>
          </div>
          <div className="text-xl font-extrabold text-theme-primary tabular-nums mt-1">
            {teamSummary.totalAssigned}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/6 p-3">
          <div className="text-[11px] text-emerald-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'نسبة التأكيد الإجمالية' : 'Team Confirmation Rate'}</span>
          </div>
          <div className="text-xl font-extrabold text-emerald-500 tabular-nums mt-1">
            {teamSummary.avgConfirmRate}%{' '}
            <span className="text-[11px] font-bold text-theme-muted">
              ({teamSummary.totalConfirmed})
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-theme-strong bg-theme-badge p-3">
          <div className="text-[11px] text-theme-gold flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{isAr ? 'نسبة التوصيل الناجح' : 'Delivery Success Rate'}</span>
          </div>
          <div className="text-xl font-extrabold text-theme-gold tabular-nums mt-1">
            {teamSummary.avgDeliveryRate}%{' '}
            <span className="text-[11px] font-bold text-theme-muted">
              ({teamSummary.totalDelivered})
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-rose-500/25 bg-rose-500/6 p-3">
          <div className="text-[11px] text-rose-400 flex items-center gap-1.5">
            <PhoneOff className="w-3.5 h-3.5" />
            <span>{isAr ? 'ملغاة / لا ترد' : 'Cancelled / No-Answer'}</span>
          </div>
          <div className="text-xl font-extrabold text-rose-400 tabular-nums mt-1">
            {teamSummary.totalFailed}
          </div>
        </div>
      </div>

      {/* Ranked Performance Table */}
      {displayedRows.length === 0 ? (
        <div className="rounded-xl border border-theme bg-theme-elevated p-6 text-center text-xs text-theme-muted">
          {isAr
            ? 'لا توجد طلبات مسندة أو مؤكدة في هذه الفترة الزمنية بعد. قم بتوزيع الطلبات أو تأكيدها ليظهر ترتيب الفريق تلقائياً.'
            : 'No assigned or confirmed orders in this timeframe yet.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-theme">
          <table className="w-full text-xs text-start border-collapse">
            <thead>
              <tr className="bg-theme-elevated border-b border-theme text-[11px] font-extrabold text-theme-muted">
                <th className="py-2.5 px-3 text-start">{isAr ? 'الترتيب' : 'Rank'}</th>
                <th className="py-2.5 px-3 text-start">{isAr ? 'عامل التأكيد' : 'Agent'}</th>
                <th className="py-2.5 px-3 text-center">{isAr ? 'المسندة' : 'Assigned'}</th>
                <th className="py-2.5 px-3 text-center">{isAr ? 'المؤكدة' : 'Confirmed'}</th>
                <th className="py-2.5 px-3 text-center">{isAr ? 'نسبة التأكيد' : 'Confirm %'}</th>
                <th className="py-2.5 px-3 text-center">{isAr ? 'ملغي / لا يرد' : 'Canc. / N.A.'}</th>
                <th className="py-2.5 px-3 text-center">{isAr ? 'تم التسليم' : 'Delivered'}</th>
                <th className="py-2.5 px-3 text-center">{isAr ? 'نسبة التوصيل' : 'Delivery %'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {displayedRows.map((row, idx) => {
                const rank = idx + 1;
                const isTop = rank === 1 && row.confirmed > 0;
                return (
                  <tr
                    key={row.key}
                    className={`transition-colors ${
                      isTop
                        ? 'bg-[#D4AF37]/8'
                        : 'hover:bg-theme-elevated/70'
                    }`}
                  >
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-mono text-xs font-black tabular-nums ${
                          rank === 1
                            ? 'bg-[#D4AF37] text-[#050505]'
                            : rank === 2
                              ? 'bg-[#C8BDAE]/25 text-theme-primary'
                              : rank === 3
                                ? 'bg-amber-700/30 text-amber-400'
                                : 'bg-theme-elevated text-theme-muted'
                        }`}
                      >
                        {rank}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-theme-primary">
                          {row.name}
                        </span>
                        {isTop && (
                          <Award className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                        )}
                      </div>
                      <div className="text-[10px] text-theme-muted">
                        {row.roleLabel}
                        {row.email ? ` · ${row.email}` : ''}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center font-bold text-theme-primary tabular-nums">
                      {row.assigned}
                    </td>

                    <td className="py-3 px-3 text-center font-extrabold text-emerald-500 tabular-nums">
                      {row.confirmed}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex flex-col items-center gap-1 min-w-[82px]">
                        <span
                          className={`font-extrabold tabular-nums ${
                            row.confirmationRate >= 65
                              ? 'text-emerald-500'
                              : row.confirmationRate >= 45
                                ? 'text-theme-gold'
                                : 'text-rose-400'
                          }`}
                        >
                          {row.confirmationRate}%
                        </span>
                        <div className="w-full h-1.5 rounded-full bg-theme-elevated overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              row.confirmationRate >= 65
                                ? 'bg-emerald-500'
                                : row.confirmationRate >= 45
                                  ? 'bg-[#D4AF37]'
                                  : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(100, row.confirmationRate)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center font-bold text-rose-400 tabular-nums">
                      {row.cancelledOrNoAnswer}
                    </td>

                    <td className="py-3 px-3 text-center font-bold text-theme-primary tabular-nums">
                      {row.delivered}
                      {row.returned > 0 && (
                        <span className="text-[10px] text-rose-400 ms-1">
                          ({row.returned} {isAr ? 'رجع' : 'ret.'})
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex flex-col items-center gap-1 min-w-[82px]">
                        <span
                          className={`font-extrabold tabular-nums ${
                            row.deliveryRate >= 70
                              ? 'text-emerald-500'
                              : row.deliveryRate >= 50
                                ? 'text-theme-gold'
                                : 'text-theme-secondary'
                          }`}
                        >
                          {row.deliveryRate}%
                        </span>
                        <div className="w-full h-1.5 rounded-full bg-theme-elevated overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              row.deliveryRate >= 70
                                ? 'bg-emerald-500'
                                : row.deliveryRate >= 50
                                  ? 'bg-[#D4AF37]'
                                  : 'bg-amber-500/70'
                            }`}
                            style={{ width: `${Math.min(100, row.deliveryRate)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
