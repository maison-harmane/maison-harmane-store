import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Coffee,
  Copy,
  Headphones,
  Shield,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { OWNER_ADMIN_EMAIL } from '../../firebase';
import { getPublicShareOrigin } from '../../utils/assetDb';
import type {
  Language,
  OrderRecord,
  StaffMember,
  StaffRole,
} from '../../types/store';

interface AdminTeamPanelProps {
  lang: Language;
  staff: StaffMember[];
  orders: OrderRecord[];
  autoDistributeEnabled: boolean;
  ownerInConfirmPool: boolean;
  slaReassignMinutes: number;
  onToggleAutoDistribute: (enabled: boolean) => Promise<void>;
  onToggleOwnerInConfirmPool: (enabled: boolean) => Promise<void>;
  onChangeSlaMinutes: (minutes: number) => Promise<void>;
  onToggleStaffAvailability: (member: StaffMember) => Promise<void>;
  onSaveStaff: (params: {
    email: string;
    name: string;
    role: StaffRole;
    active: boolean;
    phone?: string;
    commissionPerOrder?: number;
  }) => Promise<void>;
  onDeleteStaff: (email: string) => Promise<void>;
  adminPath?: string;
  onCopyAdminLink: () => void;
}

const ROLE_META: Record<
  StaffRole,
  { ar: string; en: string; descAr: string; badgeClass: string }
> = {
  owner: {
    ar: 'مالك / مدير عام',
    en: 'Owner / Super Admin',
    descAr: 'صلاحية كاملة تشمل الأرباح، المصاريف، الفريق والإعلانات.',
    badgeClass: 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-theme-gold',
  },
  manager: {
    ar: 'مدير المتجر (Manager)',
    en: 'Store Manager',
    descAr: 'يدير العطور، المخزون، الطلبات، الكوبونات والآراء (بدون الأرباح والمصاريف).',
    badgeClass: 'border-sky-500/45 bg-sky-500/12 text-sky-400',
  },
  confirmer: {
    ar: 'مؤكّد الطلبات (Confirmer)',
    en: 'Confirmation Agent',
    descAr: 'يدخل لمركز تأكيد الطلبات فقط — يتصل، يكتب ملاحظات ويؤكد الطلبات بدون حذف أو رؤية الأرباح.',
    badgeClass: 'border-emerald-500/45 bg-emerald-500/12 text-emerald-500',
  },
};

