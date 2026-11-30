import { useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronDown, Compass } from 'lucide-react';
import {
  getPerfumeBySku,
  getPerfumePath,
} from '../data/products';
import type { Language, TrilingualText } from '../types/store';

interface SeoEditorialGuidesSectionProps {
  lang: Language;
  onOpenProduct: (sku: string) => void;
  onScrollToPacks: () => void;
  onScrollToDiscovery: () => void;
}

interface FragranceGuideItem {
  id: string;
  number: string;
  eyebrow: TrilingualText;
  title: TrilingualText;
  summary: TrilingualText;
  body: TrilingualText;
  tip: TrilingualText;
  featuredSkus: string[];
}

const FRAGRANCE_GUIDES: FragranceGuideItem[] = [
  {
    id: 'extrait-vs-edp',
    number: '01',
    eyebrow: {
      ar: 'ثقافة التركيز العطري',
      fr: 'Concentration & Tenue',
      en: 'Concentration & Longevity',
    },
    title: {
      ar: 'لماذا نعتمد تركيز Extrait de Parfum (30%) في جميع عطور ميزون حرمن؟',
      fr: 'Pourquoi l’Extrait de Parfum (30%) change tout pour la tenue au Maroc ?',
      en: 'Why 30% Extrait de Parfum Delivers Unmatched Longevity in Morocco',
    },
    summary: {
      ar: 'الفرق الحقيقي بين ماء العطر التقليدي وخلاصة العطر المركّزة على البشرة والملابس.',
      fr: 'La vraie différence entre Eau de Parfum classique et Extrait haute concentration.',
      en: 'The real difference between standard Eau de Parfum and pure Extrait concentration.',
    },
    body: {
      ar: 'بينما تتراوح نسبة الزيوت العطرية في أغلب العطور المتداولة بين 10% و15% فقط، تُحضَّر جميع عطور ميزون حرمن الـ 33 بتركيز Extrait de Parfum بنسبة 30% مع تعتيق متوازن يمنحك فوحاناً ناعماً وثباتاً يدوم من 8 إلى 12 ساعة على البشرة وأكثر من 24 ساعة على الملابس — بأسعار موحّدة تبدأ من 50 درهم لحجم 30ml.',
      fr: 'Alors que la plupart des parfums classiques oscillent entre 10% et 15% d’essence, les 33 créations Maison Harmane sont formulées en Extrait de Parfum à 30%. Ce dosage élevé assure un sillage maîtrisé de 8 à 12 heures sur peau et plus de 24 heures sur textile, dès 50 MAD le flacon 30ml.',
      en: 'While standard fragrances carry only 10%–15% perfume oil, every single one of Maison Harmane’s 33 creations is blended at 30% Extrait de Parfum concentration. Expect refined sillage lasting 8–12 hours on skin and 24+ hours on fabric, starting at 50 MAD for 30ml.',
    },
    tip: {
      ar: 'جرّب أقوى 3 عطور ثباتاً وفوحاناً في الدار:',
      fr: 'Nos 3 références les plus réputées pour leur tenue :',
      en: 'Explore our 3 longest-lasting signature icons:',
    },
    featuredSkus: ['MH-BAC-32', 'MH-DIO-03', 'MH-KHA-12'],
  },
  {
    id: 'climate-morocco',
    number: '02',
    eyebrow: {
      ar: 'دليل الفصول في المغرب',
      fr: 'Guide des Saisons au Maroc',
      en: 'Moroccan Seasons Guide',
    },
    title: {
      ar: 'كيف تختار عطرك المثالي بين صيف الدار البيضاء وأمسيات الشتاء المغربية؟',
      fr: 'Comment choisir son parfum entre étés lumineux et soirées d’hiver ?',
      en: 'Matching Your Fragrance to Bright Moroccan Days & Cool Evenings',
    },
    summary: {
      ar: 'توازن الحمضيات والنسيم البحري للنهار، أمام العود والزعفران والفانيليا للسهرات.',
      fr: 'Agrumes et notes marines en journée, oud, safran et vanille dès la nuit tombée.',
      en: 'Crisp citrus & marine notes for daytime, oud, saffron & vanilla for evening presence.',
    },
    body: {
      ar: 'في الأجواء الدافئة والنهارية بمدن الساحل مثل الدار البيضاء والرباط وطنجة وأكادير، تتألق النوتات الحمضية والبحرية والأخشاب النظيفة لأنها تمنحك حضوراً منتعشاً وغير ثقيل. أما في الليل والمناسبات والشتاء، فترتفع جاذبية العود والعنبر والتوابل الدافئة والقهوة المحمصة التي تترك أثراً ملكياً لا يُنسى.',
      fr: 'Sous le soleil de Casablanca, Rabat, Tanger ou Agadir, les accords d’agrumes, d’ananas et de notes marines révèlent toute leur fraîcheur sans jamais saturer. Le soir ou en hiver, les sillages d’oud, d’ambre doré, de café torréfié et de vanille prennent toute leur profondeur.',
      en: 'During warm daytime hours in Casablanca, Rabat, Tangier, or Agadir, sparkling citrus, pineapple, and crisp marine accords feel effortless. For cooler nights and formal occasions, dark oud, roasted coffee, saffron, and Madagascar vanilla command the room.',
    },
    tip: {
      ar: 'اختيارات متوازنة بين الانتعاش الصيفي والدفء المسائي:',
      fr: 'Sélection équilibrée entre fraîcheur de jour et intensité de soir :',
      en: 'Balanced picks from crisp daytime icons to evening statements:',
    },
    featuredSkus: ['MH-BLE-01', 'MH-CRE-02', 'MH-TOM-06', 'MH-IMP-27'],
  },
  {
    id: 'women-signatures',
    number: '03',
    eyebrow: {
      ar: 'بصمة الأنوثة الراقية',
      fr: 'Signatures Féminines',
      en: 'Feminine Signatures',
    },
    title: {
      ar: 'دليل أفضل العطور النسائية الثابتة للعمل والمناسبات والأعراس في المغرب',
      fr: 'Les meilleurs parfums féminins longue tenue pour le bureau et les cérémonies',
      en: 'Best Long-Lasting Women’s Perfumes for Work, Evenings & Celebrations',
    },
    summary: {
      ar: 'من نعومة الفانيليا وزهر البرتقال إلى فخامة الورد التركي والباتشولي.',
      fr: 'De la vanille crémeuse et fleur d’oranger aux sillages chyprés iconiques.',
      en: 'From creamy vanilla & orange blossom to iconic rose-patchouli classics.',
    },
    body: {
      ar: 'تجمع التشكيلة النسائية في ميزون حرمن (16 عطراً) بين الرقي اليومي الهادئ وسحر السهرات المغربية: لمحبات الدفء والجاذبية تتصدر روائح فانيليا مدغشقر والسكر البني والقهوة، بينما تمنح خلاصات الياسمين وزهر البرتقال التونسي والباتشولي أناقة فرنسية كلاسيكية مناسبة للعمل والاجتماعات.',
      fr: 'Notre collection Femme (16 parfums) réunit élégance quotidienne et aura de soirée : la vanille de Madagascar, le sucre brun et le café séduisent les amatrices de sillages gourmands, tandis que la fleur d’oranger, le jasmin et le patchouli signent un chic intemporel.',
      en: 'Our 16-scent Women’s collection spans effortless daytime poise and glamorous evening trails: Madagascar vanilla, brown sugar, and coffee lead our gourmand icons, while Tunisian orange blossom, jasmine, and patchouli define timeless elegance.',
    },
    tip: {
      ar: 'أكثر العطور النسائية طلباً في المغرب:',
      fr: 'Les parfums féminins les plus commandés au Maroc :',
      en: 'Most requested women’s fragrances across Morocco:',
    },
    featuredSkus: ['MH-KAY-16', 'MH-YSL-18', 'MH-COC-22', 'MH-PRA-23'],
  },
  {
    id: 'smart-ordering',
    number: '04',
    eyebrow: {
      ar: 'التسوّق الذكي والهدايا',
      fr: 'Offres & Coffrets Cadeaux',
      en: 'Smart Gifting & Packs',
    },
    title: {
      ar: 'كيف توفّر مع باقات الـ 4 عطور أو تختبر 10 روائح قبل اقتناء الحجم الكبير؟',
      fr: 'Pack 4 Parfums ou Coffret Découverte 10×5ml : quelle formule choisir ?',
      en: '4-Perfume Packs vs. 10×5ml Discovery Box: Choosing Your Ideal Order',
    },
    summary: {
      ar: 'طريقتان ذكيتان للاستفادة من التوصيل المجاني وفحص الطرد قبل الدفع عند الاستلام.',
      fr: 'Deux formules malines avec paiement à la livraison et contrôle du colis.',
      en: 'Two smart ways to explore Maison Harmane with parcel inspection before Cash on Delivery.',
    },
    body: {
      ar: 'إذا كنت تعرف ذوقك وتريد بناء خزانة عطرية متكاملة (عطر للعمل، عطر للسهرات، عطر للصيف وعطر كهدية)، فإن باقة 4 عطور × 30ml بـ 200 درهم تمنحك توصيلاً مجانياً 100% لجميع مدن المغرب. أما إذا أردت تجربة 10 عطور متنوعة على بشرتك قبل اختيار قنينة 100ml، فصندوق التجربة الملكي (10 × 5ml بـ 130 درهم) هو البداية المثالية.',
      fr: 'Si vous souhaitez composer une garde-robe complète (bureau, soirée, été et cadeau), le Pack 4×30ml à 200 MAD inclut la livraison 100% gratuite partout au Maroc. Pour tester 10 fragrances sur votre peau avant de passer au 100ml, le Coffret Découverte 10×5ml (130 MAD) reste le choix idéal.',
      en: 'Ready to build a complete fragrance wardrobe (work, evening, summer, and gift)? Our 4×30ml Pack at 200 MAD includes 100% free nationwide shipping. Prefer testing 10 scents on your skin first? Start with the 10×5ml Royal Discovery Box for 130 MAD.',
    },
    tip: {
      ar: 'أشهر عطور الهدايا المناسبة للرجال والنساء (Unisex):',
      fr: 'Nos meilleures idées cadeaux Unisex et icônes universelles :',
      en: 'Universally loved gifting & Unisex masterpieces:',
    },
    featuredSkus: ['MH-GHO-31', 'MH-NIS-10', 'MH-STR-11', 'MH-YSL-20'],
  },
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
  onOpenProduct,
  onScrollToPacks,
  onScrollToDiscovery,
}: SeoEditorialGuidesSectionProps) {
  const [openGuideId, setOpenGuideId] = useState<string>(FRAGRANCE_GUIDES[0].id);

  const handlePerfumeLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sku: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onOpenProduct(sku);
  };

  return (
    <section
      id="fragranceGuidesSection"
      aria-labelledby="fragrance-guides-heading"
      className="py-14 sm:py-20 border-t border-theme bg-theme-main"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3">
          <div className="inline-flex items-center justify-center gap-2 text-[11px] font-bold tracking-[0.22em] uppercase text-theme-gold">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {lang === 'ar'
                ? 'دليل دار ميزون حرمن للعطور'
                : lang === 'fr'
                  ? 'Le Journal Olfactif Maison Harmane'
                  : 'Maison Harmane Fragrance Journal'}
            </span>
          </div>
          <h2
            id="fragrance-guides-heading"
            className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary leading-tight"
          >
            {lang === 'ar'
              ? 'فن اختيار وتنسيق العطور الفاخرة في المغرب'
              : lang === 'fr'
                ? 'L’Art de Choisir Votre Extrait de Parfum au Maroc'
                : 'The Art of Choosing Your Extrait de Parfum in Morocco'}
          </h2>
          <p className="text-sm text-theme-secondary leading-relaxed">
            {lang === 'ar'
              ? 'نصائح عملية من خبراء ميزون حرمن حول تركيز 30%، اختيار العطر حسب الفصول والمناسبات، والوصول المباشر لأشهر إبداعاتنا.'
              : lang === 'fr'
                ? 'Conseils de nos experts sur la concentration 30%, les accords de saison et l’accès direct à nos créations emblématiques.'
                : 'Expert guidance on 30% Extrait concentration, seasonal pairings across Morocco, and direct links to our signature perfumes.'}
          </p>
        </div>

        {/* 4 Editorial Guides Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {FRAGRANCE_GUIDES.map((guide) => {
            const isOpen = openGuideId === guide.id;
            return (
              <article
                key={guide.id}
                className="rounded-2xl border border-theme bg-theme-card overflow-hidden flex flex-col justify-between transition-colors hover:border-[#D4AF37]/45"
              >
                <div className="p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-theme-gold">
                      {guide.number} · {guide.eyebrow[lang]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenGuideId(isOpen ? '' : guide.id)
                      }
                      aria-expanded={isOpen}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-theme-secondary hover:text-theme-gold transition-colors cursor-pointer"
                    >
                      <span>
                        {isOpen
                          ? lang === 'ar'
                            ? 'إخفاء'
                            : lang === 'fr'
                              ? 'Réduire'
                              : 'Collapse'
                          : lang === 'ar'
                            ? 'اقرأ الدليل'
                            : lang === 'fr'
                              ? 'Lire le guide'
                              : 'Read guide'}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-theme-gold' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary leading-snug">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenGuideId(isOpen ? '' : guide.id)
                      }
                      className="text-start hover:text-theme-gold transition-colors cursor-pointer"
                    >
                      {guide.title[lang]}
                    </button>
                  </h3>

                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {guide.summary[lang]}
                  </p>

                  {isOpen && (
                    <div className="pt-3 border-t border-theme space-y-3">
                      <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                        {guide.body[lang]}
                      </p>
                    </div>
                  )}
                </div>

                {/* Always-visible crawlable internal links to real perfume routes */}
                <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-theme bg-theme-elevated/40 space-y-2.5">
                  <p className="text-[11px] font-semibold text-theme-secondary">
                    {guide.tip[lang]}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {guide.featuredSkus.map((sku) => {
                      const p = getPerfumeBySku(sku);
                      if (!p) return null;
                      return (
                        <a
                          key={sku}
                          href={getPerfumePath(p)}
                          onClick={(e) => handlePerfumeLinkClick(e, p.sku)}
                          className="group inline-flex items-center gap-1 text-xs font-semibold text-theme-primary hover:text-theme-gold border-b border-transparent hover:border-[#D4AF37]/70 pb-0.5 transition-colors"
                        >
                          <span>{p.name}</span>
                          <ArrowUpRight className="w-3 h-3 text-theme-gold/75 group-hover:text-theme-gold transition-transform group-hover:-translate-y-0.5" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Clean SEO Signature Index & Action Strip */}
        <div className="rounded-2xl border border-theme bg-theme-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-theme pb-4">
            <div className="flex items-center gap-2.5">
              <Compass className="w-4 h-4 text-theme-gold shrink-0" aria-hidden="true" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-theme-primary">
                  {lang === 'ar'
                    ? 'روابط مباشرة لأشهر عطور ميزون حرمن (Extrait de Parfum)'
                    : lang === 'fr'
                      ? 'Accès Direct à Nos Extraits de Parfum Emblématiques'
                      : 'Direct Links to Our Iconic Extrait de Parfum Fragrances'}
                </h3>
                <p className="text-xs text-theme-secondary">
                  {lang === 'ar'
                    ? 'أسعار شفافة: 30ml بـ 50 د.م · 50ml بـ 80 د.م · 100ml بـ 120 د.م — توصيل لجميع مدن المغرب.'
                    : lang === 'fr'
                      ? 'Tarifs transparents : 30ml 50 MAD · 50ml 80 MAD · 100ml 120 MAD — Livraison partout au Maroc.'
                      : 'Flat transparent pricing: 30ml 50 MAD · 50ml 80 MAD · 100ml 120 MAD — Nationwide Morocco delivery.'}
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
        </div>
      </div>
    </section>
  );
}
