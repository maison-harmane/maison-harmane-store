import { useMemo, useState } from 'react';
import {
  Check,
  Gift,
  Layers,
  ShoppingBag,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PERFUMES,
  STORE_CONFIG,
  getDisplaySku,
  getPerfumeAccords,
  getPerfumeBySku,
  getPerfumeProfile,
  getPerfumeSizePrice,
} from '../data/products';
import type {
  BottleSize,
  CustomAssetsMap,
  Language,
  Perfume,
  Theme,
} from '../types/store';
import {
  getDefaultAvailableSize,
  isSizeAvailableForAllPerfumes,
  resolveAvailableSize,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { PerfumeImage } from './BrandVisuals';
import {
  LUXURY_EASE,
  MaskedEditorialReveal,
  RevealSection,
  TiltBottleCard,
} from './LuxuryMotion';

/* ============================================================================
 * 1. INTERACTIVE LAYERING LAB (مختبر مزج العطور التفاعلي — Haute Parfumerie)
 * ========================================================================== */

interface LayeringPreset {
  id: string;
  baseSku: string;
  topSku: string;
  label: Record<Language, string>;
}

const LAYERING_PRESETS: LayeringPreset[] = [
  {
    id: 'royal_oud_vanilla',
    baseSku: 'MH-TOM-06',
    topSku: 'MH-BAC-32',
    label: {
      ar: 'عود ملكي × زعفران عنبري',
      fr: 'Oud Royal × Safran Ambré',
      en: 'Royal Oud × Saffron Amber',
    },
  },
  {
    id: 'velvet_gourmand',
    baseSku: 'MH-KHA-12',
    topSku: 'MH-KAY-16',
    label: {
      ar: 'دفء التوابل × فانيلا مخملية',
      fr: 'Épices Chaudes × Vanille Velours',
      en: 'Warm Spices × Velvet Vanilla',
    },
  },
  {
    id: 'executive_aura',
    baseSku: 'MH-CRE-02',
    topSku: 'MH-BLE-01',
    label: {
      ar: 'هيبة خشبية × انتعاش حمضي',
      fr: 'Boisé Noble × Agrumes Frais',
      en: 'Noble Woods × Crisp Citrus',
    },
  },
  {
    id: 'feminine_radiance',
    baseSku: 'MH-YSL-18',
    topSku: 'MH-COC-22',
    label: {
      ar: 'إشراقة زهرية × أناقة باريسية',
      fr: 'Éclat Floral × Élégance Parisienne',
      en: 'Floral Glow × Parisian Chic',
    },
  },
];

interface InteractiveLayeringLabSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  onOpenProduct: (sku: string) => void;
  onAddLayeringDuo: (base: Perfume, top: Perfume, size: BottleSize) => void;
}

