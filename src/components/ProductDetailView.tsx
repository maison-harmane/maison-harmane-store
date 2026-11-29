import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Droplets,
  Heart,
  MessageCircle,
  Minus,
  Moon,
  Plus,
  Scale,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Sun,
  Truck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MOROCCAN_CITIES,
  PERFUMES,
  STORE_CONFIG,
  getBottleSlotKey,
  getCityDeliveryEta,
  getCityShippingFee,
  getDisplaySku,
  getPerfumeAccords,
  getPerfumeProfile,
  isCasablancaCity,
  validateMoroccanPhone,
} from '../data/products';
import { translate } from '../data/translations';
import type {
  BottleColor,
  BottleSize,
  CustomAssetsMap,
  CustomerInfo,
  Language,
  Perfume,
  PolicyKey,
  Theme,
} from '../types/store';
import { buildWhatsAppUrl } from '../utils/assetDb';
import { SmartAssetImage } from './BrandVisuals';
import { CityDistrictFields } from './CityDistrictField';
import { LUXURY_EASE, TiltBottleCard } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductDetailViewProps {
  perfume: Perfume;
  lang: Language;
  theme: Theme;
  shippingFee: number;
  defaultGiftNote: string;
  customAssets: CustomAssetsMap;
  isWishlisted: boolean;
  isCompared: boolean;
  onToggleWishlist: (sku: string) => void;
  onToggleCompare: (sku: string) => void;
  onBackToCatalog: () => void;
  onOpenProduct: (sku: string) => void;
  onAddToCart: (
    perfume: Perfume,
    size: BottleSize,
    bottleColor: BottleColor,
    qty: number
  ) => void;
  onSubmitDirectCodOrder: (params: {
    perfume: Perfume;
    size: BottleSize;
    bottleColor: BottleColor;
    qty: number;
    customer: CustomerInfo;
  }) => void;
  onOpenPolicy: (key: PolicyKey) => void;
  onSharePerfume: (perfume: Perfume) => void;
  onStickyBarVisibilityChange?: (visible: boolean) => void;
}

