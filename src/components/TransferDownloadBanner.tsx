import { useState } from 'react';
import { Download, FileArchive, FileText, X } from 'lucide-react';

const DISMISS_KEY = 'mh_dev_claude_website_spec_dismissed_v4';

function isDevPreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('ais-dev-')
  );
}

export function TransferDownloadBanner() {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (!isDevPreviewHost() || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // Ignore storage restrictions
    }
  };

  return (
    <aside
      dir="rtl"
      aria-label="تحميل ملفات التسليم والأجوبة"
      className="fixed bottom-20 sm:bottom-5 start-3 sm:start-5 z-40 max-w-[calc(100vw-24px)] sm:max-w-sm rounded-2xl border border-[#D4AF37]/65 bg-theme-elevated/95 backdrop-blur-md shadow-2xl p-3.5 space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
          <Download className="w-4 h-4 shrink-0" />
          <span>ملف أجوبة أسامة جاهز للتحميل</span>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="إغلاق نافذة التحميل"
          className="p-1 rounded-lg text-theme-muted hover:text-theme-primary transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-[11px] text-theme-secondary leading-relaxed">
        تم تجهيز ملف الأجوبة الكاملة على جميع الأسئلة الاثني عشر بصيغة جاهزة للإرسال مباشرة إلى أسامة:
      </p>

      <div className="flex flex-col gap-2">
        <a
          href="/api/download-oussama-answers"
          download="ajwiba-si-mohamed-l-oussama.md"
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl btn-gold text-xs font-extrabold whitespace-nowrap shadow-md"
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>تحميل ملف الأجوبة لإرساله لأسامة</span>
        </a>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/download-transfer-pack"
            download="maison-harmane-claude-website-and-official-assets.zip"
            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold text-[11px] font-bold whitespace-nowrap transition-colors"
          >
            <FileArchive className="w-3.5 h-3.5 shrink-0 text-theme-gold" />
            <span>الحزمة مع الصور</span>
          </a>
          <a
            href="/api/download-transfer-guide"
            download="maison-harmane-claude-website-spec.txt"
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold text-[11px] font-bold whitespace-nowrap transition-colors"
          >
            <FileText className="w-3.5 h-3.5 shrink-0 text-theme-gold" />
            <span>ملف الأوامر</span>
          </a>
        </div>
      </div>
    </aside>
  );
}
