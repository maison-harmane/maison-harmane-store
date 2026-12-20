import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  PERFUMES,
  getPerfumeBySku,
  getPerfumePath,
  getPerfumeSizePrice,
} from '../data/products';
import { BUILTIN_SEO_ARTICLES } from '../data/seoArticles';
import { SEO_COLLECTION_LANDINGS } from '../data/seoCollections';
import type {
  BottleSize,
  Language,
  Perfume,
  SeoArticleCategory,
  SeoArticleRecord,
} from '../types/store';
import { HorizontalScrollRail } from './HorizontalScrollRail';
import {
  getDefaultAvailableSize,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { withLangPrefix } from '../utils/urlRouting';

interface SeoEditorialGuidesSectionProps {
  lang: Language;
  articles?: SeoArticleRecord[];
  activeArticleSlug?: string | null;
  isDedicatedPage?: boolean;
  onNavigateHome?: () => void;
  onOpenArticle?: (slug: string | null) => void;
  onOpenCollection?: (slug: string) => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume?: (perfume: Perfume, size?: BottleSize) => void;
  onScrollToPacks: () => void;
  onScrollToDiscovery: () => void;
}

const CATEGORY_META: Array<{
  id: 'all' | SeoArticleCategory;
  label: Record<Language, string>;
}> = [
  { id: 'all', label: { ar: 'كل المقالات', fr: 'Tous les articles', en: 'All Articles' } },
  { id: 'longevity', label: { ar: 'الثبات والتركيز', fr: 'Tenue & Extrait', en: 'Longevity' } },
  { id: 'seasons', label: { ar: 'الفصول والمناخ', fr: 'Saisons & Climat', en: 'Seasons' } },
  { id: 'guide', label: { ar: 'أدلة الشراء', fr: 'Guides d’achat', en: 'Buying Guides' } },
  { id: 'niche', label: { ar: 'عطور النيش والمقارنات', fr: 'Niche & Comparatifs', en: 'Niche & Comparisons' } },
  { id: 'gifting', label: { ar: 'الهدايا والباقات', fr: 'Coffrets & Cadeaux', en: 'Gifting' } },
];

const QUICK_DIRECTORY_SKUS = [
  'MH-BAC-32',
  'MH-KHA-12',
  'MH-DIO-03',
  'MH-CRE-02',
  'MH-KAY-16',
  'MH-YSL-18',
  'MH-BLE-01',
  'MH-TOM-06',
  'MH-IMP-27',
  'MH-COC-22',
  'MH-PRA-23',
  'MH-NIS-10',
];

export function SeoEditorialGuidesSection({
  lang,
  articles = [],
  activeArticleSlug = null,
  isDedicatedPage = false,
  onNavigateHome,
  onOpenArticle,
  onOpenCollection,
  onOpenProduct,
  onQuickAddPerfume,
  onScrollToPacks,
  onScrollToDiscovery,
}: SeoEditorialGuidesSectionProps) {
  useStoreSizeAvailability();
  const [selectedCategory, setSelectedCategory] = useState<'all' | SeoArticleCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(isDedicatedPage ? 36 : 12);
  const [localArticleSlug, setLocalArticleSlug] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [articlesScrollEdges, setArticlesScrollEdges] = useState({
    canLeft: false,
    canRight: false,
  });
  const articlesTrackRef = useRef<HTMLDivElement | null>(null);

  const handleStepArticles = (deltaPx: number) => {
    const el = articlesTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: deltaPx, behavior: 'smooth' });
  };

  const mergedArticles = useMemo<SeoArticleRecord[]>(() => {
    const bySlug = new Map<string, SeoArticleRecord>();
    BUILTIN_SEO_ARTICLES.forEach((a) => bySlug.set(a.slug, a));
    articles.forEach((a) => {
      if (a.published !== false) {
        bySlug.set(a.slug, a);
      }
    });
    return Array.from(bySlug.values()).sort((a, b) => {
      const aLive = a.isBuiltIn ? 1 : 0;
      const bLive = b.isBuiltIn ? 1 : 0;
      if (aLive !== bLive) return aLive - bLive;
      return (b.updatedAt || b.createdAt || '').localeCompare(
        a.updatedAt || a.createdAt || ''
      );
    });
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedArticles.filter((a) => {
      if (selectedCategory !== 'all' && a.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = [
        a.title.ar,
        a.title.fr,
        a.title.en,
        a.excerpt.ar,
        a.excerpt.fr,
        a.excerpt.en,
        a.eyebrow.ar,
        a.slug,
        ...(a.keywords || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [mergedArticles, selectedCategory, searchQuery]);

  const visibleArticles = useMemo(
    () => filteredArticles.slice(0, visibleCount),
    [filteredArticles, visibleCount]
  );

  const currentSlug = activeArticleSlug ?? localArticleSlug;
  const activeArticle = useMemo(
    () => (currentSlug ? mergedArticles.find((a) => a.slug === currentSlug) ?? null : null),
    [currentSlug, mergedArticles]
  );

  const openArticleReader = (slug: string | null) => {
    setOpenFaqIdx(0);
    if (onOpenArticle) {
      onOpenArticle(slug);
    } else {
      setLocalArticleSlug(slug);
    }
  };

  const handleArticleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    slug: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    openArticleReader(slug);
  };

  const handlePerfumeLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sku: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    openArticleReader(null);
    onOpenProduct(sku);
  };

  const handleShareArticle = async (slug: string) => {
    const url = `${window.location.origin}${withLangPrefix(`/journal/${slug}`, lang)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      window.setTimeout(() => setCopiedSlug(null), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  const relatedArticles = useMemo(() => {
    if (!activeArticle) return [];
    return mergedArticles
      .filter((a) => a.slug !== activeArticle.slug)
      .slice(0, 3);
  }, [activeArticle, mergedArticles]);

  // Pure-React Internal SEO Linking Engine: auto-links perfume names inside article paragraphs
  const perfumeMatchers = useMemo(() => {
    return [...PERFUMES]
      .filter((p) => p.name.trim().length >= 4)
      .sort((a, b) => b.name.length - a.name.length);
  }, []);

  const renderTextWithPerfumeLinks = (text: string): ReactNode => {
    if (!text) return text;
    const escapedNames = perfumeMatchers.map((p) =>
      p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    );
    if (escapedNames.length === 0) return text;
    const regex = new RegExp(`(${escapedNames.join('|')})`, 'gi');
    const parts = text.split(regex);
    const linkedSkus = new Set<string>();

    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      const matched = perfumeMatchers.find((p) => p.name.toLowerCase() === lower);
      if (matched && !linkedSkus.has(matched.sku)) {
        linkedSkus.add(matched.sku);
        return (
          <a
            key={`${matched.sku}-${idx}`}
            href={getPerfumePath(matched)}
            onClick={(e) => handlePerfumeLinkClick(e, matched.sku)}
            className="font-bold text-theme-gold underline decoration-[#D4AF37]/45 underline-offset-4 hover:decoration-[#D4AF37] transition-colors"
          >
            {part}
          </a>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <section
      id="fragranceGuidesSection"
      aria-labelledby="fragrance-guides-heading"
      className="py-14 sm:py-20 border-t border-theme bg-theme-page scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3">
          {isDedicatedPage && onNavigateHome && (
            <div className="pb-1">
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-xs font-bold text-theme-secondary hover:text-theme-gold transition-colors cursor-pointer"
              >
                {lang === 'ar' ? (
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {lang === 'ar'
                    ? 'العودة إلى المتجر'
                    : lang === 'fr'
                      ? 'Retour à la boutique'
                      : 'Back to Storefront'}
                </span>
              </button>
            </div>
          )}
          <div className="inline-flex items-center justify-center gap-2 text-[11px] font-bold tracking-[0.22em] uppercase text-theme-gold">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {lang === 'ar'
                ? 'مجلة ومدوّنة دار حرمن للعطور'
                : lang === 'fr'
                  ? 'Le Journal Olfactif Maison Harmane'
                  : 'Maison Harmane Fragrance Journal'}
            </span>
          </div>
          {isDedicatedPage && !activeArticle ? (
            <h1
              id="fragrance-guides-heading"
              className="font-serif-luxury text-3xl sm:text-5xl font-bold text-theme-primary leading-tight"
            >
              {lang === 'ar'
                ? 'مقالات وأدلة خبراء العطور الفاخرة في المغرب'
                : lang === 'fr'
                  ? 'Guides & Articles d’Experts en Parfumerie au Maroc'
                  : 'Expert Guides to Luxury Extrait de Parfum in Morocco'}
            </h1>
          ) : (
            <h2
              id="fragrance-guides-heading"
              className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary leading-tight"
            >
              {lang === 'ar'
                ? 'مقالات وأدلة خبراء العطور الفاخرة في المغرب'
                : lang === 'fr'
                  ? 'Guides & Articles d’Experts en Parfumerie au Maroc'
                  : 'Expert Guides to Luxury Extrait de Parfum in Morocco'}
            </h2>
          )}
          <p className="text-sm text-theme-secondary leading-relaxed">
            {lang === 'ar'
              ? 'مقالات معمّقة حول تركيز 30% Extrait de Parfum، فن التعتيق والثبات في مناخ المغرب، مقارنات العطور الأكثر طلباً، وأفكار الهدايا الفاخرة.'
              : lang === 'fr'
                ? 'Articles approfondis sur l’Extrait 30%, la tenue selon le climat marocain, nos comparatifs olfactifs et idées cadeaux.'
                : 'In-depth guides on 30% Extrait concentration, Moroccan climate pairings, fragrance comparisons, and luxury gifting.'}
          </p>
        </div>

        {/* Search + Category Filter Tabs */}
        <div className="space-y-4">
          <div className="max-w-lg mx-auto relative">
            <Search
              className="w-4 h-4 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(9);
              }}
              placeholder={
                lang === 'ar'
                  ? `ابحث في ${mergedArticles.length} مقال (اسم عطر، مدينة، مقارنة، عود، فانيليا...)`
                  : lang === 'fr'
                    ? `Rechercher parmi ${mergedArticles.length} articles (parfum, ville, comparatif...)`
                    : `Search ${mergedArticles.length} guides (perfume, city, comparison, notes...)`
              }
              className="w-full ps-10 pe-9 py-2.5 rounded-xl border border-theme bg-theme-card text-xs sm:text-sm text-theme-primary placeholder:text-theme-muted focus:outline-none focus:border-[#D4AF37]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setVisibleCount(9);
                }}
                aria-label="Clear search"
                className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-theme-muted hover:text-theme-gold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <HorizontalScrollRail
            variant="chips"
            fadeBg="page"
            wrapperClassName="-mx-4 sm:mx-0"
            scrollClassName="flex items-center sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1 px-4 sm:px-0"
          >
            {CATEGORY_META.map((cat) => {
              const active = selectedCategory === cat.id;
              const count =
                cat.id === 'all'
                  ? mergedArticles.length
                  : mergedArticles.filter((a) => a.category === cat.id).length;
              if (cat.id !== 'all' && count === 0) return null;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setVisibleCount(12);
                  }}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                      : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong hover:text-theme-gold'
                  }`}
                >
                  {cat.label[lang]}{' '}
                  <span className={active ? 'text-[#050505]/70' : 'text-theme-muted'}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </HorizontalScrollRail>
        </div>

        {/* Horizontal Swipeable SEO Articles Rail */}
        {visibleArticles.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-semibold text-theme-muted tabular-nums">
                {lang === 'ar'
                  ? `اسحب أفقياً لتصفّح المقالات (${visibleArticles.length} / ${filteredArticles.length})`
                  : lang === 'fr'
                    ? `Glissez horizontalement (${visibleArticles.length} / ${filteredArticles.length} articles)`
                    : `Swipe horizontally (${visibleArticles.length} / ${filteredArticles.length} guides)`}
              </span>
              {(articlesScrollEdges.canLeft || articlesScrollEdges.canRight) && (
                <div className="flex items-center gap-1.5" dir="ltr">
                  {articlesScrollEdges.canLeft && (
                    <button
                      type="button"
                      onClick={() => handleStepArticles(-330)}
                      aria-label="Scroll articles left"
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                  {articlesScrollEdges.canRight && (
                    <button
                      type="button"
                      onClick={() => handleStepArticles(330)}
                      aria-label="Scroll articles right"
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-theme bg-theme-card hover:border-theme-strong text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <HorizontalScrollRail
              scrollRef={articlesTrackRef}
              variant="cards"
              fadeBg="page"
              wrapperClassName="-mx-4 sm:mx-0"
              scrollClassName="flex items-stretch gap-4 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4 sm:scroll-px-0 px-4 sm:px-0 py-1"
              onScrollEdgesChange={setArticlesScrollEdges}
            >
              {visibleArticles.map((article, idx) => {
                const titleText = article.title[lang] || article.title.ar || article.title.en;
                const excerptText =
                  article.excerpt[lang] || article.excerpt.ar || article.excerpt.en;
                const eyebrowText =
                  article.eyebrow[lang] || article.eyebrow.ar || article.eyebrow.en;
                const numberLabel = String(idx + 1).padStart(2, '0');

                return (
                  <article
                    key={article.slug}
                    className="group w-[280px] sm:w-[320px] lg:w-[348px] shrink-0 snap-start rounded-2xl border border-theme bg-theme-card overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/55"
                  >
                <div>
                  {article.coverImageUrl && (
                    <a
                      href={`/journal/${article.slug}`}
                      onClick={(e) => handleArticleLinkClick(e, article.slug)}
                      className="block aspect-[16/9] w-full overflow-hidden border-b border-theme bg-theme-elevated"
                    >
                      <img
                        src={article.coverImageUrl}
                        alt={
                          article.coverImageAlt?.[lang] ||
                          article.coverImageAlt?.ar ||
                          titleText
                        }
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </a>
                  )}

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-theme-muted">
                      <span className="font-bold tracking-wider uppercase text-theme-gold truncate">
                        {numberLabel} · {eyebrowText}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                        <Clock className="w-3 h-3 text-theme-gold" />
                        {article.readTimeMin}{' '}
                        {lang === 'ar' ? 'د' : 'min'}
                      </span>
                    </div>

                    <h3 className="font-serif-luxury text-lg font-bold text-theme-primary leading-snug">
                      <a
                        href={`/journal/${article.slug}`}
                        onClick={(e) => handleArticleLinkClick(e, article.slug)}
                        className="hover:text-theme-gold transition-colors"
                      >
                        {titleText}
                      </a>
                    </h3>

                    <p className="text-xs text-theme-secondary leading-relaxed line-clamp-3">
                      {excerptText}
                    </p>
                  </div>
                </div>

                {/* Footer: Mentioned Perfumes + Read Full Article CTA */}
                <div className="px-5 pb-5 pt-3 border-t border-theme bg-theme-elevated/40 space-y-3">
                  {article.featuredSkus.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      {article.featuredSkus.slice(0, 3).map((sku) => {
                        const p = getPerfumeBySku(sku);
                        if (!p) return null;
                        return (
                          <a
                            key={sku}
                            href={getPerfumePath(p)}
                            onClick={(e) => handlePerfumeLinkClick(e, p.sku)}
                            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-theme-primary hover:text-theme-gold transition-colors"
                          >
                            <span>{p.name}</span>
                            <ArrowUpRight className="w-3 h-3 text-theme-gold/80" />
                          </a>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-theme/60">
                    <span className="text-[10px] font-semibold text-theme-muted tabular-nums">
                      {article.sections.length}{' '}
                      {lang === 'ar' ? 'محاور' : lang === 'fr' ? 'sections' : 'sections'} ·{' '}
                      {(article.faq || []).length}{' '}
                      {lang === 'ar' ? 'أسئلة FAQ' : 'FAQs'}
                    </span>
                    <a
                      href={`/journal/${article.slug}`}
                      onClick={(e) => handleArticleLinkClick(e, article.slug)}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-theme-gold hover:underline"
                    >
                      <span>
                        {lang === 'ar'
                          ? 'اقرأ المقال كاملاً'
                          : lang === 'fr'
                            ? 'Lire l’article'
                            : 'Read Full Article'}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                  </article>
                );
              })}
            </HorizontalScrollRail>
          </div>
        )}

        {/* Pagination / Show More Controls */}
        {filteredArticles.length === 0 ? (
          <div className="text-center py-8 rounded-2xl border border-theme bg-theme-card text-xs text-theme-secondary">
            {lang === 'ar'
              ? 'لا توجد مقالات مطابقة لبحثك. جرّب كلمة أخرى مثل: عود، فانيليا، الدار البيضاء، أو باقة.'
              : lang === 'fr'
                ? 'Aucun article ne correspond à votre recherche.'
                : 'No matching guides found. Try searching a perfume name or city.'}
          </div>
        ) : (
          filteredArticles.length > visibleCount && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 12)}
                className="px-6 py-2.5 rounded-xl border border-[#D4AF37]/60 bg-theme-card text-xs font-extrabold text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] transition-colors cursor-pointer tabular-nums"
              >
                {lang === 'ar'
                  ? `عرض المزيد من المقالات (${visibleArticles.length} / ${filteredArticles.length})`
                  : lang === 'fr'
                    ? `Afficher plus d’articles (${visibleArticles.length} / ${filteredArticles.length})`
                    : `Load More Guides (${visibleArticles.length} / ${filteredArticles.length})`}
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredArticles.length)}
                className="px-4 py-2.5 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
              >
                {lang === 'ar'
                  ? `عرض كل المقالات (${filteredArticles.length})`
                  : lang === 'fr'
                    ? `Tout afficher (${filteredArticles.length})`
                    : `Show All (${filteredArticles.length})`}
              </button>
            </div>
          )
        )}

        {/* Clean SEO Signature Index & Action Strip */}
        <div className="rounded-2xl border border-theme bg-theme-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-theme pb-4">
            <div className="flex items-center gap-2.5">
              <Compass className="w-4 h-4 text-theme-gold shrink-0" aria-hidden="true" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-theme-primary">
                  {lang === 'ar'
                    ? 'روابط مباشرة لأشهر عطور دار حرمن (Extrait de Parfum)'
                    : lang === 'fr'
                      ? 'Accès Direct à Nos Extraits de Parfum Emblématiques'
                      : 'Direct Links to Our Iconic Extrait de Parfum Fragrances'}
                </h3>
                <p className="text-xs text-theme-secondary">
                  {lang === 'ar'
                    ? 'تركيز 30% Extrait · فحص الطرد قبل الأداء عند الاستلام · توصيل سريع لجميع مدن المغرب.'
                    : lang === 'fr'
                      ? 'Extrait 30% · Contrôle du colis avant paiement à la livraison · Livraison partout au Maroc.'
                      : '30% Extrait · Inspect before Cash on Delivery · Express nationwide Morocco shipping.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onScrollToPacks}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#D4AF37] text-[#070604] hover:brightness-110 transition cursor-pointer"
              >
                {lang === 'ar'
                  ? 'باقة 4 عطور (200 د.م)'
                  : lang === 'fr'
                    ? 'Pack 4 Parfums (200 MAD)'
                    : '4-Perfume Pack (200 MAD)'}
              </button>
              <button
                type="button"
                onClick={onScrollToDiscovery}
                className="px-4 py-2 rounded-lg text-xs font-bold border border-theme text-theme-primary hover:border-[#D4AF37] hover:text-theme-gold transition cursor-pointer"
              >
                {lang === 'ar'
                  ? 'صندوق التجربة 10×5ml'
                  : lang === 'fr'
                    ? 'Coffret 10×5ml'
                    : '10×5ml Discovery Box'}
              </button>
            </div>
          </div>

          <nav
            aria-label={
              lang === 'ar'
                ? 'فهرس أشهر العطور'
                : lang === 'fr'
                  ? 'Index des parfums emblématiques'
                  : 'Signature perfumes directory'
            }
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2.5"
          >
            {QUICK_DIRECTORY_SKUS.map((sku) => {
              const p = getPerfumeBySku(sku);
              if (!p) return null;
              return (
                <a
                  key={sku}
                  href={getPerfumePath(p)}
                  onClick={(e) => handlePerfumeLinkClick(e, p.sku)}
                  className="group flex items-center justify-between gap-2 py-1.5 border-b border-theme/60 text-xs text-theme-secondary hover:text-theme-gold transition-colors"
                >
                  <span className="font-medium text-theme-primary group-hover:text-theme-gold truncate">
                    {p.name}
                  </span>
                  <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100 text-theme-gold" />
                </a>
              );
            })}
          </nav>

          {/* High-Intent SEO Collection Landing Links */}
          <div className="pt-4 border-t border-theme space-y-2.5">
            <div className="text-[11px] font-extrabold text-theme-gold">
              {lang === 'ar'
                ? 'صفحات المجموعات المتخصصة (تصفّح حسب الفئة):'
                : lang === 'fr'
                  ? 'Collections Spécialisées Maison Harmane :'
                  : 'Curated Fragrance Collections:'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {SEO_COLLECTION_LANDINGS.map((col) => (
                <a
                  key={col.slug}
                  href={`/collection/${col.slug}`}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0 ||
                      !onOpenCollection
                    ) {
                      return;
                    }
                    e.preventDefault();
                    onOpenCollection(col.slug);
                  }}
                  className="rounded-xl border border-theme bg-theme-elevated/70 hover:border-[#D4AF37] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-theme-primary hover:text-theme-gold transition-colors"
                >
                  <span className="truncate">{col.eyebrow[lang]}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-theme-gold" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* FULL SEO ARTICLE READER MODAL (/journal/:slug) */}
      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="seo-article-reader-title"
          className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-md overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
          onClick={() => openArticleReader(null)}
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl my-4 sm:my-8 rounded-3xl border border-theme-strong bg-theme-page text-theme-primary shadow-2xl overflow-hidden"
          >
            {/* Top Sticky Reader Bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 sm:px-8 py-3.5 border-b border-theme bg-theme-elevated/95 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs text-theme-muted truncate">
                <BookOpen className="w-4 h-4 text-theme-gold shrink-0" />
                <span className="font-bold text-theme-gold truncate">
                  {activeArticle.eyebrow[lang] || activeArticle.eyebrow.ar}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">
                  {activeArticle.readTimeMin}{' '}
                  {lang === 'ar' ? 'دقائق قراءة' : lang === 'fr' ? 'min de lecture' : 'min read'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleShareArticle(activeArticle.slug)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-theme bg-theme-card text-xs font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
                >
                  {copiedSlug === activeArticle.slug ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-500">
                        {lang === 'ar' ? 'تم النسخ' : 'Copied'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">
                        {lang === 'ar' ? 'نسخ الرابط' : lang === 'fr' ? 'Partager' : 'Share'}
                      </span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openArticleReader(null)}
                  aria-label="Close article"
                  className="p-2 rounded-xl border border-theme bg-theme-card text-theme-secondary hover:text-theme-gold cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Cover Image (WebP) */}
            {activeArticle.coverImageUrl && (
              <figure className="border-b border-theme bg-theme-elevated">
                <img
                  src={activeArticle.coverImageUrl}
                  alt={
                    activeArticle.coverImageAlt?.[lang] ||
                    activeArticle.coverImageAlt?.ar ||
                    activeArticle.title[lang]
                  }
                  className="w-full max-h-[380px] object-cover"
                />
                {activeArticle.coverImageAlt?.[lang] && (
                  <figcaption className="px-6 py-2 text-[11px] text-theme-muted border-t border-theme/60">
                    {activeArticle.coverImageAlt[lang]}
                  </figcaption>
                )}
              </figure>
            )}

            {/* Article Body */}
            <div className="p-5 sm:p-9 space-y-8">
              <header className="space-y-3 border-b border-theme pb-6">
                <h1
                  id="seo-article-reader-title"
                  className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary leading-tight"
                >
                  {activeArticle.title[lang] || activeArticle.title.ar}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] sm:text-xs font-semibold text-theme-muted">
                  <span className="inline-flex items-center gap-1.5 text-theme-secondary">
                    <User className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'فريق تحرير دار حرمن'
                        : lang === 'fr'
                          ? 'Équipe Éditoriale Maison Harmane'
                          : 'Maison Harmane Editorial Team'}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                    <time dateTime={(activeArticle.updatedAt || activeArticle.createdAt || '2026-04-01').slice(0, 10)}>
                      {lang === 'ar'
                        ? `محدّث: ${(activeArticle.updatedAt || activeArticle.createdAt || '2026-04-01').slice(0, 10)}`
                        : lang === 'fr'
                          ? `Mis à jour : ${(activeArticle.updatedAt || activeArticle.createdAt || '2026-04-01').slice(0, 10)}`
                          : `Updated: ${(activeArticle.updatedAt || activeArticle.createdAt || '2026-04-01').slice(0, 10)}`}
                    </time>
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                    <span>
                      {activeArticle.readTimeMin || 5}{' '}
                      {lang === 'ar' ? 'دقائق قراءة' : lang === 'fr' ? 'min de lecture' : 'min read'}
                    </span>
                  </span>
                </div>
                <p className="text-sm sm:text-base text-theme-secondary leading-relaxed">
                  {activeArticle.excerpt[lang] || activeArticle.excerpt.ar}
                </p>
                {(activeArticle.keywords || []).length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-[11px] text-theme-muted">
                    {(activeArticle.keywords || []).slice(0, 6).map((kw, i) => (
                      <span key={`${kw}-${i}`}>
                        #{kw}
                      </span>
                    ))}
                  </div>
                )}
              </header>

              {/* H2 Editorial Sections */}
              <div className="space-y-6">
                {activeArticle.sections.map((section, idx) => (
                  <section key={idx} className="space-y-2.5">
                    <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-gold leading-snug">
                      {section.heading[lang] || section.heading.ar || section.heading.en}
                    </h2>
                    <p className="text-sm sm:text-[15px] text-theme-secondary leading-8 whitespace-pre-line">
                      {renderTextWithPerfumeLinks(
                        section.body[lang] || section.body.ar || section.body.en
                      )}
                    </p>
                  </section>
                ))}
              </div>

              {/* Shoppable Mentioned Perfumes Strip (Internal SEO + Conversion Engine) */}
              {activeArticle.featuredSkus.length > 0 && (
                <div className="rounded-2xl border border-[#D4AF37]/40 bg-theme-card p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-theme-gold shrink-0" />
                      <h3 className="font-serif-luxury text-lg font-bold text-theme-primary">
                        {lang === 'ar'
                          ? 'تسوّق العطور المذكورة في هذا المقال'
                          : lang === 'fr'
                            ? 'Découvrir les Parfums Cités dans cet Article'
                            : 'Shop the Perfumes Featured in This Guide'}
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeArticle.featuredSkus.map((sku) => {
                      const p = getPerfumeBySku(sku);
                      if (!p) return null;
                      const defaultSize = getDefaultAvailableSize(p);
                      const defaultPrice = getPerfumeSizePrice(p, defaultSize);
                      return (
                        <div
                          key={sku}
                          className="rounded-xl border border-theme bg-theme-elevated p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <a
                              href={getPerfumePath(p)}
                              onClick={(e) => handlePerfumeLinkClick(e, p.sku)}
                              className="block font-serif-luxury text-sm font-bold text-theme-primary hover:text-theme-gold truncate"
                            >
                              {p.name}
                            </a>
                            <div className="text-[11px] text-theme-muted truncate">
                              {p.top[lang]}
                            </div>
                            <div className="text-xs font-extrabold text-theme-gold tabular-nums">
                              {defaultSize} · {defaultPrice} MAD
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={getPerfumePath(p)}
                              onClick={(e) => handlePerfumeLinkClick(e, p.sku)}
                              className="px-2.5 py-2 rounded-lg border border-theme bg-theme-card text-[11px] font-bold text-theme-primary hover:border-[#D4AF37]"
                            >
                              {lang === 'ar' ? 'عرض' : lang === 'fr' ? 'Voir' : 'View'}
                            </a>
                            {onQuickAddPerfume && (
                              <button
                                type="button"
                                onClick={() => {
                                  onQuickAddPerfume(p, defaultSize);
                                }}
                                className="btn-gold px-2.5 py-2 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ShoppingBag className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'أضف' : '+'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Article FAQ Accordion (Mirrors FAQPage JSON-LD Rich Snippet) */}
              {(activeArticle.faq || []).length > 0 && (
                <div className="space-y-3 pt-2 border-t border-theme">
                  <h2 className="font-serif-luxury text-xl font-bold text-theme-primary">
                    {lang === 'ar'
                      ? 'أسئلة شائعة حول هذا الموضوع'
                      : lang === 'fr'
                        ? 'Questions Fréquentes (FAQ)'
                        : 'Frequently Asked Questions'}
                  </h2>
                  <div className="space-y-2.5">
                    {(activeArticle.faq || []).map((faqItem, idx) => {
                      const isOpen = openFaqIdx === idx;
                      return (
                        <div
                          key={idx}
                          className="rounded-xl border border-theme bg-theme-card overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                            aria-expanded={isOpen}
                            className="w-full px-4 py-3.5 text-start flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-theme-primary hover:text-theme-gold cursor-pointer"
                          >
                            <span>
                              {faqItem.question[lang] ||
                                faqItem.question.ar ||
                                faqItem.question.en}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 shrink-0 text-theme-gold transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-4 pt-1 border-t border-theme/60 text-xs sm:text-sm text-theme-secondary leading-relaxed">
                              {faqItem.answer[lang] ||
                                faqItem.answer.ar ||
                                faqItem.answer.en}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Editorial Trademark Independence & Olfactory Orientation Note */}
              <div className="rounded-2xl border border-theme bg-theme-card/70 px-4 py-3 text-[11px] sm:text-xs text-theme-muted leading-relaxed">
                <span className="font-bold text-theme-secondary">
                  {lang === 'ar'
                    ? 'ملاحظة تحريرية وقانونية:'
                    : lang === 'fr'
                      ? 'Note éditoriale & indépendance :'
                      : 'Editorial & Independence Note:'}
                </span>{' '}
                {lang === 'ar'
                  ? 'دار حرمن (Maison Harmane) دار عطور مغربية مستقلة بالكامل. أي إشارة في المقالات إلى عائلات أو اتجاهات عطرية شهيرة تهدف فقط إلى توجيه القارئ نحو النوتات المناسبة لذوقه داخل تشكيلتنا المستقلة بتركيز Extrait de Parfum 30%، دون أي صلة أو تبعية لأي علامة تجارية خارجية.'
                  : lang === 'fr'
                    ? 'Maison Harmane est une maison de parfumerie marocaine totalement indépendante. Toute référence à une famille ou un style olfactif connu sert uniquement à orienter le lecteur vers nos propres créations en Extrait de Parfum 30%, sans aucune affiliation avec des marques tierces.'
                    : 'Maison Harmane is a fully independent Moroccan fragrance house. Any mention of well-known scent styles or families is purely editorial guidance to help readers match their preferred notes with our own independent 30% Extrait de Parfum creations.'}
              </div>

              {/* Related Articles */}
              {relatedArticles.length > 0 && (
                <div className="pt-5 border-t border-theme space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-theme-muted">
                    {lang === 'ar'
                      ? 'مقالات أخرى قد تهمك'
                      : lang === 'fr'
                        ? 'Autres articles recommandés'
                        : 'Related Reading'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {relatedArticles.map((rel) => (
                      <a
                        key={rel.slug}
                        href={`/journal/${rel.slug}`}
                        onClick={(e) => handleArticleLinkClick(e, rel.slug)}
                        className="rounded-xl border border-theme bg-theme-card p-3.5 hover:border-[#D4AF37]/60 transition-colors space-y-1"
                      >
                        <div className="text-[10px] font-bold text-theme-gold">
                          {rel.eyebrow[lang] || rel.eyebrow.ar}
                        </div>
                        <div className="text-xs font-bold text-theme-primary line-clamp-2">
                          {rel.title[lang] || rel.title.ar}
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
