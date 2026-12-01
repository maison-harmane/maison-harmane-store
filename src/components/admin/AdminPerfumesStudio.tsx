import { useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  PackagePlus,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  STATIC_BEST_SELLER_SKUS,
  STATIC_NEW_ARRIVAL_SKUS,
  STATIC_PERFUMES,
  STORE_CONFIG,
} from '../../data/products';
import { normalizeSku } from '../../firebase';
import type {
  BottleColor,
  CategoryId,
  DynamicPerfumeRecord,
  InventoryCategory,
  Language,
  PerfumeScentDirection,
  PerfumeSeason,
} from '../../types/store';
import {
  FRAGRANCE_NOTE_PRESETS,
  convertImageFileToWebp,
  formatBytesReadable,
  generatePerfumeSeoWithAi,
  slugifySeoFile,
  uploadWebpToServer,
  type ConvertedWebpResult,
} from '../../utils/webpSeo';

interface AdminPerfumesStudioProps {
  lang: Language;
  dynamicRecords: DynamicPerfumeRecord[];
  onSavePerfume: (
    record: Omit<DynamicPerfumeRecord, 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeletePerfume: (sku: string) => Promise<void>;
  onCreateInitialOilStock?: (payload: {
    name: string;
    sku: string;
    category: InventoryCategory;
    quantity: number;
    unit: string;
    minThreshold: number;
    unitCostMad: number;
    notes?: string;
  }) => Promise<void>;
}

interface MergedStudioPerfume extends DynamicPerfumeRecord {
  hasOverride: boolean;
}

type StatusFilter = 'all' | 'inStock' | 'outOfStock' | 'hidden' | 'bestSeller' | 'custom';

const EMPTY_FORM: Omit<DynamicPerfumeRecord, 'createdAt' | 'updatedAt'> = {
  sku: '',
  displaySku: '',
  name: '',
  category: 'unisex',
  defaultBottle: 'black',
  top: { ar: '', fr: '', en: '' },
  heart: { ar: '', fr: '', en: '' },
  base: { ar: '', fr: '', en: '' },
  customImageUrl: '',
  inStock: true,
  hidden: false,
  isBestSeller: false,
  isNewArrival: true,
  isCustom: true,
  costPriceMad: 25,
  price30Mad: 0,
  price50Mad: 0,
  price100Mad: 0,
  compareAt50Mad: 0,
  inspiredBy: '',
  scentFamily: 'oriental',
  season: 'all',
  longevityScore: 5,
  sillageScore: 4,
  displayOrder: 500,
  marketingHook: { ar: '', fr: '', en: '' },
  imageAlt: { ar: '', fr: '', en: '' },
  imageTitle: { ar: '', fr: '', en: '' },
  imageCaption: { ar: '', fr: '', en: '' },
  seoTitle: { ar: '', fr: '', en: '' },
  seoDescription: { ar: '', fr: '', en: '' },
  seoImageFilename: '',
  seoKeywords: [],
};

const SCENT_FAMILIES: Array<{ id: PerfumeScentDirection; ar: string; en: string }> = [
  { id: 'oriental', ar: 'شرقي وعود', en: 'Oriental & Oud' },
  { id: 'woody', ar: 'خشبي فاخر', en: 'Noble Woody' },
  { id: 'gourmand', ar: 'سويت وفانيليا', en: 'Gourmand & Vanilla' },
  { id: 'fresh', ar: 'منعش وحمضي', en: 'Fresh & Citrus' },
  { id: 'floral', ar: 'زهري مخملي', en: 'Velvet Floral' },
  { id: 'leather', ar: 'جلدي وتبغ', en: 'Leather & Tobacco' },
];

const SEASONS: Array<{ id: PerfumeSeason; ar: string; en: string }> = [
  { id: 'all', ar: 'طوال السنة', en: 'All Seasons' },
  { id: 'summer', ar: 'صيفي / نهاري', en: 'Summer / Day' },
  { id: 'winter', ar: 'شتوي دافئ', en: 'Winter / Warm' },
  { id: 'night', ar: 'سهرات ومناسبات', en: 'Evening / Gala' },
];

export function AdminPerfumesStudio({
  lang,
  dynamicRecords,
  onSavePerfume,
  onDeletePerfume,
  onCreateInitialOilStock,
}: AdminPerfumesStudioProps) {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingIsCustom, setEditingIsCustom] = useState(true);
  const [draft, setDraft] = useState<
    Omit<DynamicPerfumeRecord, 'createdAt' | 'updatedAt'>
  >(EMPTY_FORM);
  const [useCustomPricing, setUseCustomPricing] = useState(false);
  const [notesLayerTab, setNotesLayerTab] = useState<'top' | 'heart' | 'base'>('top');
  const [keywordsText, setKeywordsText] = useState('');
  const [seoDrawerOpen, setSeoDrawerOpen] = useState(true);