export function ProductDetailView({
  perfume,
  lang,
  theme,
  shippingFee,
  defaultGiftNote,
  customAssets,
  isWishlisted,
  isCompared,
  onToggleWishlist,
  onToggleCompare,
  onBackToCatalog,
  onOpenProduct,
  onAddToCart,
  onSubmitDirectCodOrder,
  onOpenPolicy,
  onSharePerfume,
  onStickyBarVisibilityChange,
}: ProductDetailViewProps) {
  const [size, setSize] = useState<BottleSize>('50ml');
  const [bottleColor, setBottleColor] = useState<BottleColor>(perfume.defaultBottle);
  const [qty, setQty] = useState<number>(1);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [customerCity, setCustomerCity] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [giftNote, setGiftNote] = useState(defaultGiftNote);
  const [agreed, setAgreed] = useState(true);
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);
  const [spraysPerDay, setSpraysPerDay] = useState<number>(6);
  const [etaCity, setEtaCity] = useState<string>('الدار البيضاء');

  const mainBuyCtaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setBottleColor(perfume.defaultBottle);
    setSize('50ml');
    setQty(1);
    setGiftNote(defaultGiftNote);
    setPhoneError(null);
  }, [perfume.sku, perfume.defaultBottle, defaultGiftNote]);

  // Show compact Mobile Sticky Buy Bar only after scrolling past main Add-to-Bag button
  useEffect(() => {
    const target = mainBuyCtaRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const passed = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setShowMobileStickyBar(passed);
      },
      { threshold: 0 }
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      setShowMobileStickyBar(false);
    };
  }, [perfume.sku]);

  useEffect(() => {
    onStickyBarVisibilityChange?.(showMobileStickyBar);
    return () => onStickyBarVisibilityChange?.(false);
  }, [showMobileStickyBar, onStickyBarVisibilityChange]);

  const profile = getPerfumeProfile(perfume);
  const accords = getPerfumeAccords(perfume);
  const unitPrice = STORE_CONFIG.prices[size];
  const subtotal = unitPrice * qty;
  const isFreeShip = subtotal >= STORE_CONFIG.freeShippingThreshold;
  const hasEnteredCity = customerCity.trim().length > 0;
  const computedShipping = isFreeShip
    ? 0
    : hasEnteredCity
      ? getCityShippingFee(customerCity, shippingFee)
      : shippingFee;
  const total = subtotal + computedShipping;

  const totalSpraysMap: Record<BottleSize, number> = {
    '30ml': 350,
    '50ml': 600,
    '100ml': 1200,
  };
  const bottleSprays = totalSpraysMap[size];
  const estimatedDays = Math.max(1, Math.round(bottleSprays / spraysPerDay));
  const costPerDayMad = (unitPrice / estimatedDays).toFixed(2);
  const deliveryEta = getCityDeliveryEta(etaCity);

  const getCategoryLabel = (cat: Perfume['category']) => {
    if (cat === 'men') return translate(lang, 'catMen');
    if (cat === 'women') return translate(lang, 'catWomen');
    return translate(lang, 'catUnisex');
  };

  const sillageText =
    profile.sillageLevel === 'veryStrong'
      ? translate(lang, 'sillageVeryStrong')
      : profile.sillageLevel === 'moderateStrong'
        ? translate(lang, 'sillageModerateStrong')
        : translate(lang, 'sillageStrong');

  const timeText =
    profile.bestTime === 'day'
      ? translate(lang, 'timeDay')
      : profile.bestTime === 'night'
        ? translate(lang, 'timeNight')
        : translate(lang, 'timeBoth');

  const seasonText =
    profile.bestSeason === 'summer'
      ? translate(lang, 'seasonSummer')
      : profile.bestSeason === 'winter'
        ? translate(lang, 'seasonWinter')
        : translate(lang, 'seasonAll');

  const relatedPerfumes = PERFUMES.filter(
    (p) => p.sku !== perfume.sku && p.category === perfume.category
  ).slice(0, 4);

  // Smart Royal Layering Partner: pair contrasting/harmonizing scent profiles
  const layeringPartner = (() => {
    const isFreshOrDay = profile.bestTime === 'day';
    const candidates = PERFUMES.filter(
      (p) =>
        p.sku !== perfume.sku &&
        (p.category === 'unisex' || p.category === perfume.category)
    );
    const ideal = candidates.find((p) => {
      const pProf = getPerfumeProfile(p);
      return isFreshOrDay ? pProf.bestTime === 'night' : pProf.bestTime === 'day';
    });
    return ideal || candidates[0] || PERFUMES.find((p) => p.sku !== perfume.sku);
  })();

  const duoTotal = STORE_CONFIG.prices[size] * 2;

  const directWaUrl = buildWhatsAppUrl(
    STORE_CONFIG.whatsappPrimary,
    `السلام عليكم Maison Harmane / ميزون حرمن\nأرغب في طلب عطر: ${perfume.name} (${getDisplaySku(
      perfume
    )})\nالحجم: ${size} × ${qty}\nالقارورة: ${
      bottleColor === 'black' ? 'سوداء (رجالي)' : 'بيج (نسائي)'
    }\nالإجمالي عند الاستلام: ${total} MAD`
  );

  const askPerfumeWaUrl = buildWhatsAppUrl(
    STORE_CONFIG.whatsappPrimary,
    lang === 'ar'
      ? `السلام عليكم ميزون حرمن، عندي سؤال سريع بخصوص عطر ${perfume.name} (${size})، هل يناسب ذوقي واستعمالي اليومي أو المسائي؟`
      : lang === 'fr'
        ? `Bonjour Maison Harmane, j'ai une question rapide sur le parfum ${perfume.name} (${size}) : convient-il mieux au quotidien ou en soirée ?`
        : `Hello Maison Harmane, I have a quick question about ${perfume.name} (${size}) — is it better for daily wear or evenings?`
  );

  const handleDirectSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !customerName.trim() ||
      !customerPhone.trim() ||
      !customerCity.trim() ||
      !customerAddress.trim() ||
      !agreed
    ) {
      return;
    }
    if (!validateMoroccanPhone(customerPhone.trim())) {
      setPhoneError(translate(lang, 'phoneInvalidError'));
      return;
    }
    setPhoneError(null);
    onSubmitDirectCodOrder({
      perfume,
      size,
      bottleColor,
      qty,
      customer: {
        name: customerName.trim(),
        phone: customerPhone.trim(),
        city: customerCity.trim(),
        address: customerAddress.trim(),
        giftNote: giftNote.trim() || undefined,
      },
    });
    setCustomerName('');
    setCustomerPhone('');
    setCustomerCity('');
    setCustomerAddress('');
  };

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: LUXURY_EASE }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 sm:pt-10 lg:pb-12 space-y-10 sm:space-y-12"
      >
        {/* Top Row: Back + 1-Click Share */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-theme-gold hover:opacity-80 transition-opacity cursor-pointer"
          >
            <BackIcon className="w-4 h-4 shrink-0" />
            <span>{translate(lang, 'backToCatalog')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleCompare(perfume.sku)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isCompared
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                  : 'border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-gold'
              }`}
            >
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isCompared
                  ? lang === 'ar'
                    ? 'في المقارنة ✓'
                    : lang === 'fr'
                      ? 'Comparé ✓'
                      : 'Comparing ✓'
                  : lang === 'ar'
                    ? 'قارن'
                    : lang === 'fr'
                      ? 'Comparer'
                      : 'Compare'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSharePerfume(perfume)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-xs font-bold text-theme-gold transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>{translate(lang, 'sharePerfumeBtn')}</span>
            </button>
          </div>
        </div>

        {/* Main Split PDP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left/Start: Large Studio Bottle Photo */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <TiltBottleCard maxTilt={5}>
              <div className="relative rounded-3xl border border-theme-strong bottle-stage-bg p-4 sm:p-6 overflow-hidden aspect-[4/5] max-h-[520px] flex items-center justify-center shadow-luxury">
                <motion.div
                  animate={{
                    scale: size === '30ml' ? 0.78 : size === '50ml' ? 0.9 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                  className="w-full h-full flex items-center justify-center"
                >
                  <SmartAssetImage
                    slotKey={getBottleSlotKey(bottleColor, theme)}
                    customAssets={customAssets}
                    alt={perfume.name}
                    className="w-full h-full object-contain object-center"
                    fallbackType={bottleColor === 'beige' ? 'bottleBeige' : 'bottleBlack'}
                    theme={theme}
                    sizeLabel={size}
                  />
                </motion.div>
                <div className="absolute bottom-4 start-4 px-3 py-1.5 rounded-xl border border-theme bg-theme-card/85 backdrop-blur-md text-[11px] font-extrabold text-theme-gold tabular-nums">
                  {size} · Extrait 30%
                </div>
                <div className="absolute top-4 end-4 z-20 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(perfume.sku)}
                    aria-label={translate(lang, 'wishlistTitle')}
                    className={`w-10 h-10 rounded-full border backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${
                      isWishlisted
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                        : 'border-theme bg-theme-card/85 text-theme-secondary hover:text-theme-gold hover:border-theme-strong'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSharePerfume(perfume)}
                    aria-label={translate(lang, 'sharePerfumeBtn')}
                    className="w-10 h-10 rounded-full border border-theme bg-theme-card/85 backdrop-blur-md text-theme-secondary hover:text-theme-gold hover:border-theme-strong flex items-center justify-center transition-all cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </TiltBottleCard>

            {/* Olfactory Performance Dashboard */}
            <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-4">
              <h2 className="font-serif-luxury text-lg font-bold text-theme-gold">
                {translate(lang, 'perfTitle')}
              </h2>

              <div className="space-y-3 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-theme-primary inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      {translate(lang, 'longevityLabel')}
                    </span>
                    <span className="font-extrabold text-theme-gold tabular-nums">
                      {profile.longevityHours}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-theme-input overflow-hidden border border-theme">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${profile.longevityPct}%` }}
                      transition={{ duration: 0.75, ease: LUXURY_EASE }}
                      className="h-full rounded-full bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F1D57A]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-theme-primary inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      {translate(lang, 'sillageLabel')}
                    </span>
                    <span className="font-bold text-theme-secondary">{sillageText}</span>
                  </div>
                  <div className="h-2 rounded-full bg-theme-input overflow-hidden border border-theme">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${profile.sillagePct}%` }}
                      transition={{ duration: 0.85, delay: 0.1, ease: LUXURY_EASE }}
                      className="h-full rounded-full bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F1D57A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-theme">
                  <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
                    <div className="text-[11px] text-theme-muted mb-0.5">
                      {translate(lang, 'timeLabel')}
                    </div>
                    <div className="font-bold text-theme-primary inline-flex items-center gap-1.5">
                      {profile.bestTime === 'day' ? (
                        <Sun className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      )}
                      <span>{timeText}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-theme bg-theme-elevated p-2.5">
                    <div className="text-[11px] text-theme-muted mb-0.5">
                      {translate(lang, 'seasonLabel')}
                    </div>
                    <div className="font-bold text-theme-primary">{seasonText}</div>
                  </div>
                </div>

                {/* Interactive Sprays & Cost-Per-Day Value Calculator */}
                <div className="rounded-2xl border border-theme bg-theme-elevated p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-theme-primary inline-flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'حاسبة الثبات والتوفير اليومي:'
                          : lang === 'fr'
                            ? 'Calculateur d’usage quotidien :'
                            : 'Daily Wear & Value Calculator:'}
                      </span>
                    </span>
                    <div className="inline-flex items-center gap-1">
                      {[4, 5, 6, 8].map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => setSpraysPerDay(sp)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                            spraysPerDay === sp
                              ? 'bg-[#D4AF37] text-[#050505]'
                              : 'border border-theme bg-theme-card text-theme-secondary hover:text-theme-gold'
                          }`}
                        >
                          {sp}{' '}
                          {lang === 'ar' ? 'رشات' : lang === 'fr' ? 'sprays' : 'sprays'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-theme-secondary tabular-nums pt-1 border-t border-theme">
                    <span>
                      {lang === 'ar'
                        ? `قارورة ${size} (~${bottleSprays} رشة) تكفيك قرابة`
                        : lang === 'fr'
                          ? `Le flacon ${size} (~${bottleSprays} sprays) dure environ`
                          : `A ${size} bottle (~${bottleSprays} sprays) lasts ~`}{' '}
                      <strong className="text-theme-gold font-extrabold">
                        {estimatedDays}{' '}
                        {lang === 'ar' ? 'يوماً' : lang === 'fr' ? 'jours' : 'days'}
                      </strong>
                    </span>
                    <span className="font-extrabold text-emerald-500">
                      ≈ {costPerDayMad}{' '}
                      {lang === 'ar' ? 'درهم / يوم' : 'MAD / day'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Accords Visual Bars (Fragrantica / Parfums de Marly Style) */}
            <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-luxury text-lg font-bold text-theme-gold">
                  {lang === 'ar'
                    ? 'النغمات الرئيسية للعطر (Main Accords)'
                    : lang === 'fr'
                      ? 'Accords Olfactifs Principaux'
                      : 'Main Olfactory Accords'}
                </h2>
                <span className="text-[11px] text-theme-muted">Extrait 30%</span>
              </div>

              <div className="space-y-2.5">
                {accords.map((acc, idx) => (
                  <div key={acc.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-theme-primary">
                        {acc.label[lang]}
                      </span>
                      <span className="text-[11px] font-bold text-theme-muted tabular-nums">
                        {acc.pct}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-theme-input border border-theme overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${acc.pct}%` }}
                        transition={{
                          duration: 0.7,
                          delay: idx * 0.07,
                          ease: LUXURY_EASE,
                        }}
                        className={`h-full rounded-full bg-gradient-to-r ${acc.barClass}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Visual 3-Tier Architectural Olfactory Pyramid + Season & Wearing Time Guide */}
            <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-luxury text-xl font-bold text-theme-gold">
                  {translate(lang, 'pyramidTitle')}
                </h2>
                <span className="text-[11px] font-bold text-theme-muted">
                  {lang === 'ar'
                    ? 'تدرّج النوتات العطرية'
                    : lang === 'fr'
                      ? 'Architecture Olfactive'
                      : 'Scent Architecture'}
                </span>
              </div>

              {/* 3-Tier Visual Pyramid Stack */}
              <div className="flex flex-col items-center gap-2.5 text-center">
                {/* Tier 1: Top Notes (Apex) */}
                <div className="w-[82%] sm:w-[78%] rounded-2xl rounded-t-3xl border border-[#D4AF37]/50 bg-gradient-to-b from-[#D4AF37]/14 to-transparent px-4 py-3 space-y-1">
                  <div className="flex items-center justify-center gap-2 text-[11px] font-extrabold text-theme-gold">
                    <span>{translate(lang, 'topNotes')}</span>
                    <span className="opacity-60">·</span>
                    <span className="font-mono opacity-80" dir="ltr">
                      0–30 min
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-theme-primary font-medium leading-relaxed">
                    {perfume.top[lang]}
                  </p>
                </div>

                {/* Tier 2: Heart Notes (Middle) */}
                <div className="w-[92%] sm:w-[90%] rounded-2xl border border-[#D4AF37]/35 bg-theme-elevated px-4 py-3 space-y-1">
                  <div className="flex items-center justify-center gap-2 text-[11px] font-extrabold text-theme-gold">
                    <span>{translate(lang, 'heartNotes')}</span>
                    <span className="opacity-60">·</span>
                    <span className="font-mono opacity-80" dir="ltr">
                      1–4h
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {perfume.heart[lang]}
                  </p>
                </div>

                {/* Tier 3: Base Notes (Foundation) */}
                <div className="w-full rounded-2xl border border-theme-strong bg-theme-elevated/90 px-4 py-3.5 space-y-1">
                  <div className="flex items-center justify-center gap-2 text-[11px] font-extrabold text-theme-gold">
                    <span>{translate(lang, 'baseNotes')}</span>
                    <span className="opacity-60">·</span>
                    <span className="font-mono opacity-80" dir="ltr">
                      6–24h+
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {perfume.base[lang]}
                  </p>
                </div>
              </div>

              {/* Season & Wearing Time Visual Matrix */}
              <div className="pt-3.5 border-t border-theme grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-1.5">
                  <div className="text-[11px] text-theme-muted font-semibold">
                    {lang === 'ar'
                      ? 'الموسم الأنسب'
                      : lang === 'fr'
                        ? 'Saison idéale'
                        : 'Ideal Season'}
                  </div>
                  <div className="flex items-center gap-1.5 font-bold text-theme-primary">
                    {profile.bestSeason === 'winter' ? (
                      <Snowflake className="w-4 h-4 text-sky-400 shrink-0" />
                    ) : profile.bestSeason === 'summer' ? (
                      <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-theme-gold shrink-0" />
                    )}
                    <span>{seasonText}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-theme bg-theme-elevated p-3 space-y-1.5">
                  <div className="text-[11px] text-theme-muted font-semibold">
                    {lang === 'ar'
                      ? 'الوقت الأنسب'
                      : lang === 'fr'
                        ? 'Moment idéal'
                        : 'Best Time'}
                  </div>
                  <div className="flex items-center gap-1.5 font-bold text-theme-primary">
                    {profile.bestTime === 'day' ? (
                      <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : profile.bestTime === 'night' ? (
                      <Moon className="w-4 h-4 text-theme-gold shrink-0" />
                    ) : (
                      <span className="inline-flex items-center gap-0.5 shrink-0">
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                        <Moon className="w-3.5 h-3.5 text-theme-gold" />
                      </span>
                    )}
                    <span>{timeText}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right/End: Contiguous Purchase Module + Direct COD Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border border-theme bg-theme-card p-5 sm:p-8 shadow-luxury space-y-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-theme-muted">
                  <span className="font-bold text-theme-gold">
                    {getCategoryLabel(perfume.category)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono" dir="ltr">
                    {getDisplaySku(perfume)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Extrait de Parfum</span>
                </div>

                <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary">
                  {perfume.name}
                </h1>

                <div className="flex flex-wrap items-baseline gap-3 pt-1 tabular-nums">
                  <span className="text-3xl font-extrabold text-theme-gold">
                    {unitPrice} MAD
                  </span>
                  <span className="text-xs text-theme-muted">
                    ({size} · Extrait de Parfum)
                  </span>
                </div>
              </div>

              {/* Size Selector */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-theme-secondary">
                  {translate(lang, 'chooseSize')}
                </div>
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  {(['30ml', '50ml', '100ml'] as BottleSize[]).map((s) => {
                    const active = size === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSize(s)}
                        className={`py-3 px-2 sm:px-3 rounded-2xl border text-center transition-all tabular-nums cursor-pointer ${
                          active
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] font-extrabold'
                            : 'border-theme bg-theme-elevated text-theme-primary hover:border-theme-strong font-bold'
                        }`}
                      >
                        <div className="text-sm">{s}</div>
                        <div
                          className={`text-xs ${
                            active ? 'text-[#050505]/80' : 'text-theme-gold'
                          }`}
                        >
                          {STORE_CONFIG.prices[s]} MAD
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Visual Bottle Proportions & Usage Duration Guide */}
                <div className="rounded-2xl border border-theme bg-theme-elevated/80 p-3 sm:p-3.5">
                  <div className="grid grid-cols-3 gap-2 items-end text-center tabular-nums">
                    {(
                      [
                        {
                          key: '30ml' as BottleSize,
                          hClass: 'h-6 w-4',
                          sprays: lang === 'ar' ? '~350 رشة' : '~350 sprays',
                          span: lang === 'ar' ? '~1.5 شهر' : lang === 'fr' ? '~1,5 mois' : '~1.5 mo',
                        },
                        {
                          key: '50ml' as BottleSize,
                          hClass: 'h-8 w-5',
                          sprays: lang === 'ar' ? '~600 رشة' : '~600 sprays',
                          span: lang === 'ar' ? '~3 أشهر' : lang === 'fr' ? '~3 mois' : '~3 mo',
                        },
                        {
                          key: '100ml' as BottleSize,
                          hClass: 'h-10 w-6',
                          sprays: lang === 'ar' ? '~1200 رشة' : '~1200 sprays',
                          span: lang === 'ar' ? '~6 أشهر' : lang === 'fr' ? '~6 mois' : '~6 mo',
                        },
                      ]
                    ).map((item) => {
                      const active = size === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setSize(item.key)}
                          className={`flex flex-col items-center gap-1 rounded-xl p-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-theme-badge border border-[#D4AF37]/50'
                              : 'hover:bg-theme-card border border-transparent'
                          }`}
                        >
                          <div className="h-12 flex flex-col items-center justify-end">
                            <span
                              className={`w-2 h-1.5 rounded-t-sm ${
                                active ? 'bg-[#D4AF37]' : 'bg-theme-muted/50'
                              }`}
                            />
                            <span
                              className={`${item.hClass} rounded-[4px] border transition-colors ${
                                active
                                  ? 'border-[#D4AF37] bg-[#D4AF37]/25'
                                  : 'border-theme-strong bg-theme-card'
                              }`}
                            />
                          </div>
                          <span
                            className={`text-[10px] sm:text-[11px] font-extrabold ${
                              active ? 'text-theme-gold' : 'text-theme-secondary'
                            }`}
                          >
                            {item.sprays}
                          </span>
                          <span className="text-[10px] text-theme-muted font-semibold">
                            {item.span}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottle Color Selector for Unisex */}
              {perfume.category === 'unisex' && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-theme-secondary">
                    {translate(lang, 'chooseBottleColor')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['black', 'beige'] as BottleColor[]).map((color) => {
                      const active = bottleColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setBottleColor(color)}
                          className={`py-3 px-4 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                              : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full border border-[#D4AF37]/60 shrink-0 ${
                              color === 'black' ? 'bg-[#090909]' : 'bg-[#F4EAD7]'
                            }`}
                          />
                          <span>
                            {color === 'black'
                              ? translate(lang, 'bottleBlack')
                              : translate(lang, 'bottleBeige')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity Row + 3 Equal-Length Stacked Order Buttons */}
              <div ref={mainBuyCtaRef} className="space-y-3 pt-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-theme-secondary">
                    {translate(lang, 'quantityLabel')}
                  </span>
                  <div className="inline-flex items-center justify-between border border-theme rounded-2xl bg-theme-elevated px-2 h-11 w-36 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="p-2 text-theme-secondary hover:text-theme-gold cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-extrabold text-theme-primary tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="p-2 text-theme-secondary hover:text-theme-gold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Top Primary CTA: Larger, Above the Other Two, Full Width */}
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('directCodFormCard');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
                  className="w-full min-h-[60px] py-3.5 px-5 rounded-2xl btn-gold font-extrabold shadow-xl flex flex-col items-center justify-center gap-0.5 text-center cursor-pointer"
                >
                  <span className="inline-flex items-center justify-center gap-2 text-sm sm:text-base leading-snug">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'تأكيد الطلب الآن — اطلب الآن'
                        : lang === 'fr'
                          ? 'Confirmer la Commande Maintenant'
                          : 'Confirm Order Now — Express COD'}
                    </span>
                  </span>
                  <span className="text-[11px] font-bold opacity-85 tabular-nums">
                    {lang === 'ar'
                      ? `الدفع عند الاستلام · ${subtotal} MAD`
                      : lang === 'fr'
                        ? `Paiement à la livraison · ${subtotal} MAD`
                        : `Cash on Delivery · ${subtotal} MAD`}
                  </span>
                </button>

                {/* Middle CTA: Add to Cart — Same Height & Width as WhatsApp */}
                <button
                  type="button"
                  onClick={() => onAddToCart(perfume, size, bottleColor, qty)}
                  className="w-full h-12 px-4 rounded-2xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] hover:text-theme-gold text-theme-primary font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0 text-theme-gold" />
                  <span>
                    {lang === 'ar'
                      ? `أضف إلى السلة — الدفع عند الاستلام (${subtotal} MAD)`
                      : lang === 'fr'
                        ? `Ajouter au panier — Paiement à la livraison (${subtotal} MAD)`
                        : `Add to Cart — Cash on Delivery (${subtotal} MAD)`}
                  </span>
                </button>

                {/* Bottom CTA: WhatsApp Order — Same Height & Width as Add to Cart */}
                <a
                  href={directWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-12 px-4 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-md"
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

                {/* Quick Perfume Consultation Link on WhatsApp */}
                <a
                  href={askPerfumeWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl border border-theme hover:border-emerald-500/60 bg-theme-elevated/70 text-theme-secondary hover:text-emerald-500 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? `اسألنا عن عطر ${perfume.name} عبر واتساب قبل الطلب`
                      : lang === 'fr'
                        ? `Poser une question sur ${perfume.name} sur WhatsApp`
                        : `Ask us about ${perfume.name} on WhatsApp`}
                  </span>
                </a>

                {/* Moroccan City Delivery ETA + Same-Day Dispatch Countdown + 48h Exchange Seal */}
                <div className="rounded-2xl border border-theme bg-theme-elevated p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-theme-primary">
                      <Truck className="w-4 h-4 text-theme-gold shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'تقدير موعد التوصيل لمدينتك:'
                          : lang === 'fr'
                            ? 'Délai de livraison estimé :'
                            : 'Estimated Delivery to Your City:'}
                      </span>
                    </div>
                    <select
                      aria-label="Select Moroccan city for delivery estimate"
                      value={etaCity}
                      onChange={(e) => setEtaCity(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-theme bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer max-w-[160px]"
                    >
                      {MOROCCAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-theme tabular-nums">
                    <span className="font-extrabold text-emerald-500">
                      {deliveryEta.windowLabel[lang]}
                    </span>
                    <span className="text-[11px] text-theme-secondary">
                      {lang === 'ar'
                        ? 'تجهيز وإرسال يومي لجميع مدن المغرب'
                        : lang === 'fr'
                          ? 'Préparation et expédition quotidienne au Maroc'
                          : 'Daily preparation & nationwide dispatch'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 border-t border-theme text-[11px] text-theme-secondary">
                    <span className="inline-flex items-center gap-1 font-bold text-theme-primary">
                      <ShieldCheck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      {lang === 'ar'
                        ? 'افحص طلبيتك قبل الأداء'
                        : lang === 'fr'
                          ? 'Vérifiez avant de payer'
                          : 'Inspect before paying'}
                    </span>
                    <span className="text-theme-muted" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-semibold text-theme-gold">
                      {lang === 'ar'
                        ? 'ضمان الاستبدال السريع خلال 48 ساعة'
                        : lang === 'fr'
                          ? 'Échange rapide garanti 48h'
                          : '48h Fast Exchange Guarantee'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Express Direct COD Form */}
            <div
              id="directCodFormCard"
              className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-8 shadow-luxury space-y-5 scroll-mt-24"
            >
              <div className="space-y-1 pb-4 border-b border-theme">
                <h2 className="font-serif-luxury text-2xl font-bold text-theme-gold">
                  {translate(lang, 'directCodTitle')}
                </h2>
                <p className="text-xs text-theme-secondary">
                  {translate(lang, 'checkoutModalSub')}
                </p>
              </div>

              <form onSubmit={handleDirectSubmit} className="space-y-4">
                <div className="rounded-2xl border border-theme bg-theme-elevated p-4 text-xs space-y-1.5 tabular-nums">
                  <div className="flex justify-between gap-2 text-theme-secondary">
                    <span className="truncate">
                      {perfume.name} ({size} × {qty})
                    </span>
                    <span className="font-bold text-theme-primary shrink-0">
                      {subtotal} MAD
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-theme-secondary">
                    <span>{translate(lang, 'shippingLabel')}</span>
                    <span
                      className={`font-bold text-end ${
                        isFreeShip ? 'text-emerald-500' : 'text-theme-primary'
                      }`}
                    >
                      {isFreeShip
                        ? translate(lang, 'freeLabel')
                        : hasEnteredCity
                          ? isCasablancaCity(customerCity)
                            ? lang === 'ar'
                              ? `${computedShipping} MAD (الدار البيضاء)`
                              : `${computedShipping} MAD (Casablanca)`
                            : `${computedShipping} MAD (${customerCity.trim()})`
                          : lang === 'ar'
                            ? '20 درهم (كازا) · 40 درهم (باقي المدن)'
                            : lang === 'fr'
                              ? '20 MAD (Casa) · 40 MAD (autres villes)'
                              : '20 MAD (Casa) · 40 MAD (other cities)'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-theme-primary pt-2 border-t border-theme">
                    <span>{translate(lang, 'totalLabel')}</span>
                    <span className="text-theme-gold">
                      {!isFreeShip && !hasEnteredCity
                        ? lang === 'ar'
                          ? `${subtotal} MAD + التوصيل حسب المدينة`
                          : lang === 'fr'
                            ? `${subtotal} MAD + livraison`
                            : `${subtotal} MAD + shipping`
                        : `${total} MAD`}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-theme-secondary mb-1.5">
                    {translate(lang, 'fieldName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <CityDistrictFields
                  lang={lang}
                  datalistId="mh-pdp-cities"
                  city={customerCity}
                  address={customerAddress}
                  onCityChange={setCustomerCity}
                  onAddressChange={setCustomerAddress}
                  phoneInputNode={
                    <div>
                      <label className="block text-xs font-bold text-theme-secondary mb-1.5">
                        {translate(lang, 'fieldPhone')}
                      </label>
                      <input
                        type="tel"
                        required
                        dir="ltr"
                        placeholder="0660-686876"
                        value={customerPhone}
                        onChange={(e) => {
                          setCustomerPhone(e.target.value);
                          if (phoneError) setPhoneError(null);
                        }}
                        className={`w-full px-4 py-3 rounded-xl border bg-theme-input text-theme-primary text-sm focus:outline-none ${
                          phoneError
                            ? 'border-red-500'
                            : 'border-theme focus:border-[#D4AF37]'
                        }`}
                      />
                      {phoneError && (
                        <p className="text-[11px] text-red-400 mt-1 font-semibold">
                          {phoneError}
                        </p>
                      )}
                    </div>
                  }
                />

                <label className="flex items-start gap-2.5 text-xs text-theme-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    required
                    className="mt-0.5 accent-[#D4AF37] w-4 h-4 shrink-0"
                  />
                  <span>
                    {translate(lang, 'agreePrefix')}{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPolicy('terms')}
                      className="text-theme-gold underline font-bold cursor-pointer"
                    >
                      {translate(lang, 'policyTerms')}
                    </button>{' '}
                    {translate(lang, 'agreeAnd')}{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPolicy('privacy')}
                      className="text-theme-gold underline font-bold cursor-pointer"
                    >
                      {translate(lang, 'policyPrivacy')}
                    </button>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  className="w-full btn-gold py-3.5 rounded-2xl font-extrabold text-sm shadow-lg cursor-pointer"
                >
                  {translate(lang, 'confirmCodOrderBtn')}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Signature Royal Layering Duo Card */}
        {layeringPartner && (
          <section className="pt-8 border-t border-theme">
            <div className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-7 shadow-luxury grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 flex items-center justify-center gap-3 sm:gap-4">
                <div className="w-28 sm:w-32 arch-niche border border-theme-strong bottle-stage-bg p-2.5 pt-4 text-center space-y-1.5">
                  <div className="h-24 sm:h-28 flex items-center justify-center">
                    <SmartAssetImage
                      slotKey={getBottleSlotKey(bottleColor, theme)}
                      customAssets={customAssets}
                      alt={perfume.name}
                      className="w-full h-full object-contain"
                      fallbackType={bottleColor === 'beige' ? 'bottleBeige' : 'bottleBlack'}
                      theme={theme}
                    />
                  </div>
                  <div className="text-[11px] font-bold text-theme-primary truncate">
                    {perfume.name}
                  </div>
                </div>

                <div className="w-9 h-9 rounded-full border border-[#D4AF37]/60 bg-theme-badge text-theme-gold flex items-center justify-center font-extrabold shrink-0">
                  <Plus className="w-4 h-4" />
                </div>

                <button
                  type="button"
                  onClick={() => onOpenProduct(layeringPartner.sku)}
                  className="group w-28 sm:w-32 arch-niche border border-theme-strong hover:border-[#D4AF37] bottle-stage-bg p-2.5 pt-4 text-center space-y-1.5 transition-colors cursor-pointer"
                >
                  <div className="h-24 sm:h-28 flex items-center justify-center">
                    <SmartAssetImage
                      slotKey={getBottleSlotKey(layeringPartner.defaultBottle, theme)}
                      customAssets={customAssets}
                      alt={layeringPartner.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      fallbackType={
                        layeringPartner.defaultBottle === 'beige'
                          ? 'bottleBeige'
                          : 'bottleBlack'
                      }
                      theme={theme}
                    />
                  </div>
                  <div className="text-[11px] font-bold text-theme-primary group-hover:text-theme-gold truncate">
                    {layeringPartner.name}
                  </div>
                </button>
              </div>

              <div className="lg:col-span-7 space-y-3 text-center lg:text-start">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-widest uppercase text-theme-gold">
                  <Sparkles className="w-3.5 h-3.5" />
                  {lang === 'ar'
                    ? 'ثنائي التمزيج الملكي (Layering Duo)'
                    : lang === 'fr'
                      ? 'Duo Layering Signature'
                      : 'Signature Layering Duo'}
                </span>
                <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary [text-wrap:balance]">
                  {lang === 'ar'
                    ? `امزج ${perfume.name} مع ${layeringPartner.name} لتوقيع عطري خاص بك`
                    : lang === 'fr'
                      ? `Associez ${perfume.name} avec ${layeringPartner.name} pour un sillage unique`
                      : `Layer ${perfume.name} with ${layeringPartner.name} for a bespoke trail`}
                </h2>
                <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                  {lang === 'ar'
                    ? `رشة أولى من ${perfume.name} تليها لمسة من ${layeringPartner.name} (${layeringPartner.top.ar}) تمنحك عمقاً وفوحاناً مضاعفاً طوال اليوم.`
                    : lang === 'fr'
                      ? `Superposez ${perfume.name} avec une touche de ${layeringPartner.name} (${layeringPartner.top.fr}) pour une profondeur et une tenue doublées.`
                      : `Spray ${perfume.name} first, then finish with ${layeringPartner.name} (${layeringPartner.top.en}) for amplified depth and trail.`}
                </p>
                <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(perfume, size, bottleColor, 1);
                      onAddToCart(
                        layeringPartner,
                        size,
                        layeringPartner.defaultBottle,
                        1
                      );
                    }}
                    className="btn-gold px-5 py-3 rounded-2xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer tabular-nums"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `أضف الثنائي معاً (${size} × 2) — ${duoTotal} MAD`
                        : lang === 'fr'
                          ? `Ajouter le Duo (${size} × 2) — ${duoTotal} MAD`
                          : `Add Layering Duo (${size} × 2) — ${duoTotal} MAD`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProduct(layeringPartner.sku)}
                    className="px-4 py-3 rounded-2xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-primary hover:text-theme-gold text-xs font-bold transition-colors cursor-pointer"
                  >
                    {lang === 'ar'
                      ? `استكشف ${layeringPartner.name}`
                      : lang === 'fr'
                        ? `Découvrir ${layeringPartner.name}`
                        : `Explore ${layeringPartner.name}`}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Related Perfumes */}
        <section className="pt-8 border-t border-theme space-y-6">
          <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary">
            {translate(lang, 'relatedTitle')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {relatedPerfumes.map((item) => (
              <button
                key={item.sku}
                type="button"
                onClick={() => onOpenProduct(item.sku)}
                className="group text-start rounded-2xl border border-theme bg-theme-card overflow-hidden hover:border-theme-strong hover:-translate-y-1 transition-all duration-200 cursor-pointer"
              >
                <div className="aspect-[4/5] overflow-hidden bottle-stage-bg p-3 flex items-center justify-center">
                  <SmartAssetImage
                    slotKey={getBottleSlotKey(item.defaultBottle, theme)}
                    customAssets={customAssets}
                    alt={item.name}
                    className="w-full h-full object-contain object-center group-hover:scale-[1.04] transition-transform duration-300"
                    fallbackType={
                      item.defaultBottle === 'beige' ? 'bottleBeige' : 'bottleBlack'
                    }
                    theme={theme}
                  />
                </div>
                <div className="p-3 sm:p-4 space-y-1">
                  <div className="text-[10px] sm:text-[11px] font-mono text-theme-muted" dir="ltr">
                    {getDisplaySku(item)}
                  </div>
                  <div className="font-serif-luxury text-base sm:text-lg font-bold text-theme-primary group-hover:text-theme-gold transition-colors truncate">
                    {item.name}
                  </div>
                  <div className="text-xs font-extrabold text-theme-gold tabular-nums">
                    50 – 120 MAD
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </motion.div>

      {/* COMPACT MOBILE STICKY BUY BAR (Only visible on <lg when scrolled past main buy CTA) */}
      <AnimatePresence>
        {showMobileStickyBar && (
          <motion.div
            key="pdp-sticky-buy-bar"
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            className="lg:hidden fixed bottom-0 inset-x-0 z-40 header-glass border-t border-theme-strong px-3.5 py-2.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 max-w-xl mx-auto">
              <div className="min-w-0">
                <div className="font-serif-luxury text-sm font-bold text-theme-primary truncate">
                  {perfume.name}
                </div>
                <div className="text-xs font-extrabold text-theme-gold tabular-nums">
                  {size} · {subtotal} MAD
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAddToCart(perfume, size, bottleColor, qty)}
                className="btn-gold px-4 py-2.5 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 shadow-md shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span>{translate(lang, 'addToCartBtn')}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
