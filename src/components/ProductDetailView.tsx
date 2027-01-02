import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Heart,
  Lock,
  MessageCircle,
  Minus,
  Moon,
  PackageCheck,
  PenLine,
  Plus,
  Scale,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Truck,
  UserCheck,
  Volume2,
  Wind,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MOROCCAN_CITIES,
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  PERFUMES,
  STORE_CONFIG,
  getCityDeliveryEta,
  getCityShippingFee,
  getDisplaySku,
  getPerfumeAccords,
  getPerfumeDisplayName,
  getPerfumeProfile,
  getPerfumeSizePrice,
  isCasablancaCity,
  normalizeMoroccanPhoneInput,
  validateMoroccanPhone,
} from '../data/products';
import { getLocalizedCityName } from '../data/moroccoLocations';
import { translate } from '../data/translations';
import { withBuildVersion } from '../utils/assetVersion';
import type {
  BottleColor,
  BottleSize,
  CustomAssetsMap,
  CustomerInfo,
  CustomerReviewRecord,
  Language,
  Perfume,
  PolicyKey,
  Theme,
} from '../types/store';
import { trackCitySelected, trackWhatsAppClick } from '../utils/adPixels';
import { buildWhatsAppUrl } from '../utils/assetDb';
import {
  getPerfumePerformanceSummary,
  submitPerfumePerformanceVote,
  type LongevityBucket,
  type SillageBucket,
} from '../utils/communityRatings';
import {
  clearCustomerMemory,
  loadCustomerMemory,
  loadRecentOrdersMemory,
} from '../utils/customerMemory';
import {
  isPronunciationSupported,
  playPerfumeSpritz,
  playSizeSwitchTone,
  playSoftTap,
  speakPerfumeName,
  stopPerfumePronunciation,
} from '../utils/luxurySound';
import {
  getDefaultAvailableSize,
  isBottleSizeAvailable,
  resolveAvailableSize,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { LuxuryStudioStage, PerfumeImage } from './BrandVisuals';
import { CityDistrictFields } from './CityDistrictField';
import {
  AnimatedPriceOdometer,
  LUXURY_EASE,
  MagneticButton,
  TiltBottleCard,
} from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductDetailViewProps {
  perfume: Perfume;
  lang: Language;
  theme: Theme;
  shippingFee: number;
  defaultGiftNote: string;
  customAssets: CustomAssetsMap;
  approvedReviews: CustomerReviewRecord[];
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
  onSubmitReview: (data: {
    authorName: string;
    city: string;
    perfumeName: string;
    rating: number;
    comment: string;
    orderCode?: string;
  }) => Promise<boolean>;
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
  approvedReviews,
  isWishlisted,
  isCompared,
  onToggleWishlist,
  onToggleCompare,
  onBackToCatalog,
  onOpenProduct,
  onAddToCart,
  onSubmitDirectCodOrder,
  onSubmitReview,
  onOpenPolicy,
  onSharePerfume,
  onStickyBarVisibilityChange,
}: ProductDetailViewProps) {
  const storeSizes = useStoreSizeAvailability();
  const initialMemory = useMemo(() => loadCustomerMemory(), []);
  const [selectedSizeState, setSize] = useState<BottleSize>(() =>
    getDefaultAvailableSize(perfume)
  );
  const size = resolveAvailableSize(selectedSizeState, perfume);
  const defaultPerfumeSize = getDefaultAvailableSize(perfume);
  const [bottleColor, setBottleColor] = useState<BottleColor>(perfume.defaultBottle);
  const [qty, setQty] = useState<number>(1);
  const [customerName, setCustomerName] = useState(initialMemory?.name || '');
  const [customerPhone, setCustomerPhone] = useState(initialMemory?.phone || '');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [customerCity, setCustomerCity] = useState(initialMemory?.city || '');
  const [customerAddress, setCustomerAddress] = useState(initialMemory?.address || '');
  const [hasSavedProfile, setHasSavedProfile] = useState<boolean>(Boolean(initialMemory));
  const [giftNote, setGiftNote] = useState(defaultGiftNote);
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);
  const [spraysPerDay, setSpraysPerDay] = useState<number>(6);
  const [etaCity, setEtaCity] = useState<string>(initialMemory?.city || 'الدار البيضاء');
  const [isMagnified, setIsMagnified] = useState<boolean>(false);
  const [scentPhase, setScentPhase] = useState<'top' | 'heart' | 'base'>('top');
  const [spritzTick, setSpritzTick] = useState<number>(0);
  const [spritzing, setSpritzing] = useState<boolean>(false);
  const spritzTimeoutRef = useRef<number | null>(null);
  const [lightPos, setLightPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 38,
    active: false,
  });

  const openingSpritzNotes = useMemo(() => {
    const raw = perfume.top[lang] || perfume.top.en;
    const items = raw
      .split(/[,،·+•]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 4);
    return items.length > 0 ? items : [perfume.name];
  }, [perfume, lang]);

  const [isSpeakingName, setIsSpeakingName] = useState<boolean>(false);
  const canPronounce = useMemo(() => isPronunciationSupported(), []);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const directOrderSectionRef = useRef<HTMLDivElement | null>(null);

  const handleSpritzBottle = () => {
    playPerfumeSpritz();
    setSpritzTick((t) => t + 1);
    setSpritzing(true);
    if (spritzTimeoutRef.current !== null) {
      window.clearTimeout(spritzTimeoutRef.current);
    }
    spritzTimeoutRef.current = window.setTimeout(() => {
      setSpritzing(false);
    }, 1450);
  };

  const handlePronounceName = () => {
    if (!canPronounce) return;
    if (isSpeakingName) {
      stopPerfumePronunciation();
      setIsSpeakingName(false);
      return;
    }
    setIsSpeakingName(true);
    const started = speakPerfumeName(perfume.name, lang === 'ar' ? 'fr' : lang, () => {
      setIsSpeakingName(false);
    });
    if (!started) setIsSpeakingName(false);
  };

  useEffect(() => {
    return () => {
      stopPerfumePronunciation();
      if (spritzTimeoutRef.current !== null) {
        window.clearTimeout(spritzTimeoutRef.current);
      }
    };
  }, []);

  // Per-Perfume Verified Reviews Form State + Community Performance Poll
  const recentDeviceOrders = useMemo(() => loadRecentOrdersMemory(), []);
  const matchingDeviceOrderCode = useMemo(() => {
    const match = recentDeviceOrders.find((ord) =>
      ord.items.some(
        (it) =>
          it.name.trim().toLowerCase() === perfume.name.trim().toLowerCase() ||
          (it.packSummary &&
            it.packSummary.toLowerCase().includes(perfume.name.trim().toLowerCase()))
      )
    );
    return match?.id || recentDeviceOrders[0]?.id || '';
  }, [recentDeviceOrders, perfume.name]);

  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState(initialMemory?.name || '');
  const [reviewCity, setReviewCity] = useState(initialMemory?.city || 'الدار البيضاء');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewOrderCode, setReviewOrderCode] = useState(matchingDeviceOrderCode);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [explicitTermsAccepted, setExplicitTermsAccepted] = useState(false);
  const [perfVoteTick, setPerfVoteTick] = useState(0);

  const perfSummary = useMemo(
    () => getPerfumePerformanceSummary(perfume),
    [perfume, perfVoteTick]
  );

  const handleVotePerformance = (
    dimension: 'longevity' | 'sillage',
    bucket: LongevityBucket | SillageBucket
  ) => {
    playSoftTap();
    submitPerfumePerformanceVote(perfume.sku, dimension, bucket);
    setPerfVoteTick((t) => t + 1);
  };

  const mainBuyCtaRef = useRef<HTMLDivElement | null>(null);

  const perfumeReviews = useMemo(
    () =>
      approvedReviews.filter(
        (r) =>
          r.approved &&
          r.perfumeName.trim().toLowerCase() === perfume.name.trim().toLowerCase()
      ),
    [approvedReviews, perfume.name]
  );

  const avgPerfumeRating = useMemo(() => {
    if (perfumeReviews.length === 0) return null;
    const sum = perfumeReviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / perfumeReviews.length).toFixed(1);
  }, [perfumeReviews]);

  useEffect(() => {
    setBottleColor(perfume.defaultBottle);
    setSize(getDefaultAvailableSize(perfume));
    setQty(1);
    setGiftNote(defaultGiftNote);
    setPhoneError(null);
    setIsMagnified(false);
    setScentPhase('top');
    setIsSpeakingName(false);
    stopPerfumePronunciation();
    setReviewSuccess(false);
    setReviewError(null);
  }, [
    perfume.sku,
    perfume.defaultBottle,
    perfume.size30Available,
    perfume.size50Available,
    perfume.size100Available,
    storeSizes,
    defaultGiftNote,
  ]);

  const handleClearSavedProfile = () => {
    clearCustomerMemory();
    setCustomerName('');
    setCustomerPhone('');
    setCustomerCity('');
    setCustomerAddress('');
    setHasSavedProfile(false);
  };

  const handlePerPerfumeReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (reviewAuthor.trim().length < 2 || reviewComment.trim().length < 5) {
      setReviewError(
        lang === 'ar'
          ? 'يرجى إدخال اسمك وتعليق لا يقل عن 5 أحرف.'
          : lang === 'fr'
            ? 'Veuillez saisir votre nom et un avis d’au moins 5 caractères.'
            : 'Please enter your name and a review of at least 5 characters.'
      );
      return;
    }
    setReviewSubmitting(true);
    setReviewError(null);
    const ok = await onSubmitReview({
      authorName: reviewAuthor.trim(),
      city: reviewCity.trim() || 'المغرب',
      perfumeName: perfume.name,
      rating: reviewRating,
      comment: reviewComment.trim(),
      orderCode: reviewOrderCode.trim() || undefined,
    });
    setReviewSubmitting(false);
    if (ok) {
      setReviewSuccess(true);
      setReviewComment('');
      setReviewOrderCode('');
      setReviewFormOpen(false);
    } else {
      setReviewError(
        lang === 'ar'
          ? 'تعذّر إرسال تقييمك حالياً، حاول مرة أخرى.'
          : lang === 'fr'
            ? 'Impossible d’envoyer votre avis pour le moment.'
            : 'Could not submit your review right now. Please try again.'
      );
    }
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setLightPos({ x, y, active: true });
  };

  const handleStagePointerLeave = () => {
    setLightPos((prev) => ({ ...prev, active: false }));
  };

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

  // Subtle Fragrance-Family Ambient Aura Palette (warm amber, midnight sapphire, rose-gold, cedar-emerald)
  const familyAura = useMemo(() => {
    const primaryId = accords[0]?.id || '';
    const notesLower = `${perfume.top.en} ${perfume.heart.en} ${perfume.base.en}`.toLowerCase();
    if (
      primaryId === 'fresh' ||
      primaryId === 'citrus' ||
      /marine|aquatic|sea|ocean|lemon|grapefruit|mint|bergamot/.test(notesLower) &&
        !/oud|vanilla|caramel|honey|coffee|tobacco/.test(notesLower)
    ) {
      return {
        top: 'radial-gradient(62% 48% at 50% 34%, rgba(125, 194, 245, 0.24) 0%, rgba(56, 132, 198, 0.08) 54%, transparent 80%)',
        heart: 'radial-gradient(64% 52% at 50% 46%, rgba(88, 166, 224, 0.26) 0%, rgba(44, 108, 174, 0.10) 54%, transparent 80%)',
        base: 'radial-gradient(66% 54% at 50% 62%, rgba(64, 128, 186, 0.30) 0%, rgba(28, 72, 124, 0.14) 55%, transparent 82%)',
        pageTint: 'radial-gradient(55% 32% at 50% 0%, rgba(92, 168, 228, 0.10) 0%, transparent 72%)',
      };
    }
    if (
      primaryId === 'floral' ||
      primaryId === 'fruity' ||
      (/rose|jasmine|gardenia|tuberose|neroli|peony|strawberry|mango/.test(notesLower) &&
        perfume.category === 'women')
    ) {
      return {
        top: 'radial-gradient(62% 48% at 50% 34%, rgba(244, 194, 194, 0.25) 0%, rgba(212, 152, 138, 0.08) 54%, transparent 80%)',
        heart: 'radial-gradient(64% 52% at 50% 46%, rgba(226, 156, 162, 0.27) 0%, rgba(192, 118, 124, 0.09) 54%, transparent 80%)',
        base: 'radial-gradient(66% 54% at 50% 62%, rgba(202, 134, 118, 0.30) 0%, rgba(154, 92, 74, 0.13) 55%, transparent 82%)',
        pageTint: 'radial-gradient(55% 32% at 50% 0%, rgba(232, 168, 170, 0.10) 0%, transparent 72%)',
      };
    }
    if (
      primaryId === 'woody' ||
      primaryId === 'aromatic' ||
      /vetiver|oakmoss|cedar|sage|rosemary|pine|birch/.test(notesLower) &&
        !/oud|vanilla|caramel|honey/.test(notesLower)
    ) {
      return {
        top: 'radial-gradient(62% 48% at 50% 34%, rgba(178, 212, 168, 0.22) 0%, rgba(120, 158, 108, 0.08) 54%, transparent 80%)',
        heart: 'radial-gradient(64% 52% at 50% 46%, rgba(158, 184, 128, 0.25) 0%, rgba(110, 138, 86, 0.09) 54%, transparent 80%)',
        base: 'radial-gradient(66% 54% at 50% 62%, rgba(146, 138, 82, 0.30) 0%, rgba(92, 86, 48, 0.14) 55%, transparent 82%)',
        pageTint: 'radial-gradient(55% 32% at 50% 0%, rgba(148, 186, 134, 0.09) 0%, transparent 72%)',
      };
    }
    // Warm Amber / Oud / Vanilla / Gourmand / Spicy
    return {
      top: 'radial-gradient(62% 48% at 50% 34%, rgba(248, 226, 154, 0.24) 0%, rgba(212, 175, 55, 0.06) 52%, transparent 78%)',
      heart: 'radial-gradient(64% 52% at 50% 46%, rgba(217, 146, 62, 0.28) 0%, rgba(186, 114, 42, 0.08) 54%, transparent 80%)',
      base: 'radial-gradient(66% 54% at 50% 62%, rgba(168, 108, 34, 0.34) 0%, rgba(114, 68, 20, 0.14) 55%, transparent 82%)',
      pageTint: 'radial-gradient(55% 32% at 50% 0%, rgba(212, 175, 55, 0.10) 0%, transparent 72%)',
    };
  }, [accords, perfume]);

  // Previous / Next perfume navigation in catalog order
  const { prevPerfume, nextPerfume } = useMemo(() => {
    const idx = PERFUMES.findIndex((p) => p.sku === perfume.sku);
    if (idx < 0 || PERFUMES.length < 2) {
      return { prevPerfume: null, nextPerfume: null };
    }
    const prevIdx = (idx - 1 + PERFUMES.length) % PERFUMES.length;
    const nextIdx = (idx + 1) % PERFUMES.length;
    return {
      prevPerfume: PERFUMES[prevIdx] ?? null,
      nextPerfume: PERFUMES[nextIdx] ?? null,
    };
  }, [perfume.sku]);

  const unitPrice = getPerfumeSizePrice(perfume, size);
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

  const relatedPerfumes = (() => {
    const sameCat = PERFUMES.filter(
      (p) => p.sku !== perfume.sku && p.category === perfume.category
    );
    if (sameCat.length >= 4) return sameCat.slice(0, 4);
    const extras = PERFUMES.filter(
      (p) => p.sku !== perfume.sku && !sameCat.some((s) => s.sku === p.sku)
    );
    return [...sameCat, ...extras].slice(0, 4);
  })();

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

  const duoTotal =
    getPerfumeSizePrice(perfume, size) +
    (layeringPartner ? getPerfumeSizePrice(layeringPartner, size) : getPerfumeSizePrice(perfume, size));

  const etaCityFee = getCityShippingFee(etaCity, shippingFee);
  const missingForFreeShip = Math.max(0, STORE_CONFIG.freeShippingThreshold - subtotal);

  const isCustomerPhoneValid =
    customerPhone.trim().length > 0 && validateMoroccanPhone(customerPhone.trim());

  const directCustomerDetailsForWa = [
    customerName.trim() ? `الاسم: ${customerName.trim()}` : '',
    customerPhone.trim()
      ? `الهاتف: ${normalizeMoroccanPhoneInput(customerPhone.trim(), true)}`
      : '',
    customerCity.trim() ? `المدينة: ${customerCity.trim()}` : '',
    customerAddress.trim() ? `العنوان/الحي: ${customerAddress.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const directWaUrl = buildWhatsAppUrl(
    STORE_CONFIG.whatsappPrimary,
    `السلام عليكم Maison Harmane / دار حرمن\nأرغب في طلب عطر: ${perfume.name} (${getDisplaySku(
      perfume
    )})\nالحجم: ${size} × ${qty}\nالقارورة: ${
      bottleColor === 'black' ? 'سوداء (رجالي)' : 'بيج (نسائي)'
    }\nالإجمالي عند الاستلام: ${total} MAD${
      directCustomerDetailsForWa
        ? `\n\nبيانات التوصيل:\n${directCustomerDetailsForWa}`
        : ''
    }`
  );

  const askPerfumeWaUrl = buildWhatsAppUrl(
    STORE_CONFIG.whatsappPrimary,
    lang === 'ar'
      ? `السلام عليكم دار حرمن، عندي سؤال سريع بخصوص عطر ${perfume.name} (${size})، هل يناسب ذوقي واستعمالي اليومي أو المسائي؟`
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
      !customerAddress.trim()
    ) {
      return;
    }
    const normalizedPhone = normalizeMoroccanPhoneInput(customerPhone.trim(), true);
    if (!validateMoroccanPhone(normalizedPhone)) {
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
        phone: normalizedPhone,
        city: customerCity.trim(),
        address: customerAddress.trim(),
        giftNote: giftNote.trim() || undefined,
      },
    });
    setCustomerName('');
    setCustomerPhone('');
    setCustomerCity('');
    setCustomerAddress('');
    setExplicitTermsAccepted(false);
  };

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: LUXURY_EASE }}
        style={{ backgroundImage: familyAura.pageTint }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 sm:pt-10 lg:pb-12 space-y-10 sm:space-y-12"
      >
        {/* Top Row: Back + Prev/Next Perfume Switcher + Compare/Wishlist/Share */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-theme-gold hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BackIcon className="w-4 h-4 shrink-0" />
              <span>{translate(lang, 'backToCatalog')}</span>
            </button>

            {prevPerfume && nextPerfume && (
              <div
                className="inline-flex items-center gap-1 rounded-xl border border-theme bg-theme-card p-0.5"
                dir="ltr"
              >
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onOpenProduct(lang === 'ar' ? nextPerfume.sku : prevPerfume.sku);
                  }}
                  aria-label={
                    lang === 'ar'
                      ? `العطر التالي: ${getPerfumeDisplayName(nextPerfume, lang)}`
                      : `Previous: ${getPerfumeDisplayName(prevPerfume, lang)}`
                  }
                  title={
                    lang === 'ar'
                      ? getPerfumeDisplayName(nextPerfume, lang)
                      : getPerfumeDisplayName(prevPerfume, lang)
                  }
                  className="w-8 h-8 rounded-lg hover:bg-theme-elevated text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-mono text-theme-muted px-1 select-none tabular-nums">
                  {PERFUMES.findIndex((p) => p.sku === perfume.sku) + 1}/{PERFUMES.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onOpenProduct(lang === 'ar' ? prevPerfume.sku : nextPerfume.sku);
                  }}
                  aria-label={
                    lang === 'ar'
                      ? `العطر السابق: ${getPerfumeDisplayName(prevPerfume, lang)}`
                      : `Next: ${getPerfumeDisplayName(nextPerfume, lang)}`
                  }
                  title={
                    lang === 'ar'
                      ? getPerfumeDisplayName(prevPerfume, lang)
                      : getPerfumeDisplayName(nextPerfume, lang)
                  }
                  className="w-8 h-8 rounded-lg hover:bg-theme-elevated text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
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
              onClick={() => onToggleWishlist(perfume.sku)}
              aria-label={translate(lang, 'wishlistTitle')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isWishlisted
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                  : 'border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 shrink-0 ${isWishlisted ? 'fill-current' : ''}`} />
              <span>
                {isWishlisted
                  ? lang === 'ar'
                    ? 'في المفضلة'
                    : lang === 'fr'
                      ? 'Favori'
                      : 'Saved'
                  : lang === 'ar'
                    ? 'المفضلة'
                    : lang === 'fr'
                      ? 'Favoris'
                      : 'Save'}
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

        {/* Main Split PDP: Mobile shows Bottle -> Buy Box -> Details; Desktop keeps 2-column split without sticky-over-cards overlap */}
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-6 lg:gap-x-10 lg:gap-y-6 items-start">
          {/* Block 1: Bottle Portrait (order-1 on mobile, Cols 1-5 Row 1 on desktop) */}
          <div className="order-1 lg:order-none lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:self-start space-y-4">
            <TiltBottleCard maxTilt={isMagnified ? 0 : 4} className="arch-niche mx-auto w-full max-w-[300px] sm:max-w-[370px] lg:max-w-[410px]">
              <div
                onPointerMove={handleStagePointerMove}
                onPointerLeave={handleStagePointerLeave}
                onTouchStart={(e) => {
                  if (isMagnified || e.touches.length !== 1) return;
                  swipeStartRef.current = {
                    x: e.touches[0].clientX,
                    y: e.touches[0].clientY,
                  };
                }}
                onTouchEnd={(e) => {
                  const start = swipeStartRef.current;
                  swipeStartRef.current = null;
                  if (!start || isMagnified || !prevPerfume || !nextPerfume) return;
                  const endTouch = e.changedTouches[0];
                  if (!endTouch) return;
                  const dx = endTouch.clientX - start.x;
                  const dy = endTouch.clientY - start.y;
                  if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                    playSoftTap();
                    const swipedRight = dx > 0;
                    const target =
                      lang === 'ar'
                        ? swipedRight
                          ? nextPerfume
                          : prevPerfume
                        : swipedRight
                          ? prevPerfume
                          : nextPerfume;
                    onOpenProduct(target.sku);
                  }
                }}
                className={`group relative arch-niche mh-gold-rim mh-arch-sheen border-2 border-[#D4AF37]/75 overflow-hidden aspect-[3/4] mx-auto w-full shadow-luxury ${
                  isMagnified ? 'cursor-zoom-out' : 'cursor-crosshair'
                }`}
              >
                {/* Fixed Seamless Luxury Studio Stage (Always Stationary While Bottle Scales/Zooms) */}
                <LuxuryStudioStage shelfHeightClass="h-[22%]" />

                {/* Fragrance-Family & Phase-Responsive Ambient Aura behind the separated bottle cutout */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[1] transition-all duration-700"
                  style={{
                    background:
                      scentPhase === 'top'
                        ? familyAura.top
                        : scentPhase === 'heart'
                          ? familyAura.heart
                          : familyAura.base,
                  }}
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${perfume.sku}-${bottleColor}-${theme}`}
                    onClick={() => {
                      if (!isMagnified) handleSpritzBottle();
                    }}
                    initial={{ opacity: 0.35, y: 12, scale: 0.96 }}
                    animate={{
                      opacity: 1,
                      y: spritzing ? [0, 3.5, 0] : 0,
                      scale: isMagnified
                        ? 1.65
                        : size === '30ml'
                          ? 0.94
                          : size === '50ml'
                            ? 1
                            : 1.07,
                    }}
                    exit={{ opacity: 0.35, y: -8 }}
                    transition={{ duration: spritzing ? 0.34 : 0.42, ease: LUXURY_EASE }}
                    style={{
                      transformOrigin: isMagnified
                        ? `${lightPos.x}% ${lightPos.y}%`
                        : '50% 82%',
                    }}
                    className="absolute inset-0 z-[2]"
                  >
                    <div className="w-full h-full">
                      <PerfumeImage
                        perfume={perfume}
                        bottleColor={bottleColor}
                        theme={theme}
                        customAssets={customAssets}
                        alt={
                          perfume.imageAlt?.[lang] ||
                          perfume.imageAlt?.ar ||
                          perfume.name
                        }
                        title={
                          perfume.imageTitle?.[lang] ||
                          perfume.imageTitle?.ar ||
                          undefined
                        }
                        noBackdrop
                        padWhenNoBackdrop
                        bottlePaddingClass="px-[14%] pt-[9%] pb-[11%]"
                        eager
                        sizeLabel={size}
                        className="w-full h-full object-contain object-bottom"
                      />
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Interactive Atomizer Golden Mist Plume & Floating Opening Fragrance Notes */}
                <AnimatePresence>
                  {spritzing && (
                    <motion.div
                      key={`spritz-${spritzTick}`}
                      aria-hidden="true"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="pointer-events-none absolute inset-0 z-[25] overflow-hidden"
                    >
                      {/* Radial golden mist burst originating from atomizer nozzle */}
                      <motion.div
                        initial={{ opacity: 0.9, scale: 0.22, y: 6 }}
                        animate={{ opacity: 0, scale: 2.15, y: -56 }}
                        transition={{ duration: 1.15, ease: LUXURY_EASE }}
                        className="absolute left-1/2 top-[22%] -translate-x-1/2 w-44 h-44 rounded-full"
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255,244,200,0.82) 0%, rgba(212,175,55,0.44) 36%, rgba(212,175,55,0.08) 64%, transparent 78%)',
                          filter: 'blur(6px)',
                        }}
                      />
                      {/* Micro golden droplets drifting upward */}
                      {[
                        { x: -38, y: -74, d: 0 },
                        { x: 34, y: -82, d: 0.05 },
                        { x: -16, y: -96, d: 0.08 },
                        { x: 18, y: -68, d: 0.04 },
                        { x: -52, y: -54, d: 0.1 },
                        { x: 48, y: -58, d: 0.12 },
                        { x: 0, y: -108, d: 0.02 },
                        { x: -28, y: -62, d: 0.07 },
                      ].map((p, i) => (
                        <motion.span
                          key={i}
                          initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.4 }}
                          animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.45 }}
                          transition={{
                            duration: 0.95,
                            delay: p.d,
                            ease: LUXURY_EASE,
                          }}
                          className="absolute left-1/2 top-[23%] w-1.5 h-1.5 rounded-full bg-[#FFF2BE] shadow-[0_0_10px_rgba(212,175,55,0.95)]"
                        />
                      ))}

                      {/* Floating Opening Fragrance Note Badges */}
                      {openingSpritzNotes.map((note, idx) => {
                        const xSpread =
                          openingSpritzNotes.length === 1
                            ? 0
                            : (idx - (openingSpritzNotes.length - 1) / 2) * 58;
                        return (
                          <motion.span
                            key={`${note}-${idx}`}
                            initial={{ opacity: 0, x: xSpread * 0.25, y: 12, scale: 0.8 }}
                            animate={{
                              opacity: [0, 1, 1, 0],
                              x: xSpread,
                              y: [-6, -42 - (idx % 2) * 16, -74 - (idx % 2) * 18],
                              scale: [0.85, 1, 0.96],
                            }}
                            transition={{
                              duration: 1.35,
                              delay: 0.06 + idx * 0.09,
                              ease: LUXURY_EASE,
                            }}
                            className="absolute left-1/2 top-[22%] -translate-x-1/2 px-3 py-1 rounded-full border border-[#F3D77D] bg-[#090806]/95 backdrop-blur-md text-xs font-extrabold text-[#FFF1BE] whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
                          >
                            {note}
                          </motion.span>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Interactive Specular Golden Glass Light-Sweep Following Pointer/Touch */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
                  style={{
                    opacity: lightPos.active ? 1 : 0,
                    background: `radial-gradient(240px circle at ${lightPos.x}% ${lightPos.y}%, rgba(246, 224, 152, 0.34), rgba(212, 175, 55, 0.08) 44%, transparent 72%)`,
                    mixBlendMode: 'screen',
                  }}
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2 arch-niche border border-[#F3D77D]/45 z-10"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/20 to-transparent z-10"
                />

                {/* Bottom Bar Inside Square Arch Base Corners (Single Flex Row — Zero Mobile Overlap) */}
                <div className="absolute bottom-3 inset-x-3 z-20 flex items-center justify-between gap-1.5">
                  <div className="min-w-0 inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl border border-[#D4AF37]/60 bg-black/75 backdrop-blur-md text-[10px] sm:text-[11px] font-extrabold text-[#F3D77D] tabular-nums shadow-lg">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="mh-sillage-ring absolute inline-flex h-full w-full rounded-full bg-[#D4AF37]" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F3D77D]" />
                    </span>
                    <span className="truncate">{size} · Extrait 30%</span>
                  </div>

                  <div className="shrink-0 flex items-center gap-1 sm:gap-1.5">
                    <button
                      type="button"
                      onClick={handleSpritzBottle}
                      aria-label={
                        lang === 'ar'
                          ? 'جرّب الرشّة لإطلاق النوتات الافتتاحية'
                          : lang === 'fr'
                            ? 'Vaporiser pour découvrir les notes de tête'
                            : 'Spritz bottle to preview opening notes'
                      }
                      className={`h-8 sm:h-9 px-2 sm:px-3 rounded-xl border backdrop-blur-md inline-flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shadow-lg ${
                        spritzing
                          ? 'border-[#F3D77D] bg-[#D4AF37] text-[#050505]'
                          : 'border-[#D4AF37]/65 bg-black/75 text-[#F3D77D] hover:border-[#F3D77D]'
                      }`}
                    >
                      <Wind className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'جرّب الرشّة'
                          : lang === 'fr'
                            ? 'Vaporiser'
                            : 'Spritz'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsMagnified((m) => !m)}
                      aria-label={isMagnified ? 'Zoom out bottle' : 'Magnify bottle details'}
                      className={`h-8 sm:h-9 px-2 sm:px-3 rounded-xl border backdrop-blur-md inline-flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shadow-lg ${
                        isMagnified
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                          : 'border-[#D4AF37]/50 bg-black/75 text-[#F3D77D] hover:border-[#D4AF37]'
                      }`}
                    >
                      {isMagnified ? (
                        <ZoomOut className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ZoomIn className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="hidden min-[380px]:inline">
                        {isMagnified
                          ? lang === 'ar'
                            ? 'إلغاء'
                            : lang === 'fr'
                              ? 'Réduire'
                              : 'Reset'
                          : lang === 'ar'
                            ? 'تكبير'
                            : lang === 'fr'
                              ? 'Zoom'
                              : 'Inspect'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </TiltBottleCard>
          </div>

          {/* Block 3: Scent Evolution, Performance, Accords & Pyramid (order-3 on mobile below Buy Box, Cols 1-5 Row 2 on desktop) */}
          <div className="order-3 lg:order-none lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:self-start space-y-4">
            {/* Interactive Scent Evolution Timeline (0m → 2h → 8h+) */}
            <div className="rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 space-y-3.5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-serif-luxury text-base sm:text-lg font-bold text-theme-gold inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'تطوّر الرائحة على البشرة'
                      : lang === 'fr'
                        ? 'Évolution sur la Peau'
                        : 'Scent Evolution on Skin'}
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-theme-muted shrink-0">
                  Extrait 30%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {(
                  [
                    {
                      id: 'top' as const,
                      time: lang === 'ar' ? 'الانطلاقة' : lang === 'fr' ? 'Départ' : 'First spray',
                      label:
                        lang === 'ar'
                          ? 'الافتتاحية'
                          : lang === 'fr'
                            ? 'Tête'
                            : 'Opening',
                    },
                    {
                      id: 'heart' as const,
                      time: lang === 'ar' ? 'التطوّر' : lang === 'fr' ? 'Évolution' : 'Mid phase',
                      label:
                        lang === 'ar'
                          ? 'القلب'
                          : lang === 'fr'
                            ? 'Cœur'
                            : 'Heart',
                    },
                    {
                      id: 'base' as const,
                      time: lang === 'ar' ? 'الاستقرار' : lang === 'fr' ? 'Fond durable' : 'Dry-down',
                      label:
                        lang === 'ar'
                          ? 'القاعدة'
                          : lang === 'fr'
                            ? 'Fond'
                            : 'Base',
                    },
                  ]
                ).map((step, index) => {
                  const active = scentPhase === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setScentPhase(step.id);
                      }}
                      className={`min-w-0 rounded-xl border px-1.5 sm:px-2.5 py-2 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-theme-gold shadow-sm'
                          : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                      }`}
                    >
                      <div className="text-[9.5px] sm:text-[10px] font-mono font-bold opacity-80 tabular-nums leading-tight">
                        0{index + 1} · {step.time}
                      </div>
                      <div className="text-[11px] sm:text-xs font-extrabold mt-0.5 leading-tight truncate">
                        {step.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${perfume.sku}-${scentPhase}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.24, ease: LUXURY_EASE }}
                  className="rounded-xl border border-theme bg-theme-elevated/90 p-3.5 space-y-1.5"
                >
                  <div className="text-[11px] font-bold text-theme-gold">
                    {scentPhase === 'top'
                      ? lang === 'ar'
                        ? 'الانطباع الأول عند الرش مباشرة:'
                        : lang === 'fr'
                          ? 'Première impression dès la vaporisation :'
                          : 'First impression right after spraying:'
                      : scentPhase === 'heart'
                        ? lang === 'ar'
                          ? 'روح العطر التي تلتف حولك وتجذب الانتباه:'
                          : lang === 'fr'
                            ? 'Le sillage central qui révèle la personnalité :'
                            : 'The core trail that defines your presence:'
                        : lang === 'ar'
                          ? 'الأثر العميق الذي يستقر على البشرة والملابس:'
                          : lang === 'fr'
                            ? 'L’empreinte profonde qui dure sur peau et vêtements :'
                            : 'The lasting signature anchored on skin & fabric:'}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-theme-primary leading-relaxed">
                    {scentPhase === 'top'
                      ? perfume.top[lang]
                      : scentPhase === 'heart'
                        ? perfume.heart[lang]
                        : perfume.base[lang]}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Olfactory Performance Dashboard */}
            <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-4">
              <div className="font-serif-luxury text-lg font-bold text-theme-gold">
                {translate(lang, 'perfTitle')}
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-theme-primary inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      {translate(lang, 'longevityLabel')}
                    </span>
                    <span className="font-extrabold text-theme-gold tabular-nums">
                      {profile.longevityScore}/5
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-5 gap-1.5"
                    aria-label={`${translate(lang, 'longevityLabel')} ${profile.longevityScore}/5`}
                  >
                    {[1, 2, 3, 4, 5].map((step) => (
                      <motion.span
                        key={step}
                        initial={{ scaleX: 0.2, opacity: 0.4 }}
                        animate={{ scaleX: 1, opacity: 1 }}
                        transition={{ duration: 0.35, delay: step * 0.05, ease: LUXURY_EASE }}
                        className={`h-2 rounded-full origin-left ${
                          step <= profile.longevityScore
                            ? 'bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F1D57A]'
                            : 'bg-theme-input border border-theme'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-theme-primary inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                      {translate(lang, 'sillageLabel')}
                    </span>
                    <span className="font-bold text-theme-secondary tabular-nums">
                      {sillageText} · <span className="text-theme-gold font-extrabold">{profile.sillageScore}/5</span>
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-5 gap-1.5"
                    aria-label={`${translate(lang, 'sillageLabel')} ${profile.sillageScore}/5`}
                  >
                    {[1, 2, 3, 4, 5].map((step) => (
                      <motion.span
                        key={step}
                        initial={{ scaleX: 0.2, opacity: 0.4 }}
                        animate={{ scaleX: 1, opacity: 1 }}
                        transition={{ duration: 0.35, delay: 0.1 + step * 0.05, ease: LUXURY_EASE }}
                        className={`h-2 rounded-full origin-left ${
                          step <= profile.sillageScore
                            ? 'bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F1D57A]'
                            : 'bg-theme-input border border-theme'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-theme-muted leading-relaxed">
                  {lang === 'ar'
                    ? 'تقييم تقديري على مقياس من 5 درجات؛ يختلف الأداء الفعلي حسب نوع البشرة والمناخ وعدد الرشات.'
                    : lang === 'fr'
                      ? 'Échelle indicative sur 5 ; la tenue réelle varie selon le type de peau, le climat et l’application.'
                      : 'Indicative 5-point profile; actual wear varies with skin chemistry, climate, and application.'}
                </p>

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
                      {lang === 'ar'
                        ? `≈ ${costPerDayMad} د.م / يوم`
                        : lang === 'fr'
                          ? `≈ ${String(costPerDayMad).replace('.', ',')} DH / jour`
                          : `≈ ${costPerDayMad} MAD / day`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Accords Visual Bars (Fragrantica / Parfums de Marly Style) */}
            <div className="rounded-2xl border border-theme bg-theme-card p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-serif-luxury text-lg font-bold text-theme-gold">
                  {lang === 'ar'
                    ? 'النغمات الرئيسية للعطر'
                    : lang === 'fr'
                      ? 'Accords Olfactifs Principaux'
                      : 'Main Olfactory Accords'}
                </div>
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-serif-luxury text-xl font-bold text-theme-gold">
                  {translate(lang, 'pyramidTitle')}
                </div>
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
            </div>
          </div>

          {/* Block 2: Contiguous Purchase Module + Direct COD Form (order-2 on mobile immediately under bottle, Cols 6-12 on desktop) */}
          <div className="order-2 lg:order-none lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 space-y-6">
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

                <div className="flex items-start justify-between gap-2.5">
                  <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
                    {getPerfumeDisplayName(perfume, lang)}
                  </h1>
                  {canPronounce && (
                    <button
                      type="button"
                      onClick={handlePronounceName}
                      aria-label={
                        lang === 'ar'
                          ? `استمع لنطق اسم العطر: ${perfume.name}`
                          : lang === 'fr'
                            ? `Écouter la prononciation de ${perfume.name}`
                            : `Hear pronunciation of ${perfume.name}`
                      }
                      title={
                        lang === 'ar'
                          ? 'استمع لنطق اسم العطر'
                          : lang === 'fr'
                            ? 'Écouter la prononciation'
                            : 'Hear pronunciation'
                      }
                      className={`mt-1 shrink-0 inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                        isSpeakingName
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                          : 'border-theme-strong bg-theme-elevated text-theme-gold hover:border-[#D4AF37]'
                      }`}
                    >
                      <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isSpeakingName ? 'animate-pulse' : ''}`} />
                      <span className="hidden sm:inline whitespace-nowrap">
                        {lang === 'ar'
                          ? 'نطق الاسم'
                          : lang === 'fr'
                            ? 'Prononcer'
                            : 'Pronounce'}
                      </span>
                    </button>
                  )}
                </div>
                {lang === 'ar' && perfume.localizedName?.ar && perfume.localizedName.ar !== perfume.name && (
                  <p className="text-xs font-semibold tracking-wide text-theme-muted" dir="ltr">
                    {perfume.name} · Maison Harmane Extrait de Parfum
                  </p>
                )}

                {perfume.marketingHook?.[lang] && (
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {perfume.marketingHook[lang]}
                  </p>
                )}

                <div className="flex flex-wrap items-baseline gap-3 pt-1 tabular-nums">
                  <span className="text-3xl font-extrabold text-theme-gold">
                    <AnimatedPriceOdometer value={unitPrice} />
                  </span>
                  {size === '50ml' &&
                    perfume.compareAt50Mad &&
                    perfume.compareAt50Mad > unitPrice && (
                      <span className="text-base font-bold text-theme-muted line-through">
                        {perfume.compareAt50Mad} MAD
                      </span>
                    )}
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
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                  {(['30ml', '50ml', '100ml'] as BottleSize[]).map((s) => {
                    const available = isBottleSizeAvailable(s, perfume);
                    const active = available && size === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-disabled={!available}
                        onClick={() => {
                          if (!available) {
                            triggerUnavailableSizeNotice(s);
                            return;
                          }
                          playSizeSwitchTone(s);
                          setSize(s);
                        }}
                        className={`min-w-0 py-2.5 sm:py-3 px-1.5 sm:px-3 rounded-2xl border text-center transition-all tabular-nums flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                          active
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] font-extrabold shadow-sm'
                            : available
                              ? 'border-theme bg-theme-elevated text-theme-primary hover:border-theme-strong font-bold'
                              : 'border-theme/55 bg-theme-elevated/45 text-theme-muted opacity-55 hover:border-[#D4AF37]/40 font-bold'
                        }`}
                      >
                        <span
                          className={`text-[9px] sm:text-[10px] font-extrabold leading-tight ${
                            available && s === defaultPerfumeSize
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
                            : s === defaultPerfumeSize
                              ? lang === 'ar'
                                ? 'الأكثر مبيعاً'
                                : 'Best-Seller'
                              : lang === 'ar'
                                ? 'متوفر'
                                : lang === 'fr'
                                  ? 'Disponible'
                                  : 'Available'}
                        </span>
                        <div className="text-sm leading-tight">{s}</div>
                        <div
                          className={`text-[11px] sm:text-xs leading-tight ${
                            active
                              ? 'text-[#050505]/85'
                              : available
                                ? 'text-theme-gold'
                                : 'text-theme-muted'
                          }`}
                        >
                          {getPerfumeSizePrice(perfume, s)} MAD
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Real Proportional Transparent Cutout Bottle Size Comparison (30ml / 50ml / 100ml) */}
                <div className="rounded-2xl border border-theme-strong bg-theme-elevated/85 p-3 sm:p-4 space-y-2.5 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                    <span className="font-bold text-theme-gold">
                      {lang === 'ar'
                        ? 'مقارنة الحجم الحقيقي للقنينات'
                        : lang === 'fr'
                          ? 'Comparaison réelle des formats'
                          : 'Real Bottle Size Comparison'}
                    </span>
                    <span className="text-[10px] text-theme-muted font-semibold">
                      {lang === 'ar'
                        ? 'اضغط لاختيار الحجم'
                        : lang === 'fr'
                          ? 'Cliquez pour choisir'
                          : 'Tap to select'}
                    </span>
                  </div>

                  <div className="relative rounded-xl border border-theme overflow-hidden px-1.5 sm:px-2 pt-3 pb-2">
                    <LuxuryStudioStage shelfHeightClass="h-[24%]" />
                    <div className="relative z-[2] grid grid-cols-3 gap-1.5 sm:gap-2 items-end text-center tabular-nums">
                      {(
                        [
                          {
                            key: '30ml' as BottleSize,
                            imgH: 'h-14 sm:h-16',
                            spraysNum: 350,
                            sprays: lang === 'ar' ? '~350 رشة' : '~350 sprays',
                            span:
                              lang === 'ar'
                                ? '~1.5 شهر'
                                : lang === 'fr'
                                  ? '~1,5 mois'
                                  : '~1.5 mo',
                            note:
                              lang === 'ar'
                                ? 'الأكثر مبيعاً وطلباً'
                                : lang === 'fr'
                                  ? 'Le plus demandé'
                                  : 'Most Popular',
                          },
                          {
                            key: '50ml' as BottleSize,
                            imgH: 'h-18 sm:h-20',
                            spraysNum: 600,
                            sprays: lang === 'ar' ? '~600 رشة' : '~600 sprays',
                            span:
                              lang === 'ar'
                                ? '~3 أشهر'
                                : lang === 'fr'
                                  ? '~3 mois'
                                  : '~3 mo',
                            note:
                              lang === 'ar'
                                ? 'قريباً'
                                : lang === 'fr'
                                  ? 'Bientôt'
                                  : 'Coming Soon',
                          },
                          {
                            key: '100ml' as BottleSize,
                            imgH: 'h-24 sm:h-26',
                            spraysNum: 1200,
                            sprays: lang === 'ar' ? '~1200 رشة' : '~1200 sprays',
                            span:
                              lang === 'ar'
                                ? '~6 أشهر'
                                : lang === 'fr'
                                  ? '~6 mois'
                                  : '~6 mo',
                            note:
                              lang === 'ar'
                                ? 'قريباً'
                                : lang === 'fr'
                                  ? 'Bientôt'
                                  : 'Coming Soon',
                          },
                        ]
                      ).map((item) => {
                        const available = isBottleSizeAvailable(item.key, perfume);
                        const active = available && size === item.key;
                        const itemPrice = getPerfumeSizePrice(perfume, item.key);
                        const daysEst = Math.max(1, Math.round(item.spraysNum / spraysPerDay));
                        const dailyCost = (itemPrice / daysEst).toFixed(2);
                        const bottleSrc = withBuildVersion(
                          bottleColor === 'beige'
                            ? OFFICIAL_BOTTLE_BEIGE_CUTOUT
                            : OFFICIAL_BOTTLE_BLACK_CUTOUT
                        );
                        const dynamicNote = !available
                          ? lang === 'ar'
                            ? 'قريباً'
                            : lang === 'fr'
                              ? 'Bientôt'
                              : 'Coming Soon'
                          : item.key === defaultPerfumeSize
                            ? lang === 'ar'
                              ? 'الأكثر مبيعاً وطلباً'
                              : lang === 'fr'
                                ? 'Le plus demandé'
                                : 'Most Popular'
                            : lang === 'ar'
                              ? 'متوفر الآن'
                              : lang === 'fr'
                                ? 'Disponible'
                                : 'Available Now';
                        return (
                          <button
                            key={item.key}
                            type="button"
                            aria-disabled={!available}
                            onClick={() => {
                              if (!available) {
                                triggerUnavailableSizeNotice(item.key);
                                return;
                              }
                              playSizeSwitchTone(item.key);
                              setSize(item.key);
                            }}
                            className={`group min-w-0 overflow-hidden flex flex-col items-center justify-end gap-1 rounded-xl px-1 sm:px-1.5 pt-2 pb-2 transition-all cursor-pointer ${
                              active
                                ? 'bg-[#D4AF37]/14 ring-1 ring-[#D4AF37]/75'
                                : available
                                  ? 'hover:bg-white/5 opacity-90 hover:opacity-100'
                                  : 'hover:bg-white/5 opacity-55 hover:opacity-75'
                            }`}
                          >
                            <div
                              className={`min-h-[24px] flex items-center justify-center text-[9px] sm:text-[10px] font-extrabold leading-tight text-center px-0.5 ${
                                available ? 'text-theme-gold' : 'text-theme-muted'
                              }`}
                            >
                              {dynamicNote}
                            </div>
                            <div className="h-24 sm:h-26 w-full flex items-end justify-center">
                              <img
                                src={bottleSrc}
                                alt={`${perfume.name} ${item.key}`}
                                loading="lazy"
                                className={`${item.imgH} w-auto object-contain object-bottom mh-bottle-cutout-img transition-transform duration-300 ${
                                  active ? 'scale-105' : 'group-hover:scale-105'
                                }`}
                              />
                            </div>
                            <div className="w-full pt-1 space-y-0.5 leading-tight">
                              <div
                                className={`text-[11px] sm:text-xs font-extrabold ${
                                  active ? 'text-[#F3D77D]' : 'text-theme-primary'
                                }`}
                              >
                                {item.key}
                              </div>
                              <div
                                className={`text-[10px] sm:text-[11px] font-bold ${
                                  active ? 'text-theme-gold' : 'text-theme-secondary'
                                }`}
                              >
                                {itemPrice} MAD
                              </div>
                              <div className="text-[9.5px] sm:text-[10px] text-theme-muted font-semibold leading-tight">
                                <span className="block">{item.sprays}</span>
                                <span className="block opacity-85">{item.span}</span>
                              </div>
                              <div className="text-[9.5px] sm:text-[10px] text-emerald-500 font-bold leading-tight">
                                ≈ {dailyCost} {lang === 'ar' ? 'د/يوم' : 'MAD/j'}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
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

                {/* Primary CTA: Express COD Order */}
                <MagneticButton className="w-full" strength={5}>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('directCodFormCard');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                    className="w-full min-h-[58px] py-3.5 px-5 rounded-2xl btn-gold font-extrabold shadow-xl flex flex-col items-center justify-center gap-0.5 text-center cursor-pointer"
                  >
                    <span className="inline-flex items-center justify-center gap-2 text-sm sm:text-base leading-snug">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'اطلب الآن — الدفع عند الاستلام'
                          : lang === 'fr'
                            ? 'Commander Maintenant — Paiement à la livraison'
                            : 'Order Now — Cash on Delivery'}
                      </span>
                    </span>
                    <span className="text-[11px] font-bold opacity-85 tabular-nums">
                      {lang === 'ar'
                        ? `${subtotal} MAD · بدون بطاقة بنكية`
                        : lang === 'fr'
                          ? `${subtotal} MAD · Sans carte bancaire`
                          : `${subtotal} MAD · No card required`}
                    </span>
                  </button>
                </MagneticButton>

                {/* Secondary CTA: Add to Cart */}
                <button
                  type="button"
                  onClick={() => onAddToCart(perfume, size, bottleColor, qty)}
                  className="w-full h-12 px-4 rounded-2xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] hover:text-theme-gold text-theme-primary font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0 text-theme-gold" />
                  <span>
                    {lang === 'ar'
                      ? `أضف إلى السلة (${subtotal} MAD)`
                      : lang === 'fr'
                        ? `Ajouter au panier (${subtotal} MAD)`
                        : `Add to Cart (${subtotal} MAD)`}
                  </span>
                </button>

                {/* Subtle Inline WhatsApp Order & Consultation Row (Zero Button Clutter) */}
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-xs font-bold">
                  <a
                    href={directWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackWhatsAppClick('pdp')}
                    className="inline-flex items-center gap-1.5 text-emerald-500 hover:underline underline-offset-4 transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'اطلب سريعاً عبر واتساب'
                        : lang === 'fr'
                          ? 'Commander sur WhatsApp'
                          : 'Order via WhatsApp'}
                    </span>
                  </a>
                  <span className="text-theme-muted" aria-hidden="true">
                    ·
                  </span>
                  <a
                    href={askPerfumeWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackWhatsAppClick('pdp')}
                    className="inline-flex items-center gap-1.5 text-theme-secondary hover:text-theme-gold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'استشارة سريعة قبل الطلب'
                        : lang === 'fr'
                          ? 'Poser une question'
                          : 'Ask before ordering'}
                    </span>
                  </a>
                </div>

                {/* Concise COD Inspection Reassurance Line */}
                <p className="text-center text-[11px] font-medium text-theme-muted">
                  {lang === 'ar'
                    ? 'الدفع عند الاستلام فقط · حق معاينة الطرد قبل الأداء · تأكيد سريع خلال ساعات العمل'
                    : lang === 'fr'
                      ? 'Paiement à la livraison uniquement · Vérification du colis avant paiement · Confirmation rapide'
                      : 'Cash on Delivery only · Inspect parcel before paying · Fast confirmation'}
                </p>

                {/* Smart Moroccan City Delivery ETA + Exact Shipping Calculator + 48h Exchange Seal */}
                <div className="rounded-2xl border border-[#D4AF37]/35 bg-theme-elevated p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-theme-primary">
                      <Truck className="w-4 h-4 text-theme-gold shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'حاسبة التوصيل لمدينتك:'
                          : lang === 'fr'
                            ? 'Calculateur de livraison par ville :'
                            : 'Smart City Delivery Calculator:'}
                      </span>
                    </div>
                    <select
                      aria-label={
                        lang === 'ar'
                          ? 'اختر المدينة المغربية لحساب التوصيل'
                          : lang === 'fr'
                            ? 'Sélectionner une ville marocaine pour estimer la livraison'
                            : 'Select Moroccan city for delivery estimate'
                      }
                      value={etaCity}
                      onChange={(e) => {
                        const nextCity = e.target.value;
                        setEtaCity(nextCity);
                        setCustomerCity(nextCity);
                        trackCitySelected({
                          city: nextCity,
                          shippingFeeMad: isFreeShip
                            ? 0
                            : getCityShippingFee(nextCity, shippingFee),
                          source: 'pdp',
                        });
                      }}
                      className="w-full sm:w-auto sm:min-w-[230px] max-w-full px-3.5 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                    >
                      {MOROCCAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {getLocalizedCityName(c, lang)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-theme tabular-nums">
                    <div className="rounded-xl border border-theme bg-theme-card px-3 py-2">
                      <div className="text-[10px] text-theme-muted">
                        {lang === 'ar'
                          ? 'مدة التوصيل المتوقعة'
                          : lang === 'fr'
                            ? 'Délai estimé'
                            : 'Estimated Arrival'}
                      </div>
                      <div className="font-extrabold text-emerald-500 mt-0.5">
                        {deliveryEta.windowLabel[lang]}
                      </div>
                    </div>
                    <div className="rounded-xl border border-theme bg-theme-card px-3 py-2">
                      <div className="text-[10px] text-theme-muted">
                        {lang === 'ar'
                          ? `تكلفة الشحن (${getLocalizedCityName(etaCity, lang)})`
                          : lang === 'fr'
                            ? `Livraison (${getLocalizedCityName(etaCity, lang)})`
                            : `Shipping (${getLocalizedCityName(etaCity, lang)})`}
                      </div>
                      <div className="font-extrabold text-theme-gold mt-0.5">
                        {isFreeShip
                          ? lang === 'ar'
                            ? 'توصيل مجاني ✓'
                            : lang === 'fr'
                              ? 'Gratuite ✓'
                              : 'Free Shipping ✓'
                          : `${etaCityFee} MAD`}
                      </div>
                    </div>
                  </div>

                  {!isFreeShip && (
                    <div className="text-[11px] font-semibold text-theme-secondary tabular-nums">
                      {lang === 'ar'
                        ? `أضف ${missingForFreeShip} درهم أخرى للاستفادة من التوصيل المجاني لجميع مدن المغرب.`
                        : lang === 'fr'
                          ? `Ajoutez ${missingForFreeShip} MAD pour débloquer la livraison gratuite.`
                          : `Add ${missingForFreeShip} MAD more to unlock Free Nationwide Delivery.`}
                    </div>
                  )}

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
                        ? 'استبدال وإرجاع خلال 7 أيام (للمنتجات المغلقة)'
                        : lang === 'fr'
                          ? 'Retour & échange sous 7 jours (non ouvert)'
                          : '7-Day Unopened Return & Exchange'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Express Direct COD Form */}
            <div
              id="directCodFormCard"
              ref={directOrderSectionRef}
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
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm font-extrabold text-theme-primary pt-2 border-t border-theme">
                    <span className="shrink-0">{translate(lang, 'totalLabel')}</span>
                    <span className="text-theme-gold text-end tabular-nums">
                      {!isFreeShip && !hasEnteredCity
                        ? lang === 'ar'
                          ? `${subtotal + 20} درهم (كازا) · ${subtotal + 40} درهم (باقي المدن)`
                          : lang === 'fr'
                            ? `${subtotal + 20} MAD (Casa) · ${subtotal + 40} MAD (autres villes)`
                            : `${subtotal + 20} MAD (Casa) · ${subtotal + 40} MAD (other cities)`
                        : `${total} MAD`}
                    </span>
                  </div>
                </div>

                {hasSavedProfile && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/40 bg-theme-badge px-3.5 py-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-theme-gold">
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'تم ملء بياناتك تلقائياً من طلبك السابق على هذا الجهاز'
                          : lang === 'fr'
                            ? 'Coordonnées pré-remplies depuis votre dernière commande'
                            : 'Autofilled from your previous order on this device'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleClearSavedProfile}
                      className="inline-flex items-center gap-1 font-bold text-theme-muted hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>
                        {lang === 'ar' ? 'مسح' : lang === 'fr' ? 'Effacer' : 'Clear'}
                      </span>
                    </button>
                  </div>
                )}

                <CityDistrictFields
                  lang={lang}
                  datalistId="mh-pdp-cities"
                  city={customerCity}
                  address={customerAddress}
                  onCityChange={setCustomerCity}
                  onAddressChange={setCustomerAddress}
                  nameInputNode={
                    <div>
                      <label className="block text-xs font-bold text-theme-secondary mb-1.5">
                        {translate(lang, 'fieldName')}
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="name"
                        placeholder={
                          lang === 'ar'
                            ? 'مثلاً: محمد العلمي'
                            : lang === 'fr'
                              ? 'Ex : Mohamed El Alami'
                              : 'e.g. Mohamed El Alami'
                        }
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-sm focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  }
                  phoneInputNode={
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label className="block text-xs font-bold text-theme-secondary">
                          {translate(lang, 'fieldPhone')}
                        </label>
                        {isCustomerPhoneValid && !phoneError && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? 'رقم صحيح'
                                : lang === 'fr'
                                  ? 'Valide'
                                  : 'Valid'}
                            </span>
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          required
                          dir="ltr"
                          placeholder="06 XX XX XX XX"
                          value={customerPhone}
                          onChange={(e) => {
                            const formatted = normalizeMoroccanPhoneInput(
                              e.target.value,
                              false
                            );
                            setCustomerPhone(formatted);
                            if (phoneError) setPhoneError(null);
                          }}
                          onBlur={() => {
                            if (customerPhone.trim()) {
                              setCustomerPhone(
                                normalizeMoroccanPhoneInput(customerPhone, true)
                              );
                            }
                          }}
                          className={`w-full px-4 py-3 pe-9 rounded-xl border bg-theme-input text-theme-primary text-sm focus:outline-none tabular-nums ${
                            phoneError
                              ? 'border-red-500'
                              : isCustomerPhoneValid
                                ? 'border-emerald-500/70 focus:border-emerald-500'
                                : 'border-theme focus:border-[#D4AF37]'
                          }`}
                        />
                        {isCustomerPhoneValid && !phoneError && (
                          <CheckCircle2
                            aria-hidden="true"
                            className="w-4 h-4 text-emerald-500 absolute top-1/2 -translate-y-1/2 end-3 pointer-events-none"
                          />
                        )}
                      </div>
                      {phoneError && (
                        <p className="text-[11px] text-red-400 mt-1 font-semibold">
                          {phoneError}
                        </p>
                      )}
                    </div>
                  }
                />

                {/* Clear Live Delivery Cost & Arrival Promise Above Confirm CTA */}
                <div className="rounded-2xl border border-[#D4AF37]/30 bg-theme-elevated px-3.5 py-2.5 text-[11px] text-theme-secondary flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-theme-primary">
                    <Truck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                    {isFreeShip
                      ? lang === 'ar'
                        ? 'توصيل مجاني لجميع مدن المغرب'
                        : lang === 'fr'
                          ? 'Livraison gratuite partout au Maroc'
                          : 'Free nationwide delivery'
                      : hasEnteredCity
                        ? isCasablancaCity(customerCity)
                          ? lang === 'ar'
                            ? 'الدار البيضاء: 20 درهم · خلال 24 ساعة'
                            : lang === 'fr'
                              ? 'Casablanca : 20 MAD · en 24h'
                              : 'Casablanca: 20 MAD · in 24h'
                          : lang === 'ar'
                            ? `${customerCity.trim()}: 40 درهم · خلال 24–72 ساعة`
                            : lang === 'fr'
                              ? `${customerCity.trim()} : 40 MAD · en 24–72h`
                              : `${customerCity.trim()}: 40 MAD · in 24–72h`
                        : lang === 'ar'
                          ? 'الدار البيضاء: 20 درهم (24س) · باقي المدن: 40 درهم (24–72س) · مجاني من 200 درهم'
                          : lang === 'fr'
                            ? 'Casa : 20 MAD (24h) · Autres : 40 MAD (24–72h) · Gratuit dès 200 MAD'
                            : 'Casa: 20 MAD (24h) · Others: 40 MAD (24–72h) · Free from 200 MAD'}
                  </span>
                  <span className="text-theme-muted" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-emerald-500 font-bold">
                    {lang === 'ar'
                      ? 'فحص الطرد قبل الأداء'
                      : lang === 'fr'
                        ? 'Vérification avant paiement'
                        : 'Inspect before paying'}
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[52px] btn-gold py-3.5 px-5 rounded-2xl font-extrabold text-sm sm:text-[15px] shadow-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    {!isFreeShip && !hasEnteredCity
                      ? `${translate(lang, 'confirmCodOrderBtn')} — ${subtotal} MAD`
                      : `${translate(lang, 'confirmCodOrderBtn')} — ${total} MAD`}
                  </span>
                </button>

                <p className="text-center text-[11px] font-semibold text-theme-secondary -mt-1.5">
                  {lang === 'ar'
                    ? 'لن تدفع شيئاً الآن · الدفع نقداً عند الاستلام بعد فحص الطرد'
                    : lang === 'fr'
                      ? 'Aucun paiement en ligne · Payez en espèces après vérification du colis'
                      : 'Pay nothing online · Cash on delivery after inspecting your parcel'}
                </p>

                <a
                  href={directWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3.5 rounded-xl border border-[#1EA952]/40 bg-[#1EA952]/10 hover:bg-[#1EA952]/20 text-[#1EA952] font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'أو أرسل هذا الطلب مباشرة عبر واتساب'
                      : lang === 'fr'
                        ? 'Ou envoyer cette commande via WhatsApp'
                        : 'Or send this order directly via WhatsApp'}
                  </span>
                </a>

                <div className="space-y-1.5 pt-0.5">
                  <label className="flex items-start gap-2.5 text-[11px] leading-relaxed cursor-pointer select-none text-theme-muted px-0.5">
                    <input
                      type="checkbox"
                      checked={explicitTermsAccepted}
                      onChange={(e) => setExplicitTermsAccepted(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-theme-strong accent-[#D4AF37] shrink-0 cursor-pointer"
                    />
                    <span>
                      {lang === 'ar'
                        ? 'اطلعت على'
                        : lang === 'fr'
                          ? 'J’ai lu les'
                          : 'I reviewed the'}{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenPolicy('terms');
                        }}
                        className="text-theme-gold underline font-semibold cursor-pointer"
                      >
                        {translate(lang, 'policyTerms')}
                      </button>{' '}
                      {translate(lang, 'agreeAnd')}{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenPolicy('privacy');
                        }}
                        className="text-theme-gold underline font-semibold cursor-pointer"
                      >
                        {translate(lang, 'policyPrivacy')}
                      </button>{' '}
                      <span className="text-theme-muted">
                        {lang === 'ar'
                          ? '(اختياري)'
                          : lang === 'fr'
                            ? '(optionnel)'
                            : '(optional)'}
                      </span>
                    </span>
                  </label>
                  <p className="text-[10.5px] text-theme-muted leading-snug px-0.5">
                    {lang === 'ar'
                      ? 'تأكيد الطلب عبر واتساب/الهاتف خلال ساعات العمل · فحص الطرد والتغليف قبل الأداء · استرجاع 7 أيام للقنينات المغلقة.'
                      : lang === 'fr'
                        ? 'Confirmation rapide aux heures ouvrées · Vérification du colis avant paiement · Retour 7j (flacon scellé).'
                        : 'Quick confirmation during business hours · Inspect parcel before paying · 7-day returns (unopened bottle).'}
                  </p>
                </div>
              </form>

              {/* Honest Parcel & Buyer Protection Proof Card ("What's Inside Your Parcel?") */}
              <div className="rounded-2xl border border-[#D4AF37]/35 bg-theme-elevated p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-theme-primary">
                  <PackageCheck className="w-4 h-4 text-theme-gold shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'ماذا ستتسلم داخل الطرد؟ (ضمان دار حرمن الحقيقي)'
                      : lang === 'fr'
                        ? 'Que recevez-vous dans votre colis ? (Garantie Maison Harmane)'
                        : 'What arrives in your parcel? (Maison Harmane Guarantee)'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] sm:text-xs">
                  <div className="rounded-xl border border-theme bg-theme-card p-3 space-y-0.5">
                    <div className="font-bold text-theme-primary">
                      {lang === 'ar'
                        ? 'قارورة دار حرمن محكمة الإغلاق'
                        : lang === 'fr'
                          ? 'Flacon Maison Harmane scellé'
                          : 'Sealed Maison Harmane Bottle'}
                    </div>
                    <p className="text-theme-muted leading-snug">
                      {lang === 'ar'
                        ? 'تركيز Extrait de Parfum 30% في عبوة جديدة ومختومة بعناية.'
                        : lang === 'fr'
                          ? 'Concentration Extrait 30% dans un flacon neuf et scellé.'
                          : '30% Extrait de Parfum concentration in a fresh, sealed bottle.'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-theme bg-theme-card p-3 space-y-0.5">
                    <div className="font-bold text-theme-primary">
                      {lang === 'ar'
                        ? 'تغليف واقٍ مزدوج ضد الكسر'
                        : lang === 'fr'
                          ? 'Emballage renforcé anti-choc'
                          : 'Protective Shock-Proof Parcel'}
                    </div>
                    <p className="text-theme-muted leading-snug">
                      {lang === 'ar'
                        ? 'حماية محكمة ضد الصدمات لتصل قنينتك سليمة إلى باب بيتك.'
                        : lang === 'fr'
                          ? 'Protection bulles renforcée pour arriver intacte à votre porte.'
                          : 'Cushioned protective wrap so every bottle arrives intact.'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-theme bg-theme-card p-3 space-y-0.5">
                    <div className="font-bold text-emerald-500">
                      {lang === 'ar'
                        ? 'افتح الطرد وعاينه قبل الأداء'
                        : lang === 'fr'
                          ? 'Ouvrez et vérifiez avant de payer'
                          : 'Open & Inspect Before Paying'}
                    </div>
                    <p className="text-theme-muted leading-snug">
                      {lang === 'ar'
                        ? 'لك الحق الكامل في التأكد من طلبك أمام الموزّع قبل دفع أي درهم.'
                        : lang === 'fr'
                          ? 'Vérifiez votre commande devant le livreur avant tout paiement.'
                          : 'Confirm your exact order with the courier before paying cash.'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-theme bg-theme-card p-3 space-y-0.5">
                    <div className="font-bold text-theme-gold">
                      {lang === 'ar'
                        ? 'استبدال مجاني خلال 7 أيام'
                        : lang === 'fr'
                          ? 'Échange gratuit sous 7 jours'
                          : '7-Day Free Replacement'}
                    </div>
                    <p className="text-theme-muted leading-snug">
                      {lang === 'ar'
                        ? 'تعويض فوري ومجاني 100% في حال أي كسر أو خطأ في العطر.'
                        : lang === 'fr'
                          ? 'Remplacement 100% gratuit en cas de casse ou d’erreur.'
                          : '100% free replacement if damaged in transit or mismatched.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Cosmetic Safety, Ingredients & Usage Precautions on Every Product Page */}
              <div className="rounded-2xl border border-theme bg-theme-elevated px-4 py-3.5 text-[11px] sm:text-xs leading-relaxed text-theme-muted space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-theme-secondary">
                  <ShieldCheck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'احتياطات الاستعمال والسلامة ومكونات العطر'
                      : lang === 'fr'
                        ? 'Précautions d’emploi, sécurité & composition'
                        : 'Safety Precautions & Formulation Info'}
                  </span>
                </div>
                <p>
                  {lang === 'ar'
                    ? 'للاستعمال الخارجي فقط. منتج تجميلي يحتوي على كحول تجميلي نقي وزيوت عطرية مركّزة (Extrait de Parfum 30%) وماء مقطر — قابل للاشتعال؛ يُحفظ بعيداً عن الحرارة واللهب المباشر ومتناول الأطفال، وتُتجنّب منطقة العينين أو البشرة المتهيجة. يُنصح لذوي البشرة الحساسة باختبار رشة خفيفة على جزء صغير من المعصم أولاً، مع حفظ القنينة في مكان بارد وجاف بعيداً عن أشعة الشمس المباشرة.'
                    : lang === 'fr'
                      ? 'Usage externe uniquement. Composition : Alcohol Denat., Parfum (Extrait 30%), Aqua. Produit inflammable : tenir éloigné de la chaleur, des flammes et des enfants. Éviter le contact avec les yeux ou une peau irritée. Pour les peaux sensibles, un test préalable sur une petite zone du poignet est conseillé. Conserver à l’abri de la lumière et de la chaleur.'
                      : 'For external use only. Composition: Alcohol Denat., Parfum (30% Extrait), Aqua. Flammable: keep away from heat, open flames, and children. Avoid spraying near eyes or irritated skin. A small wrist patch test is recommended for sensitive skin. Store in a cool, dry place away from direct sunlight.'}
                </p>
              </div>

              {/* Legal & Trademark Independence Disclaimer on Every Product Page */}
              <div className="rounded-2xl border border-theme bg-theme-elevated px-4 py-3 text-[11px] leading-relaxed text-theme-muted">
                <span className="font-bold text-theme-secondary">
                  {lang === 'ar'
                    ? 'تنويه قانوني:'
                    : lang === 'fr'
                      ? 'Mention légale :'
                      : 'Legal Disclaimer:'}
                </span>{' '}
                {lang === 'ar'
                  ? 'هذا العطر تركيبة عطرية خاصة ومستقلة من دار حرمن (Maison Harmane) بتركيز 30% Extrait de Parfum، ولا تتبع دار حرمن ولا ترتبط بأي شركة أو علامة تجارية عالمية أخرى. جميع النوتات المذكورة تصف الطابع العطري للتركيبة فقط.'
                  : lang === 'fr'
                    ? 'Ce parfum est une création indépendante signée Maison Harmane en Extrait de Parfum 30%. Maison Harmane n’est affiliée ni associée à aucune autre maison ou marque commerciale tierce. Les notes indiquées décrivent uniquement le profil olfactif de notre formulation.'
                    : 'This fragrance is an independent formulation crafted by Maison Harmane in 30% Extrait de Parfum. Maison Harmane is not affiliated with, endorsed by, or connected to any other perfume house or third-party trademark. Listed notes describe our own olfactory profile only.'}
              </div>
            </div>
          </div>
        </div>

        {/* Signature Royal Layering Duo Card */}
        {layeringPartner && (
          <section className="pt-8 border-t border-theme">
            <div className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-7 shadow-luxury grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 flex items-center justify-center gap-2.5 sm:gap-4">
                <div className="relative w-28 sm:w-36 min-w-0 aspect-[3/4] arch-niche mh-arch-sheen border-2 border-[#D4AF37]/60 overflow-hidden shadow-md">
                  <PerfumeImage
                    perfume={perfume}
                    bottleColor={bottleColor}
                    theme={theme}
                    customAssets={customAssets}
                    alt={perfume.imageAlt?.[lang] || perfume.name}
                    className="w-full h-full object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-2 inset-x-2 text-center text-[11px] font-bold text-white truncate">
                    {getPerfumeDisplayName(perfume, lang)}
                  </div>
                </div>

                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#D4AF37]/60 bg-theme-badge text-theme-gold flex items-center justify-center font-extrabold shrink-0">
                  <Plus className="w-4 h-4" />
                </div>

                <button
                  type="button"
                  onClick={() => onOpenProduct(layeringPartner.sku)}
                  className="group relative w-28 sm:w-36 min-w-0 aspect-[3/4] arch-niche mh-arch-sheen border-2 border-[#D4AF37]/60 hover:border-[#D4AF37] overflow-hidden shadow-md transition-all cursor-pointer"
                >
                  <PerfumeImage
                    perfume={layeringPartner}
                    theme={theme}
                    customAssets={customAssets}
                    alt={layeringPartner.imageAlt?.[lang] || layeringPartner.name}
                    className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-2 inset-x-2 text-center text-[11px] font-bold text-white group-hover:text-[#F3D77D] truncate">
                    {getPerfumeDisplayName(layeringPartner, lang)}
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

        {/* Community Real-World Longevity & Sillage Performance Poll */}
        <section className="pt-8 border-t border-theme space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-theme-gold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? 'انطباع المجربين على الثبات والفوحان'
                    : lang === 'fr'
                      ? 'Ressenti Communauté · Tenue & Sillage'
                      : 'Community Wear Test · Longevity & Sillage'}
                </span>
              </div>
              <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary">
                {lang === 'ar'
                  ? 'كيف كان أداؤه معك؟ صوّت بلمسة واحدة'
                  : lang === 'fr'
                    ? 'Quelle a été votre expérience ? Votez en un clic'
                    : 'How did it perform for you? Tap to vote'}
              </h2>
            </div>
            {(perfSummary.userLongevity || perfSummary.userSillage) && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-500">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'شكراً لمشاركتك تصويتك'
                    : lang === 'fr'
                      ? 'Merci pour votre vote'
                      : 'Thanks for voting'}
                </span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Longevity Poll */}
            {(() => {
              const totalLon =
                perfSummary.longevity.moderate +
                perfSummary.longevity.long +
                perfSummary.longevity.eternal;
              const lonOptions: Array<{ id: LongevityBucket; label: string }> = [
                {
                  id: 'moderate',
                  label:
                    lang === 'ar'
                      ? 'خفيف وهادئ (للاستخدام اليومي السريع)'
                      : lang === 'fr'
                        ? 'Modérée (usage quotidien léger)'
                        : 'Moderate (light daily wear)',
                },
                {
                  id: 'long',
                  label:
                    lang === 'ar'
                      ? 'متوازن وطويل (يوم عمل كامل)'
                      : lang === 'fr'
                        ? 'Longue & équilibrée (journée complète)'
                        : 'Balanced & long-lasting',
                },
                {
                  id: 'eternal',
                  label:
                    lang === 'ar'
                      ? 'مكثّف وعميق (أثر بارز على الملابس)'
                      : lang === 'fr'
                        ? 'Intense & profonde (tenue marquée)'
                        : 'Intense & deep (lingers on fabric)',
                },
              ];
              return (
                <div className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-theme-gold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar'
                          ? 'الثبات (Longevity)'
                          : lang === 'fr'
                            ? 'Tenue (Longevity)'
                            : 'Longevity'}
                      </span>
                    </span>
                    <span className="text-[10px] font-semibold text-theme-muted tabular-nums">
                      {totalLon > 0
                        ? `${totalLon} ${lang === 'ar' ? 'تقييم' : 'votes'}`
                        : lang === 'ar'
                          ? 'كن أول من يشارك تجربته'
                          : lang === 'fr'
                            ? 'Soyez le premier à voter'
                            : 'Be the first to vote'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {lonOptions.map((opt) => {
                      const count = perfSummary.longevity[opt.id];
                      const pct = totalLon > 0 ? Math.round((count / totalLon) * 100) : 0;
                      const selected = perfSummary.userLongevity === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleVotePerformance('longevity', opt.id)}
                          aria-pressed={selected}
                          className={`w-full text-start rounded-xl border p-2.5 transition-colors cursor-pointer space-y-1.5 ${
                            selected
                              ? 'border-[#D4AF37] bg-theme-badge'
                              : 'border-theme bg-theme-elevated/60 hover:border-theme-strong'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-bold ${
                                selected ? 'text-theme-gold' : 'text-theme-primary'
                              }`}
                            >
                              {opt.label}
                            </span>
                            {totalLon > 0 && (
                              <span className="font-extrabold text-theme-gold tabular-nums">
                                {pct}%
                              </span>
                            )}
                          </div>
                          {totalLon > 0 && (
                            <div className="h-1.5 w-full rounded-full bg-theme-input overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#C89B2B] via-[#F3D77D] to-[#D4AF37] transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Sillage Poll */}
            {(() => {
              const totalSil =
                perfSummary.sillage.intimate +
                perfSummary.sillage.noticeable +
                perfSummary.sillage.strong;
              const silOptions: Array<{ id: SillageBucket; label: string }> = [
                {
                  id: 'intimate',
                  label:
                    lang === 'ar'
                      ? 'قريب وهادئ (للمكتب والنهار)'
                      : lang === 'fr'
                        ? 'Intime & discret (bureau)'
                        : 'Intimate (close-skin)',
                },
                {
                  id: 'noticeable',
                  label:
                    lang === 'ar'
                      ? 'متوازن وواضح حولك'
                      : lang === 'fr'
                        ? 'Modéré & remarquable'
                        : 'Noticeable arm-length',
                },
                {
                  id: 'strong',
                  label:
                    lang === 'ar'
                      ? 'فوحان قوي وملفت للمكان'
                      : lang === 'fr'
                        ? 'Puissant & captivant'
                        : 'Strong & room-filling',
                },
              ];
              return (
                <div className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-theme-gold">
                      <Wind className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar'
                          ? 'الفوحان (Sillage)'
                          : lang === 'fr'
                            ? 'Sillage & Projection'
                            : 'Sillage & Projection'}
                      </span>
                    </span>
                    <span className="text-[10px] font-semibold text-theme-muted tabular-nums">
                      {totalSil > 0
                        ? `${totalSil} ${lang === 'ar' ? 'تقييم' : 'votes'}`
                        : lang === 'ar'
                          ? 'كن أول من يشارك تجربته'
                          : lang === 'fr'
                            ? 'Soyez le premier à voter'
                            : 'Be the first to vote'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {silOptions.map((opt) => {
                      const count = perfSummary.sillage[opt.id];
                      const pct = totalSil > 0 ? Math.round((count / totalSil) * 100) : 0;
                      const selected = perfSummary.userSillage === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleVotePerformance('sillage', opt.id)}
                          aria-pressed={selected}
                          className={`w-full text-start rounded-xl border p-2.5 transition-colors cursor-pointer space-y-1.5 ${
                            selected
                              ? 'border-[#D4AF37] bg-theme-badge'
                              : 'border-theme bg-theme-elevated/60 hover:border-theme-strong'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-bold ${
                                selected ? 'text-theme-gold' : 'text-theme-primary'
                              }`}
                            >
                              {opt.label}
                            </span>
                            {totalSil > 0 && (
                              <span className="font-extrabold text-theme-gold tabular-nums">
                                {pct}%
                              </span>
                            )}
                          </div>
                          {totalSil > 0 && (
                            <div className="h-1.5 w-full rounded-full bg-theme-input overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#C89B2B] via-[#F3D77D] to-[#D4AF37] transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* 5-Part Moroccan Buyer-Intent Editorial Guide & Per-Perfume FAQ */}
        <section
          aria-label={
            lang === 'ar'
              ? `الدليل الكامل لعطر ${getPerfumeDisplayName(perfume, lang)} في المغرب`
              : lang === 'fr'
                ? `Guide complet du parfum ${getPerfumeDisplayName(perfume, lang)} au Maroc`
                : `Complete guide to ${getPerfumeDisplayName(perfume, lang)} in Morocco`
          }
          className="pt-8 border-t border-theme space-y-6"
        >
          <div className="space-y-1.5 max-w-3xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-theme-gold">
              {lang === 'ar'
                ? 'دليل المشتري في المغرب · دار حرمن'
                : lang === 'fr'
                  ? 'Guide Parfum Maroc · Maison Harmane'
                  : 'Morocco Fragrance Guide · Maison Harmane'}
            </span>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary">
              {lang === 'ar'
                ? `كل ما تحتاج معرفته عن عطر ${getPerfumeDisplayName(perfume, lang)} في المغرب`
                : lang === 'fr'
                  ? `Tout savoir sur ${getPerfumeDisplayName(perfume, lang)} au Maroc`
                  : `Everything to know about ${getPerfumeDisplayName(perfume, lang)} in Morocco`}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* 1. Scent Character & Performance Profile */}
            <article className="rounded-2xl border border-theme bg-theme-card p-5 space-y-2">
              <h2 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary">
                {lang === 'ar'
                  ? `1. الرائحة، الطابع العطري، ومؤشر الأداء (${profile.longevityScore}/5)`
                  : lang === 'fr'
                    ? `1. Odeur, caractère et profil de tenue (${profile.longevityScore}/5)`
                    : `1. Scent character & performance profile (${profile.longevityScore}/5)`}
              </h2>
              <p className="text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? `يقدّم ${getPerfumeDisplayName(perfume, lang)} توقيعاً عطرياً ${getCategoryLabel(perfume.category)} بتركيز Extrait de Parfum بنسبة 30% من الزيوت العطرية، وهو مثالي لـ ${timeText} ومناسب لأجواء ${seasonText} في المغرب. يتميز بمؤشر ثبات ${profile.longevityScore}/5 وفوحان ${sillageText} (${profile.sillageScore}/5)، مع تفاوت طبيعي حسب البشرة والمناخ.`
                  : lang === 'fr'
                    ? `${getPerfumeDisplayName(perfume, lang)} est un Extrait de Parfum concentré à 30% (${getCategoryLabel(perfume.category)}), conçu pour ${timeText} et adapté au climat marocain (${seasonText}). Il affiche un profil de tenue de ${profile.longevityScore}/5 et un sillage ${sillageText} (${profile.sillageScore}/5), variable selon la peau et la météo.`
                    : `${getPerfumeDisplayName(perfume, lang)} is crafted at 30% Extrait de Parfum concentration (${getCategoryLabel(perfume.category)}), ideal for ${timeText} and suited for ${seasonText} in Morocco, rated ${profile.longevityScore}/5 for longevity and ${profile.sillageScore}/5 (${sillageText}) for sillage, varying naturally by skin and climate.`}
              </p>
            </article>

            {/* 2. Complete Olfactory Composition */}
            <article className="rounded-2xl border border-theme bg-theme-card p-5 space-y-2">
              <h2 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary">
                {lang === 'ar'
                  ? '2. التركيبة العطرية الكاملة والهرم العطري'
                  : lang === 'fr'
                    ? '2. Composition & pyramide olfactive complète'
                    : '2. Complete olfactory composition'}
              </h2>
              <p className="text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? `يفتتح العطر بنفحات عليا من ${perfume.top.ar}، ثم يتطور نحو قلب غني بـ ${perfume.heart.ar}، ويستقر أخيراً على قاعدة ثابتة ودافئة من ${perfume.base.ar}. هذا التدرّج المتوازن يمنح العطر حضوراً ناعماً دون حدة كحولية مزعجة.`
                  : lang === 'fr'
                    ? `La composition s’ouvre sur des notes de tête de ${perfume.top.fr}, évolue vers un cœur de ${perfume.heart.fr}, puis s’installe durablement sur un fond de ${perfume.base.fr}. Un équilibre maîtrisé qui évite l’excès d’alcool et valorise la richesse des essences.`
                    : `It opens with ${perfume.top.en}, unfolds into a heart of ${perfume.heart.en}, and dries down on a lasting base of ${perfume.base.en} for a smooth, refined trail.`}
              </p>
            </article>

            {/* 3. Morocco COD Delivery & Inspection */}
            <article className="rounded-2xl border border-theme bg-theme-card p-5 space-y-2">
              <h2 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary">
                {lang === 'ar'
                  ? '3. التوصيل في المغرب والدفع عند الاستلام'
                  : lang === 'fr'
                    ? '3. Livraison au Maroc & paiement à la livraison'
                    : '3. Morocco delivery & Cash on Delivery'}
              </h2>
              <p className="text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? `نُحضّر طلبك ونشحنه مباشرة من الدار البيضاء خلال 24 إلى 48 ساعة نحو الدار البيضاء، الرباط، مراكش، طنجة، فاس، أكادير وجميع المدن المغربية. الدفع يتم نقداً عند الاستلام فقط بعد فحص سلامة الطرد والتأكد من مطابقة القارورة لطلبك.`
                  : lang === 'fr'
                    ? `Expédié depuis Casablanca en 24h à 48h partout au Maroc (Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir et toutes les villes). Paiement en espèces à la livraison (COD) avec possibilité de vérifier votre colis avant de régler.`
                    : `Dispatched from Casablanca within 24–48 hours to Casablanca, Rabat, Marrakech, Tangier, Fes, Agadir, and all Moroccan cities. Pay Cash on Delivery only after inspecting your parcel.`}
              </p>
            </article>

            {/* 4. Price in MAD & Available Formats */}
            <article className="rounded-2xl border border-theme bg-theme-card p-5 space-y-2">
              <h2 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary">
                {lang === 'ar'
                  ? '4. الثمن بالدرهم المغربي والأحجام المتوفرة'
                  : lang === 'fr'
                    ? '4. Prix au Maroc (MAD) & formats disponibles'
                    : '4. Price in Morocco (MAD) & bottle formats'}
              </h2>
              <p className="text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? `يتوفر ${getPerfumeDisplayName(perfume, lang)} حالياً للطلب الفوري بحجم 30ml بثمن 50 درهم مغربي فقط، كما يمكنك اختياره ضمن باقة 4 عطور × 30ml بـ 200 درهم مع توصيل مجاني في كل المغرب. أما حجما 50ml و100ml فسيتم توفيرهما قريباً.`
                  : lang === 'fr'
                    ? `${getPerfumeDisplayName(perfume, lang)} est disponible immédiatement en flacon 30ml au prix de 50 MAD, ou intégré dans le Pack 4 Parfums × 30ml à 200 MAD avec livraison gratuite partout au Maroc. Les formats 50ml et 100ml arrivent prochainement.`
                    : `${getPerfumeDisplayName(perfume, lang)} is available now in 30ml for 50 MAD, or inside our 4 × 30ml Pack for 200 MAD with free shipping across Morocco. Larger 50ml and 100ml formats are coming soon.`}
              </p>
            </article>
          </div>

          {/* 5. Per-Perfume Honest Moroccan FAQ */}
          <div className="space-y-3.5 pt-2">
            <h2 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary">
              {lang === 'ar'
                ? `5. أسئلة شائعة حول ${getPerfumeDisplayName(perfume, lang)}`
                : lang === 'fr'
                  ? `5. Questions fréquentes sur ${getPerfumeDisplayName(perfume, lang)}`
                  : `5. Frequently asked questions about ${getPerfumeDisplayName(perfume, lang)}`}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-theme-primary">
                  {lang === 'ar'
                    ? 'هل العطر أصلي أم مستوحى؟'
                    : lang === 'fr'
                      ? 'S’agit-il d’un parfum inspiré ?'
                      : 'Is this an inspired independent extrait?'}
                </h3>
                <p className="text-xs text-theme-secondary leading-relaxed">
                  {lang === 'ar'
                    ? 'نعم بكل شفافية: عطور دار حرمن هي إبداعات مستقلة مستوحاة من أرقى التوجهات العطرية العالمية بتركيز 30% Extrait وثمن في المتناول في المغرب، دون أي ادعاء بالانتساب لعلامات أخرى.'
                    : lang === 'fr'
                      ? 'Oui, en toute transparence : Maison Harmane propose des créations indépendantes inspirées des grandes tendances olfactives, concentrées à 30% Extrait à prix juste au Maroc.'
                      : 'Yes, transparently: Maison Harmane crafts independent inspired 30% Extraits offering rich scent quality at fair Moroccan pricing, with no affiliation to other houses.'}
                </p>
              </div>
              <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-theme-primary">
                  {lang === 'ar'
                    ? 'كيف أستفيد من التوصيل المجاني؟'
                    : lang === 'fr'
                      ? 'Comment profiter de la livraison gratuite ?'
                      : 'How do I unlock free delivery in Morocco?'}
                </h3>
                <p className="text-xs text-theme-secondary leading-relaxed">
                  {lang === 'ar'
                    ? 'التوصيل مجاني تلقائياً ابتداءً من 200 درهم في جميع المدن المغربية، وأشهر خيار هو باقة 4 عطور 30ml من اختيارك بـ 200 درهم مع التوصيل المجاني.'
                    : lang === 'fr'
                      ? 'La livraison est offerte dès 200 MAD partout au Maroc, notamment avec notre Pack 4 Parfums 30ml à 200 MAD au choix.'
                      : 'Shipping is automatically free from 200 MAD nationwide — our most popular choice is the custom 4 × 30ml Pack for 200 MAD.'}
                </p>
              </div>
              <div className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-theme-primary">
                  {lang === 'ar'
                    ? 'ما هي سياسة الإرجاع أو الاستبدال؟'
                    : lang === 'fr'
                      ? 'Quelle est la politique de retour ?'
                      : 'What is the return & exchange policy?'}
                </h3>
                <p className="text-xs text-theme-secondary leading-relaxed">
                  {lang === 'ar'
                    ? 'تستبدل دار حرمن أي طرد مكسور أو خاطئ مجاناً وبشكل فوري، وتضمن حق التراجع خلال 7 أيام للمنتجات غير المفتوحة وفق القانون المغربي 31-08.'
                    : lang === 'fr'
                      ? 'Remplacement gratuit et immédiat en cas de casse ou d’erreur, et droit de rétractation de 7 jours pour tout flacon non ouvert (Loi 31-08).'
                      : 'Free instant replacement for any breakage or order error, plus a 7-day return window for unopened bottles under Moroccan Law 31-08.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Per-Perfume Verified Customer Reviews */}
        <section className="pt-8 border-t border-theme space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-theme-gold">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>
                  {lang === 'ar'
                    ? 'تقييمات الزبناء الموثّقة'
                    : lang === 'fr'
                      ? 'Avis Clients Vérifiés'
                      : 'Verified Customer Reviews'}
                </span>
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary">
                {lang === 'ar'
                  ? `آراء الزبناء حول ${perfume.name}`
                  : lang === 'fr'
                    ? `Avis sur ${perfume.name}`
                    : `Reviews for ${perfume.name}`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {avgPerfumeRating && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D4AF37]/50 bg-theme-badge text-xs font-extrabold text-theme-gold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#D4AF37] text-[#D4AF37]" />
                  <span>{avgPerfumeRating} / 5</span>
                  <span className="text-theme-muted font-semibold">
                    ({perfumeReviews.length})
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setReviewFormOpen((prev) => !prev);
                  setReviewSuccess(false);
                  setReviewError(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D4AF37]/60 bg-theme-card hover:border-[#D4AF37] text-theme-gold text-xs font-extrabold transition-colors cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? 'أضف تقييمك لهذا العطر'
                    : lang === 'fr'
                      ? 'Donner votre avis'
                      : 'Write a Review'}
                </span>
              </button>
            </div>
          </div>

          {reviewSuccess && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs sm:text-sm font-semibold text-emerald-400 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'شكراً لك! تم استلام تقييمك الصادق وسيظهر بعد المراجعة السريعة من فريق دار حرمن.'
                  : lang === 'fr'
                    ? 'Merci ! Votre avis a bien été reçu et sera publié après validation.'
                    : 'Thank you! Your review has been received and will appear once verified.'}
              </span>
            </div>
          )}

          {reviewFormOpen && (
            <form
              onSubmit={handlePerPerfumeReviewSubmit}
              className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-6 space-y-4 shadow-luxury"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-theme-primary">
                  {lang === 'ar'
                    ? `تقييم عطر ${perfume.name}`
                    : lang === 'fr'
                      ? `Votre avis sur ${perfume.name}`
                      : `Reviewing ${perfume.name}`}
                </div>
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setReviewRating(starVal)}
                      aria-label={`${starVal} stars`}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          starVal <= reviewRating
                            ? 'fill-[#D4AF37] text-[#D4AF37]'
                            : 'text-theme-muted'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'الاسم الكامل'
                      : lang === 'fr'
                        ? 'Votre nom'
                        : 'Your name'
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                />
                <input
                  type="text"
                  value={reviewCity}
                  onChange={(e) => setReviewCity(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'المدينة (مثال: الدار البيضاء)'
                      : lang === 'fr'
                        ? 'Ville (ex: Casablanca)'
                        : 'City (e.g., Casablanca)'
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'شاركنا رأيك في الثبات، الفوحان، والرائحة...'
                    : lang === 'fr'
                      ? 'Partagez votre ressenti sur la tenue, le sillage et les notes...'
                      : 'Share your thoughts on longevity, projection, and scent...'
                }
                className="w-full px-4 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
              />

              <div className="space-y-2">
                <input
                  type="text"
                  maxLength={40}
                  dir="ltr"
                  value={reviewOrderCode}
                  onChange={(e) => setReviewOrderCode(e.target.value.toUpperCase())}
                  placeholder={
                    lang === 'ar'
                      ? 'رقم الطلب اختيارياً (مثال: MH-2026-XXXX) لتوثيق الشراء ✓'
                      : lang === 'fr'
                        ? 'Code commande optionnel (ex: MH-2026-XXXX) pour badge vérifié ✓'
                        : 'Optional Order Code (e.g. MH-2026-XXXX) for Verified Buyer ✓'
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-theme bg-theme-input text-theme-primary font-mono text-xs sm:text-sm focus:outline-none focus:border-[#D4AF37]"
                />
                {recentDeviceOrders.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-theme-muted font-semibold">
                      {lang === 'ar'
                        ? 'طلباتك الأخيرة على هذا الجهاز:'
                        : lang === 'fr'
                          ? 'Vos commandes récentes :'
                          : 'Your recent orders:'}
                    </span>
                    {recentDeviceOrders.slice(0, 3).map((ord) => {
                      const active = reviewOrderCode.trim().toUpperCase() === ord.id.toUpperCase();
                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            setReviewOrderCode(ord.id);
                          }}
                          dir="ltr"
                          className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                              : 'border-theme bg-theme-elevated text-theme-gold hover:border-[#D4AF37]'
                          }`}
                        >
                          {ord.id}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {reviewError && (
                <p className="text-xs font-semibold text-red-400">{reviewError}</p>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setReviewFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-theme text-xs font-bold text-theme-secondary hover:text-theme-primary cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : lang === 'fr' ? 'Annuler' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {reviewSubmitting
                    ? lang === 'ar'
                      ? 'جاري الإرسال...'
                      : lang === 'fr'
                        ? 'Envoi...'
                        : 'Submitting...'
                    : lang === 'ar'
                      ? 'إرسال التقييم'
                      : lang === 'fr'
                        ? 'Publier l’avis'
                        : 'Submit Review'}
                </button>
              </div>
            </form>
          )}

          {perfumeReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {perfumeReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-theme bg-theme-card p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${
                              idx < rev.rating
                                ? 'fill-[#D4AF37] text-[#D4AF37]'
                                : 'text-theme-muted/40'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-mono text-theme-muted tabular-nums">
                        {rev.createdAt}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-theme-primary leading-relaxed">
                      «{rev.comment}»
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-theme flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-theme-gold truncate">{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 shrink-0">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          {lang === 'ar' ? 'مشترٍ موثّق' : lang === 'fr' ? 'Vérifié' : 'Verified'}
                        </span>
                      )}
                    </div>
                    <span className="text-theme-muted shrink-0">{rev.city}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-theme-strong bg-theme-card/60 p-6 text-center space-y-2">
              <p className="text-xs sm:text-sm text-theme-secondary">
                {lang === 'ar'
                  ? `هل جرّبت عطر ${perfume.name}؟ كن أول من يشارك تجربته الصادقة مع زبناء دار حرمن.`
                  : lang === 'fr'
                    ? `Vous avez testé ${perfume.name} ? Soyez le premier à partager votre avis authentique.`
                    : `Tried ${perfume.name}? Be the first to share your honest experience with Maison Harmane clients.`}
              </p>
            </div>
          )}
        </section>

        {/* Related Perfumes */}
        <section className="pt-8 border-t border-theme space-y-6">
          <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary">
            {translate(lang, 'relatedTitle')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {relatedPerfumes.map((item) => {
              const relDefaultSize = getDefaultAvailableSize(item);
              return (
                <button
                  key={item.sku}
                  type="button"
                  onClick={() => onOpenProduct(item.sku)}
                  className="group text-start rounded-2xl border border-theme bg-theme-card overflow-hidden hover:border-theme-strong hover:-translate-y-1 transition-all duration-200 cursor-pointer"
                >
                  <div className="relative arch-niche mh-arch-sheen aspect-[3/4] m-2 overflow-hidden border border-[#D4AF37]/45 group-hover:border-[#D4AF37] transition-colors">
                    <PerfumeImage
                      perfume={item}
                      theme={theme}
                      customAssets={customAssets}
                      alt={item.imageAlt?.[lang] || item.name}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.08] transition-transform duration-500"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1 arch-niche border border-[#D4AF37]/25"
                    />
                  </div>
                  <div className="p-3 sm:p-4 space-y-1">
                    <div className="text-[10px] sm:text-[11px] font-mono text-theme-muted" dir="ltr">
                      {getDisplaySku(item)}
                    </div>
                    <div className="font-serif-luxury text-base sm:text-lg font-bold text-theme-primary group-hover:text-theme-gold transition-colors truncate">
                      {getPerfumeDisplayName(item, lang)}
                    </div>
                    <div className="text-xs font-extrabold text-theme-gold tabular-nums">
                      {getPerfumeSizePrice(item, relDefaultSize)} MAD{' '}
                      <span className="text-[10px] font-semibold text-theme-muted">
                        · {relDefaultSize}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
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
            className="lg:hidden fixed bottom-0 inset-x-0 z-40 header-glass border-t border-theme-strong px-3.5 pt-2.5 shadow-2xl"
            style={{ paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="flex items-center justify-between gap-2.5 max-w-xl mx-auto">
              <div className="min-w-0">
                <div className="font-serif-luxury text-sm font-bold text-theme-primary truncate">
                  {getPerfumeDisplayName(perfume, lang)}
                </div>
                <div className="text-xs font-extrabold text-theme-gold tabular-nums">
                  {size} · {subtotal} MAD
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={askPerfumeWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={
                    lang === 'ar'
                      ? 'استفسار سريع عبر واتساب'
                      : lang === 'fr'
                        ? 'Question rapide sur WhatsApp'
                        : 'Quick WhatsApp inquiry'
                  }
                  className="w-10 h-10 rounded-xl border border-[#1EA952]/45 bg-[#1EA952]/12 text-[#1EA952] hover:bg-[#1EA952] hover:text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <WhatsAppIcon className="w-[18px] h-[18px]" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    directOrderSectionRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-theme-strong bg-theme-card text-theme-gold font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {lang === 'ar' ? 'اطلب الآن' : lang === 'fr' ? 'Commander' : 'Order Now'}
                </button>
                <button
                  type="button"
                  onClick={() => onAddToCart(perfume, size, bottleColor, qty)}
                  className="min-h-[40px] btn-gold px-3.5 py-2 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                  <span>{translate(lang, 'addToCartBtn')}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
