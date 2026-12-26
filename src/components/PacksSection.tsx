import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  Check,
  CheckCircle2,
  Gift,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  NEW_ARRIVAL_SKUS,
  PERFUMES,
  STORE_CONFIG,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeDisplayName,
  getPerfumeProfile,
  getPerfumeSizePrice,
} from '../data/products';
import {
  POPULAR_MATCH_CHIPS,
  matchPerfumesByQuery,
} from '../data/scentMatcher';
import { translate } from '../data/translations';
import type {
  BottleSize,
  CustomAssetsMap,
  Language,
  PackBoxStyle,
  Perfume,
  Theme,
} from '../types/store';
import {
  trackPackCompleted,
  trackStoreSearch,
  trackWhatsAppClick,
} from '../utils/adPixels';
import { buildWhatsAppUrl } from '../utils/assetDb';
import { playSoftTap } from '../utils/luxurySound';
import {
  PACK_BOX_ASSETS,
  getPackBoxLabel,
  resolveAutoPackBoxStyle,
  type PackBoxPreference,
} from '../utils/packBox';
import { buildShareablePackUrl, shareOrCopyUrl } from '../utils/shareCart';
import {
  getDefaultAvailableSize,
  isBottleSizeAvailable,
  isSizeAvailableForAllPerfumes,
  resolveAvailableSize,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { LuxuryStudioStage, PerfumeImage } from './BrandVisuals';
import { HorizontalScrollRail } from './HorizontalScrollRail';
import {
  AnimatedPriceOdometer,
  LUXURY_EASE,
  MagneticButton,
  RevealSection,
} from './LuxuryMotion';
import { MoroccanArchFrame, PoeticWordReveal } from './MoroccanArchAtelier';
import { WhatsAppIcon } from './WhatsAppIcon';

type PickerFilter = 'all' | 'bestsellers' | 'new' | 'men' | 'women' | 'unisex';

const PACK_RITUAL_SLOTS = [
  {
    id: 'dawn',
    icon: Sunrise,
    label: { ar: 'الفجر والصباح', fr: 'L’aube', en: 'Dawn' },
    hint: { ar: 'انتعاش البداية', fr: 'Fraîcheur du matin', en: 'Fresh morning lift' },
  },
  {
    id: 'noon',
    icon: Sun,
    label: { ar: 'الظهيرة والعمل', fr: 'Le midi', en: 'Noon' },
    hint: { ar: 'حضور واثق', fr: 'Élégance de jour', en: 'Confident daytime' },
  },
  {
    id: 'evening',
    icon: Sunset,
    label: { ar: 'المساء والغروب', fr: 'Le soir', en: 'Evening' },
    hint: { ar: 'دفء وجاذبية', fr: 'Chaleur magnétique', en: 'Warm sunset aura' },
  },
  {
    id: 'night',
    icon: Moon,
    label: { ar: 'الليل والسهرات', fr: 'La nuit', en: 'Night' },
    hint: { ar: 'عمق وفوحان ملكي', fr: 'Sillage royal intense', en: 'Deep royal sillage' },
  },
] as const;

const DAY_TO_NIGHT_DUOS = [
  {
    id: 'men-duo',
    daySku: 'MH-BLE-01',
    nightSku: 'MH-DIO-03',
    kicker: { ar: 'ثنائي رجالي · نهار ← ليل', fr: 'Duo Homme · Jour → Nuit', en: 'Men’s Duo · Day → Night' },
    title: { ar: 'انتعاش العمل وهيبة السهرة', fr: 'Fraîcheur Bureau & Prestige Soirée', en: 'Crisp Office to Magnetic Night' },
    desc: {
      ar: 'عطر نهاري منعش للعمل والمواعيد + إكسير ليلي فاخر للسهرات والمناسبات.',
      fr: 'Un souffle frais pour la journée + un élixir intense pour le soir.',
      en: 'Clean daytime signature paired with a bold evening elixir.',
    },
  },
  {
    id: 'women-duo',
    daySku: 'MH-PRA-23',
    nightSku: 'MH-YSL-20',
    kicker: { ar: 'ثنائي نسائي · نهار ← ليل', fr: 'Duo Femme · Jour → Nuit', en: 'Women’s Duo · Day → Night' },
    title: { ar: 'رقة الصباح وسحر المساء', fr: 'Lumière du Jour & Charme du Soir', en: 'Sunlit Grace to Velvet Night' },
    desc: {
      ar: 'أزهار مضيئة لليوم بأكمله + فانيليا وقهوة دافئة لسهرات لا تُنسى.',
      fr: 'Fleurs lumineuses le matin + vanille café envoûtante la nuit.',
      en: 'Luminous daytime florals paired with warm evening vanilla & coffee.',
    },
  },
  {
    id: 'unisex-duo',
    daySku: 'MH-NIS-10',
    nightSku: 'MH-BAC-32',
    kicker: { ar: 'ثنائي نيش للجنسين · نهار ← ليل', fr: 'Duo Niche Unisexe · Jour → Nuit', en: 'Unisex Niche · Day → Night' },
    title: { ar: 'توقيع النيش من الفجر لليل', fr: 'Signature Niche de l’Aube à la Nuit', en: 'Signature Niche All Day Long' },
    desc: {
      ar: 'أناناس وبرغموت نقي للنهار + عنبر وزعفران ملكي يخطف الأنظار ليلاً.',
      fr: 'Bergamote boisée en journée + ambre safran iconique le soir.',
      en: 'Vibrant citrus woods by day, iconic saffron-amber by night.',
    },
  },
] as const;

interface PacksSectionProps {
  lang: Language;
  theme: Theme;
  catalogVersion?: number;
  customAssets: CustomAssetsMap;
  onAddCustomPack: (size: BottleSize, skus: string[], preferredBoxStyle?: PackBoxStyle) => void;
  onOrderCustomPackNow: (size: BottleSize, skus: string[], preferredBoxStyle?: PackBoxStyle) => void;
  onAddDuoToCart?: (dayPerfume: Perfume, nightPerfume: Perfume, size: BottleSize) => void;
  onOrderDuoNow?: (dayPerfume: Perfume, nightPerfume: Perfume, size: BottleSize) => void;
  onNotifyIncomplete: () => void;
  initialSharedPack?: { size: BottleSize; skus: string[] } | null;
}

export function PacksSection({
  lang,
  theme,
  catalogVersion = 0,
  customAssets,
  onAddCustomPack,
  onOrderCustomPackNow,
  onAddDuoToCart,
  onOrderDuoNow,
  onNotifyIncomplete,
  initialSharedPack = null,
}: PacksSectionProps) {
  useStoreSizeAvailability();
  const [builderSize, setBuilderSize] = useState<BottleSize>(() => getDefaultAvailableSize());
  const [duoSize, setDuoSize] = useState<BottleSize>(() => getDefaultAvailableSize());
  const [slots, setSlots] = useState<Array<string | null>>([null, null, null, null]);
  const [packBoxPref, setPackBoxPref] = useState<PackBoxPreference>('auto');
  const [pickerSlotIndex, setPickerSlotIndex] = useState<number | null>(null);
  const [pickerFilter, setPickerFilter] = useState<PickerFilter>('bestsellers');
  const [pickerSearch, setPickerSearch] = useState('');
  const [packShareStatus, setPackShareStatus] = useState<'idle' | 'copied' | 'shared'>('idle');
  const [chooseForMeOpen, setChooseForMeOpen] = useState(false);
  const [chooseForMeFeedback, setChooseForMeFeedback] = useState<string | null>(null);
  const [chooseForMeRound, setChooseForMeRound] = useState(0);

  useEffect(() => {
    if (!initialSharedPack || initialSharedPack.skus.length === 0) return;
    setBuilderSize(resolveAvailableSize(initialSharedPack.size));
    setSlots([
      initialSharedPack.skus[0] ?? null,
      initialSharedPack.skus[1] ?? null,
      initialSharedPack.skus[2] ?? null,
      initialSharedPack.skus[3] ?? null,
    ]);
  }, [initialSharedPack]);

  const defaultStoreSize = getDefaultAvailableSize();
  const activeBuilderSize = resolveAvailableSize(builderSize);
  const activeDuoSize = resolveAvailableSize(duoSize);
  const builderPricing = STORE_CONFIG.pack4Prices[activeBuilderSize];
  const filledCount = slots.filter((sku): sku is string => Boolean(sku)).length;
  const isComplete = filledCount === 4;

  const handleSharePackLink = async () => {
    const picked = slots.filter((s): s is string => Boolean(s));
    if (picked.length === 0) return;
    const url = buildShareablePackUrl(activeBuilderSize, picked);
    if (!url) return;
    playSoftTap();
    const result = await shareOrCopyUrl({
      url,
      title:
        lang === 'ar'
          ? `باقة 4 عطور دار حرمن (${activeBuilderSize})`
          : lang === 'fr'
            ? `Mon Pack 4 Parfums Maison Harmane (${activeBuilderSize})`
            : `My Maison Harmane 4-Perfume Pack (${activeBuilderSize})`,
      text:
        lang === 'ar'
          ? 'شاهد اختياراتي في باقة 4 عطور من دار حرمن:'
          : lang === 'fr'
            ? 'Voici les parfums que j’ai choisis pour mon Pack 4 :'
            : 'Here is the 4-perfume pack I built on Maison Harmane:',
    });
    if (result !== 'failed') {
      setPackShareStatus(result);
      window.setTimeout(() => setPackShareStatus('idle'), 2400);
    }
  };

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  const openPickerForSlot = (index: number) => {
    setPickerSlotIndex(index);
    setPickerSearch('');
  };

  const handleSelectPerfumeForSlot = (sku: string) => {
    if (pickerSlotIndex === null) return;
    setSlots((prev) => {
      const next = [...prev];
      next[pickerSlotIndex] = sku;
      return next;
    });
    setPickerSlotIndex(null);
  };

  const handleClearSlot = (index: number) => {
    setSlots((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const handleClearAll = () => {
    setSlots([null, null, null, null]);
  };

  const quickPackPresets = useMemo(() => {
    const best4 = BEST_SELLER_SKUS.slice(0, 4);
    const men4 = PERFUMES.filter((p) => p.category === 'men')
      .slice(0, 4)
      .map((p) => p.sku);
    const women4 = PERFUMES.filter((p) => p.category === 'women')
      .slice(0, 4)
      .map((p) => p.sku);

    const dawnToNight4 = ['MH-ACQ-07', 'MH-CRE-02', 'MH-YSL-18', 'MH-BAC-32'];
    const eveningOud4 = ['MH-BAC-32', 'MH-KHA-12', 'MH-TOM-06', 'MH-DIO-03'].filter((sku) =>
      Boolean(getPerfumeBySku(sku))
    );

    return [
      {
        id: 'dawnToNight',
        label: {
          ar: 'من الفجر إلى الليل',
          fr: 'De l’aube à la nuit',
          en: 'Dawn to Night',
        },
        skus: dawnToNight4,
      },
      {
        id: 'giftMen',
        label: {
          ar: 'هدية له (رجالي فاخر)',
          fr: 'Cadeau pour Lui',
          en: 'Gift for Him',
        },
        skus: men4,
      },
      {
        id: 'giftWomen',
        label: {
          ar: 'هدية لها (نسائي راقي)',
          fr: 'Cadeau pour Elle',
          en: 'Gift for Her',
        },
        skus: women4,
      },
      {
        id: 'bestsellers',
        label: {
          ar: 'الأكثر مبيعاً',
          fr: 'Top 4 Best-sellers',
          en: 'Top 4 Bestsellers',
        },
        skus: best4,
      },
      ...(eveningOud4.length === 4
        ? [
            {
              id: 'eveningOud',
              label: {
                ar: 'مزاج السهرات والعود',
                fr: 'Ambiance Soirée & Oud',
                en: 'Evening & Oud Mood',
              },
              skus: eveningOud4,
            },
          ]
        : []),
    ];
  }, [catalogVersion]);

  const handleApplyPreset = (presetSkus: string[], mode: 'preset' | 'choose_for_me' = 'preset') => {
    playSoftTap();
    setSlots([
      presetSkus[0] ?? null,
      presetSkus[1] ?? null,
      presetSkus[2] ?? null,
      presetSkus[3] ?? null,
    ]);
    if (presetSkus.length === 4) {
      trackPackCompleted({
        size: activeBuilderSize,
        priceMad: builderPricing.price,
        mode,
      });
    }
  };

  const handleChooseForMe = (
    mood: 'men' | 'women' | 'mixed' | 'freshDay' | 'nightLuxury'
  ) => {
    const nextRound = chooseForMeRound + 1;
    setChooseForMeRound(nextRound);

    const pickFourBalanced = (pool: Perfume[]): string[] => {
      const availablePool = pool.filter((p) => isBottleSizeAvailable(activeBuilderSize, p));
      const source = availablePool.length >= 4 ? availablePool : PERFUMES;
      const dayPool = source.filter((p) => getPerfumeProfile(p).bestTime === 'day');
      const bothPool = source.filter((p) => getPerfumeProfile(p).bestTime === 'both');
      const nightPool = source.filter((p) => getPerfumeProfile(p).bestTime === 'night');

      const rotatePick = (arr: Perfume[], offset: number, fallback: Perfume[]): Perfume | undefined => {
        const list = arr.length > 0 ? arr : fallback;
        if (list.length === 0) return undefined;
        return list[offset % list.length];
      };

      const chosen: string[] = [];
      const pushUnique = (candidate?: Perfume) => {
        if (!candidate || chosen.includes(candidate.sku)) return;
        chosen.push(candidate.sku);
      };

      pushUnique(rotatePick(dayPool, nextRound, source));
      pushUnique(rotatePick(bothPool, nextRound, source));
      pushUnique(rotatePick(nightPool, nextRound, source));
      pushUnique(rotatePick(nightPool, nextRound + 1, source));

      for (let i = 0; i < source.length && chosen.length < 4; i += 1) {
        pushUnique(source[(i + nextRound) % source.length]);
      }
      return chosen.slice(0, 4);
    };

    let selected: string[] = [];
    let label = '';

    if (mood === 'men') {
      const pool = PERFUMES.filter((p) => p.category === 'men' || p.category === 'unisex');
      selected = pickFourBalanced(pool);
      setPackBoxPref('men');
      label =
        lang === 'ar'
          ? 'تم اختيار 4 عطور رجالية متوازنة (نهار، عمل، مساء وسهرة) — يمكنك تغيير أي قارورة.'
          : lang === 'fr'
            ? '4 parfums homme équilibrés (jour, bureau, soirée) sélectionnés — modifiables à tout moment.'
            : '4 balanced men’s scents (day, office, evening) picked — swap any bottle anytime.';
    } else if (mood === 'women') {
      const pool = PERFUMES.filter((p) => p.category === 'women' || p.category === 'unisex');
      selected = pickFourBalanced(pool);
      setPackBoxPref('women');
      label =
        lang === 'ar'
          ? 'تم اختيار 4 عطور نسائية راقية (صباح، أناقة يومية، وسهرة) — يمكنك تغيير أي قارورة.'
          : lang === 'fr'
            ? '4 parfums femme élégants (matin, quotidien, soirée) sélectionnés — modifiables à volonté.'
            : '4 refined women’s scents (daytime to evening) picked — swap any bottle anytime.';
    } else if (mood === 'freshDay') {
      const pool = PERFUMES.filter(
        (p) =>
          getPerfumeProfile(p).bestSeason === 'summer' ||
          getPerfumeProfile(p).bestTime === 'day' ||
          getPerfumeProfile(p).bestTime === 'both'
      );
      selected = pickFourBalanced(pool);
      label =
        lang === 'ar'
          ? 'تم اختيار 4 عطور منعشة ومناسبة للصيف والنهار — يمكنك تعديل أي عطر.'
          : lang === 'fr'
            ? '4 créations fraîches idéales pour le jour et l’été sélectionnées — modifiables.'
            : '4 crisp daytime & summer-ready scents picked — swap any bottle anytime.';
    } else if (mood === 'nightLuxury') {
      const pool = PERFUMES.filter(
        (p) =>
          getPerfumeProfile(p).bestTime === 'night' ||
          getPerfumeProfile(p).longevityScore >= 5
      );
      selected = pickFourBalanced(pool);
      label =
        lang === 'ar'
          ? 'تم اختيار 4 عطور فاخرة بعود وعنبر وفانيليا للسهرات والمناسبات.'
          : lang === 'fr'
            ? '4 élixirs intenses oud, ambre et vanille sélectionnés pour vos soirées.'
            : '4 rich oud, amber & vanilla evening creations picked for special nights.';
    } else {
      const men = PERFUMES.filter((p) => p.category === 'men');
      const women = PERFUMES.filter((p) => p.category === 'women');
      const unisex = PERFUMES.filter((p) => p.category === 'unisex');
      const mixedPool = [
        men[nextRound % Math.max(1, men.length)],
        women[nextRound % Math.max(1, women.length)],
        unisex[nextRound % Math.max(1, unisex.length)],
        men[(nextRound + 1) % Math.max(1, men.length)] ||
          women[(nextRound + 1) % Math.max(1, women.length)],
      ].filter((p): p is Perfume => Boolean(p));
      selected = pickFourBalanced(mixedPool.length === 4 ? mixedPool : PERFUMES);
      label =
        lang === 'ar'
          ? 'تم اختيار تشكيلة مختلطة متوازنة (رجالي + نسائي + للجنسين) — يمكنك تعديل أي خانة.'
          : lang === 'fr'
            ? 'Sélection mixte équilibrée (homme, femme & unisexe) remplie — modifiable.'
            : 'Balanced mixed selection (men, women & unisex) filled — swap any bottle anytime.';
    }

    handleApplyPreset(selected, 'choose_for_me');
    setChooseForMeFeedback(label);
  };

  const ensurePackCompleteOrPrompt = (): boolean => {
    if (!isComplete) {
      onNotifyIncomplete();
      const firstEmpty = slots.findIndex((s) => s === null);
      if (firstEmpty !== -1) {
        openPickerForSlot(firstEmpty);
      }
      return false;
    }
    return true;
  };

  const pickedSkus = useMemo(
    () => slots.filter((s): s is string => Boolean(s)),
    [slots]
  );

  const autoDetectedBox = useMemo(
    () => resolveAutoPackBoxStyle(pickedSkus),
    [pickedSkus]
  );

  const explicitBoxStyle: PackBoxStyle | undefined =
    packBoxPref === 'auto'
      ? autoDetectedBox === 'men' || autoDetectedBox === 'women'
        ? autoDetectedBox
        : undefined
      : packBoxPref;

  const handleAddPackClick = () => {
    if (!ensurePackCompleteOrPrompt()) return;
    onAddCustomPack(activeBuilderSize, slots as string[], explicitBoxStyle);
  };

  const handleOrderNowClick = () => {
    if (!ensurePackCompleteOrPrompt()) return;
    onOrderCustomPackNow(activeBuilderSize, slots as string[], explicitBoxStyle);
  };

  const { filteredPickerPerfumes, referenceMatchedSkus } = useMemo(() => {
    let base: Perfume[] = PERFUMES;
    if (pickerFilter === 'bestsellers') {
      base = BEST_SELLER_SKUS.map((sku) => getPerfumeBySku(sku)).filter(
        (p): p is Perfume => Boolean(p)
      );
    } else if (pickerFilter === 'new') {
      base = NEW_ARRIVAL_SKUS.map((sku) => getPerfumeBySku(sku)).filter(
        (p): p is Perfume => Boolean(p)
      );
    } else if (
      pickerFilter === 'men' ||
      pickerFilter === 'women' ||
      pickerFilter === 'unisex'
    ) {
      base = PERFUMES.filter((p) => p.category === pickerFilter);
    }

    const q = pickerSearch.trim().toLowerCase();
    if (!q) {
      return { filteredPickerPerfumes: base, referenceMatchedSkus: new Set<string>() };
    }

    // Search across full catalog via both direct name/notes AND smart scent-reference matcher
    const searchScope =
      pickerFilter === 'men' || pickerFilter === 'women' || pickerFilter === 'unisex'
        ? base
        : PERFUMES;

    const affinityMatches = matchPerfumesByQuery(q, searchScope, 12);
    const refSet = new Set<string>(affinityMatches.map((m) => m.perfume.sku));

    const directMatches = searchScope.filter((p) =>
      [
        p.name,
        p.localizedName?.ar || '',
        p.localizedName?.fr || '',
        p.localizedName?.en || '',
        p.sku,
        p.displaySku || '',
        p.top.ar,
        p.top.fr,
        p.top.en,
        p.heart.ar,
        p.heart.fr,
        p.base.ar,
        p.base.fr,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );

    const merged: Perfume[] = [];
    const seen = new Set<string>();
    for (const m of affinityMatches) {
      if (!seen.has(m.perfume.sku)) {
        seen.add(m.perfume.sku);
        merged.push(m.perfume);
      }
    }
    for (const p of directMatches) {
      if (!seen.has(p.sku)) {
        seen.add(p.sku);
        merged.push(p);
      }
    }
    return { filteredPickerPerfumes: merged, referenceMatchedSkus: refSet };
  }, [pickerFilter, pickerSearch, catalogVersion]);

  useEffect(() => {
    const trimmed = pickerSearch.trim();
    if (trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      trackStoreSearch({
        resultCount: filteredPickerPerfumes.length,
        context: 'pack_picker',
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [pickerSearch, filteredPickerPerfumes.length]);

  const packWhatsAppUrl = useMemo(() => {
    const picked = slots.filter((s): s is string => Boolean(s));
    const names =
      picked.length > 0
        ? picked
            .map((sku, idx) => {
              const p = getPerfumeBySku(sku);
              return `${idx + 1}. ${p ? getPerfumeDisplayName(p, lang) : sku} (${p ? getDisplaySku(p) : sku})`;
            })
            .join('\n')
        : 'سأختار العطور الأربعة معكم عبر الواتساب';
    const resolvedBox: PackBoxStyle | null =
      packBoxPref !== 'auto'
        ? packBoxPref
        : autoDetectedBox !== 'mixed'
          ? autoDetectedBox
          : null;
    const boxLine = resolvedBox
      ? `\nالتغليف الرسمي: ${getPackBoxLabel(resolvedBox, 'ar')}`
      : '\nالتغليف الرسمي: سأختار بين العلبة السوداء أو الوردية';
    const msg = `السلام عليكم Maison Harmane / دار حرمن\nأرغب في طلب: باقة 4 عطور من اختياري\nالحجم: 4 × ${activeBuilderSize}\nالسعر: ${builderPricing.price} MAD (توصيل مجاني)${boxLine}\nالعطور المختارة:\n${names}`;
    return buildWhatsAppUrl(STORE_CONFIG.whatsappPrimary, msg);
  }, [slots, activeBuilderSize, builderPricing.price, lang, packBoxPref, autoDetectedBox]);

  const filterTabs: Array<{ id: PickerFilter; label: string }> = [
    { id: 'bestsellers', label: translate(lang, 'packFilterBest') },
    { id: 'new', label: translate(lang, 'packFilterNew') },
    { id: 'men', label: translate(lang, 'packFilterMen') },
    { id: 'women', label: translate(lang, 'packFilterWomen') },
    { id: 'unisex', label: translate(lang, 'packFilterUnisex') },
    { id: 'all', label: `${translate(lang, 'packFilterAll')} (${PERFUMES.length})` },
  ];

  const progressLabel = translate(lang, 'packProgressText').replace(
    '{count}',
    String(filledCount)
  );

  return (
    <section
      id="packsSection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-elevated moroccan-pattern scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <RevealSection className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-bold tracking-widest uppercase text-theme-gold">
            {translate(lang, 'packsBadge')}
          </p>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary [text-wrap:balance]">
            {lang === 'ar'
              ? 'باقة 4 عطور، من الفجر إلى الليل'
              : lang === 'fr'
                ? 'Votre Pack 4 Parfums, de l’Aube à la Nuit'
                : 'Your 4-Perfume Pack, From Dawn to Night'}
          </h2>
          <PoeticWordReveal
            as="p"
            text={
              lang === 'ar'
                ? 'اختر 4 عطور بالحجم نفسه: للفجر والظهيرة والمساء والليل، أو كما تشاء تماماً — مع توصيل مجاني والدفع عند الاستلام.'
                : lang === 'fr'
                  ? 'Choisissez 4 parfums dans la même taille : pour l’aube, le midi, le soir et la nuit, ou selon vos envies — livraison offerte.'
                  : 'Pick 4 fragrances in the same size for Dawn, Noon, Evening, and Night — or any 4 you love, with free delivery.'
            }
            className="text-xs sm:text-sm text-theme-secondary leading-relaxed"
          />
        </RevealSection>

        {/* INTERACTIVE 4-ARCH CUSTOM PACK BUILDER */}
        <div className="rounded-3xl border border-theme-strong bg-theme-card p-4 sm:p-7 lg:p-8 shadow-luxury pack-highlight space-y-6">
          {/* Size Segmented Control (Mobile-Safe 3-Column Grid) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-theme">
            <div className="flex items-center justify-between lg:justify-start gap-3">
              <div className="space-y-1">
                <div className="text-sm sm:text-base font-bold text-theme-primary">
                  {progressLabel}
                </div>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3].map((i) => {
                    const filled = Boolean(slots[i]);
                    return (
                      <span
                        key={i}
                        className="relative h-1.5 w-8 sm:w-10 rounded-full overflow-hidden bg-theme-input border border-theme"
                      >
                        <motion.span
                          initial={false}
                          animate={{
                            scaleX: filled ? 1 : 0,
                            opacity: filled ? 1 : 0,
                          }}
                          transition={{ duration: 0.34, ease: LUXURY_EASE }}
                          style={{ transformOrigin: lang === 'ar' ? '100% 50%' : '0% 50%' }}
                          className={`absolute inset-0 rounded-full bg-gradient-to-r from-[#C89B2B] via-[#F3D77D] to-[#D4AF37] ${
                            isComplete ? 'shadow-[0_0_10px_rgba(212,175,55,0.85)]' : ''
                          }`}
                        />
                      </span>
                    );
                  })}
                </div>
              </div>

              {filledCount > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleSharePackLink()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-theme-strong bg-theme-badge hover:border-[#D4AF37] text-[11px] font-bold text-theme-gold transition-colors cursor-pointer"
                  >
                    {packShareStatus !== 'idle' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-emerald-500">
                          {lang === 'ar' ? 'تم النسخ ✓' : lang === 'fr' ? 'Copié ✓' : 'Copied ✓'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar'
                            ? 'مشاركة الباقة'
                            : lang === 'fr'
                              ? 'Partager'
                              : 'Share Pack'}
                        </span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-theme hover:border-theme-strong text-[11px] font-bold text-theme-muted hover:text-theme-gold transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{translate(lang, 'packClearAll')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* 3 Size Options — fits 360px cleanly without overflow */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1 rounded-2xl border border-theme bg-theme-elevated w-full lg:w-auto">
              {(['30ml', '50ml', '100ml'] as BottleSize[]).map((size) => {
                const selectedSlotPerfumes = slots
                  .map((s) => (s ? getPerfumeBySku(s) : undefined))
                  .filter((p): p is Perfume => Boolean(p));
                const available =
                  selectedSlotPerfumes.length > 0
                    ? isSizeAvailableForAllPerfumes(size, selectedSlotPerfumes)
                    : isBottleSizeAvailable(size);
                const active = available && activeBuilderSize === size;
                const info = STORE_CONFIG.pack4Prices[size];
                return (
                  <button
                    key={size}
                    type="button"
                    aria-disabled={!available}
                    onClick={() => {
                      if (!available) {
                        triggerUnavailableSizeNotice(size);
                        return;
                      }
                      setBuilderSize(size);
                    }}
                    className={`min-w-0 px-1.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-colors tabular-nums text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                      active
                        ? 'bg-[#D4AF37] text-[#050505] shadow'
                        : available
                          ? 'text-theme-secondary hover:text-theme-gold'
                          : 'text-theme-muted/55 opacity-55 hover:text-theme-muted'
                    }`}
                  >
                    <span
                      className={`text-[9px] font-extrabold leading-tight ${
                        available && size === defaultStoreSize
                          ? active
                            ? 'text-[#050505]/90'
                            : 'text-theme-gold'
                          : available
                            ? active
                              ? 'text-[#050505]/80'
                              : 'text-theme-secondary'
                            : 'text-theme-muted'
                      }`}
                    >
                      {!available
                        ? lang === 'ar'
                          ? 'قريباً'
                          : lang === 'fr'
                            ? 'Bientôt'
                            : 'Soon'
                        : size === defaultStoreSize
                          ? lang === 'ar'
                            ? 'الأكثر طلباً'
                            : 'Best-Seller'
                          : lang === 'ar'
                            ? 'متوفر'
                            : lang === 'fr'
                              ? 'Dispo'
                              : 'Available'}
                    </span>
                    <div className="font-extrabold leading-tight">4 × {size}</div>
                    <div
                      className={`leading-tight ${
                        active
                          ? 'text-[#050505]/85'
                          : available
                            ? 'text-theme-gold'
                            : 'text-theme-muted'
                      }`}
                    >
                      {info.price} MAD
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1-CLICK READY PACK PRESETS + "CHOOSE FOR ME" SMART AUTO-BUILDER */}
          <div className="space-y-3 pb-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-theme-secondary">
                <Gift className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'باقات جاهزة بضغطة واحدة أو دعنا نختار لك:'
                    : lang === 'fr'
                      ? 'Packs prêts en 1 clic ou laissez-nous choisir :'
                      : 'Ready mood & gift packs, or let us choose for you:'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setChooseForMeOpen((prev) => !prev);
                }}
                aria-expanded={chooseForMeOpen}
                className={`self-start sm:self-auto px-3.5 py-2 rounded-xl border text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  chooseForMeOpen
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-md'
                    : 'border-[#D4AF37]/70 bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505]'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'متردد؟ اختاروا لي'
                    : lang === 'fr'
                      ? 'Indécis ? Choisissez pour moi'
                      : 'Undecided? Choose for Me'}
                </span>
              </button>
            </div>

            <HorizontalScrollRail
              variant="chips"
              fadeBg="card"
              wrapperClassName="min-w-0 max-w-full"
              scrollClassName="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
            >
              {quickPackPresets.map((preset) => {
                const isPresetActive =
                  preset.skus.length === 4 &&
                  preset.skus.every((sku, i) => slots[i] === sku);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setChooseForMeFeedback(null);
                      handleApplyPreset(preset.skus, 'preset');
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      isPresetActive
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-sm'
                        : 'border-theme-strong bg-theme-elevated text-theme-gold hover:border-[#D4AF37] hover:bg-theme-badge'
                    }`}
                  >
                    {isPresetActive && <Check className="w-3 h-3 shrink-0" />}
                    <span>{preset.label[lang]}</span>
                  </button>
                );
              })}
            </HorizontalScrollRail>

            <AnimatePresence>
              {chooseForMeOpen && (
                <motion.div
                  key="choose-for-me-panel"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: LUXURY_EASE }}
                  className="rounded-2xl border border-[#D4AF37]/45 bg-theme-elevated p-3.5 sm:p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-theme-primary">
                      {lang === 'ar'
                        ? 'اختر الذوق الذي يناسبك وسنجهز لك باقة متوازنة من 4 عطور فوراً:'
                        : lang === 'fr'
                          ? 'Choisissez votre style et nous remplissons 4 parfums équilibrés :'
                          : 'Pick your style and we will auto-fill 4 balanced scents instantly:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setChooseForMeOpen(false)}
                      aria-label="Close choose for me"
                      className="text-theme-muted hover:text-theme-primary p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        {
                          id: 'men',
                          label: { ar: 'رجالي متوازن', fr: 'Homme équilibré', en: 'Balanced Men' },
                        },
                        {
                          id: 'women',
                          label: { ar: 'نسائي راقي', fr: 'Femme élégante', en: 'Refined Women' },
                        },
                        {
                          id: 'mixed',
                          label: { ar: 'مختلط (له ولها)', fr: 'Mixte (Lui & Elle)', en: 'Mixed (Him & Her)' },
                        },
                        {
                          id: 'freshDay',
                          label: { ar: 'صيفي ومنعش للنهار', fr: 'Frais & Jour', en: 'Fresh & Daytime' },
                        },
                        {
                          id: 'nightLuxury',
                          label: { ar: 'فخم للسهرات والليل', fr: 'Soirée & Intense', en: 'Luxury Night' },
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleChooseForMe(opt.id)}
                        className="px-3.5 py-2 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#050505] text-theme-primary text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {opt.label[lang]}
                      </button>
                    ))}
                  </div>
                  {chooseForMeFeedback && (
                    <p className="text-[11px] font-semibold text-emerald-500">
                      {chooseForMeFeedback}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4 ARCHITECTURAL MOROCCAN ARCH SLOTS WITH DAWN-TO-NIGHT RITUALS & (+) PICKER BUTTONS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {slots.map((sku, idx) => {
              const perfume = sku ? getPerfumeBySku(sku) : undefined;
              const slotNum = idx + 1;
              const ritual = PACK_RITUAL_SLOTS[idx] || PACK_RITUAL_SLOTS[0];
              const RitualIcon = ritual.icon;

              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.06, ease: LUXURY_EASE }}
                  className="flex flex-col"
                >
                  <AnimatePresence mode="wait">
                    {perfume ? (
                      <motion.div
                        key={`filled-${idx}-${perfume.sku}`}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ duration: 0.28, ease: LUXURY_EASE }}
                        className={`group relative arch-niche mh-gold-rim border-2 border-[#D4AF37] bg-theme-elevated p-1.5 sm:p-2 shadow-luxury flex flex-col h-full transition-shadow duration-500 ${
                          isComplete
                            ? 'shadow-[0_0_26px_rgba(212,175,55,0.28)]'
                            : ''
                        }`}
                      >
                        <div className="relative arch-niche mh-arch-sheen aspect-[3/4] w-full overflow-hidden border border-[#D4AF37]/40">
                          <LuxuryStudioStage shelfHeightClass="h-[24%]" />
                          <MoroccanArchFrame variant="solid" active animateOnView={false} />
                          <motion.div
                            key={`bottle-drop-${perfume.sku}-${activeBuilderSize}`}
                            initial={{ opacity: 0, y: -26, scale: 0.86 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{
                              type: 'spring',
                              stiffness: 320,
                              damping: 22,
                              mass: 0.8,
                            }}
                            className="relative z-[2] w-full h-full"
                          >
                            <div className="w-full h-full">
                              <PerfumeImage
                                perfume={perfume}
                                theme={theme}
                                customAssets={customAssets}
                                alt={perfume.imageAlt?.[lang] || perfume.name}
                                noBackdrop
                                padWhenNoBackdrop
                                bottlePaddingClass="px-[12%] pt-[8%] pb-[10%]"
                                className="w-full h-full object-contain object-bottom transition-transform duration-700 group-hover:scale-106"
                                sizeLabel={activeBuilderSize}
                              />
                            </div>
                          </motion.div>
                          <button
                            type="button"
                            onClick={() => handleClearSlot(idx)}
                            aria-label={translate(lang, 'packSlotRemove')}
                            className="absolute bottom-3 end-3 z-20 w-7 h-7 rounded-full border border-[#D4AF37]/55 bg-black/75 backdrop-blur-md text-white hover:text-red-400 hover:border-red-500/70 flex items-center justify-center transition-colors shadow-lg cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="pt-2.5 pb-1.5 px-1.5 text-center space-y-1.5 flex-1 flex flex-col justify-between">
                          <div className="min-w-0">
                            <div className="inline-flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-bold text-theme-gold">
                              <RitualIcon className="w-3 h-3 shrink-0" />
                              <span>
                                {slotNum}. {ritual.label[lang]}
                              </span>
                            </div>
                            <div className="font-serif-luxury text-sm sm:text-base font-bold text-theme-primary leading-snug line-clamp-2 mt-0.5">
                              {getPerfumeDisplayName(perfume, lang)}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => openPickerForSlot(idx)}
                            className="w-full py-1.5 px-2 rounded-xl border border-theme-strong bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3 shrink-0" />
                            <span>{translate(lang, 'packSlotChange')}</span>
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.button
                        key={`empty-${idx}`}
                        type="button"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.22, ease: LUXURY_EASE }}
                        onClick={() => openPickerForSlot(idx)}
                        className="group relative arch-niche border-2 border-dashed border-theme-strong hover:border-[#D4AF37] bg-theme-elevated/70 hover:bg-theme-badge p-1.5 sm:p-2 transition-all duration-300 hover:-translate-y-1 flex flex-col h-full cursor-pointer text-center"
                      >
                        <div className="relative arch-niche aspect-[3/4] w-full bottle-stage-bg border border-theme/60 p-3 flex flex-col items-center justify-center gap-2.5 overflow-hidden">
                          <MoroccanArchFrame variant="dashed" animateOnView={false} />
                          <div className="relative z-10 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-theme-gold">
                            <RitualIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {slotNum}. {ritual.label[lang]}
                            </span>
                          </div>
                          <div className="relative z-10 w-11 h-11 sm:w-13 sm:h-13 rounded-full border-2 border-[#D4AF37] bg-[#D4AF37]/15 group-hover:bg-[#D4AF37] text-theme-gold group-hover:text-[#050505] flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110">
                            <Plus className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
                          </div>
                          <div className="relative z-10 space-y-0.5 px-1">
                            <div className="font-serif-luxury text-xs sm:text-sm font-bold text-theme-primary group-hover:text-theme-gold transition-colors">
                              {ritual.hint[lang]}
                            </div>
                            <div className="text-[10px] text-theme-muted">
                              {translate(lang, 'packSlotEmptySub')}
                            </div>
                          </div>
                        </div>

                        <div className="pt-2.5 pb-1.5 px-1 text-[11px] font-bold text-theme-gold tabular-nums">
                          {activeBuilderSize} · Extrait
                        </div>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          {/* OFFICIAL 4-PACK LUXURY BOX SHOWCASE & SMART PACKAGING SELECTOR */}
          <div className="rounded-2xl border border-theme bg-theme-elevated/85 p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-theme-gold">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'التغليف الفاخر الرسمي للباقة (مشمول مجاناً)'
                      : lang === 'fr'
                        ? 'Coffret Officiel de Présentation (Inclus gratuitement)'
                        : 'Official Luxury Drawer Box (Included Free)'}
                  </span>
                </div>
                <p className="text-[11px] text-theme-secondary leading-snug">
                  {packBoxPref === 'men'
                    ? lang === 'ar'
                      ? 'ستُجهّز باقتك داخل العلبة الرجالية السوداء بزخرفة مغربية ذهبية.'
                      : lang === 'fr'
                        ? 'Votre pack sera préparé dans le Coffret Noir Royal doré.'
                        : 'Your pack will be sealed in the Royal Black & Gold Box.'
                    : packBoxPref === 'women'
                      ? lang === 'ar'
                        ? 'ستُجهّز باقتك داخل العلبة النسائية الوردية المزينة بزهور الياسمين.'
                        : lang === 'fr'
                          ? 'Votre pack sera préparé dans le Coffret Rose Floral.'
                          : 'Your pack will be sealed in the Blush Jasmine Floral Box.'
                      : pickedSkus.length > 0 && autoDetectedBox === 'women'
                        ? lang === 'ar'
                          ? 'تلقائي: عطور نسائية — سيُجهّز تلقائياً بالعلبة النسائية الوردية.'
                          : lang === 'fr'
                            ? 'Auto : Parfums femme — Coffret Rose Floral sélectionné.'
                            : 'Auto: Women’s scents — Blush Floral Box selected.'
                        : pickedSkus.length > 0 && autoDetectedBox === 'men'
                          ? lang === 'ar'
                            ? 'تلقائي: عطور رجالية — سيُجهّز تلقائياً بالعلبة الرجالية السوداء.'
                            : lang === 'fr'
                              ? 'Auto : Parfums homme — Coffret Noir Royal sélectionné.'
                              : 'Auto: Men’s scents — Royal Black Box selected.'
                          : lang === 'ar'
                            ? 'تلقائي: أسود للرجالي، وردي للنسائي، وتختار العلبة المفضلة في الباقة المختلطة.'
                            : lang === 'fr'
                              ? 'Auto : Noir pour homme, Rose pour femme, ou votre choix pour un pack mixte.'
                              : 'Auto: Black for men, Rose for women, or pick your box for mixed packs.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setPackBoxPref('auto');
                }}
                className={`self-start sm:self-auto px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  packBoxPref === 'auto'
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong hover:text-theme-gold'
                }`}
              >
                {lang === 'ar'
                  ? 'اختيار ذكي تلقائي'
                  : lang === 'fr'
                    ? 'Sélection auto'
                    : 'Smart Auto'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {(
                [
                  {
                    id: 'men' as PackBoxStyle,
                    title:
                      lang === 'ar'
                        ? 'العلبة الرجالية السوداء'
                        : lang === 'fr'
                          ? 'Coffret Noir Royal'
                          : 'Royal Black Box',
                    sub:
                      lang === 'ar'
                        ? 'مخمل أسود وشريط ذهبي'
                        : lang === 'fr'
                          ? 'Velours noir · Ruban or'
                          : 'Black velvet · Gold pull',
                    img: PACK_BOX_ASSETS.men.closedCutout,
                    activeBorder: 'border-[#D4AF37] ring-1 ring-[#D4AF37]/55',
                  },
                  {
                    id: 'women' as PackBoxStyle,
                    title:
                      lang === 'ar'
                        ? 'العلبة النسائية الوردية'
                        : lang === 'fr'
                          ? 'Coffret Rose Floral'
                          : 'Blush Floral Box',
                    sub:
                      lang === 'ar'
                        ? 'مخمل كريمي وزهور ياسمين'
                        : lang === 'fr'
                          ? 'Velours crème · Jasmin'
                          : 'Cream velvet · Jasmine',
                    img: PACK_BOX_ASSETS.women.closedCutout,
                    activeBorder: 'border-[#E89EB4] ring-1 ring-[#E89EB4]/60',
                  },
                ] as const
              ).map((box) => {
                const isExplicit = packBoxPref === box.id;
                const isAutoMatched =
                  packBoxPref === 'auto' &&
                  pickedSkus.length > 0 &&
                  autoDetectedBox === box.id;
                const highlighted = isExplicit || isAutoMatched;
                return (
                  <button
                    key={box.id}
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setPackBoxPref(isExplicit ? 'auto' : box.id);
                    }}
                    className={`group rounded-xl border p-2 sm:p-2.5 flex items-center gap-2.5 text-start transition-all cursor-pointer bg-theme-card ${
                      highlighted
                        ? `${box.activeBorder} shadow-md`
                        : 'border-theme hover:border-theme-strong'
                    }`}
                  >
                    <div className="w-16 h-12 sm:w-20 sm:h-14 shrink-0 flex items-center justify-center">
                      <img
                        src={box.img}
                        alt={box.title}
                        loading="lazy"
                        className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)] transition-transform duration-300 group-hover:scale-108"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] sm:text-xs font-extrabold text-theme-primary truncate">
                          {box.title}
                        </span>
                        {highlighted && (
                          <Check className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                        )}
                      </div>
                      <div className="text-[10px] text-theme-muted truncate">
                        {box.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Builder Footer Summary & 3 Equal-Length Stacked Order Buttons */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pt-5 border-t border-theme">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 tabular-nums">
                <span className="text-2xl sm:text-3xl font-extrabold text-theme-gold">
                  <AnimatedPriceOdometer value={builderPricing.price} />
                </span>
                {builderPricing.regular > builderPricing.price && (
                  <span className="text-sm text-theme-muted line-through">
                    {builderPricing.regular} MAD
                  </span>
                )}
                <span className="text-xs font-bold text-theme-secondary">
                  · {builderPricing.badge[lang]}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{translate(lang, 'builderFreeShipTag')}</span>
              </div>
            </div>

            <div className="w-full md:w-[410px] lg:w-[440px] flex flex-col gap-2.5 shrink-0">
              {/* Top Hero CTA: Larger, Placed Above the Other Two, Equal Full Width */}
              <MagneticButton className="w-full" strength={5}>
                <button
                  type="button"
                  onClick={handleOrderNowClick}
                  aria-disabled={!isComplete}
                  className={`w-full min-h-[60px] py-3.5 px-5 rounded-2xl btn-gold font-extrabold shadow-xl flex flex-col items-center justify-center gap-0.5 text-center cursor-pointer transition-opacity ${
                    !isComplete ? 'opacity-80' : ''
                  }`}
                >
                  <span className="inline-flex items-center justify-center gap-2 text-sm sm:text-base leading-snug">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      {isComplete
                        ? lang === 'ar'
                          ? 'تأكيد باقتك الرباعية — اطلب الآن'
                          : lang === 'fr'
                            ? 'Valider Mon Pack 4 Parfums — Commander'
                            : 'Confirm My 4-Perfume Pack — Order Now'
                        : lang === 'ar'
                          ? `اختر ${4 - filledCount} ${4 - filledCount === 1 ? 'عطراً' : 'عطور'} لإكمال الباقة (${filledCount}/4)`
                          : lang === 'fr'
                            ? `Choisissez encore ${4 - filledCount} parfum(s) (${filledCount}/4)`
                            : `Pick ${4 - filledCount} more scent(s) to unlock (${filledCount}/4)`}
                    </span>
                  </span>
                  <span className="text-[11px] font-bold opacity-85">
                    {lang === 'ar'
                      ? 'الدفع عند الاستلام · توصيل مجاني'
                      : lang === 'fr'
                        ? 'Paiement à la livraison · Livraison gratuite'
                        : 'Cash on Delivery · Free Shipping'}
                  </span>
                </button>
              </MagneticButton>

              {/* Middle CTA: Add to Cart — Exact Same Height & Width as WhatsApp Button */}
              <button
                type="button"
                onClick={handleAddPackClick}
                aria-disabled={!isComplete}
                className={`w-full h-12 px-4 rounded-2xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] hover:text-theme-gold text-theme-primary font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  !isComplete ? 'opacity-75' : ''
                }`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0 text-theme-gold" />
                <span>
                  {lang === 'ar'
                    ? 'أضف إلى السلة — الدفع عند الاستلام'
                    : lang === 'fr'
                      ? 'Ajouter au panier — Paiement à la livraison'
                      : 'Add to Cart — Cash on Delivery'}
                </span>
              </button>

              {/* Bottom CTA: WhatsApp Order — Exact Same Height & Width as Add to Cart */}
              <a
                href={packWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppClick('pack')}
                className="w-full h-12 px-4 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'اطلب الآن عبر الواتساب — الدفع عند الاستلام'
                    : lang === 'fr'
                      ? 'Commander sur WhatsApp — Paiement à la livraison'
                      : 'Order Now on WhatsApp — Cash on Delivery'}
                </span>
              </a>
              <p className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-theme-muted text-center pt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'الدفع عند الاستلام · فحص الطرد قبل الأداء · استبدال واسترجاع 7 أيام'
                    : lang === 'fr'
                      ? 'Paiement à la livraison · Vérification du colis · Retour 7 jours'
                      : 'Cash on Delivery · Inspect before paying · 7-day returns'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* DAY-TO-NIGHT CURATED DUOS (HORIZONTAL RAIL ON MOBILE, 3-COLUMN GRID ON DESKTOP) */}
        {(onAddDuoToCart || onOrderDuoNow) && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-theme-gold">
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span aria-hidden="true">→</span>
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'ثنائيات من النهار إلى الليل'
                      : lang === 'fr'
                        ? 'Duos du Jour à la Nuit'
                        : 'Day-to-Night Curated Duos'}
                  </span>
                </div>
                <h3 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary">
                  {lang === 'ar'
                    ? 'عطر للنهار وعطر للسهرة — ثنائي متكامل في طلب واحد'
                    : lang === 'fr'
                      ? 'Un parfum pour le jour, un pour la nuit'
                      : 'One for Day, One for Night — Ready Pairings'}
                </h3>
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-theme bg-theme-card self-start sm:self-auto">
                {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                  const available = isBottleSizeAvailable(sz);
                  const active = available && activeDuoSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      aria-disabled={!available}
                      onClick={() => {
                        if (!available) {
                          triggerUnavailableSizeNotice(sz);
                          return;
                        }
                        playSoftTap();
                        setDuoSize(sz);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#D4AF37] text-[#050505]'
                          : available
                            ? 'text-theme-secondary hover:text-theme-gold'
                            : 'text-theme-muted/55 opacity-55 hover:text-theme-muted'
                      }`}
                    >
                      2 × {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            <HorizontalScrollRail
              variant="cards"
              fadeBg="page"
              wrapperClassName="-mx-4 lg:mx-0"
              scrollClassName="flex lg:grid lg:grid-cols-3 gap-3.5 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory px-4 lg:px-0 py-1 lg:py-0"
            >
              {DAY_TO_NIGHT_DUOS.map((duo) => {
                const dayP = getPerfumeBySku(duo.daySku);
                const nightP = getPerfumeBySku(duo.nightSku);
                if (!dayP || !nightP) return null;
                const duoPrice =
                  getPerfumeSizePrice(dayP, activeDuoSize) +
                  getPerfumeSizePrice(nightP, activeDuoSize);
                const freeShip = duoPrice >= STORE_CONFIG.freeShippingThreshold;

                return (
                  <article
                    key={duo.id}
                    className="w-[290px] sm:w-[320px] lg:w-auto shrink-0 snap-start rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-theme-strong transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="text-[11px] font-bold text-theme-gold">
                        {duo.kicker[lang]}
                      </div>
                      <h4 className="font-serif-luxury text-base sm:text-lg font-bold text-theme-primary leading-snug">
                        {duo.title[lang]}
                      </h4>

                      {/* Compact Dual-Bottle Visual Strip (Clean Images, Zero Text Overlays on Bottles) */}
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          { label: lang === 'ar' ? 'النهار' : lang === 'fr' ? 'Jour' : 'Day', icon: Sun, perfume: dayP },
                          { label: lang === 'ar' ? 'الليل' : lang === 'fr' ? 'Nuit' : 'Night', icon: Moon, perfume: nightP },
                        ].map((slot) => {
                          const SlotIcon = slot.icon;
                          return (
                            <div
                              key={slot.perfume.sku}
                              className="group rounded-xl border border-theme bg-theme-elevated p-2 text-center space-y-1.5"
                            >
                              <div className="inline-flex items-center justify-center gap-1 text-[10px] font-bold text-theme-muted">
                                <SlotIcon className="w-3 h-3 text-theme-gold shrink-0" />
                                <span>{slot.label}</span>
                              </div>
                              <div className="relative aspect-[3/4] w-full max-w-[84px] mx-auto arch-niche overflow-hidden border border-[#D4AF37]/40">
                                <PerfumeImage
                                  perfume={slot.perfume}
                                  theme={theme}
                                  customAssets={customAssets}
                                  alt={slot.perfume.imageAlt?.[lang] || slot.perfume.name}
                                  bottlePaddingClass="px-[10%] pt-[8%] pb-[10%]"
                                  className="w-full h-full object-contain object-bottom"
                                />
                              </div>
                              <div className="text-xs font-bold text-theme-primary truncate">
                                {getPerfumeDisplayName(slot.perfume, lang)}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <p className="text-xs text-theme-secondary leading-relaxed">
                        {duo.desc[lang]}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-theme space-y-2.5">
                      <div className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="text-base font-extrabold text-theme-gold">
                          {duoPrice} MAD
                        </span>
                        <span className="text-[11px] font-semibold text-theme-muted">
                          2 × {activeDuoSize}
                          {freeShip
                            ? lang === 'ar'
                              ? ' · توصيل مجاني'
                              : lang === 'fr'
                                ? ' · Livraison offerte'
                                : ' · Free shipping'
                            : ''}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {onOrderDuoNow && (
                          <button
                            type="button"
                            onClick={() => onOrderDuoNow(dayP, nightP, activeDuoSize)}
                            className="py-2.5 px-3 rounded-xl btn-gold text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? 'اطلب الثنائي'
                                : lang === 'fr'
                                  ? 'Commander'
                                  : 'Order Duo'}
                            </span>
                          </button>
                        )}
                        {onAddDuoToCart && (
                          <button
                            type="button"
                            onClick={() => onAddDuoToCart(dayP, nightP, activeDuoSize)}
                            className="py-2.5 px-3 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <ShoppingBag className="w-3.5 h-3.5 shrink-0 text-theme-gold" />
                            <span>
                              {lang === 'ar'
                                ? '+ للسلة'
                                : lang === 'fr'
                                  ? '+ Panier'
                                  : '+ Bag'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </HorizontalScrollRail>
          </div>
        )}
      </div>

      {/* ANIMATED FRAGRANCE PICKER MODAL FOR THE ACTIVE ARCH */}
      <AnimatePresence>
        {pickerSlotIndex !== null && (
          <motion.div
            key="pack-picker-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setPickerSlotIndex(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          >
            <motion.div
              key="pack-picker-sheet"
              initial={{ opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.28, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-3xl max-h-[88vh] rounded-t-3xl sm:rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Picker Header */}
              <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-theme bg-theme-card">
                <div className="min-w-0">
                  <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-gold truncate">
                    {translate(lang, 'packPickerTitle')} {pickerSlotIndex + 1}
                  </h3>
                  <p className="text-[11px] text-theme-muted">
                    4 × {activeBuilderSize} · {builderPricing.price} MAD
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerSlotIndex(null)}
                  aria-label="Close picker"
                  className="p-2 rounded-xl border border-theme text-theme-muted hover:text-theme-primary shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filter Tabs (Best Sellers, New, Men, Women, Unisex, All) + Search */}
              <div className="px-4 sm:px-6 py-3.5 border-b border-theme space-y-3 bg-theme-elevated">
                <div className="flex flex-wrap items-center gap-1.5">
                  {filterTabs.map((tab) => {
                    const active = pickerFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPickerFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#D4AF37] text-[#050505] border-[#D4AF37]'
                            : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                    <input
                      type="text"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'ابحث باسم العطر أو العطر الذي تحبه (مثل: سوفاج، بكرات، ليبر، عود، فانيليا)...'
                          : lang === 'fr'
                            ? 'Chercher par nom, note ou style (ex: Sauvage, Baccarat, Libre, Oud)...'
                            : 'Search by name, note, or favorite style (e.g. Sauvage, Baccarat, Libre)...'
                      }
                      className="w-full ps-10 pe-9 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                    />
                    {pickerSearch && (
                      <button
                        type="button"
                        onClick={() => setPickerSearch('')}
                        aria-label="Clear search"
                        className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-theme-muted hover:text-theme-gold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {!pickerSearch && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      <span className="text-[10px] font-bold text-theme-muted whitespace-nowrap shrink-0">
                        {lang === 'ar' ? 'بحث سريع:' : lang === 'fr' ? 'Accès rapide :' : 'Quick match:'}
                      </span>
                      {POPULAR_MATCH_CHIPS.slice(0, 6).map((chip) => (
                        <button
                          key={chip.query}
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            setPickerSearch(chip.label[lang]);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-theme bg-theme-card hover:border-[#D4AF37] text-[11px] font-semibold text-theme-secondary hover:text-theme-gold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          {chip.label[lang]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Perfumes Selection Grid */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                {filteredPickerPerfumes.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {filteredPickerPerfumes.map((perfume) => {
                      const alreadyInSlotsCount = slots.filter(
                        (s) => s === perfume.sku
                      ).length;
                      const isRefMatch = referenceMatchedSkus.has(perfume.sku);
                      const perfProf = getPerfumeProfile(perfume);

                      const availableForSize = isBottleSizeAvailable(activeBuilderSize, perfume);
                      return (
                        <button
                          key={perfume.sku}
                          type="button"
                          aria-disabled={!availableForSize}
                          onClick={() =>
                            availableForSize
                              ? handleSelectPerfumeForSlot(perfume.sku)
                              : triggerUnavailableSizeNotice(activeBuilderSize)
                          }
                          className={`group text-start rounded-2xl border p-2.5 transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col gap-2 ${
                            !availableForSize
                              ? 'border-theme/50 bg-theme-card/50 opacity-55'
                              : alreadyInSlotsCount > 0
                                ? 'border-[#D4AF37] bg-theme-badge'
                                : 'border-theme bg-theme-card hover:border-theme-strong'
                          }`}
                        >
                          <div className="relative arch-niche mh-arch-sheen aspect-[3/4] w-full overflow-hidden border border-[#D4AF37]/45">
                            <LuxuryStudioStage shelfHeightClass="h-[24%]" />
                            <div className="relative z-[2] w-full h-full">
                              <PerfumeImage
                                perfume={perfume}
                                theme={theme}
                                customAssets={customAssets}
                                alt={perfume.imageAlt?.[lang] || perfume.name}
                                noBackdrop
                                padWhenNoBackdrop
                                bottlePaddingClass="px-[12%] pt-[8%] pb-[10%]"
                                className="w-full h-full object-contain object-bottom group-hover:scale-106 transition-transform duration-500"
                              />
                            </div>
                            {alreadyInSlotsCount > 0 && (
                              <span className="absolute top-2 end-2 z-20 w-6 h-6 rounded-full bg-[#D4AF37] text-[#050505] text-[10px] font-extrabold flex items-center justify-center shadow">
                                ×{alreadyInSlotsCount}
                              </span>
                            )}
                          </div>

                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                              <span className="text-theme-gold truncate">
                                {getCategoryLabel(perfume.category)}
                              </span>
                              <span className="text-theme-muted tabular-nums shrink-0">
                                {isRefMatch
                                  ? lang === 'ar'
                                    ? 'مطابق لبحثك'
                                    : lang === 'fr'
                                      ? 'Proche'
                                      : 'Match'
                                  : `${perfProf.longevityScore}/5`}
                              </span>
                            </div>
                            <div className="font-serif-luxury text-sm font-bold text-theme-primary leading-snug line-clamp-1">
                              {getPerfumeDisplayName(perfume, lang)}
                            </div>
                            <div className="text-[10px] text-theme-muted line-clamp-1">
                              {perfume.top[lang]}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-xs sm:text-sm text-theme-muted">
                    {translate(lang, 'emptySearchTitle')}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