export function AdminTeamPanel({
  lang,
  staff,
  orders,
  autoDistributeEnabled,
  ownerInConfirmPool,
  slaReassignMinutes,
  onToggleAutoDistribute,
  onToggleOwnerInConfirmPool,
  onChangeSlaMinutes,
  onToggleStaffAvailability,
  onSaveStaff,
  onDeleteStaff,
  adminPath = '/',
  onCopyAdminLink,
}: AdminTeamPanelProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('confirmer');
  const [phone, setPhone] = useState('');
  const [commission, setCommission] = useState<number>(10);
  const [saving, setSaving] = useState(false);
  const [togglingSetting, setTogglingSetting] = useState(false);

  const activePoolCount = useMemo(() => {
    const activeStaff = staff.filter(
      (m) =>
        m.active &&
        m.availableForAutoAssign !== false &&
        (m.role === 'confirmer' || m.role === 'manager')
    ).length;
    return activeStaff + (ownerInConfirmPool || activeStaff === 0 ? 1 : 0);
  }, [staff, ownerInConfirmPool]);

  const adminUrl =
    typeof window !== 'undefined' ? `${getPublicShareOrigin()}${adminPath}` : adminPath;

  // Compute live orders handled & commissions per team member
  const performanceByEmail = useMemo(() => {
    const map = new Map<
      string,
      { handled: number; confirmed: number; delivered: number; retours: number }
    >();
    for (const o of orders) {
      if (!o.confirmedByEmail) continue;
      const key = o.confirmedByEmail.toLowerCase();
      const prev = map.get(key) || {
        handled: 0,
        confirmed: 0,
        delivered: 0,
        retours: 0,
      };
      prev.handled += 1;
      if (
        o.status === 'تم التأكيد' ||
        o.status === 'قيد التغليف' ||
        o.status === 'قيد التوصيل' ||
        o.status === 'تم التسليم'
      ) {
        prev.confirmed += 1;
      }
      if (o.status === 'تم التسليم') prev.delivered += 1;
      if (o.status === 'روتور') prev.retours += 1;
      map.set(key, prev);
    }
    return map;
  }, [orders]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@') || name.trim().length < 2) return;
    setSaving(true);
    await onSaveStaff({
      email: cleanEmail,
      name: name.trim(),
      role,
      active: true,
      phone: phone.trim() || undefined,
      commissionPerOrder: commission,
    });
    setSaving(false);
    setName('');
    setEmail('');
    setPhone('');
  };

  return (
    <div className="space-y-5">
      {/* Shareable Standalone App Link Card */}
      <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
            <Shield className="w-4 h-4" />
            <span>
              {lang === 'ar'
                ? 'رابط الدخول المستقل لفريقك (Maison Harmane Studio)'
                : 'Standalone Staff Portal URL'}
            </span>
          </div>
          <p className="text-xs text-theme-muted">
            {lang === 'ar'
              ? 'أضف البريد الإلكتروني (Gmail) للمدير أو مؤكّد الطلبات أدناه، ثم أرسل له هذا الرابط ليدخل بحسابه على Google ويثبت تطبيق الإدارة على هاتفه.'
              : 'Add your team member Google email below, then share this direct Studio app link so they can sign in and install the app.'}
          </p>
          <div className="font-mono text-xs font-bold text-theme-primary pt-1" dir="ltr">
            {adminUrl}
          </div>
        </div>
        <button
          type="button"
          onClick={onCopyAdminLink}
          className="btn-gold px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'نسخ رابط الإدارة' : 'Copy Studio Link'}</span>
        </button>
      </div>

      {/* Automatic Order Distribution & Owner Peak-Time Confirmer Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="text-xs font-extrabold text-theme-gold flex items-center gap-1.5">
                <Shuffle className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'التوزيع الآلي للطلبات الجديدة (الوضع الافتراضي)'
                    : 'Automatic Order Distribution (Default)'}
                </span>
              </div>
              <p className="text-[11px] text-theme-muted leading-relaxed">
                {lang === 'ar'
                  ? `يوزّع أي طلب جديد يصل من المتجر آلياً وبالتساوي على (${activePoolCount}) مؤكّدين متاحين، مع استثناء من هم في استراحة.`
                  : `Automatically assigns every incoming order fairly across ${activePoolCount} available confirmers (excluding agents on break).`}
              </p>
            </div>
            <button
              type="button"
              disabled={togglingSetting}
              onClick={async () => {
                setTogglingSetting(true);
                await onToggleAutoDistribute(!autoDistributeEnabled);
                setTogglingSetting(false);
              }}
              className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
                autoDistributeEnabled
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                  : 'border-amber-500/50 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
              }`}
            >
              {autoDistributeEnabled
                ? lang === 'ar'
                  ? 'آلي مُفعّل ✓'
                  : 'Auto ON ✓'
                : lang === 'ar'
                  ? 'وضع يدوي'
                  : 'Manual Mode'}
            </button>
          </div>

          <div className="pt-2.5 border-t border-theme flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-theme-secondary inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-theme-gold" />
              <span>
                {lang === 'ar'
                  ? 'إعادة توزيع تلقائية للطلب «جديد» إذا لم يُفتح خلال:'
                  : 'Auto-reassign untouched "New" order after:'}
              </span>
            </span>
            <select
              disabled={togglingSetting}
              value={slaReassignMinutes}
              onChange={async (e) => {
                setTogglingSetting(true);
                await onChangeSlaMinutes(Number(e.target.value));
                setTogglingSetting(false);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-theme-strong bg-theme-input text-[11px] font-extrabold text-theme-gold cursor-pointer"
            >
              <option value={0}>{lang === 'ar' ? 'إيقاف (معطّل)' : 'Disabled (Off)'}</option>
              <option value={15}>{lang === 'ar' ? '15 دقيقة' : '15 minutes'}</option>
              <option value={30}>{lang === 'ar' ? '30 دقيقة (موصى به)' : '30 minutes (Recommended)'}</option>
              <option value={60}>{lang === 'ar' ? '60 دقيقة' : '60 minutes'}</option>
            </select>
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/40 bg-theme-card p-4 flex items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-extrabold text-theme-gold flex items-center gap-1.5">
              <Headphones className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'إضافة نفسي (المالك) كعامل تأكيد وقت الضغط'
                  : 'Join as Confirmation Agent (Peak Traffic)'}
              </span>
            </div>
            <p className="text-[11px] text-theme-muted leading-relaxed">
              {lang === 'ar'
                ? 'عند تفعيل هذا الزر تدخل ضمن التوزيع الآلي وتستلم حصتك من الطلبات مع الحفاظ الكامل على صلاحياتك كمالك، ويمكنك إيقافه بضغطة واحدة.'
                : 'Enable when orders surge to receive your fair share of auto-assigned orders while keeping 100% Owner permissions.'}
            </p>
          </div>
          <button
            type="button"
            disabled={togglingSetting}
            onClick={async () => {
              setTogglingSetting(true);
              await onToggleOwnerInConfirmPool(!ownerInConfirmPool);
              setTogglingSetting(false);
            }}
            className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
              ownerInConfirmPool
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                : 'border-theme-strong bg-theme-elevated text-theme-gold hover:border-[#D4AF37]'
            }`}
          >
            {ownerInConfirmPool
              ? lang === 'ar'
                ? 'مشارك في التأكيد ✓'
                : 'In Confirm Pool ✓'
              : lang === 'ar'
                ? 'انضمام للتأكيد +'
                : 'Join Confirming +'}
          </button>
        </div>
      </div>

      {/* Roles Legend */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(['owner', 'manager', 'confirmer'] as StaffRole[]).map((r) => (
          <div
            key={r}
            className="rounded-2xl border border-theme bg-theme-card p-3.5 space-y-1.5"
          >
            <span
              className={`inline-block px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${ROLE_META[r].badgeClass}`}
            >
              {lang === 'ar' ? ROLE_META[r].ar : ROLE_META[r].en}
            </span>
            <p className="text-[11px] text-theme-secondary leading-relaxed">
              {ROLE_META[r].descAr}
            </p>
          </div>
        ))}
      </div>

      {/* Add Team Member Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3"
      >
        <div className="text-xs font-extrabold text-theme-gold flex items-center gap-2">
          <UserPlus className="w-4 h-4" />
          <span>
            {lang === 'ar'
              ? 'إضافة مدير أو مؤكّد طلبات جديد'
              : 'Add Manager or Confirmation Agent'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === 'ar' ? 'الاسم الكامل (مثال: سارة)' : 'Full Name'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
          />
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@gmail.com"
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
          >
            <option value="confirmer">
              {lang === 'ar' ? 'مؤكّد طلبات (Confirmer)' : 'Confirmation Agent'}
            </option>
            <option value="manager">
              {lang === 'ar' ? 'مدير المتجر (Manager)' : 'Store Manager'}
            </option>
            <option value="owner">
              {lang === 'ar' ? 'مالك شريك (Owner)' : 'Co-Owner'}
            </option>
          </select>
          <input
            type="number"
            min={0}
            max={500}
            value={commission}
            onChange={(e) => setCommission(Math.max(0, Number(e.target.value) || 0))}
            placeholder={lang === 'ar' ? 'عمولة الطلب المُسلّم (MAD)' : 'Commission / Order'}
            className="px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary tabular-nums"
          />
          <button
            type="submit"
            disabled={saving}
            className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{lang === 'ar' ? 'منح الصلاحية' : 'Grant Access'}</span>
          </button>
        </div>
      </form>

      {/* Team Members & Performance Table */}
      <div className="rounded-2xl border border-theme bg-theme-card overflow-hidden">
        <div className="px-4 py-3 border-b border-theme bg-theme-elevated flex items-center gap-2 text-xs font-extrabold text-theme-gold">
          <Users className="w-4 h-4" />
          <span>
            {lang === 'ar'
              ? `أعضاء الفريق والأداء المباشر (${staff.length + 1})`
              : `Team Members & Live Performance (${staff.length + 1})`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="border-b border-theme text-theme-muted bg-theme-card">
              <tr>
                <th className="p-3 text-start">{lang === 'ar' ? 'العضو' : 'Member'}</th>
                <th className="p-3 text-start">{lang === 'ar' ? 'الدور' : 'Role'}</th>
                <th className="p-3 text-start">{lang === 'ar' ? 'الأداء والتأكيد' : 'Performance'}</th>
                <th className="p-3 text-start">{lang === 'ar' ? 'العمولة المستحقة' : 'Est. Commission'}</th>
                <th className="p-3 text-center">{lang === 'ar' ? 'التحكم' : 'Controls'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-theme-secondary">
              {/* Primary Bootstrapped Owner Row */}
              <tr>
                <td className="p-3">
                  <div className="font-bold text-theme-primary">
                    {lang === 'ar' ? 'المالك الرئيسي (أنت)' : 'Primary Owner (You)'}
                  </div>
                  <div className="font-mono text-[11px] text-theme-muted" dir="ltr">
                    {OWNER_ADMIN_EMAIL}
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${ROLE_META.owner.badgeClass}`}
                    >
                      {lang === 'ar' ? 'مالك رئيسي' : 'Root Owner'}
                    </span>
                    {ownerInConfirmPool && (
                      <span className="px-2 py-0.5 rounded-lg border border-emerald-500/45 bg-emerald-500/12 text-emerald-500 text-[10px] font-extrabold">
                        {lang === 'ar' ? '+ مؤكّد نشط' : '+ Active Confirmer'}
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-3 tabular-nums">
                  {(() => {
                    const st = performanceByEmail.get(OWNER_ADMIN_EMAIL);
                    return st
                      ? `${st.confirmed}/${st.handled} ${lang === 'ar' ? 'مؤكد' : 'conf.'} · ${st.delivered} ${lang === 'ar' ? 'مسلم' : 'deliv.'}`
                      : '—';
                  })()}
                </td>
                <td className="p-3 text-theme-muted">—</td>
                <td className="p-3 text-center">
                  <button
                    type="button"
                    disabled={togglingSetting}
                    onClick={async () => {
                      setTogglingSetting(true);
                      await onToggleOwnerInConfirmPool(!ownerInConfirmPool);
                      setTogglingSetting(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-colors disabled:opacity-50 ${
                      ownerInConfirmPool
                        ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                        : 'border-[#D4AF37]/45 bg-[#D4AF37]/12 text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505]'
                    }`}
                  >
                    {ownerInConfirmPool
                      ? lang === 'ar'
                        ? 'مشارك في التأكيد ✓'
                        : 'Confirming ✓'
                      : lang === 'ar'
                        ? 'شارك في التأكيد'
                        : 'Join Confirm'}
                  </button>
                </td>
              </tr>

              {staff.map((member) => {
                const st = performanceByEmail.get(member.email.toLowerCase());
                const confirmRate =
                  st && st.handled > 0
                    ? Math.round((st.confirmed / st.handled) * 100)
                    : 0;
                const estCommission =
                  (st?.delivered || 0) * (member.commissionPerOrder || 0);

                return (
                  <tr key={member.email} className={member.active ? '' : 'opacity-55'}>
                    <td className="p-3">
                      <div className="font-bold text-theme-primary">{member.name}</div>
                      <div className="font-mono text-[11px] text-theme-muted" dir="ltr">
                        {member.email}
                      </div>
                    </td>
                    <td className="p-3">
                      <select
                        value={member.role}
                        onChange={(e) =>
                          void onSaveStaff({
                            email: member.email,
                            name: member.name,
                            role: e.target.value as StaffRole,
                            active: member.active,
                            phone: member.phone,
                            commissionPerOrder: member.commissionPerOrder,
                          })
                        }
                        className="px-2 py-1 rounded-lg border border-theme bg-theme-input text-xs font-bold text-theme-primary"
                      >
                        <option value="confirmer">
                          {lang === 'ar' ? 'مؤكّد طلبات' : 'Confirmer'}
                        </option>
                        <option value="manager">
                          {lang === 'ar' ? 'مدير' : 'Manager'}
                        </option>
                        <option value="owner">
                          {lang === 'ar' ? 'مالك' : 'Owner'}
                        </option>
                      </select>
                    </td>
                    <td className="p-3 tabular-nums">
                      {st ? (
                        <div>
                          <span className="font-bold text-emerald-500">
                            {confirmRate}%
                          </span>{' '}
                          ({st.confirmed}/{st.handled}) ·{' '}
                          <span className="text-theme-gold">{st.delivered} ✓</span>
                        </div>
                      ) : (
                        <span className="text-theme-muted">
                          {lang === 'ar' ? 'لا توجد طلبات بعد' : 'No activity yet'}
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-bold text-theme-gold tabular-nums">
                      {estCommission > 0
                        ? `${estCommission} MAD (${member.commissionPerOrder}/طلب)`
                        : `${member.commissionPerOrder || 0} MAD/طلب`}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {member.active && (member.role === 'confirmer' || member.role === 'manager') && (
                          <button
                            type="button"
                            onClick={() => void onToggleStaffAvailability(member)}
                            title={
                              lang === 'ar'
                                ? 'تبديل حالة التوفر للتوزيع الآلي (متاح أو في استراحة)'
                                : 'Toggle availability for auto-assignment'
                            }
                            className={`px-2 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                              member.availableForAutoAssign !== false
                                ? 'border-sky-500/40 bg-sky-500/12 text-sky-400'
                                : 'border-orange-500/40 bg-orange-500/12 text-orange-400'
                            }`}
                          >
                            {member.availableForAutoAssign !== false ? (
                              <span>{lang === 'ar' ? 'متاح ✓' : 'Available ✓'}</span>
                            ) : (
                              <>
                                <Coffee className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'في استراحة' : 'On Break'}</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void onSaveStaff({
                              email: member.email,
                              name: member.name,
                              role: member.role,
                              active: !member.active,
                              phone: member.phone,
                              commissionPerOrder: member.commissionPerOrder,
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                            member.active
                              ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500'
                              : 'border-amber-500/40 bg-amber-500/12 text-amber-400'
                          }`}
                        >
                          {member.active
                            ? lang === 'ar'
                              ? 'نشط'
                              : 'Active'
                            : lang === 'ar'
                              ? 'موقوف'
                              : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteStaff(member.email)}
                          aria-label="Remove staff member"
                          className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
