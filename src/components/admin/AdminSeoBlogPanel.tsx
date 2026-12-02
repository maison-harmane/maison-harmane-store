import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { PERFUMES } from '../../data/products';
import { BUILTIN_SEO_ARTICLES, SEO_ARTICLE_TOPIC_IDEAS } from '../../data/seoArticles';
import type {
  Language,
  SeoArticleCategory,
  SeoArticleFaq,
  SeoArticleRecord,
  SeoArticleSection,
} from '../../types/store';
import {
  convertImageFileToWebp,
  formatBytesReadable,
  generateSeoArticleWithAi,
  slugifySeoFile,
  uploadWebpToServer,
} from '../../utils/webpSeo';

interface AdminSeoBlogPanelProps {
  lang: Language;
  articles: SeoArticleRecord[];
  onSaveArticle: (
    article: Omit<SeoArticleRecord, 'createdAt' | 'updatedAt' | 'isBuiltIn'>
  ) => Promise<void>;
  onDeleteArticle: (slug: string) => Promise<void>;
}

const EMPTY_ARTICLE: Omit<SeoArticleRecord, 'createdAt' | 'updatedAt' | 'isBuiltIn'> = {
  slug: '',
  category: 'guide',
  readTimeMin: 4,
  eyebrow: { ar: 'دليل ميزون حرمن', fr: 'Guide Maison Harmane', en: 'Maison Harmane Guide' },
  title: { ar: '', fr: '', en: '' },
  excerpt: { ar: '', fr: '', en: '' },
  seoTitle: { ar: '', fr: '', en: '' },
  seoDescription: { ar: '', fr: '', en: '' },
  coverImageUrl: '',
  coverImageAlt: { ar: '', fr: '', en: '' },
  keywords: [],
  featuredSkus: ['MH-BAC-32', 'MH-KHA-12'],
  sections: [
    {
      heading: { ar: '', fr: '', en: '' },
      body: { ar: '', fr: '', en: '' },
    },
  ],
  faq: [],
  authorName: 'خبراء ميزون حرمن للـ SEO والعطور',
  published: true,
};

