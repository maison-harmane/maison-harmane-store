import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Crown,
  HelpCircle,
  Package,
  ShoppingCart,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import type { AdminStudioTab, Language, StaffRole } from '../../types/store';

interface AdminStudioTourModalProps {
  open: boolean;
  lang: Language;
  role: StaffRole;
  onClose: () => void;
  onJumpToTab: (tab: AdminStudioTab) => void;
}

interface TourStep {
  tab: AdminStudioTab;
  icon: typeof Package;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  tipAr: string;
  tipEn: string;
  roles: StaffRole[];
}

const TOUR_STEPS: TourStep[] = [
  {
    tab: 'orders',
    icon: Package,
    titleAr: '1. مركز التأكيد ورادار المخاطر (Orders COD)',
    titleEn: '1. COD Confirmation Center & Risk Radar',
    descAr:
      'يعرض كل طلبات المتجر مع تنبيه تلقائي للزبناء ذوي الروتور السابق أو القائمة السوداء، وبطاقة واضحة للعطور الأربعة داخل الباك، وأزرار واتساب الذكية، وتوزيع الطلبات تلقائياً أو تحويلها بين المؤكدين.',
    descEn:
      'Manage COD orders with instant retour/blacklist radar, 4-pack perfume breakdown cards, smart WhatsApp templates, auto-distribution, and agent transfer.',
    tipAr: 'نصيحة: استخدم زر "طباعة بوليصة" داخل أي طلب مؤكد لإخراج ملصق 10×15 جاهز مباشرة.',
    tipEn: 'Tip: Click Shipping Label on any confirmed order to print a ready 10×15 thermal sticker.',
    roles: ['owner', 'manager', 'confirmer'],
  },
  {
    tab: 'abandoned',
    icon: ShoppingCart,
    titleAr: '2. استرجاع السلال المتروكة (Abandoned Carts)',
    titleEn: '2. Abandoned Carts Recovery',
    descAr:
      'يلتقط النظام تلقائياً رقم هاتف الزبون الذي أضاف عطراً للسلة وغادر قبل إكمال الطلب، لتتواصل معه برسالة واتساب جاهزة بضغطة زر وتحوّل سلته إلى طلب مؤكد.',
    descEn:
      'Automatically captures shoppers who leave checkout after entering their phone so you can recover lost sales via 1-click WhatsApp.',
    tipAr: 'نصيحة: استرجاع 20% فقط من السلال المتروكة يرفع مبيعاتك بدون أي مصروف إعلاني إضافي.',
    tipEn: 'Tip: Recovering even 20% of abandoned carts boosts revenue with zero extra ad spend.',
    roles: ['owner', 'manager', 'confirmer'],
  },
  {
    tab: 'crm',
    icon: Crown,
    titleAr: '3. الزبناء الأوفياء VIP وتذكير التجديد',
    titleEn: '3. CRM, VIP Buyers & Refill Reminders',
    descAr:
      'يكتشف النظام تلقائياً زبناءك الأوفياء (طلبان مُسلّمان فأكثر أو إنفاق ≥ 400 درهم)، ويعرض قائمة الزبناء الذين مرّ على استلامهم +25 يوماً لإرسال عرض تجديد عبر واتساب.',
    descEn:
      'Automatically tags VIP repeat buyers and surfaces customers delivered 25+ days ago for 1-click WhatsApp refill reminders.',
    tipAr: 'نصيحة: البيع لزبون سابق أرخص بـ 5 مرات من جلب زبون جديد من الإعلانات.',
    tipEn: 'Tip: Retaining a repeat buyer costs 5× less than acquiring a new ad lead.',
    roles: ['owner', 'manager'],
  },
  {
    tab: 'fulfillment',
    icon: ClipboardList,
    titleAr: '4. التحضير والملصقات وتصدير شركات التوصيل',
    titleEn: '4. Warehouse Pick & Pack, Labels & Courier CSV',
    descAr:
      'يجمع كل القنينات والباقات المؤكدة في ورقة تحضير يومية واحدة، ويسمح بطباعة بوليصات 10×15 دفعة واحدة وتصدير ملف CSV منسّق لشركات Ozons وCathedis وSendit وAmeex.',
    descEn:
      'Aggregates confirmed bottles into a daily pick-list, bulk prints 10×15 thermal labels, and exports pre-formatted CSVs for Moroccan couriers.',
    tipAr: 'نصيحة: انقل الطلبات إلى "قيد التغليف" ثم "قيد التوصيل" بضغطة واحدة بعد التصدير.',
    tipEn: 'Tip: Batch-move parcels to Packaging and Shipped right after exporting.',
    roles: ['owner', 'manager'],
  },
  {
    tab: 'inventory',
    icon: Boxes,
    titleAr: '5. تنبيهات المخزون الذكي والأكثر طلباً في الباك',
    titleEn: '5. Smart Low-Stock Alerts & Top 4-Pack Scents',
    descAr:
      'يراقب العطور الـ 33 وسعات 30/50/100ml والزيوت وعلب التغليف مع تنبيهات حمراء وذهبية قابلة للتعديل، ويُظهر أكثر العطور طلباً داخل باك 4×30ml لتفادي نفاد المخزون.',
    descEn:
      'Monitors bottles, oils, and packaging with red/gold thresholds plus live ranking of top scents picked inside 4×30ml packs.',
    tipAr: 'نصيحة: عدّل حد التنبيه الذكي من الأعلى ليطابق وتيرة مبيعاتك الأسبوعية.',
    tipEn: 'Tip: Adjust the global alert threshold to match your weekly order velocity.',
    roles: ['owner', 'manager'],
  },
  {
    tab: 'finance',
    icon: Wallet,
    titleAr: '6. المالية: الأرباح المحققة، الإعلانات ROAS وتسوية شركات التوصيل',
    titleEn: '6. Finance: Realized Profit, Ads ROAS & Courier Settlement',
    descAr:
      'يحسب ربحك الصافي الحقيقي على الطلبات المُسلّمة فقط (Delivered) بعد خصم تكلفة العطور والتوصيل والتغليف والتأكيد والإعلانات، مع خريطة أداء المدن وتسوية المبالغ بذمة شركات التوصيل.',
    descEn:
      'Computes true net profit on Delivered orders after COGS, courier, packaging, confirmation, and ads, plus City Heatmap and Courier COD cash settlement.',
    tipAr: 'نصيحة: راجع تبويب "تسوية شركات التوصيل" أسبوعياً للتأكد من استلام كل درهم تم تحصيله.',
    tipEn: 'Tip: Reconcile Courier Cash weekly so no delivered COD payout is ever missed.',
    roles: ['owner'],
  },
  {
    tab: 'articles',
    icon: BookOpen,
    titleAr: '7. مجلة SEO بالذكاء الاصطناعي وكتالوج العطور WebP',
    titleEn: '7. AI SEO Journal & WebP Perfume Studio',
    descAr:
      'أضف عطوراً جديدة بتحويل تلقائي للصور إلى WebP وتوليد بيانات SEO بالذكاء الاصطناعي، واكتب أو طوّر مقالات متجر ميزون حرمن لتصدّر نتائج بحث Google في المغرب.',
    descEn:
      'Auto-convert perfume photos to WebP with AI SEO metadata, and write or upgrade trilingual SEO articles with FAQ rich snippets.',
    tipAr: 'نصيحة: المقالات المنشورة تُولّد تلقائياً Schema.org وروابط داخلية نحو صفحات العطور.',
    tipEn: 'Tip: Published articles automatically generate BlogPosting + FAQ Schema and perfume links.',
    roles: ['owner', 'manager'],
  },
];

