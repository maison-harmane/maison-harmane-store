import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Ban,
  Banknote,
  BookOpen,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Download,
  Printer,
  RefreshCw,
  Search,
  ShoppingCart,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  AuditActionType,
  AuditLogRecord,
  Language,
} from '../../types/store';

interface AdminAuditLogPanelProps {
  lang: Language;
  logs: AuditLogRecord[];
}

const ACTION_META: Record<
  AuditActionType,
  { ar: string; en: string; colorClass: string; icon: typeof ClipboardList }
> = {
  order_confirm: {
    ar: 'تأكيد طلب',
    en: 'Order Confirmed',
    colorClass: 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10',
    icon: CheckCircle2,
  },
  order_status: {
    ar: 'تحديث حالة COD',
    en: 'COD Status',
    colorClass: 'text-theme-gold border-[#D4AF37]/35 bg-[#D4AF37]/10',
    icon: RefreshCw,
  },
  order_transfer: {
    ar: 'تحويل طلب',
    en: 'Order Transfer',
    colorClass: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
    icon: ArrowLeftRight,
  },
  order_distribute: {
    ar: 'توزيع تلقائي',
    en: 'Auto-Distribute',
    colorClass: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
    icon: Users,
  },
  inventory_update: {
    ar: 'تعديل المخزون',
    en: 'Inventory Edit',
    colorClass: 'text-amber-500 border-amber-500/30 bg-amber-500/10',
    icon: Boxes,
  },
  perfume_update: {
    ar: 'تعديل العطور/الأسعار',
    en: 'Catalog / Price',
    colorClass: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
    icon: Sparkles,
  },
  label_print: {
    ar: 'طباعة بوليصة شحن',
    en: 'Label Printed',
    colorClass: 'text-teal-400 border-teal-500/30 bg-teal-500/10',
    icon: Printer,
  },
  blacklist_update: {
    ar: 'القائمة السوداء',
    en: 'Blacklist',
    colorClass: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
    icon: Ban,
  },
  finance_update: {
    ar: 'المصاريف والمالية',
    en: 'Finance',
    colorClass: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    icon: Wallet,
  },
  article_update: {
    ar: 'مدونة SEO والمقالات',
    en: 'SEO Article',
    colorClass: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    icon: BookOpen,
  },
  courier_settle: {
    ar: 'تسوية شركات التوصيل',
    en: 'Courier Cash',
    colorClass: 'text-emerald-500 border-emerald-500/35 bg-emerald-500/12',
    icon: Banknote,
  },
  abandoned_update: {
    ar: 'السلال المتروكة',
    en: 'Abandoned Cart',
    colorClass: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
    icon: ShoppingCart,
  },
};

export function AdminAuditLogPanel({ lang, logs }: AdminAuditLogPanelProps) {
  const isAr = lang === 'ar';
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (actionFilter !== 'all' && entry.actionType !== actionFilter) return false;
      if (!q) return true;
      return (
        entry.actorName.toLowerCase().includes(q) ||
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.targetLabel.toLowerCase().includes(q) ||
        (entry.targetId || '').toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q)
      );
    });
  }, [logs, actionFilter, search]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: logs.length };
    logs.forEach((l) => {
      map[l.actionType] = (map[l.actionType] || 0) + 1;
    });
    return map;
  }, [logs]);

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Action',
      'Actor Name',
      'Actor Email',
      'Role',
      'Target',
      'Details',
    ];
    const rows = filteredLogs.map((l) => [
      l.createdAt,
      ACTION_META[l.actionType]?.ar || l.actionType,
      l.actorName,
      l.actorEmail,
      l.actorRole,
      l.targetLabel,
      l.details,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maison-harmane-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-theme bg-theme-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5 text-theme-gold" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-theme-primary">
              {isAr ? 'سجل النشاطات والعمليات (Audit Log)' : 'Operational Audit Log'}
            </h2>
            <p className="text-xs text-theme-muted mt-0.5">
              {isAr
                ? 'تتبع زمني موثّق وغير قابل للتعديل لجميع عمليات التأكيد، مراحل COD، تحويل الطلبات، المخزون، الأسعار، وطباعة البوليصات.'
                : 'Immutable chronological trail of confirmations, COD transitions, transfers, inventory edits, pricing, and shipping labels.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredLogs.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
        </button>
      </div>

      {/* Filter Bar + Search */}
      <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActionFilter('all')}
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer tabular-nums ${
              actionFilter === 'all'
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                : 'border-theme bg-theme-elevated text-theme-secondary hover:text-theme-primary'
            }`}
          >
            {isAr ? 'الكل' : 'All'} ({counts.all || 0})
          </button>

          {(Object.keys(ACTION_META) as AuditActionType[]).map((key) => {
            const meta = ACTION_META[key];
            const active = actionFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActionFilter(key)}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer tabular-nums ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-elevated text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {isAr ? meta.ar : meta.en} ({counts[key] || 0})
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-theme-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث باسم الموظف، رقم الطلب #MH، اسم العطر، أو تفاصيل العملية...'
                : 'Search by staff member, #MH order ID, perfume, or details...'
            }
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
      </div>

      {/* Chronological Timeline List */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-theme-muted">
            {isAr
              ? 'لا توجد عمليات مسجلة مطابقة لهذا الفلتر بعد. سيتم تسجيل أي عملية جديدة تلقائياً فور تنفيذها.'
              : 'No audit log entries match this filter yet.'}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {filteredLogs.map((entry) => {
              const meta = ACTION_META[entry.actionType] || ACTION_META.order_status;
              const Icon = meta.icon;
              const roleLabel =
                entry.actorRole === 'owner'
                  ? isAr
                    ? 'مالك'
                    : 'Owner'
                  : entry.actorRole === 'manager'
                    ? isAr
                      ? 'مدير'
                      : 'Manager'
                    : isAr
                      ? 'مؤكّد'
                      : 'Confirmer';

              return (
                <div
                  key={entry.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-theme-elevated/50 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${meta.colorClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-extrabold text-theme-primary">
                          {isAr ? meta.ar : meta.en}
                        </span>
                        <span className="text-theme-muted">·</span>
                        <span className="font-bold text-theme-gold">
                          {entry.targetLabel}
                        </span>
                      </div>
                      <p className="text-xs text-theme-secondary leading-relaxed">
                        {entry.details}
                      </p>
                      <div className="text-[11px] text-theme-muted">
                        {entry.actorName} ({roleLabel}) ·{' '}
                        <span className="font-mono" dir="ltr">
                          {entry.actorEmail}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className="font-mono text-[11px] font-bold text-theme-muted tabular-nums shrink-0 self-end sm:self-center"
                    dir="ltr"
                  >
                    {entry.createdAt}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