export function AdminSeoBlogPanel({
  lang,
  articles,
  onSaveArticle,
  onDeleteArticle,
}: AdminSeoBlogPanelProps) {
  const isAr = lang === 'ar';
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] =
    useState<Omit<SeoArticleRecord, 'createdAt' | 'updatedAt' | 'isBuiltIn'>>(EMPTY_ARTICLE);
  const [keywordsText, setKeywordsText] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [aiKeyword, setAiKeyword] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverNotice, setCoverNotice] = useState<string | null>(null);
  const [aiSuccessMsg, setAiSuccessMsg] = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [listSearch, setListSearch] = useState('');
  const [listCategory, setListCategory] = useState<'all' | SeoArticleCategory>('all');
  const [listVisibleCount, setListVisibleCount] = useState(12);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const scrollToEditor = () => {
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const mergedArticles = useMemo(() => {
    const map = new Map<string, SeoArticleRecord>();
    for (const b of BUILTIN_SEO_ARTICLES) {
      map.set(b.slug, b);
    }
    for (const c of articles) {
      map.set(c.slug, { ...c, isBuiltIn: false });
    }
    return Array.from(map.values());
  }, [articles]);

  const filteredListArticles = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return mergedArticles.filter((art) => {
      if (listCategory !== 'all' && art.category !== listCategory) return false;
      if (!q) return true;
      const hay = [
        art.title.ar,
        art.title.fr,
        art.title.en,
        art.excerpt.ar,
        art.slug,
        ...(art.keywords || []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [mergedArticles, listCategory, listSearch]);

  const visibleListArticles = useMemo(
    () => filteredListArticles.slice(0, listVisibleCount),
    [filteredListArticles, listVisibleCount]
  );

  const publishedCount = useMemo(
    () => mergedArticles.filter((a) => a.published).length,
    [mergedArticles]
  );

  const openNewArticle = () => {
    setDraft(EMPTY_ARTICLE);
    setEditingSlug(null);
    setKeywordsText('');
    setAiTopic('');
    setAiKeyword('');
    setErrorMsg(null);
    setAiSuccessMsg(null);
    setCoverNotice(null);
    setFormOpen(true);
    scrollToEditor();
  };

  const openEditArticle = (art: SeoArticleRecord) => {
    setDraft({
      slug: art.slug,
      category: art.category,
      readTimeMin: art.readTimeMin,
      eyebrow: { ...art.eyebrow },
      title: { ...art.title },
      excerpt: { ...art.excerpt },
      seoTitle: art.seoTitle ? { ...art.seoTitle } : { ar: '', fr: '', en: '' },
      seoDescription: art.seoDescription
        ? { ...art.seoDescription }
        : { ar: '', fr: '', en: '' },
      coverImageUrl: art.coverImageUrl || '',
      coverImageAlt: art.coverImageAlt ? { ...art.coverImageAlt } : { ar: '', fr: '', en: '' },
      keywords: art.keywords || [],
      featuredSkus: art.featuredSkus || [],
      sections: art.sections.map((s) => ({
        heading: { ...s.heading },
        body: { ...s.body },
      })),
      faq: (art.faq || []).map((f) => ({
        question: { ...f.question },
        answer: { ...f.answer },
      })),
      authorName: art.authorName || 'خبراء ميزون حرمن للعطور',
      published: art.published,
    });
    setEditingSlug(art.slug);
    setKeywordsText((art.keywords || []).join(', '));
    setAiTopic(art.title.ar || art.title.en || '');
    setAiKeyword((art.keywords && art.keywords[0]) || '');
    setErrorMsg(null);
    setAiSuccessMsg(null);
    setCoverNotice(null);
    setFormOpen(true);
    scrollToEditor();
  };

  const handleAiGenerate = async (presetTopic?: string, presetKeyword?: string) => {
    const topic = (presetTopic ?? aiTopic).trim() || draft.title.ar.trim();
    if (topic.length < 4) {
      setErrorMsg(
        isAr
          ? 'اكتب موضوع المقال أولاً (4 أحرف على الأقل) أو اختر من الأفكار الجاهزة.'
          : 'Enter an article topic first (at least 4 characters).'
      );
      return;
    }
    setAiLoading(true);
    setErrorMsg(null);
    setAiSuccessMsg(null);
    try {
      const catalogHint = PERFUMES.slice(0, 28)
        .map((p) => `${p.sku}:${p.name}(${p.category})`)
        .join(', ');
      const existingSummary =
        editingSlug && draft.sections.some((s) => s.heading.ar.trim())
          ? draft.sections
              .map((s) => `${s.heading.ar}: ${s.body.ar.slice(0, 180)}`)
              .join(' | ')
          : undefined;
      const generated = await generateSeoArticleWithAi({
        topic,
        targetKeyword: (presetKeyword ?? aiKeyword).trim() || undefined,
        availableCatalog: catalogHint,
        existingArticle: editingSlug
          ? {
              slug: editingSlug,
              titleAr: draft.title.ar,
              excerptAr: draft.excerpt.ar,
              sectionsSummary: existingSummary,
            }
          : undefined,
      });
      setDraft((prev) => ({
        ...prev,
        slug: editingSlug || generated.slug,
        category: generated.category || prev.category || 'guide',
        readTimeMin: generated.readTimeMin || 4,
        eyebrow: generated.eyebrow,
        title: generated.title,
        excerpt: generated.excerpt,
        seoTitle: generated.seoTitle,
        seoDescription: generated.seoDescription,
        coverImageAlt: generated.coverImageAlt,
        keywords: generated.keywords || [],
        featuredSkus: generated.featuredSkus?.length
          ? generated.featuredSkus
          : prev.featuredSkus.length
            ? prev.featuredSkus
            : ['MH-BAC-32', 'MH-KHA-12'],
        sections: generated.sections?.length ? generated.sections : prev.sections,
        faq: generated.faq?.length ? generated.faq : prev.faq || [],
        published: true,
      }));
      setKeywordsText((generated.keywords || []).join(', '));
      setAiSuccessMsg(
        isAr
          ? editingSlug
            ? 'تم تحسين وإعادة صياغة المقال بنجاح بـ 3 لغات + SEO + FAQ. راجع المحتوى ثم اضغط "حفظ ونشر المقال".'
            : 'تم توليد المقال كاملاً بالذكاء الاصطناعي (AR/FR/EN + SEO + FAQ). اضغط "حفظ ونشر المقال" لنشره في المتجر.'
          : 'Article generated successfully with AI (AR/FR/EN + SEO + FAQ). Review and click Save.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'فشل توليد المقال بالذكاء الاصطناعي. تحقق من إعدادات Gemini API.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    setErrorMsg(null);
    try {
      const converted = await convertImageFileToWebp(file, 1200, 0.84);
      const slug = slugifySeoFile(draft.slug || draft.title.en || 'journal-cover', 'journal-cover');
      const uploaded = await uploadWebpToServer({
        webpDataUrl: converted.webpDataUrl,
        seoSlug: slug,
        scope: 'article',
      });
      setDraft((p) => ({ ...p, coverImageUrl: uploaded.url }));
      setCoverNotice(
        isAr
          ? `تم تحويل صورة الغلاف تلقائياً إلى WebP (${formatBytesReadable(converted.webpBytes)} — توفير ${converted.savingsPct}%).`
          : `Converted cover to WebP (${formatBytesReadable(converted.webpBytes)}, -${converted.savingsPct}%).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'فشل رفع صورة الغلاف.');
    } finally {
      setUploadingCover(false);
    }
  };

  const updateSection = (idx: number, field: 'heading' | 'body', value: string) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) =>
        i === idx
          ? {
              ...s,
              [field]: {
                ar: value,
                fr: s[field].fr || value,
                en: s[field].en || value,
              },
            }
          : s
      ),
    }));
  };

  const addSection = () => {
    setDraft((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        { heading: { ar: '', fr: '', en: '' }, body: { ar: '', fr: '', en: '' } },
      ],
    }));
  };

  const removeSection = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      sections:
        prev.sections.length <= 1 ? prev.sections : prev.sections.filter((_, i) => i !== idx),
    }));
  };

  const addFaqItem = () => {
    setDraft((prev) => ({
      ...prev,
      faq: [
        ...(prev.faq || []),
        { question: { ar: '', fr: '', en: '' }, answer: { ar: '', fr: '', en: '' } },
      ],
    }));
  };

  const removeFaqItem = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      faq: (prev.faq || []).filter((_, i) => i !== idx),
    }));
  };

  const updateFaq = (idx: number, field: 'question' | 'answer', value: string) => {
    setDraft((prev) => ({
      ...prev,
      faq: (prev.faq || []).map((f, i) =>
        i === idx
          ? {
              ...f,
              [field]: {
                ar: value,
                fr: f[field].fr || value,
                en: f[field].en || value,
              },
            }
          : f
      ),
    }));
  };

  const toggleFeaturedSku = (sku: string) => {
    setDraft((prev) => {
      const exists = prev.featuredSkus.includes(sku);
      return {
        ...prev,
        featuredSkus: exists
          ? prev.featuredSkus.filter((s) => s !== sku)
          : [...prev.featuredSkus, sku].slice(0, 8),
      };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (draft.title.ar.trim().length < 4) {
      setErrorMsg(
        isAr
          ? 'يرجى كتابة عنوان المقال (4 أحرف على الأقل) قبل الحفظ.'
          : 'Please enter an article title (at least 4 characters).'
      );
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const cleanedKeywords = keywordsText
        .split(/[,،]+/)
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, 15);
      const validSections: SeoArticleSection[] = draft.sections.filter(
        (s) => s.heading.ar.trim() && s.body.ar.trim()
      );
      if (validSections.length === 0) {
        setErrorMsg(isAr ? 'أضف فقرة واحدة على الأقل تحتوي على عنوان ونص.' : 'Add at least one section.');
        setSaving(false);
        return;
      }
      const validFaq: SeoArticleFaq[] = (draft.faq || []).filter(
        (f) => f.question.ar.trim() && f.answer.ar.trim()
      );

      await onSaveArticle({
        ...draft,
        slug: slugifySeoFile(draft.slug || draft.title.en || `article-${Date.now().toString(36)}`),
        keywords: cleanedKeywords,
        sections: validSections,
        faq: validFaq,
      });
      setFormOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'فشل حفظ المقال.');
    } finally {
      setSaving(false);
    }
  };

  // Real-time SEO checklist audit for the current draft
  const seoChecks = [
    {
      label: isAr ? 'عنوان SEO مثالي (35–68 حرف)' : 'Optimal SEO Title length',
      ok:
        (draft.seoTitle?.ar || draft.title.ar).trim().length >= 30 &&
        (draft.seoTitle?.ar || draft.title.ar).trim().length <= 75,
    },
    {
      label: isAr ? 'وصف Meta جاهز لجوجل (100–170 حرف)' : 'Meta description ready',
      ok: (draft.seoDescription?.ar || draft.excerpt.ar).trim().length >= 90,
    },
    {
      label: isAr ? 'عناوين فرعية H2 منظمة (2+ أقسام)' : 'Structured H2 sections (2+)',
      ok: draft.sections.filter((s) => s.heading.ar.trim() && s.body.ar.trim()).length >= 2,
    },
    {
      label: isAr ? 'روابط داخلية لعطور المتجر' : 'Internal perfume links',
      ok: draft.featuredSkus.length >= 2,
    },
    {
      label: isAr ? 'أسئلة شائعة لـ Google FAQPage Schema' : 'FAQPage rich snippet ready',
      ok: (draft.faq || []).some((f) => f.question.ar.trim() && f.answer.ar.trim()),
    },
  ];
  const seoScorePct = Math.round(
    (seoChecks.filter((c) => c.ok).length / seoChecks.length) * 100
  );

  return (
    <div className="space-y-5">
      {/* Header & KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-theme bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-muted">
            {isAr ? 'إجمالي مقالات المجلة' : 'Total SEO Articles'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
            {mergedArticles.length}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-500/35 bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-emerald-500">
            {isAr ? 'منشورة ومفهرسة بـ Schema' : 'Published & Schema Indexed'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-emerald-500 tabular-nums">
            {mergedArticles.filter((a) => a.published).length}
          </div>
        </div>
        <div className="rounded-2xl border border-theme-strong bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-gold">
            {isAr ? 'مقالاتك المضافة من الاستوديو' : 'Custom Studio Articles'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
            {articles.length}
          </div>
        </div>
        <div className="rounded-2xl border border-theme bg-theme-card p-4 flex items-center justify-center">
          <button
            type="button"
            onClick={openNewArticle}
            className="btn-gold w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'كتابة مقال SEO جديد (يدوي أو AI)' : 'New SEO Article'}</span>
          </button>
        </div>
      </div>

      {/* Editor Form */}
      {formOpen && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="rounded-2xl border border-theme-strong bg-theme-card p-5 space-y-5 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-theme">
            <h3 className="text-sm font-extrabold text-theme-gold flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span>
                {editingSlug
                  ? isAr
                    ? `تعديل المقال (${editingSlug}) — يدوي أو بالذكاء الاصطناعي`
                    : `Editing Article (${editingSlug})`
                  : isAr
                    ? 'محرر مقالات الـ SEO الاحترافي (BlogPosting + FAQ Schema)'
                    : 'Pro SEO Article Editor'}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1.5 rounded-lg border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 1-Click AI SEO Writer / Editor Box */}
          <div className="rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/8 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-theme-gold">
              <Wand2 className="w-4 h-4" />
              <span>
                {editingSlug
                  ? isAr
                    ? 'محرر وتحسين المقال بالذكاء الاصطناعي (يعيد صياغة وتطوير المقال الحالي مع الحفاظ على الرابط + SEO + FAQ)'
                    : 'AI Article Upgrader & Rewriter'
                  : isAr
                    ? 'كاتب مقالات الـ SEO بالذكاء الاصطناعي (يكتب المقال كاملاً بالعربية والفرنسية والإنجليزية + FAQ + روابط العطور)'
                    : '1-Click AI Trilingual SEO Article Writer'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder={
                  editingSlug
                    ? isAr
                      ? 'اكتب توجيه التعديل أو اتركه لتحسين المقال تلقائياً...'
                      : 'Edit instruction or topic...'
                    : isAr
                      ? 'موضوع المقال (مثال: أفضل العطور الصيفية الثابتة في المغرب 2026)...'
                      : 'Article topic...'
                }
                className="md:col-span-6 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
              <input
                type="text"
                value={aiKeyword}
                onChange={(e) => setAiKeyword(e.target.value)}
                placeholder={isAr ? 'الكلمة المفتاحية المستهدفة (اختياري)...' : 'Primary keyword (optional)...'}
                className="md:col-span-3 px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void handleAiGenerate()}
                className="md:col-span-3 btn-gold py-2 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                <span>
                  {aiLoading
                    ? isAr
                      ? 'جاري الكتابة...'
                      : 'Writing...'
                    : editingSlug
                      ? isAr
                        ? 'تحسين المقال بالـ AI'
                        : 'Upgrade with AI'
                      : isAr
                        ? 'توليد المقال بالـ AI'
                        : 'Generate with AI'}
                </span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SEO_ARTICLE_TOPIC_IDEAS.map((idea) => (
                <button
                  key={idea.keyword}
                  type="button"
                  disabled={aiLoading}
                  onClick={() => {
                    setAiTopic(idea.ar);
                    setAiKeyword(idea.keyword);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-theme bg-theme-card text-[11px] text-theme-secondary hover:border-[#D4AF37] hover:text-theme-gold cursor-pointer transition-colors disabled:opacity-50"
                >
                  + {idea.ar}
                </button>
              ))}
            </div>
          </div>

          {aiSuccessMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{aiSuccessMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* SEO Checklist Bar */}
          <div className="rounded-xl border border-theme bg-theme-elevated p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-theme-primary">{isAr ? 'جاهزية المقال لتصدّر Google SEO' : 'SEO Readiness Checklist'}</span>
              <span className={seoScorePct >= 80 ? 'text-emerald-500 tabular-nums' : 'text-amber-400 tabular-nums'}>
                {seoScorePct}%
              </span>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px]">
              {seoChecks.map((chk) => (
                <span
                  key={chk.label}
                  className={`inline-flex items-center gap-1 ${chk.ok ? 'text-emerald-500' : 'text-theme-muted'}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{chk.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Core Article Fields */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1 md:col-span-2">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'عنوان المقال (H1) *' : 'Article Title (H1) *'}
              </label>
              <input
                type="text"
                required
                value={draft.title.ar}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    title: { ar: e.target.value, fr: p.title.fr || e.target.value, en: p.title.en || e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'رابط المقال (URL Slug)' : 'URL Slug'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={draft.slug}
                onChange={(e) => setDraft((p) => ({ ...p, slug: e.target.value }))}
                placeholder="best-summer-perfumes-morocco"
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'التصنيف' : 'Category'}
              </label>
              <select
                value={draft.category}
                onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value as SeoArticleCategory }))}
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              >
                <option value="guide">{isAr ? 'دليل شامل' : 'Buying Guide'}</option>
                <option value="seasons">{isAr ? 'الفصول والمناسبات' : 'Seasons'}</option>
                <option value="longevity">{isAr ? 'الثبات والتركيز' : 'Longevity'}</option>
                <option value="niche">{isAr ? 'عالم النيش والعود' : 'Niche & Oud'}</option>
                <option value="gifting">{isAr ? 'الهدايا والباقات' : 'Gifting & Packs'}</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'صورة الغلاف (تحويل تلقائي لـ WebP)' : 'Cover Image (Auto WebP)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => fileRef.current?.click()}
                  className="px-3 py-2 rounded-xl border border-theme-strong bg-theme-elevated text-xs font-bold text-theme-gold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{isAr ? 'رفع صورة WebP' : 'Upload WebP'}</span>
                </button>
                {draft.coverImageUrl && (
                  <span className="text-[10px] font-mono text-emerald-500 truncate" dir="ltr">
                    {draft.coverImageUrl}
                  </span>
                )}
              </div>
              {coverNotice && <div className="text-[10px] text-emerald-500">{coverNotice}</div>}
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'Alt صورة الغلاف للـ SEO' : 'Cover Image SEO Alt'}
              </label>
              <input
                type="text"
                value={draft.coverImageAlt?.ar || ''}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    coverImageAlt: {
                      ar: e.target.value,
                      fr: p.coverImageAlt?.fr || e.target.value,
                      en: p.coverImageAlt?.en || e.target.value,
                    },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
            </div>

            <div className="space-y-1 md:col-span-3">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'ملخص المقال (Excerpt)' : 'Article Excerpt'}
              </label>
              <textarea
                rows={2}
                value={draft.excerpt.ar}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    excerpt: { ar: e.target.value, fr: p.excerpt.fr || e.target.value, en: p.excerpt.en || e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
            </div>

            <div className="space-y-1 md:col-span-1">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'عنوان Google SEO (Meta Title)' : 'Google Meta Title'}
              </label>
              <input
                type="text"
                value={draft.seoTitle?.ar || ''}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    seoTitle: {
                      ar: e.target.value,
                      fr: p.seoTitle?.fr || e.target.value,
                      en: p.seoTitle?.en || e.target.value,
                    },
                  }))
                }
                placeholder={isAr ? 'يُملأ تلقائياً أو عدّله هنا...' : 'Custom SEO title...'}
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'وصف Google (Meta Description)' : 'Google Meta Description'}
              </label>
              <input
                type="text"
                value={draft.seoDescription?.ar || ''}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    seoDescription: {
                      ar: e.target.value,
                      fr: p.seoDescription?.fr || e.target.value,
                      en: p.seoDescription?.en || e.target.value,
                    },
                  }))
                }
                placeholder={isAr ? 'وصف جذاب يظهر في نتائج بحث جوجل (130-160 حرف)...' : 'Meta description...'}
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
            </div>

            <div className="space-y-1 md:col-span-3">
              <label className="text-[11px] font-bold text-theme-muted">
                {isAr ? 'الكلمات المفتاحية (SEO Keywords)' : 'SEO Keywords'}
              </label>
              <input
                type="text"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
              />
            </div>
          </div>

          {/* Article H2 Sections */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-theme-gold">
                {isAr ? 'فقرات المقال (عناوين H2 + محتوى غني)' : 'Article Sections (H2 + Body)'}
              </span>
              <button
                type="button"
                onClick={addSection}
                className="px-2.5 py-1 rounded-lg border border-theme-strong text-[11px] font-bold text-theme-gold cursor-pointer"
              >
                + {isAr ? 'إضافة فقرة' : 'Add Section'}
              </button>
            </div>
            {draft.sections.map((sec, idx) => (
              <div key={idx} className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={sec.heading.ar}
                    onChange={(e) => updateSection(idx, 'heading', e.target.value)}
                    placeholder={`${isAr ? 'عنوان الفقرة' : 'H2 Heading'} #${idx + 1}`}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold text-theme-primary"
                  />
                  {draft.sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSection(idx)}
                      aria-label="Remove section"
                      className="p-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={sec.body.ar}
                  onChange={(e) => updateSection(idx, 'body', e.target.value)}
                  placeholder={isAr ? 'نص الفقرة...' : 'Section content...'}
                  className="w-full px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                />
              </div>
            ))}
          </div>

          {/* Article FAQ for Google Rich Snippets */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-theme-gold">
                {isAr ? 'أسئلة شائعة داخل المقال (FAQPage Schema لجوجل)' : 'Article FAQ (Google FAQPage Schema)'}
              </span>
              <button
                type="button"
                onClick={addFaqItem}
                className="px-2.5 py-1 rounded-lg border border-theme-strong text-[11px] font-bold text-theme-gold cursor-pointer"
              >
                + {isAr ? 'إضافة سؤال وجواب' : 'Add FAQ'}
              </button>
            </div>
            {(draft.faq || []).map((faqItem, idx) => (
              <div key={idx} className="rounded-xl border border-theme bg-theme-elevated p-3 flex flex-col md:flex-row items-stretch md:items-center gap-2">
                <input
                  type="text"
                  value={faqItem.question.ar}
                  onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                  placeholder={isAr ? 'السؤال...' : 'Question...'}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold text-theme-primary"
                />
                <input
                  type="text"
                  value={faqItem.answer.ar}
                  onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
                  placeholder={isAr ? 'الجواب المختصر...' : 'Concise answer...'}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                />
                <button
                  type="button"
                  onClick={() => removeFaqItem(idx)}
                  aria-label="Remove FAQ"
                  className="p-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0 self-end md:self-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Internal Perfume Links Picker */}
          <div className="space-y-2">
            <span className="text-xs font-extrabold text-theme-gold block">
              {isAr ? 'العطور المرتبطة داخل المقال (روابط داخلية للـ SEO والمبيعات)' : 'Linked Perfumes Inside Article'}
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-xl border border-theme bg-theme-elevated">
              {PERFUMES.map((p) => {
                const selected = draft.featuredSkus.includes(p.sku);
                return (
                  <button
                    key={p.sku}
                    type="button"
                    onClick={() => toggleFeaturedSku(p.sku)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'bg-theme-card text-theme-secondary hover:text-theme-primary'
                    }`}
                  >
                    {selected ? '✓ ' : ''}
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-theme">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(e) => setDraft((p) => ({ ...p, published: e.target.checked }))}
                className="accent-[#D4AF37] w-4 h-4"
              />
              <span>{isAr ? 'نشر المقال فوراً في المتجر' : 'Publish Live on Storefront'}</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ ونشر المقال' : 'Save Article'}</span>
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-theme text-xs font-bold text-theme-secondary cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Articles Search, Filter & Counter Bar */}
      <div className="rounded-2xl border border-theme bg-theme-card p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-theme-primary tabular-nums">
            <BookOpen className="w-4 h-4 text-theme-gold shrink-0" />
            <span>
              {isAr
                ? `إجمالي المقالات المنشورة للـ SEO: ${publishedCount} مقال (مفهرسة تلقائياً في sitemap.xml)`
                : `Published SEO Articles: ${publishedCount} (auto-indexed in sitemap.xml)`}
            </span>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-3.5 h-3.5 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="search"
              value={listSearch}
              onChange={(e) => {
                setListSearch(e.target.value);
                setListVisibleCount(12);
              }}
              placeholder={
                isAr
                  ? 'ابحث بالعنوان أو اسم العطر أو المدينة أو الرابط...'
                  : 'Search by title, perfume, city, or slug...'
              }
              className="w-full ps-8 pe-8 py-1.5 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
            />
            {listSearch && (
              <button
                type="button"
                onClick={() => {
                  setListSearch('');
                  setListVisibleCount(12);
                }}
                aria-label="Clear filter"
                className="absolute top-1/2 -translate-y-1/2 end-2 text-theme-muted hover:text-theme-gold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', ar: 'الكل', en: 'All' },
              { id: 'guide', ar: 'أدلة الشراء والمدن', en: 'Guides & Cities' },
              { id: 'niche', ar: 'النيش والمقارنات', en: 'Niche & Comparisons' },
              { id: 'longevity', ar: 'الثبات والتركيز', en: 'Longevity' },
              { id: 'seasons', ar: 'الفصول والمناخ', en: 'Seasons' },
              { id: 'gifting', ar: 'الهدايا والباقات', en: 'Gifting' },
            ] as const
          ).map((tab) => {
            const count =
              tab.id === 'all'
                ? mergedArticles.length
                : mergedArticles.filter((a) => a.category === tab.id).length;
            const active = listCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setListCategory(tab.id);
                  setListVisibleCount(12);
                }}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-elevated text-theme-secondary hover:text-theme-gold'
                }`}
              >
                {isAr ? tab.ar : tab.en} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Articles List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {visibleListArticles.map((art) => (
          <div
            key={art.slug}
            className="rounded-2xl border border-theme bg-theme-card p-4 space-y-2.5 flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-theme-gold">
                  {art.eyebrow[lang]} · {art.readTimeMin} {isAr ? 'دقائق' : 'min'}
                </span>
                <span className={art.published ? 'text-emerald-500 font-bold' : 'text-theme-muted font-bold'}>
                  {art.published ? (isAr ? 'منشور ✓' : 'Published ✓') : isAr ? 'مسودة' : 'Draft'}
                </span>
              </div>
              <h4 className="font-serif-luxury text-base font-bold text-theme-primary leading-snug">
                {art.title[lang]}
              </h4>
              <p className="text-xs text-theme-secondary line-clamp-2">{art.excerpt[lang]}</p>
              <div className="text-[10px] font-mono text-theme-muted" dir="ltr">
                /journal/{art.slug} · {art.sections.length} H2 · {art.faq?.length || 0} FAQ · {art.featuredSkus.length} SKUs
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-theme">
              <span className="text-[10px] text-theme-muted">
                {art.isBuiltIn ? (isAr ? 'مقال SEO منشور ومدمج' : 'Built-in Published SEO') : isAr ? 'مقال مخصص من الاستوديو' : 'Custom Studio Article'}
              </span>
              <div className="flex items-center gap-1.5">
                {!art.isBuiltIn && (
                  <button
                    type="button"
                    onClick={() =>
                      void onSaveArticle({
                        ...art,
                        published: !art.published,
                      })
                    }
                    className="p-1.5 rounded-lg border border-theme text-theme-secondary hover:text-theme-gold cursor-pointer"
                    title={art.published ? 'Unpublish' : 'Publish'}
                  >
                    {art.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditArticle(art)}
                  className="p-1.5 rounded-lg border border-theme text-theme-secondary hover:border-[#D4AF37] hover:text-theme-gold cursor-pointer"
                  title={isAr ? 'تعديل' : 'Edit'}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                {!art.isBuiltIn && (
                  <button
                    type="button"
                    onClick={() => void onDeleteArticle(art.slug)}
                    className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                    title={isAr ? 'حذف' : 'Delete'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredListArticles.length > listVisibleCount && (
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setListVisibleCount((c) => c + 16)}
            className="px-5 py-2 rounded-xl border border-[#D4AF37]/60 bg-theme-card text-xs font-extrabold text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] transition-colors cursor-pointer tabular-nums"
          >
            {isAr
              ? `عرض المزيد (${visibleListArticles.length} / ${filteredListArticles.length})`
              : `Load More (${visibleListArticles.length} / ${filteredListArticles.length})`}
          </button>
          <button
            type="button"
            onClick={() => setListVisibleCount(filteredListArticles.length)}
            className="px-4 py-2 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-primary cursor-pointer"
          >
            {isAr ? `عرض الكل (${filteredListArticles.length})` : `Show All (${filteredListArticles.length})`}
          </button>
        </div>
      )}
    </div>
  );
}