export function AdminStudioTourModal({
  open,
  lang,
  role,
  onClose,
  onJumpToTab,
}: AdminStudioTourModalProps) {
  const isAr = lang === 'ar';
  const visibleSteps = TOUR_STEPS.filter((s) => s.roles.includes(role));
  const [stepIdx, setStepIdx] = useState(0);

  if (!open || visibleSteps.length === 0) return null;

  const safeIdx = Math.min(stepIdx, visibleSteps.length - 1);
  const current = visibleSteps[safeIdx];
  const Icon = current.icon;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[#D4AF37]/55 bg-theme-card p-5 sm:p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-theme">
          <div className="flex items-center gap-2 text-theme-gold font-extrabold text-sm">
            <HelpCircle className="w-4 h-4" />
            <span>
              {isAr
                ? 'الدليل التفاعلي لتطبيق Maison Harmane Studio'
                : 'Interactive Maison Harmane Studio Guide'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1.5 rounded-lg border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator Dots */}
        <div className="flex items-center gap-1.5">
          {visibleSteps.map((s, i) => (
            <button
              key={s.tab}
              type="button"
              onClick={() => setStepIdx(i)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                i === safeIdx ? 'flex-1 bg-[#D4AF37]' : 'w-6 bg-theme-elevated hover:bg-[#D4AF37]/40'
              }`}
              aria-label={isAr ? s.titleAr : s.titleEn}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl border border-[#D4AF37]/50 bg-[#D4AF37]/12 text-theme-gold flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-theme-muted tabular-nums">
                {isAr
                  ? `خطوة ${safeIdx + 1} من ${visibleSteps.length}`
                  : `Step ${safeIdx + 1} of ${visibleSteps.length}`}
              </div>
              <h3 className="text-base font-extrabold text-theme-primary">
                {isAr ? current.titleAr : current.titleEn}
              </h3>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
            {isAr ? current.descAr : current.descEn}
          </p>

          <div className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/8 px-3.5 py-2.5 text-xs text-theme-gold flex items-start gap-2">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{isAr ? current.tipAr : current.tipEn}</span>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="pt-3 border-t border-theme flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onJumpToTab(current.tab);
              onClose();
            }}
            className="px-3.5 py-2 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-xs font-bold text-theme-gold cursor-pointer"
          >
            {isAr ? 'افتح هذا القسم الآن' : 'Open This Section Now'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="px-3 py-2 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-primary cursor-pointer disabled:opacity-35 inline-flex items-center gap-1"
            >
              {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{isAr ? 'السابق' : 'Prev'}</span>
            </button>

            {safeIdx < visibleSteps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(visibleSteps.length - 1, i + 1))}
                className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"
              >
                <span>{isAr ? 'التالي' : 'Next'}</span>
                {isAr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'فهمت، لنبدأ!' : 'Got it!'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
