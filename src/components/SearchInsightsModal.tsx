import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BarChart3, Download, Search, Trash2, TrendingUp, X } from 'lucide-react';
import type { Language } from '../types/store';
import {
  clearSearchInsights,
  exportSearchInsightsCsv,
  getSearchInsightsSnapshot,
  type SearchInsightsSnapshot,
} from '../utils/searchInsights';
import { LUXURY_EASE } from './LuxuryMotion';

interface SearchInsightsModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
}

export function SearchInsightsModal({
  lang,
  isOpen,
  onClose,
}: SearchInsightsModalProps) {
  const [snapshot, setSnapshot] = useState<SearchInsightsSnapshot>({
    missingSearches: [],
    productDemand: [],
  });

  useEffect(() => {
    if (isOpen) {
      setSnapshot(getSearchInsightsSnapshot());
    }
  }, [isOpen]);

  const handleExport = () => {
    const csv = exportSearchInsightsCsv();
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `maison-harmane-demand-insights-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    clearSearchInsights();
    setSnapshot({ missingSearches: [], productDemand: [] });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="insights-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            key="insights-card"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl border border-theme-strong bg-theme-elevated p-5 sm:p-6 shadow-2xl space-y-5 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-theme">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-theme-gold uppercase tracking-wider">
                  <BarChart3 className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'ذكاء السوق والبحث المفقود — لوحة المالك'
                      : lang === 'fr'
                        ? 'Insights Demande & Recherches Sans Résultat'
                        : 'Owner Market & Missing-Search Insights'}
                  </span>
                </div>
                <p className="text-xs text-theme-secondary">
                  {lang === 'ar'
                    ? 'الكلمات التي بحث عنها الزوار دون إيجاد نتيجة + العطور الأكثر مشاهدة مقارنة بالإضافة للسلة على هذا المتصفح.'
                    : lang === 'fr'
                      ? 'Requêtes sans résultat saisies par les visiteurs et ratio vues/ajouts panier enregistrés localement.'
                      : 'Zero-result customer searches and product view-to-cart demand captured locally.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close insights"
                className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Missing Searches */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-theme-primary">
                <Search className="w-4 h-4 text-theme-gold" />
                <span>
                  {lang === 'ar'
                    ? `عمليات البحث بدون نتائج (${snapshot.missingSearches.length})`
                    : lang === 'fr'
                      ? `Recherches sans résultat (${snapshot.missingSearches.length})`
                      : `Missing Searches (${snapshot.missingSearches.length})`}
                </span>
              </div>
              {snapshot.missingSearches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-theme p-4 text-xs text-theme-muted text-center">
                  {lang === 'ar'
                    ? 'لا توجد عمليات بحث مفقودة مسجّلة حتى الآن.'
                    : lang === 'fr'
                      ? 'Aucune recherche sans résultat enregistrée pour le moment.'
                      : 'No zero-result searches logged yet.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {snapshot.missingSearches.slice(0, 14).map((entry) => (
                    <div
                      key={`${entry.query}-${entry.source}`}
                      className="rounded-xl border border-theme bg-theme-card px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-theme-primary truncate">
                          {entry.query}
                        </div>
                        <div className="text-[10px] text-theme-muted">
                          {entry.source === 'matcher'
                            ? lang === 'ar'
                              ? 'مطابقة العطر'
                              : 'Matcher'
                            : lang === 'ar'
                              ? 'البحث السريع'
                              : 'Search'}{' '}
                          · {entry.lastSeenAt}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-lg bg-[#D4AF37]/15 text-theme-gold font-extrabold tabular-nums shrink-0">
                        ×{entry.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Product Demand */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-theme-primary">
                <TrendingUp className="w-4 h-4 text-theme-gold" />
                <span>
                  {lang === 'ar'
                    ? `العطور الأكثر مشاهدة مقابل الإضافة للسلة (${snapshot.productDemand.length})`
                    : lang === 'fr'
                      ? `Parfums les plus vus vs ajouts panier (${snapshot.productDemand.length})`
                      : `Most Viewed Perfumes vs Cart Adds (${snapshot.productDemand.length})`}
                </span>
              </div>
              {snapshot.productDemand.length === 0 ? (
                <div className="rounded-xl border border-dashed border-theme p-4 text-xs text-theme-muted text-center">
                  {lang === 'ar'
                    ? 'ستظهر إحصائيات المشاهدة والإضافة للسلة تلقائياً مع تصفح المتجر.'
                    : lang === 'fr'
                      ? 'Les statistiques apparaîtront au fil des visites.'
                      : 'Product demand insights will populate as visitors browse.'}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {snapshot.productDemand.slice(0, 10).map((item) => (
                    <div
                      key={item.sku}
                      className="rounded-xl border border-theme bg-theme-card px-3 py-2 flex items-center justify-between gap-2 text-xs tabular-nums"
                    >
                      <span className="font-bold text-theme-primary truncate">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-3 shrink-0 text-[11px]">
                        <span className="text-theme-secondary">
                          {lang === 'ar' ? `مشاهدات: ${item.views}` : `Views: ${item.views}`}
                        </span>
                        <span className="font-bold text-emerald-500">
                          {lang === 'ar' ? `سلة: ${item.cartAdds}` : `Bag: ${item.cartAdds}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-theme">
              <button
                type="button"
                onClick={handleExport}
                className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? 'تصدير جدول البيانات' : lang === 'fr' ? 'Exporter CSV' : 'Export CSV'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-3.5 py-2 rounded-xl border border-theme text-xs font-bold text-theme-muted hover:text-red-400 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? 'مسح السجل المحلي' : lang === 'fr' ? 'Effacer' : 'Clear Local Log'}
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