  // WebP conversion & AI SEO state
  const [convertingWebp, setConvertingWebp] = useState(false);
  const [webpStats, setWebpStats] = useState<ConvertedWebpResult | null>(null);
  const [pendingWebpDataUrl, setPendingWebpDataUrl] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMsg, setAiSuccessMsg] = useState<string | null>(null);

  // Initial Oil Stock link
  const [linkInitialStock, setLinkInitialStock] = useState(false);
  const [initialOilGrams, setInitialOilGrams] = useState(250);
  const [initialOilThreshold, setInitialOilThreshold] = useState(50);
  const [initialOilUnitCost, setInitialOilUnitCost] = useState(1.2);

  const [saving, setSaving] = useState(false);
  const [busySku, setBusySku] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Merge built-in 33 perfumes with Firestore overrides & custom additions
  const allPerfumes: MergedStudioPerfume[] = useMemo(() => {
    const bySku = new Map<string, DynamicPerfumeRecord>();
    for (const rec of dynamicRecords) {
      bySku.set(rec.sku.toUpperCase(), rec);
    }

    const list: MergedStudioPerfume[] = [];

    for (const base of STATIC_PERFUMES) {
      const ov = bySku.get(base.sku.toUpperCase());
      if (ov) {
        list.push({ ...ov, isCustom: false, hasOverride: true });
        bySku.delete(base.sku.toUpperCase());
      } else {
        list.push({
          sku: base.sku,
          displaySku: base.displaySku || base.sku,
          name: base.name,
          category: base.category,
          defaultBottle: base.defaultBottle,
          top: base.top,
          heart: base.heart,
          base: base.base,
          customImageUrl: '',
          inStock: true,
          hidden: false,
          isBestSeller: STATIC_BEST_SELLER_SKUS.includes(base.sku),
          isNewArrival: STATIC_NEW_ARRIVAL_SKUS.includes(base.sku),
          isCustom: false,
          costPriceMad: 25,
          displayOrder: 500,
          hasOverride: false,
        });
      }
    }

    for (const custom of bySku.values()) {
      list.unshift({ ...custom, isCustom: true, hasOverride: true });
    }

    return list.sort((a, b) => (a.displayOrder ?? 500) - (b.displayOrder ?? 500));
  }, [dynamicRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPerfumes.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (statusFilter === 'inStock' && (!p.inStock || p.hidden)) return false;
      if (statusFilter === 'outOfStock' && p.inStock) return false;
      if (statusFilter === 'hidden' && !p.hidden) return false;
      if (statusFilter === 'bestSeller' && !p.isBestSeller) return false;
      if (statusFilter === 'custom' && !p.isCustom) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.top.ar.toLowerCase().includes(q) ||
        p.base.ar.toLowerCase().includes(q) ||
        (p.inspiredBy || '').toLowerCase().includes(q)
      );
    });
  }, [allPerfumes, search, categoryFilter, statusFilter]);

  const resetModalHelpers = () => {
    setWebpStats(null);
    setPendingWebpDataUrl(null);
    setAiError(null);
    setAiSuccessMsg(null);
    setLinkInitialStock(false);
  };

  const openCreateForm = () => {
    const nextNum = allPerfumes.length + 1;
    setEditingIsCustom(true);
    setUseCustomPricing(false);
    setKeywordsText('');
    resetModalHelpers();
    setDraft({
      ...EMPTY_FORM,
      sku: `MH-NEW-${String(nextNum).padStart(2, '0')}`,
      displaySku: `MH-NEW-${String(nextNum).padStart(2, '0')}`,
      displayOrder: 10,
    });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditForm = (item: MergedStudioPerfume) => {
    setEditingIsCustom(item.isCustom);
    const hasCustomPrice = Boolean(
      (item.price30Mad && item.price30Mad > 0) ||
        (item.price50Mad && item.price50Mad > 0) ||
        (item.price100Mad && item.price100Mad > 0)
    );
    setUseCustomPricing(hasCustomPrice);
    setKeywordsText((item.seoKeywords || []).join(', '));
    resetModalHelpers();
    setDraft({
      ...EMPTY_FORM,
      sku: item.sku,
      displaySku: item.displaySku || item.sku,
      name: item.name,
      category: item.category,
      defaultBottle: item.defaultBottle,
      top: { ...item.top },
      heart: { ...item.heart },
      base: { ...item.base },
      customImageUrl: item.customImageUrl || '',
      inStock: item.inStock,
      hidden: item.hidden,
      isBestSeller: item.isBestSeller,
      isNewArrival: item.isNewArrival,
      isCustom: item.isCustom,
      costPriceMad: item.costPriceMad ?? 25,
      price30Mad: item.price30Mad || 0,
      price50Mad: item.price50Mad || 0,
      price100Mad: item.price100Mad || 0,
      compareAt50Mad: item.compareAt50Mad || 0,
      inspiredBy: item.inspiredBy || '',
      scentFamily: item.scentFamily || 'oriental',
      season: item.season || 'all',
      longevityScore: item.longevityScore ?? 5,
      sillageScore: item.sillageScore ?? 4,
      displayOrder: item.displayOrder ?? 500,
      marketingHook: item.marketingHook ? { ...item.marketingHook } : { ar: '', fr: '', en: '' },
      imageAlt: item.imageAlt ? { ...item.imageAlt } : { ar: '', fr: '', en: '' },
      imageTitle: item.imageTitle ? { ...item.imageTitle } : { ar: '', fr: '', en: '' },
      imageCaption: item.imageCaption ? { ...item.imageCaption } : { ar: '', fr: '', en: '' },
      seoTitle: item.seoTitle ? { ...item.seoTitle } : { ar: '', fr: '', en: '' },
      seoDescription: item.seoDescription
        ? { ...item.seoDescription }
        : { ar: '', fr: '', en: '' },
      seoImageFilename: item.seoImageFilename || '',
      seoKeywords: item.seoKeywords || [],
    });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDuplicateForm = (item: MergedStudioPerfume) => {
    const nextNum = allPerfumes.length + 1;
    const newSku = `MH-COPY-${String(nextNum).padStart(2, '0')}`;
    openEditForm({
      ...item,
      sku: newSku,
      displaySku: newSku,
      name: `${item.name} Intense`,
      isCustom: true,
      hasOverride: false,
      displayOrder: 20,
    });
  };

  // Interactive 1-Click Note Chip Appender (populates AR + FR + EN simultaneously)
  const toggleNotePreset = (preset: (typeof FRAGRANCE_NOTE_PRESETS)[number]) => {
    const layer = notesLayerTab;
    const appendOrRemove = (current: string, token: string, sep: string) => {
      const parts = current
        .split(/[,،]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const existsIdx = parts.findIndex((p) => p.toLowerCase() === token.toLowerCase());
      if (existsIdx >= 0) {
        parts.splice(existsIdx, 1);
      } else {
        parts.push(token);
      }
      return parts.join(sep);
    };

    setDraft((prev) => ({
      ...prev,
      [layer]: {
        ar: appendOrRemove(prev[layer].ar, preset.ar, '، '),
        fr: appendOrRemove(prev[layer].fr, preset.fr, ', '),
        en: appendOrRemove(prev[layer].en, preset.en, ', '),
      },
    }));
  };

  // Run Gemini AI SEO Generator (with optional WebP image vision analysis!)
  const runAiSeoFill = async (overrideImageBase64?: string, currentName?: string) => {
    const targetName = (currentName ?? draft.name).trim();
    if (targetName.length < 2) {
      setAiError(
        isAr
          ? 'أدخل اسم العطر أولاً ليقوم الذكاء الاصطناعي بملء تفاصيل الصورة والـ SEO بدقة.'
          : 'Enter the perfume name first so AI can generate accurate SEO metadata.'
      );
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiSuccessMsg(null);
    try {
      const seo = await generatePerfumeSeoWithAi({
        name: targetName,
        sku: draft.sku,
        category: draft.category,
        defaultBottle: draft.defaultBottle,
        inspiredBy: draft.inspiredBy,
        topAr: draft.top.ar,
        heartAr: draft.heart.ar,
        baseAr: draft.base.ar,
        imageBase64: overrideImageBase64 || pendingWebpDataUrl || undefined,
      });

      setDraft((prev) => ({
        ...prev,
        seoImageFilename: seo.seoImageFilename,
        imageAlt: seo.imageAlt,
        imageTitle: seo.imageTitle,
        imageCaption: seo.imageCaption,
        seoTitle: seo.seoTitle,
        seoDescription: seo.seoDescription,
        marketingHook: seo.marketingHook,
        top: prev.top.ar.trim()
          ? { ar: prev.top.ar, fr: seo.top.fr, en: seo.top.en }
          : seo.top,
        heart: prev.heart.ar.trim()
          ? { ar: prev.heart.ar, fr: seo.heart.fr, en: seo.heart.en }
          : seo.heart,
        base: prev.base.ar.trim()
          ? { ar: prev.base.ar, fr: seo.base.fr, en: seo.base.en }
          : seo.base,
        scentFamily: seo.scentFamily || prev.scentFamily,
        season: seo.season || prev.season,
        longevityScore: seo.longevityScore || prev.longevityScore,
        sillageScore: seo.sillageScore || prev.sillageScore,
        seoKeywords: seo.seoKeywords || [],
      }));
      setKeywordsText((seo.seoKeywords || []).join(', '));
      setSeoDrawerOpen(true);
      setAiSuccessMsg(
        isAr
          ? 'تم توليد تفاصيل الصورة (Alt / Title / Caption / اسم ملف WebP) وكامل بيانات الـ SEO بالذكاء الاصطناعي بنجاح.'
          : 'AI populated WebP image SEO metadata, translations, and search snippets.'
      );
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI SEO generation failed');
    } finally {
      setAiLoading(false);
    }
  };

  // Automatic PNG / JPG -> WebP Conversion + Server Upload + Auto AI SEO Fill
  const processUploadedFile = async (file: File) => {
    setConvertingWebp(true);
    setAiError(null);
    setAiSuccessMsg(null);
    try {
      const converted = await convertImageFileToWebp(file, 1000, 0.84);
      setWebpStats(converted);
      setPendingWebpDataUrl(converted.webpDataUrl);

      const seoSlug = slugifySeoFile(
        draft.seoImageFilename ||
          `${draft.name || file.name.replace(/\.[^.]+$/, '')}-extrait-de-parfum-maison-harmane`,
        'maison-harmane-perfume'
      );

      const uploaded = await uploadWebpToServer({
        webpDataUrl: converted.webpDataUrl,
        seoSlug,
        scope: 'perfume',
      });

      setDraft((prev) => ({
        ...prev,
        customImageUrl: uploaded.url,
        seoImageFilename: uploaded.fileName.replace(/\.webp$/i, ''),
      }));

      // Automatically invoke AI SEO Vision analysis right after converting to WebP if perfume name is entered
      if (draft.name.trim().length >= 2) {
        await runAiSeoFill(converted.webpDataUrl, draft.name);
      } else {
        setAiSuccessMsg(
          isAr
            ? `تم تحويل الصورة تلقائياً من ${converted.originalFormat} إلى WebP (${formatBytesReadable(converted.webpBytes)} — توفير ${converted.savingsPct}%). أدخل اسم العطر واضغط "توليد SEO بالذكاء الاصطناعي" لملء تفاصيل الصورة.`
            : `Auto-converted ${converted.originalFormat} → WebP (${formatBytesReadable(converted.webpBytes)}, -${converted.savingsPct}%).`
        );
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'فشل تحويل الصورة إلى WebP');
    } finally {
      setConvertingWebp(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processUploadedFile(file);
    }
    e.target.value = '';
  };

  const handleFileDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processUploadedFile(file);
    }
  };

  const handleQuickToggle = async (
    item: MergedStudioPerfume,
    field: 'inStock' | 'hidden' | 'isBestSeller' | 'isNewArrival'
  ) => {
    setBusySku(item.sku);
    await onSavePerfume({
      ...item,
      inStock: field === 'inStock' ? !item.inStock : item.inStock,
      hidden: field === 'hidden' ? !item.hidden : item.hidden,
      isBestSeller: field === 'isBestSeller' ? !item.isBestSeller : item.isBestSeller,
      isNewArrival: field === 'isNewArrival' ? !item.isNewArrival : item.isNewArrival,
    });
    setBusySku(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedSku = normalizeSku(draft.sku);
    if (cleanedSku.length < 3 || draft.name.trim().length < 2) {
      setAiError(
        isAr
          ? 'يرجى إدخال اسم العطر (حرفين على الأقل) وكود SKU صالح (3 أحرف على الأقل).'
          : 'Please provide a perfume name (2+ chars) and valid SKU (3+ chars).'
      );
      return;
    }
    setSaving(true);
    setAiError(null);
    const parsedKeywords = keywordsText
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);

    try {
      await onSavePerfume({
        ...draft,
        sku: cleanedSku,
        displaySku: draft.displaySku?.trim() || cleanedSku,
        price30Mad: useCustomPricing ? draft.price30Mad || 0 : 0,
        price50Mad: useCustomPricing ? draft.price50Mad || 0 : 0,
        price100Mad: useCustomPricing ? draft.price100Mad || 0 : 0,
        compareAt50Mad: useCustomPricing ? draft.compareAt50Mad || 0 : 0,
        top: {
          ar: draft.top.ar.trim() || 'البرغموت، التوابل الفاخرة',
          fr: draft.top.fr.trim() || draft.top.ar.trim() || 'Bergamote, Épices nobles',
          en:
            draft.top.en.trim() ||
            draft.top.fr.trim() ||
            draft.top.ar.trim() ||
            'Bergamot, Noble Spices',
        },
        heart: {
          ar: draft.heart.ar.trim() || 'العنبر، الورد، الياسمين',
          fr: draft.heart.fr.trim() || draft.heart.ar.trim() || 'Ambre, Rose, Jasmin',
          en:
            draft.heart.en.trim() ||
            draft.heart.fr.trim() ||
            draft.heart.ar.trim() ||
            'Amber, Rose, Jasmine',
        },
        base: {
          ar: draft.base.ar.trim() || 'العود، الفانيليا، المسك الفاخر',
          fr: draft.base.fr.trim() || draft.base.ar.trim() || 'Oud, Vanille, Musc noble',
          en:
            draft.base.en.trim() ||
            draft.base.fr.trim() ||
            draft.base.ar.trim() ||
            'Oud, Vanilla, Noble Musk',
        },
        seoKeywords: parsedKeywords,
        isCustom: editingIsCustom,
      });

      if (editingIsCustom && linkInitialStock && onCreateInitialOilStock && initialOilGrams > 0) {
        await onCreateInitialOilStock({
          name: `زيت خام: ${draft.name.trim()}`,
          sku: cleanedSku,
          category: 'oil',
          quantity: initialOilGrams,
          unit: 'g',
          minThreshold: initialOilThreshold,
          unitCostMad: initialOilUnitCost,
          notes: `مرتبط تلقائياً بالعطر ${cleanedSku}`,
        });
      }

      setFormOpen(false);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذّر حفظ العطر. يرجى المحاولة مرة أخرى.'
            : 'Failed to save perfume.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Live pricing & profit margin calculations for the form preview
  const effPrice30 = useCustomPricing && draft.price30Mad ? draft.price30Mad : STORE_CONFIG.prices['30ml'];
  const effPrice50 = useCustomPricing && draft.price50Mad ? draft.price50Mad : STORE_CONFIG.prices['50ml'];
  const effPrice100 = useCustomPricing && draft.price100Mad ? draft.price100Mad : STORE_CONFIG.prices['100ml'];
  const baseUnitCost = draft.costPriceMad ?? 25;
  const cost30 = Math.round(baseUnitCost * 0.72);
  const cost50 = Math.round(baseUnitCost);
  const cost100 = Math.round(baseUnitCost * 1.65);

  const previewImgSrc =
    pendingWebpDataUrl ||
    draft.customImageUrl ||
    (draft.defaultBottle === 'beige'
      ? OFFICIAL_BOTTLE_BEIGE_CUTOUT
      : OFFICIAL_BOTTLE_BLACK_CUTOUT);

  const activeCount = allPerfumes.filter((p) => !p.hidden && p.inStock).length;
  const customCount = allPerfumes.filter((p) => p.isCustom).length;
  const outOfStockCount = allPerfumes.filter((p) => !p.inStock).length;
  const webpSeoCount = allPerfumes.filter(
    (p) => Boolean(p.customImageUrl?.endsWith('.webp')) || Boolean(p.imageAlt?.ar)
  ).length;

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-theme bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-muted">
            {isAr ? 'إجمالي الكتالوج' : 'Total Catalog'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-primary tabular-nums">
            {allPerfumes.length}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-500/35 bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-emerald-500">
            {isAr ? 'متوفر ومعروض بالموقع' : 'Live & In Stock'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-emerald-500 tabular-nums">
            {activeCount}
          </div>
        </div>
        <div className="rounded-2xl border border-theme-strong bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-theme-gold">
            {isAr ? 'محسّنة بـ WebP & SEO' : 'WebP & SEO Enriched'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
            {webpSeoCount} <span className="text-xs font-sans text-theme-muted">/ {customCount} {isAr ? 'مضاف' : 'custom'}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-rose-500/35 bg-theme-card p-4">
          <div className="text-[11px] font-semibold text-rose-400">
            {isAr ? 'نفد من المخزون' : 'Out of Stock'}
          </div>
          <div className="mt-1 font-serif-luxury text-2xl font-bold text-rose-400 tabular-nums">
            {outOfStockCount}
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="rounded-2xl border border-theme bg-theme-card p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-theme-muted absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحث عن عطر بالاسم أو الكود أو النوتات...'
                    : 'Search perfume by name, SKU, or notes...'
                }
                className="w-full ps-10 pe-3 py-2.5 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryId)}
              className="px-3 py-2.5 rounded-xl border border-theme bg-theme-input text-xs font-bold text-theme-primary"
            >
              <option value="all">{isAr ? 'كل الفئات' : 'All'}</option>
              <option value="men">{isAr ? 'رجالي' : 'Men'}</option>
              <option value="women">{isAr ? 'نسائي' : 'Women'}</option>
              <option value="unisex">{isAr ? 'للجنسين' : 'Unisex'}</option>
            </select>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="btn-gold px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة عطر جديد باحترافية' : 'Add Pro Perfume'}</span>
          </button>
        </div>

        {/* Status Segmented Filters */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-theme">
          {(
            [
              { id: 'all', ar: 'الكل', en: 'All' },
              { id: 'inStock', ar: 'متوفر', en: 'In Stock' },
              { id: 'outOfStock', ar: 'نفد المخزون', en: 'Out of Stock' },
              { id: 'bestSeller', ar: 'الأكثر طلباً', en: 'Best Sellers' },
              { id: 'custom', ar: 'مضافة من الاستوديو', en: 'Custom Added' },
              { id: 'hidden', ar: 'مخفية', en: 'Hidden' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === f.id
                  ? 'bg-[#D4AF37] text-[#050505]'
                  : 'bg-theme-elevated text-theme-secondary hover:text-theme-primary'
              }`}
            >
              {isAr ? f.ar : f.en}
            </button>
          ))}
        </div>
      </div>

      {/* PRO SPLIT-SCREEN ADD / EDIT PERFUME STUDIO */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-theme-strong bg-theme-card p-5 space-y-5"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-theme">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-theme-gold" />
              <h3 className="text-sm font-extrabold text-theme-gold">
                {editingIsCustom
                  ? isAr
                    ? 'استوديو إضافة عطر جديد — تحويل WebP تلقائي + SEO بالذكاء الاصطناعي'
                    : 'Pro Perfume Studio — Auto WebP + AI SEO'
                  : isAr
                    ? `تعديل العطر: ${draft.name}`
                    : `Edit Perfume: ${draft.name}`}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={aiLoading || draft.name.trim().length < 2}
                onClick={() => void runAiSeoFill()}
                className="px-3 py-1.5 rounded-xl border border-[#D4AF37]/60 bg-[#D4AF37]/15 text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" />
                )}
                <span>
                  {aiLoading
                    ? isAr
                      ? 'جاري تحليل الصورة والـ SEO...'
                      : 'Analyzing SEO...'
                    : isAr
                      ? 'توليد تفاصيل الصورة والـ SEO بالـ AI'
                      : 'AI Auto-Fill Image & SEO'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg border border-theme text-theme-muted hover:text-theme-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Feedback Banners */}
          {aiError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}
          {aiSuccessMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-500 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{aiSuccessMsg}</span>
            </div>
          )}

          {/* Split-Screen Layout: Form Left (8 cols) + Live Storefront & Google Preview Right (4 cols) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* LEFT: Structured Form */}
            <div className="xl:col-span-8 space-y-5">
              {/* 1. Core Identity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-theme-muted">
                    {isAr ? 'اسم العطر *' : 'Perfume Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                    placeholder="مثال: Xerjoff Naxos"
                    className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-theme-muted">
                    {isAr ? 'الكود (SKU) *' : 'SKU *'}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!editingIsCustom}
                    dir="ltr"
                    value={draft.sku}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        sku: e.target.value.toUpperCase(),
                        displaySku: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="MH-NAX-34"
                    className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary disabled:opacity-60"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-theme-muted">
                    {isAr ? 'ترتيب الظهور بالموقع' : 'Priority Order'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={draft.displayOrder ?? 500}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        displayOrder: Math.max(0, Math.min(999, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs font-mono text-theme-primary tabular-nums"
                    title={isAr ? 'الأرقام الأصغر تظهر أولاً في المتجر' : 'Lower numbers appear first'}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-theme-muted">
                    {isAr ? 'الفئة' : 'Category'}
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        category: e.target.value as Exclude<CategoryId, 'all'>,
                        defaultBottle:
                          e.target.value === 'women' ? 'beige' : p.defaultBottle,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
                  >
                    <option value="men">{isAr ? 'رجالي (Men)' : 'Men'}</option>
                    <option value="women">{isAr ? 'نسائي (Women)' : 'Women'}</option>
                    <option value="unisex">{isAr ? 'للجنسين (Unisex)' : 'Unisex'}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-theme-muted">
                    {isAr ? 'القارورة الافتراضية' : 'Default Bottle'}
                  </label>
                  <select
                    value={draft.defaultBottle}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        defaultBottle: e.target.value as BottleColor,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
                  >
                    <option value="black">{isAr ? 'سوداء ملكية' : 'Black Label'}</option>
                    <option value="beige">{isAr ? 'بيج شامبانيا' : 'Champagne Beige'}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-theme-muted">
                    {isAr ? 'العائلة العطرية' : 'Scent Family'}
                  </label>
                  <select
                    value={draft.scentFamily || 'oriental'}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        scentFamily: e.target.value as PerfumeScentDirection,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
                  >
                    {SCENT_FAMILIES.map((f) => (
                      <option key={f.id} value={f.id}>
                        {isAr ? f.ar : f.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-theme-muted">
                    {isAr ? 'الموسم / المناسبة' : 'Season'}
                  </label>
                  <select
                    value={draft.season || 'all'}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        season: e.target.value as PerfumeSeason,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-theme bg-theme-input text-xs text-theme-primary"
                  >
                    {SEASONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {isAr ? s.ar : s.en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2. PNG/JPG -> WebP Automatic Converter & Upload Dropzone */}
              <div className="rounded-xl border border-theme bg-theme-elevated p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-theme-gold" />
                    <span className="text-xs font-extrabold text-theme-primary">
                      {isAr
                        ? 'صورة العطر — تحويل تلقائي فوري من PNG / JPG إلى WebP'
                        : 'Perfume Image — Instant PNG/JPG → WebP Converter'}
                    </span>
                  </div>
                  {draft.customImageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((p) => ({ ...p, customImageUrl: '' }));
                        setWebpStats(null);
                        setPendingWebpDataUrl(null);
                      }}
                      className="text-[11px] font-bold text-rose-400 hover:underline cursor-pointer"
                    >
                      {isAr ? 'استخدام القارورة الملكية الافتراضية' : 'Use Default Bottle'}
                    </button>
                  )}
                </div>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border border-dashed border-[#D4AF37]/50 bg-theme-card hover:bg-theme-input transition-colors p-4 text-center cursor-pointer space-y-1.5"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {convertingWebp ? (
                    <div className="inline-flex items-center gap-2 text-xs font-bold text-theme-gold">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {isAr
                          ? 'جاري التحويل إلى WebP وضغط الصورة وتسميتها للـ SEO...'
                          : 'Converting to WebP & optimizing for SEO...'}
                      </span>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-theme-gold mx-auto" />
                      <div className="text-xs font-bold text-theme-primary">
                        {isAr
                          ? 'اضغط لاختيار صورة (PNG أو JPG) أو اسحبها هنا'
                          : 'Click to upload PNG/JPG or drag & drop here'}
                      </div>
                      <div className="text-[11px] text-theme-muted">
                        {isAr
                          ? 'يتم التحويل تلقائياً إلى صيغة WebP خفيفة وسريعة مع تعبئة بيانات الـ SEO بالذكاء الاصطناعي'
                          : 'Auto-converts to lightweight SEO-named .webp and fills AI metadata'}
                      </div>
                    </>
                  )}
                </div>

                {webpStats && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-500 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2 tabular-nums">
                    <span className="font-bold">
                      {webpStats.originalFormat} ({formatBytesReadable(webpStats.originalBytes)}) →{' '}
                      <strong>WEBP ({formatBytesReadable(webpStats.webpBytes)})</strong>
                    </span>
                    <span className="font-extrabold">
                      {isAr ? `توفير ${webpStats.savingsPct}% من الحجم` : `-${webpStats.savingsPct}% size`} ·{' '}
                      {webpStats.width}×{webpStats.height}px
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-theme-muted">
                      {isAr ? 'رابط الصورة المحفوظة (WebP أو HTTPS)' : 'Saved Image URL'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.customImageUrl || ''}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, customImageUrl: e.target.value }))
                      }
                      placeholder="/uploads/perfumes/...webp"
                      className="w-full px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-[11px] font-mono text-theme-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-theme-muted">
                      {isAr ? 'اسم ملف الصورة للـ SEO (بدون .webp)' : 'SEO WebP Filename Slug'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.seoImageFilename || ''}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, seoImageFilename: e.target.value }))
                      }
                      placeholder="xerjoff-naxos-extrait-de-parfum-maroc"
                      className="w-full px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-[11px] font-mono text-theme-primary"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Interactive Olfactory Pyramid Builder */}
              <div className="rounded-xl border border-theme bg-theme-elevated p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-theme-gold" />
                    <span className="text-xs font-extrabold text-theme-primary">
                      {isAr ? 'صانع الهرم العطري الذكي (AR / FR / EN بالضغط)' : 'Smart Trilingual Notes Builder'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: 'top', ar: 'المقدمة (Top)', en: 'Top' },
                        { id: 'heart', ar: 'القلب (Heart)', en: 'Heart' },
                        { id: 'base', ar: 'القاعدة (Base)', en: 'Base' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setNotesLayerTab(t.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          notesLayerTab === t.id
                            ? 'bg-[#D4AF37] text-[#050505]'
                            : 'bg-theme-card text-theme-secondary'
                        }`}
                      >
                        {isAr ? t.ar : t.en}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clickable Note Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {FRAGRANCE_NOTE_PRESETS.filter((n) => n.layer === notesLayerTab).map((preset) => {
                    const active = draft[notesLayerTab].ar.includes(preset.ar);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => toggleNotePreset(preset)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-theme-gold'
                            : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {isAr ? preset.ar : preset.en}
                      </button>
                    );
                  })}
                </div>

                {/* Trilingual Inputs for all 3 layers */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  {(
                    [
                      { key: 'top', ar: 'المقدمة (Top)', en: 'Top Notes' },
                      { key: 'heart', ar: 'القلب (Heart)', en: 'Heart Notes' },
                      { key: 'base', ar: 'القاعدة (Base)', en: 'Base Notes' },
                    ] as const
                  ).map((layer) => (
                    <div key={layer.key} className="space-y-1.5">
                      <label className="text-[11px] font-bold text-theme-muted">
                        {isAr ? layer.ar : layer.en}
                      </label>
                      <input
                        type="text"
                        value={draft[layer.key].ar}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            [layer.key]: { ...p[layer.key], ar: e.target.value },
                          }))
                        }
                        placeholder={isAr ? 'بالعربية...' : 'Arabic...'}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={draft[layer.key].fr}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            [layer.key]: { ...p[layer.key], fr: e.target.value },
                          }))
                        }
                        placeholder="FR..."
                        className="w-full px-2.5 py-1 rounded-lg border border-theme bg-theme-card text-[11px] text-theme-secondary"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={draft[layer.key].en}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            [layer.key]: { ...p[layer.key], en: e.target.value },
                          }))
                        }
                        placeholder="EN..."
                        className="w-full px-2.5 py-1 rounded-lg border border-theme bg-theme-card text-[11px] text-theme-secondary"
                      />
                    </div>
                  ))}
                </div>

                {/* Longevity, Sillage, Inspired By & Marketing Hook */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-theme">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-theme-muted">
                      {isAr ? `الثبات (${draft.longevityScore ?? 5}/5)` : `Longevity (${draft.longevityScore ?? 5}/5)`}
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={draft.longevityScore ?? 5}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, longevityScore: Number(e.target.value) }))
                      }
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-theme-muted">
                      {isAr ? `الفوحان (${draft.sillageScore ?? 4}/5)` : `Sillage (${draft.sillageScore ?? 4}/5)`}
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={draft.sillageScore ?? 4}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, sillageScore: Number(e.target.value) }))
                      }
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[11px] font-bold text-theme-muted">
                      {isAr ? 'الطابع / الإلهام العطري (اختياري)' : 'Olfactory Direction / Inspired By'}
                    </label>
                    <input
                      type="text"
                      value={draft.inspiredBy || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, inspiredBy: e.target.value }))}
                      placeholder={isAr ? 'مثال: بطابع العسل الصقلي والتبغ الفاخر' : 'e.g. Sicilian honey & tobacco niche vibe'}
                      className="w-full px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-4">
                    <label className="text-[11px] font-bold text-theme-muted">
                      {isAr ? 'جملة تسويقية جاذبة (Tagline)' : 'Marketing Hook (AR)'}
                    </label>
                    <input
                      type="text"
                      value={draft.marketingHook?.ar || ''}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          marketingHook: {
                            ar: e.target.value,
                            fr: p.marketingHook?.fr || e.target.value,
                            en: p.marketingHook?.en || e.target.value,
                          },
                        }))
                      }
                      placeholder={isAr ? 'توقيع ملكي دافئ يدوم أكثر من 24 ساعة...' : 'Signature evening trail lasting 24h+...'}
                      className="w-full px-3 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Flexible Pricing + Live Profit Margin Calculator */}
              <div className="rounded-xl border border-theme bg-theme-elevated p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-extrabold text-theme-primary">
                      {isAr ? 'التسعير وحاسبة صافي الربح الفورية' : 'Pricing & Live Net Profit Calculator'}
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useCustomPricing}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setUseCustomPricing(checked);
                        if (checked && !draft.price50Mad) {
                          setDraft((p) => ({
                            ...p,
                            price30Mad: p.price30Mad || STORE_CONFIG.prices['30ml'],
                            price50Mad: p.price50Mad || STORE_CONFIG.prices['50ml'],
                            price100Mad: p.price100Mad || STORE_CONFIG.prices['100ml'],
                          }));
                        }
                      }}
                      className="accent-[#D4AF37] w-4 h-4"
                    />
                    <span>{isAr ? 'تفعيل أسعار مخصصة لهذا العطر (نيش / تخفيض)' : 'Custom Pricing for This Perfume'}</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-theme-muted">
                      {isAr ? 'تكلفة 50ml (MAD)' : 'Unit Cost 50ml'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={5000}
                      value={draft.costPriceMad ?? 25}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          costPriceMad: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold tabular-nums text-theme-primary"
                    />
                  </div>
                  {useCustomPricing && (
                    <>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-theme-muted">30ml (MAD)</label>
                        <input
                          type="number"
                          min={0}
                          max={5000}
                          value={draft.price30Mad || 0}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, price30Mad: Number(e.target.value) || 0 }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold tabular-nums text-theme-gold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-theme-muted">50ml (MAD)</label>
                        <input
                          type="number"
                          min={0}
                          max={5000}
                          value={draft.price50Mad || 0}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, price50Mad: Number(e.target.value) || 0 }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold tabular-nums text-theme-gold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-theme-muted">100ml (MAD)</label>
                        <input
                          type="number"
                          min={0}
                          max={5000}
                          value={draft.price100Mad || 0}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, price100Mad: Number(e.target.value) || 0 }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs font-bold tabular-nums text-theme-gold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-theme-muted">
                          {isAr ? 'سعر قديم مشطوب' : 'Compare-At 50ml'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={5000}
                          value={draft.compareAt50Mad || 0}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              compareAt50Mad: Number(e.target.value) || 0,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs tabular-nums text-theme-muted"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Live Profit Breakdown Bar */}
                <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums">
                  {[
                    { label: '30ml', price: effPrice30, cost: cost30 },
                    { label: '50ml', price: effPrice50, cost: cost50 },
                    { label: '100ml', price: effPrice100, cost: cost100 },
                  ].map((row) => {
                    const net = row.price - row.cost;
                    const margin = row.price > 0 ? Math.round((net / row.price) * 100) : 0;
                    return (
                      <div
                        key={row.label}
                        className="rounded-lg border border-theme bg-theme-card px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div>
                          <div className="font-bold text-theme-primary">{row.label}</div>
                          <div className="text-theme-muted">{row.price} MAD</div>
                        </div>
                        <div className="text-end">
                          <div className={net >= 0 ? 'font-extrabold text-emerald-500' : 'font-extrabold text-rose-400'}>
                            {net >= 0 ? `+${net}` : net} MAD
                          </div>
                          <div className="text-[10px] text-theme-muted">{margin}%</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5. SEO Image Metadata & Search Optimization */}
              <div className="rounded-xl border border-theme bg-theme-elevated p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSeoDrawerOpen((o) => !o)}
                    className="flex items-center gap-2 text-xs font-extrabold text-theme-gold cursor-pointer"
                  >
                    <Globe className="w-4 h-4" />
                    <span>
                      {isAr
                        ? 'تفاصيل الصورة للـ SEO (Alt / Title / Caption) وبيانات Google'
                        : 'Image SEO Metadata (Alt / Title / Caption) & Google Tags'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={aiLoading || draft.name.trim().length < 2}
                    onClick={() => void runAiSeoFill()}
                    className="text-[11px] font-bold text-theme-gold hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {isAr ? '✦ ملء تلقائي بالـ AI' : '✦ AI Auto-Fill'}
                  </button>
                </div>

                {seoDrawerOpen && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-theme-muted">
                        {isAr ? 'وصف الصورة البديل (Image Alt — عربي)' : 'Image Alt Text (AR)'}
                      </label>
                      <input
                        type="text"
                        value={draft.imageAlt?.ar || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            imageAlt: {
                              ar: e.target.value,
                              fr: p.imageAlt?.fr || e.target.value,
                              en: p.imageAlt?.en || e.target.value,
                            },
                          }))
                        }
                        placeholder="قارورة عطر ميزون حرمن Extrait de Parfum..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-theme-muted">
                        {isAr ? 'وصف الصورة البديل (Image Alt — FR/EN)' : 'Image Alt Text (EN)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={draft.imageAlt?.en || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            imageAlt: {
                              ar: p.imageAlt?.ar || e.target.value,
                              fr: e.target.value,
                              en: e.target.value,
                            },
                          }))
                        }
                        placeholder="Luxury Extrait de Parfum bottle by Maison Harmane Morocco"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-theme-muted">
                        {isAr ? 'عنوان الصورة (Image Title)' : 'Image Title'}
                      </label>
                      <input
                        type="text"
                        value={draft.imageTitle?.ar || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            imageTitle: {
                              ar: e.target.value,
                              fr: p.imageTitle?.fr || e.target.value,
                              en: p.imageTitle?.en || e.target.value,
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-theme-muted">
                        {isAr ? 'تعليق Schema للصورة (Image Caption)' : 'ImageObject Caption'}
                      </label>
                      <input
                        type="text"
                        value={draft.imageCaption?.ar || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            imageCaption: {
                              ar: e.target.value,
                              fr: p.imageCaption?.fr || e.target.value,
                              en: p.imageCaption?.en || e.target.value,
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-theme-muted">
                        {isAr ? 'عنوان صفحة Google (SEO Title)' : 'Google SEO Title'}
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
                        className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-theme-muted">
                        {isAr ? 'الكلمات المفتاحية (مفصولة بفاصلة)' : 'SEO Keywords (comma-separated)'}
                      </label>
                      <input
                        type="text"
                        value={keywordsText}
                        onChange={(e) => setKeywordsText(e.target.value)}
                        placeholder="عطر فاخر، Extrait de Parfum المغرب، ميزون حرمن"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                      />
                    </div>

                    <div className="space-y-1 md:col-span-2">
                      <label className="text-[10px] font-bold text-theme-muted">
                        {isAr ? 'وصف Google (Meta Description)' : 'Meta Description'}
                      </label>
                      <textarea
                        rows={2}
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
                        className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs text-theme-primary"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 6. Optional Initial Raw Oil Inventory Link (for newly added custom perfumes) */}
              {editingIsCustom && onCreateInitialOilStock && (
                <div className="rounded-xl border border-theme bg-theme-elevated p-3.5 space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-theme-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={linkInitialStock}
                      onChange={(e) => setLinkInitialStock(e.target.checked)}
                      className="accent-[#D4AF37] w-4 h-4"
                    />
                    <PackagePlus className="w-4 h-4 text-theme-gold" />
                    <span>
                      {isAr
                        ? 'إضافة كمية الزيت الخام مباشرة في قسم المخزون عند الحفظ'
                        : 'Auto-create linked Raw Oil stock entry on save'}
                    </span>
                  </label>
                  {linkInitialStock && (
                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-theme-muted">
                          {isAr ? 'الكمية الابتدائية (غرام)' : 'Initial Oil (g)'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={initialOilGrams}
                          onChange={(e) => setInitialOilGrams(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-theme-muted">
                          {isAr ? 'حد التنبيه (غرام)' : 'Alert Threshold (g)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={initialOilThreshold}
                          onChange={(e) => setInitialOilThreshold(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-theme-muted">
                          {isAr ? 'تكلفة الغرام (MAD)' : 'Cost / Gram (MAD)'}
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          value={initialOilUnitCost}
                          onChange={(e) => setInitialOilUnitCost(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-xs tabular-nums"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Visibility Toggles */}
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.inStock}
                    onChange={(e) => setDraft((p) => ({ ...p, inStock: e.target.checked }))}
                    className="accent-[#D4AF37] w-4 h-4"
                  />
                  <span>{isAr ? 'متوفر في المخزون' : 'In Stock'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isBestSeller}
                    onChange={(e) => setDraft((p) => ({ ...p, isBestSeller: e.target.checked }))}
                    className="accent-[#D4AF37] w-4 h-4"
                  />
                  <span>{isAr ? 'الأكثر طلباً (Best Seller)' : 'Best Seller'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isNewArrival}
                    onChange={(e) => setDraft((p) => ({ ...p, isNewArrival: e.target.checked }))}
                    className="accent-[#D4AF37] w-4 h-4"
                  />
                  <span>{isAr ? 'وصل حديثاً (New)' : 'New Arrival'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.hidden}
                    onChange={(e) => setDraft((p) => ({ ...p, hidden: e.target.checked }))}
                    className="accent-[#D4AF37] w-4 h-4"
                  />
                  <span>{isAr ? 'إخفاء من المتجر مؤقتاً' : 'Hide from Storefront'}</span>
                </label>
              </div>
            </div>

            {/* RIGHT: LIVE STOREFRONT CARD + GOOGLE SEO PREVIEW */}
            <div className="xl:col-span-4 space-y-4 xl:sticky xl:top-20">
              <div className="rounded-2xl border border-theme-strong bg-theme-elevated p-4 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-bold text-theme-gold">
                  <span>{isAr ? 'معاينة حية لبطاقة العطر بالموقع' : 'Live Storefront Preview'}</span>
                  <span className="font-mono text-theme-muted" dir="ltr">
                    {draft.sku || 'MH-NEW'}
                  </span>
                </div>

                {/* Live Product Card Mock */}
                <div className="rounded-xl border border-theme bg-theme-card overflow-hidden">
                  <div className="relative h-56 bg-gradient-to-b from-black/30 to-black/60 flex items-center justify-center p-4">
                    <img
                      src={previewImgSrc}
                      alt={draft.imageAlt?.ar || draft.name || 'Maison Harmane perfume'}
                      className="max-h-full max-w-full object-contain drop-shadow-2xl"
                    />
                    <div className="absolute top-2.5 start-2.5 text-[10px] font-bold text-theme-gold">
                      {draft.isBestSeller
                        ? isAr
                          ? 'الأكثر طلباً'
                          : 'Best Seller'
                        : draft.isNewArrival
                          ? isAr
                            ? 'جديد'
                            : 'New'
                          : 'Extrait 30%'}
                    </div>
                  </div>
                  <div className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-[10px] text-theme-muted">
                      <span>
                        {draft.category === 'men'
                          ? isAr
                            ? 'رجالي'
                            : 'Men'
                          : draft.category === 'women'
                            ? isAr
                              ? 'نسائي'
                              : 'Women'
                            : isAr
                              ? 'للجنسين'
                              : 'Unisex'}
                      </span>
                      <span>
                        {isAr ? `ثبات ${draft.longevityScore ?? 5}/5` : `Longevity ${draft.longevityScore ?? 5}/5`}
                      </span>
                    </div>
                    <h4 className="font-serif-luxury text-base font-bold text-theme-primary truncate">
                      {draft.name || (isAr ? 'اسم العطر الجديد' : 'New Perfume Name')}
                    </h4>
                    {draft.marketingHook?.ar && (
                      <p className="text-[11px] text-theme-gold line-clamp-1">
                        {draft.marketingHook.ar}
                      </p>
                    )}
                    <p className="text-[11px] text-theme-secondary line-clamp-2">
                      {draft.top.ar || 'برغموت، زعفران'} · {draft.base.ar || 'عود، فانيليا'}
                    </p>
                    <div className="pt-2 border-t border-theme flex items-baseline justify-between tabular-nums">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-serif-luxury text-lg font-bold text-theme-gold">
                          {effPrice50} MAD
                        </span>
                        {useCustomPricing &&
                          draft.compareAt50Mad &&
                          draft.compareAt50Mad > effPrice50 && (
                            <span className="text-[11px] text-theme-muted line-through">
                              {draft.compareAt50Mad} MAD
                            </span>
                          )}
                      </div>
                      <span className="text-[10px] text-theme-muted">30ml · 50ml · 100ml</span>
                    </div>
                  </div>
                </div>

                {/* Live Google Search Snippet Preview */}
                <div className="rounded-xl border border-theme bg-theme-card p-3 space-y-1">
                  <div className="text-[10px] font-bold text-theme-muted">
                    {isAr ? 'معاينة نتيجة البحث في Google SEO' : 'Google Search Snippet Preview'}
                  </div>
                  <div className="text-[11px] text-emerald-500 font-mono truncate" dir="ltr">
                    maisonharmane.com/perfume/{slugifySeoFile(draft.name || 'perfume')}
                  </div>
                  <div className="text-xs font-bold text-sky-400 line-clamp-1">
                    {draft.seoTitle?.ar ||
                      `${draft.name || 'عطر فاخر'} — Extrait de Parfum | ميزون حرمن`}
                  </div>
                  <div className="text-[11px] text-theme-secondary line-clamp-2 leading-relaxed">
                    {draft.seoDescription?.ar ||
                      `تسوّق عطر ${draft.name || 'ميزون حرمن'} بتركيز Extrait de Parfum 30% ابتداءً من ${effPrice30} درهم مع توصيل لجميع مدن المغرب والدفع عند الاستلام.`}
                  </div>
                  {draft.imageAlt?.ar && (
                    <div className="pt-1.5 mt-1.5 border-t border-theme text-[10px] text-theme-muted line-clamp-1">
                      <span className="text-theme-gold font-bold">ALT:</span> {draft.imageAlt.ar}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Form Submit Actions */}
          <div className="flex items-center gap-2 pt-3 border-t border-theme">
            <button
              type="submit"
              disabled={saving || convertingWebp}
              className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>
                {saving
                  ? isAr
                    ? 'جاري الحفظ والنشر...'
                    : 'Saving...'
                  : isAr
                    ? 'حفظ ونشر في المتجر فوراً'
                    : 'Save & Sync Live'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-theme text-xs font-bold text-theme-secondary cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      {/* Perfumes Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((item) => {
          const isBusy = busySku === item.sku;
          const p50 = item.price50Mad && item.price50Mad > 0 ? item.price50Mad : STORE_CONFIG.prices['50ml'];
          const cost = item.costPriceMad ?? 25;
          const profit50 = p50 - cost;
          const thumbSrc =
            item.customImageUrl ||
            (item.defaultBottle === 'beige'
              ? OFFICIAL_BOTTLE_BEIGE_CUTOUT
              : OFFICIAL_BOTTLE_BLACK_CUTOUT);

          return (
            <div
              key={item.sku}
              className={`rounded-2xl border bg-theme-card p-4 space-y-3 transition-opacity ${
                item.hidden
                  ? 'border-zinc-500/30 opacity-65'
                  : !item.inStock
                    ? 'border-rose-500/40'
                    : 'border-theme'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-14 h-16 rounded-xl border border-theme bg-theme-elevated shrink-0 flex items-center justify-center p-1 overflow-hidden">
                  <img
                    src={thumbSrc}
                    alt={item.imageAlt?.[lang] || item.name}
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="font-mono font-bold text-theme-gold" dir="ltr">
                      {item.sku}
                    </span>
                    <span className="text-theme-muted">·</span>
                    <span className="text-theme-secondary font-semibold">
                      {item.category === 'men'
                        ? isAr
                          ? 'رجالي'
                          : 'Men'
                        : item.category === 'women'
                          ? isAr
                            ? 'نسائي'
                            : 'Women'
                          : isAr
                            ? 'للجنسين'
                            : 'Unisex'}
                    </span>
                    {item.customImageUrl?.endsWith('.webp') && (
                      <>
                        <span className="text-theme-muted">·</span>
                        <span className="text-emerald-500 font-bold">WebP</span>
                      </>
                    )}
                    {item.imageAlt?.ar && (
                      <>
                        <span className="text-theme-muted">·</span>
                        <span className="text-sky-400 font-bold">SEO ✓</span>
                      </>
                    )}
                  </div>
                  <h4 className="mt-1 text-sm font-extrabold text-theme-primary truncate">
                    {item.name}
                  </h4>
                  <p className="text-[11px] text-theme-muted line-clamp-1 mt-0.5">
                    {item.top[lang]} · {item.base[lang]}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] tabular-nums">
                    <span className="font-bold text-theme-gold">{p50} MAD</span>
                    <span className="text-theme-muted">·</span>
                    <span className="text-emerald-500 font-semibold">
                      {isAr ? `ربح +${profit50} د.م` : `+${profit50} MAD net`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Toggle Strip */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-theme">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleQuickToggle(item, 'inStock')}
                  className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                    item.inStock
                      ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500'
                      : 'border-rose-500/45 bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {item.inStock
                    ? isAr
                      ? 'متوفر ✓'
                      : 'In Stock ✓'
                    : isAr
                      ? 'نفد المخزون'
                      : 'Out of Stock'}
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleQuickToggle(item, 'isBestSeller')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                    item.isBestSeller
                      ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-theme-gold'
                      : 'border-theme text-theme-muted'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>{isAr ? 'الأكثر طلباً' : 'Best'}</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleQuickToggle(item, 'hidden')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                    item.hidden
                      ? 'border-zinc-500/45 bg-zinc-500/15 text-zinc-400'
                      : 'border-theme text-theme-muted'
                  }`}
                >
                  {item.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>
                    {item.hidden
                      ? isAr
                        ? 'مخفي'
                        : 'Hidden'
                      : isAr
                        ? 'ظاهر'
                        : 'Live'}
                  </span>
                </button>

                <div className="ms-auto flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openDuplicateForm(item)}
                    title={isAr ? 'تكرار كعطر جديد' : 'Duplicate perfume'}
                    className="p-1.5 rounded-lg border border-theme text-theme-secondary hover:border-[#D4AF37] hover:text-theme-gold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    title={isAr ? 'تعديل' : 'Edit'}
                    className="p-1.5 rounded-lg border border-theme text-theme-secondary hover:border-[#D4AF37] hover:text-theme-gold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {item.isCustom ? (
                    <button
                      type="button"
                      onClick={() => void onDeletePerfume(item.sku)}
                      title={isAr ? 'حذف العطر' : 'Delete perfume'}
                      className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : item.hasOverride ? (
                    <button
                      type="button"
                      onClick={() => void onDeletePerfume(item.sku)}
                      title={isAr ? 'إرجاع للإعداد الافتراضي' : 'Reset to default'}
                      className="p-1.5 rounded-lg border border-amber-500/35 text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