export function InteractiveLayeringLabSection({
  lang,
  theme,
  customAssets,
  onOpenProduct,
  onAddLayeringDuo,
}: InteractiveLayeringLabSectionProps) {
  useStoreSizeAvailability();
  const [baseSku, setBaseSku] = useState<string>('MH-TOM-06');
  const [topSku, setTopSku] = useState<string>('MH-BAC-32');
  const [duoSize, setDuoSize] = useState<BottleSize>('30ml');

  const basePerfume = getPerfumeBySku(baseSku) || PERFUMES[0];
  const topPerfume =
    getPerfumeBySku(topSku) ||
    PERFUMES.find((p) => p.sku !== basePerfume.sku) ||
    PERFUMES[1];

  const duoPair = [basePerfume, topPerfume];
  const activeDuoSize: BottleSize = isSizeAvailableForAllPerfumes(duoSize, duoPair)
    ? duoSize
    : (['30ml', '50ml', '100ml'] as BottleSize[]).find((sz) =>
        isSizeAvailableForAllPerfumes(sz, duoPair)
      ) || resolveAvailableSize(duoSize, basePerfume);

  const harmony = useMemo(() => {
    const baseAcc = getPerfumeAccords(basePerfume);
    const topAcc = getPerfumeAccords(topPerfume);
    const baseProf = getPerfumeProfile(basePerfume);
    const topProf = getPerfumeProfile(topPerfume);

    if (basePerfume.sku === topPerfume.sku) {
      return {
        score: 82,
        verdict: {
          ar: 'تعزيز أحادي مركز — اختر عطرين مختلفين لخلق توقيع فريد متعدد الطبقات.',
          fr: 'Intensification solo — choisissez 2 créations distinctes pour une signature unique.',
          en: 'Single-scent boost — pick 2 different scents to craft a custom multi-layer signature.',
        },
        longevityCombined: baseProf.longevityHours,
      };
    }

    const baseIds = new Set(baseAcc.map((a) => a.id));
    const sharedCount = topAcc.filter((a) => baseIds.has(a.id)).length;
    const contrastingTime = baseProf.bestTime !== topProf.bestTime;
    const rawScore = 84 + Math.min(8, sharedCount * 3) + (contrastingTime ? 5 : 2);
    const score = Math.min(98, rawScore);

    const verdict: Record<Language, string> = contrastingTime
      ? {
          ar: 'توازن عبقري بين عمق القاعدة وإشراقة الطبقة العلوية — يمنحك توقيعاً خاصاً يلفت الانتباه من الصباح حتى المساء.',
          fr: 'Équilibre remarquable entre profondeur de fond et éclat en tête — une signature sur-mesure du matin au soir.',
          en: 'Remarkable contrast between a deep base anchor and luminous top aura — a bespoke trail from day to night.',
        }
      : {
          ar: 'تناغم متكامل بين عائلات عطرية متقاربة — يضاعف الفوحان والثبات بطبقات غنية ومخملية.',
          fr: 'Harmonie naturelle entre accords complémentaires — intensifie la tenue et crée un sillage velouté.',
          en: 'Seamless synergy between complementary accords — amplifies longevity into a rich velvety trail.',
        };

    return {
      score,
      verdict,
      longevityCombined:
        baseProf.longevityPct >= 92 || topProf.longevityPct >= 92
          ? '18–24h+'
          : '14–20h',
    };
  }, [basePerfume, topPerfume]);

  const duoTotal =
    getPerfumeSizePrice(basePerfume, activeDuoSize) +
    getPerfumeSizePrice(topPerfume, activeDuoSize);
  const freeShipUnlocked = duoTotal >= STORE_CONFIG.freeShippingThreshold;

  return (
    <section
      id="layeringLabSection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <RevealSection className="text-center max-w-3xl mx-auto space-y-2.5">
          <div className="inline-flex items-center justify-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
            <Layers className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'مختبر مزج العطور التفاعلي · Layering Lab'
                : lang === 'fr'
                  ? 'Laboratoire de Layering Sur-Mesure'
                  : 'Interactive Fragrance Layering Lab'}
            </span>
          </div>
          <MaskedEditorialReveal>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl font-bold text-theme-primary [text-wrap:balance]">
              {lang === 'ar'
                ? 'ابتكر توقيعك العطري الخاص بمزج عطرين من دار حرمن'
                : lang === 'fr'
                  ? 'Créez Votre Signature Unique en Superposant Deux Extraits'
                  : 'Craft Your Bespoke Signature by Layering Two Extraits'}
            </h2>
          </MaskedEditorialReveal>
          <p className="text-xs sm:text-base text-theme-secondary leading-relaxed">
            {lang === 'ar'
              ? 'فن التطيب الملكي (Layering): رشّ عطر القاعدة أولاً ثم أضف فوقه طبقة العطر الثاني للحصول على رائحة نادرة لا تشبه أحداً.'
              : lang === 'fr'
                ? 'L’art du layering : vaporisez d’abord votre base profonde puis superposez un second parfum pour un sillage rare.'
                : 'The art of royal layering: spray your base anchor first, then mist a second scent above to create an unmistakable aura.'}
          </p>
        </RevealSection>

        {/* Quick Curated Duo Presets */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {LAYERING_PRESETS.map((preset) => {
            const active =
              basePerfume.sku === preset.baseSku && topPerfume.sku === preset.topSku;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setBaseSku(preset.baseSku);
                  setTopSku(preset.topSku);
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-md'
                    : 'border-theme bg-theme-card text-theme-secondary hover:border-[#D4AF37]/60 hover:text-theme-gold'
                }`}
              >
                {preset.label[lang]}
              </button>
            );
          })}
        </div>

        {/* Main Studio Grid */}
        <div className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-8 lg:p-10 shadow-luxury luxury-glow-border grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Visual Dual Golden Moroccan Arches Stage */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-5 relative items-end">
              {/* Animated Golden Fusion Emblem in Center */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-[#D4AF37] bg-[#090806]/90 text-[#F3D77D] flex items-center justify-center shadow-[0_0_24px_rgba(212,175,55,0.45)]"
              >
                <span className="font-serif-luxury text-lg font-bold">+</span>
              </div>

              {/* Base Anchor Arch */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-extrabold text-theme-gold text-center uppercase tracking-wider">
                  {lang === 'ar'
                    ? 'الطبقة 1 · القاعدة'
                    : lang === 'fr'
                      ? 'Couche 1 · Base'
                      : 'Layer 1 · Base'}
                </div>
                <TiltBottleCard maxTilt={4} className="arch-niche">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(basePerfume.sku)}
                    className="group relative block w-full aspect-[3/4] arch-niche mh-gold-rim mh-arch-sheen border-2 border-[#D4AF37]/70 overflow-hidden cursor-pointer"
                  >
                    <PerfumeImage
                      perfume={basePerfume}
                      customAssets={customAssets}
                      alt={basePerfume.name}
                      className="w-full h-full object-cover object-center mh-arch-cinema group-hover:scale-105 transition-transform duration-700"
                      theme={theme}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1.5 arch-niche border border-[#F3D77D]/35 z-10"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-10"
                    />
                    <div className="absolute inset-x-2 bottom-2.5 z-20 text-center">
                      <div className="font-serif-luxury text-xs sm:text-sm font-bold text-white truncate">
                        {basePerfume.name}
                      </div>
                      <div className="text-[10px] font-mono text-[#F3D77D]" dir="ltr">
                        {getDisplaySku(basePerfume)}
                      </div>
                    </div>
                  </button>
                </TiltBottleCard>
                <select
                  aria-label="Choose Base Perfume"
                  value={basePerfume.sku}
                  onChange={(e) => setBaseSku(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                >
                  {PERFUMES.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.name} ({getDisplaySku(p)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Top Aura Arch */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-extrabold text-theme-gold text-center uppercase tracking-wider">
                  {lang === 'ar'
                    ? 'الطبقة 2 · الهالة'
                    : lang === 'fr'
                      ? 'Couche 2 · Voile'
                      : 'Layer 2 · Top Aura'}
                </div>
                <TiltBottleCard maxTilt={4} className="arch-niche">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(topPerfume.sku)}
                    className="group relative block w-full aspect-[3/4] arch-niche mh-gold-rim mh-arch-sheen border-2 border-[#D4AF37]/70 overflow-hidden cursor-pointer"
                  >
                    <PerfumeImage
                      perfume={topPerfume}
                      customAssets={customAssets}
                      alt={topPerfume.name}
                      className="w-full h-full object-cover object-center mh-arch-cinema group-hover:scale-105 transition-transform duration-700"
                      theme={theme}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1.5 arch-niche border border-[#F3D77D]/35 z-10"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-10"
                    />
                    <div className="absolute inset-x-2 bottom-2.5 z-20 text-center">
                      <div className="font-serif-luxury text-xs sm:text-sm font-bold text-white truncate">
                        {topPerfume.name}
                      </div>
                      <div className="text-[10px] font-mono text-[#F3D77D]" dir="ltr">
                        {getDisplaySku(topPerfume)}
                      </div>
                    </div>
                  </button>
                </TiltBottleCard>
                <select
                  aria-label="Choose Top Aura Perfume"
                  value={topPerfume.sku}
                  onChange={(e) => setTopSku(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                >
                  {PERFUMES.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.name} ({getDisplaySku(p)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Right: Live Olfactory Harmony Meter + Combined Pyramid + 1-Click Duo Purchase */}
          <div className="lg:col-span-6 space-y-5">
            {/* Harmony Score Meter */}
            <div className="rounded-2xl border border-[#D4AF37]/45 bg-theme-elevated p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold text-theme-muted uppercase tracking-wider">
                    {lang === 'ar'
                      ? 'درجة التناغم العطري'
                      : lang === 'fr'
                        ? 'Indice d’Harmonie Olfactive'
                        : 'Olfactory Harmony Score'}
                  </div>
                  <div className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary mt-0.5">
                    {basePerfume.name} + {topPerfume.name}
                  </div>
                </div>
                <div className="text-end shrink-0 tabular-nums">
                  <div className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-gold leading-none">
                    {harmony.score}%
                  </div>
                  <div className="text-[10px] font-bold text-emerald-500 mt-1">
                    {lang === 'ar'
                      ? `ثبات مركّب ${harmony.longevityCombined}`
                      : `Trail ${harmony.longevityCombined}`}
                  </div>
                </div>
              </div>

              <div className="h-2 rounded-full bg-theme-input border border-theme overflow-hidden">
                <motion.div
                  key={`${basePerfume.sku}-${topPerfume.sku}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${harmony.score}%` }}
                  transition={{ duration: 0.65, ease: LUXURY_EASE }}
                  className="h-full rounded-full bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F5DC84]"
                />
              </div>

              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {harmony.verdict[lang]}
              </p>
            </div>

            {/* Combined Olfactory Architecture */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-1">
                <div className="font-extrabold text-theme-gold text-[11px]">
                  {lang === 'ar'
                    ? 'الافتتاحية المشتركة'
                    : lang === 'fr'
                      ? 'Ouverture Fusionnée'
                      : 'Merged Opening'}
                </div>
                <p className="text-theme-secondary leading-relaxed line-clamp-2">
                  {topPerfume.top[lang]}
                </p>
              </div>
              <div className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-1">
                <div className="font-extrabold text-theme-gold text-[11px]">
                  {lang === 'ar'
                    ? 'قلب المزيج'
                    : lang === 'fr'
                      ? 'Cœur du Duo'
                      : 'Heart Accord'}
                </div>
                <p className="text-theme-secondary leading-relaxed line-clamp-2">
                  {basePerfume.heart[lang]} · {topPerfume.heart[lang]}
                </p>
              </div>
              <div className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-1">
                <div className="font-extrabold text-theme-gold text-[11px]">
                  {lang === 'ar'
                    ? 'قاعدة الثبات العميقة'
                    : lang === 'fr'
                      ? 'Sillage de Fond'
                      : 'Deep Drydown'}
                </div>
                <p className="text-theme-secondary leading-relaxed line-clamp-2">
                  {basePerfume.base[lang]}
                </p>
              </div>
            </div>

            {/* Size Selector + Buy Duo CTA */}
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                  const available = isSizeAvailableForAllPerfumes(sz, duoPair);
                  const active = available && activeDuoSize === sz;
                  const price2 =
                    getPerfumeSizePrice(basePerfume, sz) +
                    getPerfumeSizePrice(topPerfume, sz);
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
                        setDuoSize(sz);
                      }}
                      className={`py-2.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] font-extrabold'
                          : available
                            ? 'border-theme bg-theme-elevated text-theme-primary hover:border-theme-strong font-bold'
                            : 'border-theme/60 bg-theme-elevated/45 text-theme-muted/65 opacity-60 hover:border-[#D4AF37]/40 font-bold'
                      }`}
                    >
                      <div className="text-xs">2 × {sz}</div>
                      <div
                        className={`text-[11px] ${
                          active
                            ? 'text-[#050505]/80'
                            : available
                              ? 'text-theme-gold'
                              : 'text-theme-muted'
                        }`}
                      >
                        {price2} MAD
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onAddLayeringDuo(basePerfume, topPerfume, activeDuoSize)}
                className="w-full btn-gold btn-gold-shimmer min-h-[52px] px-5 py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-xl cursor-pointer tabular-nums"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? `أضف ثنائي المزج للسلة (2 × ${activeDuoSize}) · ${duoTotal} MAD`
                    : lang === 'fr'
                      ? `Ajouter le Duo Layering (2 × ${activeDuoSize}) · ${duoTotal} MAD`
                      : `Add Layering Duo to Bag (2 × ${activeDuoSize}) · ${duoTotal} MAD`}
                </span>
              </button>

              {freeShipUnlocked && (
                <div className="text-center text-[11px] font-bold text-emerald-500">
                  {lang === 'ar'
                    ? '✓ هذا الثنائي يؤهلك للتوصيل المجاني لجميع مدن المغرب'
                    : lang === 'fr'
                      ? '✓ Ce duo débloque la livraison gratuite partout au Maroc'
                      : '✓ This duo qualifies for Free Nationwide Delivery'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. ROYAL GIFT CONCIERGE (Live Gift Card Studio) + 3-TAP GIFT ADVISOR
 * ========================================================================== */

type GiftRecipient = 'men' | 'women' | 'unisex';
type GiftVibe = 'oud' | 'vanilla' | 'fresh' | 'musk';
type GiftBudget = 'single' | 'discovery' | 'pack4';

const GIFT_RECOMMENDATIONS: Record<
  GiftRecipient,
  Record<GiftVibe, { sku: string; reason: Record<Language, string> }>
> = {
  men: {
    oud: {
      sku: 'MH-TOM-06',
      reason: {
        ar: 'عود ملكي فاخر بحضور واثق يليق بالمناسبات الراقية والهدايا الفخمة.',
        fr: 'Un oud boisé noble et charismatique, idéal pour un cadeau prestigieux.',
        en: 'Noble smoky oud with commanding poise — an unforgettable luxury gift.',
      },
    },
    vanilla: {
      sku: 'MH-STR-11',
      reason: {
        ar: 'دفء التوابل والفانيلا والكستناء المحمصة — عطر جذاب محبوب على نطاق واسع.',
        fr: 'Vanille chaude et épices addictives — un grand favori pour offrir.',
        en: 'Warm chestnut, spices, and smooth vanilla — universally adored.',
      },
    },
    fresh: {
      sku: 'MH-CRE-02',
      reason: {
        ar: 'الانتعاش الفاكهي مع الأخشاب الفاخرة — خيار آمن وراقٍ لكل رجل.',
        fr: 'Fraîcheur fruitée et bois nobles — une valeur sûre d’exception.',
        en: 'Crisp bergamot and noble woods — a refined, safe signature gift.',
      },
    },
    musk: {
      sku: 'MH-BLE-01',
      reason: {
        ar: 'توازن مثالي بين النظافة العطرية والأناقة اليومية الهادئة.',
        fr: 'Équilibre impeccable entre fraîcheur propre et élégance quotidienne.',
        en: 'Effortless balance of crisp elegance and clean daily sophistication.',
      },
    },
  },
  women: {
    oud: {
      sku: 'MH-LIN-24',
      reason: {
        ar: 'غموض أنثوي راقٍ يجمع الزهور البيضاء بقاعدة خشبية دافئة وثابتة.',
        fr: 'Fleurs blanches mystérieuses sur fond boisé intense et raffiné.',
        en: 'Captivating white florals over a warm, long-lasting woody base.',
      },
    },
    vanilla: {
      sku: 'MH-KAY-16',
      reason: {
        ar: 'فانيلا مخملية وسكر بني فاخر — من أكثر الهدايا النسائية طلباً.',
        fr: 'Vanille veloutée et sucre brun — un coup de cœur absolu en cadeau.',
        en: 'Velvety vanilla and amber warmth — a perennial gifting favorite.',
      },
    },
    fresh: {
      sku: 'MH-COC-22',
      reason: {
        ar: 'إشراقة برتقال وياسمين أنيقة تناسب الصباح والمناسبات الراقية.',
        fr: 'Agrumes lumineux et jasmin chic — raffinement intemporel.',
        en: 'Sparkling citrus and luminous jasmine for effortless Parisian grace.',
      },
    },
    musk: {
      sku: 'MH-YSL-18',
      reason: {
        ar: 'لافندر وزهر البرتقال مع لمسة فانيلا ناعمة تترك أثراً أنثوياً لا يُنسى.',
        fr: 'Lavande, fleur d’oranger et douceur vanillée d’une élégance rare.',
        en: 'Orange blossom, lavender, and soft musk with unmistakable grace.',
      },
    },
  },
  unisex: {
    oud: {
      sku: 'MH-BAC-32',
      reason: {
        ar: 'زعفران وعنبر كريستالي فاخر — أيقونة عالمية تليق بأرقى الهدايا.',
        fr: 'Safran lumineux et ambre cristallin — icône absolue du cadeau.',
        en: 'Luminous saffron and crystalline amber — an iconic luxury gift.',
      },
    },
    vanilla: {
      sku: 'MH-KHA-12',
      reason: {
        ar: 'قرفة وتمر وفانيلا غنية — هدية دافئة تعبّر عن الكرم والذوق الرفيع.',
        fr: 'Cannelle, dattes et vanille riche — chaleur et raffinement oriental.',
        en: 'Rich spiced dates and creamy vanilla — warm hospitality in a bottle.',
      },
    },
    fresh: {
      sku: 'MH-IMP-27',
      reason: {
        ar: 'أناقة خشبية منعشة وعصرية تناسب الرجال والنساء على حد سواء.',
        fr: 'Élégance boisée fraîche et moderne, parfaitement mixte.',
        en: 'Crisp, modern aromatic woods crafted to shine on everyone.',
      },
    },
    musk: {
      sku: 'MH-ERB-31',
      reason: {
        ar: 'فواكه مشرقة مع مسك أبيض ناعم وفانيلا راقية تدوم طويلاً.',
        fr: 'Fruits lumineux et musc blanc soyeux à la tenue remarquable.',
        en: 'Radiant fruits cushioned in silky white musk and soft amber.',
      },
    },
  },
};

const QUICK_GIFT_MESSAGES: Array<Record<Language, string>> = [
  {
    ar: 'كل عام وأنت بخير، عطر يليق بحضورك الراقي.',
    fr: 'Un parfum d’exception à la hauteur de votre élégance.',
    en: 'An exceptional scent crafted to match your timeless elegance.',
  },
  {
    ar: 'هدية من القلب، لتبقى الذكرى عالقة مع كل رشة.',
    fr: 'Un cadeau venu du cœur, pour un souvenir à chaque vaporisation.',
    en: 'A gift from the heart — a cherished memory in every spritz.',
  },
  {
    ar: 'مبارك لكم، وأسأل الله أن يديم أفراحكم بالخير والبركة.',
    fr: 'Toutes nos félicitations et nos vœux les plus chaleureux.',
    en: 'Warmest congratulations and heartfelt wishes for joy ahead.',
  },
];

interface RoyalGiftConciergeAndAdvisorSectionProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  savedGiftNote: string;
  onSaveGiftNote: (note: string) => void;
  onOpenProduct: (sku: string) => void;
  onQuickAddPerfume: (perfume: Perfume, size: BottleSize) => void;
  onScrollToPacks: () => void;
  onScrollToDiscoveryBox: () => void;
}

export function RoyalGiftConciergeAndAdvisorSection({
  lang,
  theme,
  customAssets,
  savedGiftNote,
  onSaveGiftNote,
  onOpenProduct,
  onQuickAddPerfume,
  onScrollToPacks,
  onScrollToDiscoveryBox,
}: RoyalGiftConciergeAndAdvisorSectionProps) {
  useStoreSizeAvailability();
  // 3-Tap Gift Advisor State
  const [recipient, setRecipient] = useState<GiftRecipient>('women');
  const [vibe, setVibe] = useState<GiftVibe>('vanilla');
  const [budget, setBudget] = useState<GiftBudget>('single');

  // Royal Gift Card Live Preview State
  const [giftTo, setGiftTo] = useState('');
  const [giftFrom, setGiftFrom] = useState('');
  const [giftMessage, setGiftMessage] = useState(
    savedGiftNote || QUICK_GIFT_MESSAGES[0][lang]
  );
  const [includeRoyalWrap, setIncludeRoyalWrap] = useState(true);
  const [justSavedCard, setJustSavedCard] = useState(false);

  const recommendedMeta = GIFT_RECOMMENDATIONS[recipient][vibe];
  const recommendedPerfume =
    getPerfumeBySku(recommendedMeta.sku) || PERFUMES[0];
  const recommendedSize = getDefaultAvailableSize(recommendedPerfume);
  const recommendedPrice = getPerfumeSizePrice(recommendedPerfume, recommendedSize);

  const handleSaveCard = () => {
    const parts: string[] = [];
    if (includeRoyalWrap) {
      parts.push(
        lang === 'ar'
          ? '[تغليف هدية ملكي]'
          : lang === 'fr'
            ? '[Coffret Cadeau Royal]'
            : '[Royal Gift Wrap]'
      );
    }
    if (giftTo.trim()) {
      parts.push(
        lang === 'ar'
          ? `إلى: ${giftTo.trim()}`
          : lang === 'fr'
            ? `Pour : ${giftTo.trim()}`
            : `To: ${giftTo.trim()}`
      );
    }
    if (giftMessage.trim()) {
      parts.push(`«${giftMessage.trim()}»`);
    }
    if (giftFrom.trim()) {
      parts.push(
        lang === 'ar'
          ? `من: ${giftFrom.trim()}`
          : lang === 'fr'
            ? `De : ${giftFrom.trim()}`
            : `From: ${giftFrom.trim()}`
      );
    }
    const formatted = parts.join(' · ');
    if (!formatted) return;
    onSaveGiftNote(formatted);
    setJustSavedCard(true);
    window.setTimeout(() => setJustSavedCard(false), 2600);
  };

  return (
    <section
      id="royalGiftConciergeSection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-elevated scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <RevealSection className="text-center max-w-3xl mx-auto space-y-2.5">
          <div className="inline-flex items-center justify-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
            <Gift className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'كونسيرج الهدايا الملكي · Royal Gift Atelier'
                : lang === 'fr'
                  ? 'Conciergerie Cadeaux & Carte Personnalisée'
                  : 'Royal Gift Concierge & 3-Tap Advisor'}
            </span>
          </div>
          <MaskedEditorialReveal>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl font-bold text-theme-primary [text-wrap:balance]">
              {lang === 'ar'
                ? 'اختر الهدية المثالية في 3 نقرات واصنع بطاقة إهدائك'
                : lang === 'fr'
                  ? 'Trouvez le Cadeau Idéal en 3 Clics & Créez Votre Carte'
                  : 'Find the Perfect Gift in 3 Taps & Preview Your Gift Card'}
            </h2>
          </MaskedEditorialReveal>
        </RevealSection>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* LEFT: 3-TAP GIFT ADVISOR */}
          <div className="lg:col-span-6 rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-7 shadow-luxury flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl border border-[#D4AF37]/60 bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                  <Wand2 className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-serif-luxury text-xl font-bold text-theme-primary">
                    {lang === 'ar'
                      ? 'مستشار الهدايا السريع (3 نقرات)'
                      : lang === 'fr'
                        ? 'Conseiller Cadeau en 3 Clics'
                        : '3-Tap Quick Gift Advisor'}
                  </h3>
                  <p className="text-xs text-theme-muted">
                    {lang === 'ar'
                      ? 'حدد لمن الهدية والذوق والميزانية لتحصل على اقتراح فوري'
                      : lang === 'fr'
                        ? 'Choisissez destinataire, style et budget pour une recommandation immédiate'
                        : 'Pick recipient, scent mood, and budget for an instant match'}
                  </p>
                </div>
              </div>

              {/* Step 1: Recipient */}
              <div className="space-y-2">
                <div className="text-[11px] font-extrabold text-theme-gold uppercase tracking-wider">
                  {lang === 'ar'
                    ? '1. لمن هذه الهدية؟'
                    : lang === 'fr'
                      ? '1. Pour qui est ce cadeau ?'
                      : '1. Who is this gift for?'}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'men', ar: 'له (رجالي)', fr: 'Pour Lui', en: 'For Him' },
                      { id: 'women', ar: 'لها (نسائي)', fr: 'Pour Elle', en: 'For Her' },
                      { id: 'unisex', ar: 'للجنسين', fr: 'Mixte', en: 'Unisex' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRecipient(opt.id)}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        recipient === opt.id
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                      }`}
                    >
                      {opt[lang]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Scent Vibe */}
              <div className="space-y-2">
                <div className="text-[11px] font-extrabold text-theme-gold uppercase tracking-wider">
                  {lang === 'ar'
                    ? '2. الذوق العطري المفضل:'
                    : lang === 'fr'
                      ? '2. Style olfactif préféré :'
                      : '2. Preferred scent vibe:'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: 'oud',
                        ar: 'عود وعنبر ملكي',
                        fr: 'Oud & Ambre Royal',
                        en: 'Royal Oud & Amber',
                      },
                      {
                        id: 'vanilla',
                        ar: 'فانيلا ودفء مخملي',
                        fr: 'Vanille & Chaleur',
                        en: 'Warm Velvet Vanilla',
                      },
                      {
                        id: 'fresh',
                        ar: 'انتعاش وحمضيات',
                        fr: 'Fraîcheur & Agrumes',
                        en: 'Crisp Citrus Fresh',
                      },
                      {
                        id: 'musk',
                        ar: 'مسك وزهور ناعمة',
                        fr: 'Musc & Fleurs Douces',
                        en: 'Soft Musk & Florals',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVibe(opt.id)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        vibe === opt.id
                          ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                      }`}
                    >
                      {opt[lang]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 3: Budget */}
              <div className="space-y-2">
                <div className="text-[11px] font-extrabold text-theme-gold uppercase tracking-wider">
                  {lang === 'ar'
                    ? '3. الميزانية المقترحة:'
                    : lang === 'fr'
                      ? '3. Votre budget cadeau :'
                      : '3. Gift budget:'}
                </div>
                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  {(
                    [
                      {
                        id: 'single',
                        ar: '50–120 درهم',
                        fr: '50–120 MAD',
                        en: '50–120 MAD',
                      },
                      {
                        id: 'discovery',
                        ar: '130 درهم (10 عطور)',
                        fr: '130 MAD (10×5ml)',
                        en: '130 MAD (10×5ml)',
                      },
                      {
                        id: 'pack4',
                        ar: '200+ درهم (باقة)',
                        fr: '200+ MAD (Pack 4)',
                        en: '200+ MAD (Pack 4)',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBudget(opt.id)}
                      className={`py-2.5 px-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                        budget === opt.id
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                      }`}
                    >
                      {opt[lang]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Instant Tailored Result Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${recipient}-${vibe}-${budget}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: LUXURY_EASE }}
                className="rounded-2xl border border-[#D4AF37]/55 bg-theme-elevated p-4 flex flex-col sm:flex-row items-center gap-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenProduct(recommendedPerfume.sku)}
                  className="w-24 h-30 shrink-0 arch-niche mh-arch-sheen border-2 border-[#D4AF37]/70 overflow-hidden relative cursor-pointer"
                >
                  <PerfumeImage
                    perfume={recommendedPerfume}
                    customAssets={customAssets}
                    alt={recommendedPerfume.name}
                    className="w-full h-full object-cover object-center"
                    theme={theme}
                  />
                </button>

                <div className="flex-1 min-w-0 space-y-2 text-center sm:text-start">
                  <div className="text-[10px] font-extrabold text-theme-gold uppercase tracking-wider">
                    {budget === 'discovery'
                      ? lang === 'ar'
                        ? 'اقتراح مضمون بدون مخاطرة'
                        : lang === 'fr'
                          ? 'Zéro risque — 10 découvertes'
                          : 'Zero-Risk Luxury Choice'
                      : budget === 'pack4'
                        ? lang === 'ar'
                          ? 'هدية ملكية + توصيل مجاني'
                          : lang === 'fr'
                            ? 'Coffret Royal + Livraison Gratuite'
                            : 'Royal Pack + Free Shipping'
                        : lang === 'ar'
                          ? 'الاختيار الأمثل من دار حرمن'
                          : lang === 'fr'
                            ? 'Notre Recommandation Signature'
                            : 'Our Signature Recommendation'}
                  </div>
                  <div className="font-serif-luxury text-lg font-bold text-theme-primary">
                    {budget === 'discovery'
                      ? lang === 'ar'
                        ? 'صندوق التجربة الملكي (10 عطور × 5ml)'
                        : lang === 'fr'
                          ? 'Coffret Découverte Royal (10 × 5ml)'
                          : 'Royal Discovery Box (10 × 5ml)'
                      : budget === 'pack4'
                        ? lang === 'ar'
                          ? `باقة 4 عطور تبدأ بـ ${recommendedPerfume.name}`
                          : lang === 'fr'
                            ? `Pack 4 Parfums avec ${recommendedPerfume.name}`
                            : `4-Bottle Royal Pack led by ${recommendedPerfume.name}`
                        : `${recommendedPerfume.name} · ${recommendedSize} Extrait`}
                  </div>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    {budget === 'discovery'
                      ? lang === 'ar'
                        ? 'يمنح صاحب الهدية حرية تجربة 10 عطور فاخرة بـ 130 درهم فقط — مثالي إذا لم تكن متأكداً من ذوقه الدقيق.'
                        : lang === 'fr'
                          ? 'Permet de découvrir 10 créations Extrait pour 130 MAD — idéal si vous hésitez sur son goût.'
                          : 'Lets your recipient explore 10 Extraits for 130 MAD — ideal when unsure of their exact taste.'
                      : recommendedMeta.reason[lang]}
                  </p>
                  <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-2">
                    {budget === 'single' ? (
                      <button
                        type="button"
                        onClick={() =>
                          onQuickAddPerfume(recommendedPerfume, recommendedSize)
                        }
                        className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar'
                            ? `أضف ${recommendedSize} للسلة · ${recommendedPrice} MAD`
                            : `Add ${recommendedSize} · ${recommendedPrice} MAD`}
                        </span>
                      </button>
                    ) : budget === 'discovery' ? (
                      <button
                        type="button"
                        onClick={onScrollToDiscoveryBox}
                        className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar'
                            ? 'خصّص صندوق الـ 10 عطور (130 MAD)'
                            : lang === 'fr'
                              ? 'Composer le Coffret 10×5ml (130 MAD)'
                              : 'Build 10×5ml Box (130 MAD)'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onScrollToPacks}
                        className="btn-gold px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar'
                            ? 'اختر باقة 4 عطور (ابتداءً من 200 MAD)'
                            : lang === 'fr'
                              ? 'Composer le Pack 4 (dès 200 MAD)'
                              : 'Build 4-Perfume Pack (from 200 MAD)'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* RIGHT: ROYAL GIFT CARD LIVE STUDIO */}
          <div className="lg:col-span-6 rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-7 shadow-luxury flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif-luxury text-xl font-bold text-theme-primary">
                    {lang === 'ar'
                      ? 'بطاقة الإهداء الملكية (معاينة حية)'
                      : lang === 'fr'
                        ? 'Carte Cadeau Royale (Aperçu en Direct)'
                        : 'Royal Gift Card Studio (Live Preview)'}
                  </h3>
                  <p className="text-xs text-theme-muted">
                    {lang === 'ar'
                      ? 'اكتب رسالتك وشاهد شكل البطاقة التي ستصل داخل طلبيتك مجاناً'
                      : lang === 'fr'
                        ? 'Rédigez votre mot doux et visualisez la carte incluse gratuitement'
                        : 'Write your dedication and preview the complimentary card included in your box'}
                  </p>
                </div>
              </div>

              {/* Live Calligraphy Luxury Card Preview */}
              <div className="relative rounded-2xl border-2 border-[#D4AF37]/65 bg-gradient-to-br from-[#141009] via-[#0B0906] to-[#1A1308] text-[#F5EFE6] p-5 sm:p-6 overflow-hidden shadow-xl">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2 rounded-xl border border-[#D4AF37]/30"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 -end-10 w-36 h-36 rounded-full bg-[#D4AF37]/12 blur-2xl"
                />

                <div className="relative z-10 text-center space-y-3">
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-[9px] font-bold tracking-[0.34em] text-[#D4AF37] uppercase">
                      MAISON
                    </span>
                    <span className="font-serif-luxury text-base font-bold tracking-[0.18em] text-[#F5EFE6] mt-0.5">
                      HARMANE
                    </span>
                  </div>

                  <div className="h-px w-16 mx-auto bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />

                  {giftTo.trim() && (
                    <div className="text-xs font-bold text-[#F3D77D]">
                      {lang === 'ar'
                        ? `إلى: ${giftTo.trim()}`
                        : lang === 'fr'
                          ? `Pour ${giftTo.trim()}`
                          : `For ${giftTo.trim()}`}
                    </div>
                  )}

                  <p className="font-serif-luxury text-base sm:text-lg italic leading-relaxed text-[#F5EFE6] min-h-[52px] flex items-center justify-center px-2">
                    «
                    {giftMessage.trim() ||
                      (lang === 'ar'
                        ? 'اكتب رسالتك هنا لتظهر بالخط الذهبي الأنيق...'
                        : 'Write your heartfelt dedication here...')}
                    »
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-[#D4AF37]/90 pt-2 border-t border-[#D4AF37]/20">
                    <span>
                      {includeRoyalWrap
                        ? lang === 'ar'
                          ? '✦ مع تغليف هدية ملكي'
                          : lang === 'fr'
                            ? '✦ Avec écrin cadeau royal'
                            : '✦ With Royal Gift Wrapping'
                        : lang === 'ar'
                          ? 'بطاقة إهداء دار حرمن'
                          : 'Maison Harmane Gift Card'}
                    </span>
                    <span className="font-bold">
                      {giftFrom.trim()
                        ? lang === 'ar'
                          ? `— ${giftFrom.trim()}`
                          : `— ${giftFrom.trim()}`
                        : 'Extrait de Parfum'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  maxLength={32}
                  value={giftTo}
                  onChange={(e) => setGiftTo(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'إلى (اسم المُهدى إليه)'
                      : lang === 'fr'
                        ? 'Pour (prénom du destinataire)'
                        : 'To (recipient name)'
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                />
                <input
                  type="text"
                  maxLength={32}
                  value={giftFrom}
                  onChange={(e) => setGiftFrom(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'من (اسمك — اختياري)'
                      : lang === 'fr'
                        ? 'De la part de (optionnel)'
                        : 'From (your name — optional)'
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <textarea
                rows={2}
                maxLength={140}
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'اكتب رسالة الإهداء القصيرة...'
                    : lang === 'fr'
                      ? 'Votre message de dédicace...'
                      : 'Write your short gift dedication...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37] resize-none"
              />

              {/* Quick Inspiration Snippets */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_GIFT_MESSAGES.map((snippet, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setGiftMessage(snippet[lang])}
                    className="px-2.5 py-1 rounded-lg border border-theme bg-theme-elevated hover:border-[#D4AF37]/60 text-[11px] text-theme-secondary hover:text-theme-gold transition-colors cursor-pointer truncate max-w-full"
                  >
                    {snippet[lang]}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-theme-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRoyalWrap}
                  onChange={(e) => setIncludeRoyalWrap(e.target.checked)}
                  className="accent-[#D4AF37] w-4 h-4 shrink-0"
                />
                <span>
                  {lang === 'ar'
                    ? 'إضافة تغليف هدية دار حرمن الفاخر (مجاني مع الطلب)'
                    : lang === 'fr'
                      ? 'Inclure l’emballage cadeau Maison Harmane (offert)'
                      : 'Include signature Maison Harmane gift wrap (complimentary)'}
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleSaveCard}
              className={`w-full min-h-[48px] px-5 py-3 rounded-2xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                justSavedCard
                  ? 'bg-emerald-500 text-white'
                  : 'btn-gold btn-gold-shimmer shadow-lg'
              }`}
            >
              {justSavedCard ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'تم إرفاق بطاقة الإهداء بطلبيتك بنجاح ✓'
                      : lang === 'fr'
                        ? 'Carte cadeau jointe à votre commande ✓'
                        : 'Gift Card Attached to Your Order ✓'}
                  </span>
                </>
              ) : (
                <>
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'احفظ بطاقة الإهداء وأرفقها بطلبيتك مجاناً'
                      : lang === 'fr'
                        ? 'Joindre cette carte cadeau gratuitement'
                        : 'Attach This Gift Card to My Order (Free)'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
