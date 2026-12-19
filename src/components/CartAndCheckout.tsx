import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Gift,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BEST_SELLER_SKUS,
  PERFUMES,
  STORE_CONFIG,
  getCityShippingFee,
  getPerfumeBySku,
  getPerfumeSizePrice,
  isCasablancaCity,
  normalizeMoroccanPhoneInput,
  validateMoroccanPhone,
} from '../data/products';
import { translate } from '../data/translations';
import {
  calculateCouponDiscount,
  validateCouponInFirestore,
} from '../firebase';
import type {
  BottleSize,
  CartItem,
  CouponRecord,
  CustomAssetsMap,
  CustomerInfo,
  Language,
  OrderRecord,
  Perfume,
  PolicyKey,
  Theme,
} from '../types/store';
import {
  buildCartWhatsAppMessage,
  buildWhatsAppUrl,
} from '../utils/assetDb';
import {
  clearCustomerMemory,
  loadCustomerMemory,
  type SavedRecentOrder,
} from '../utils/customerMemory';
import { triggerHaptic } from '../utils/luxurySound';
import {
  PACK_BOX_ASSETS,
  getPackBoxShortLabel,
  inferPackBoxStyleFromItem,
} from '../utils/packBox';
import { buildShareableCartUrl, shareOrCopyUrl } from '../utils/shareCart';
import {
  getDefaultAvailableSize,
  useStoreSizeAvailability,
} from '../utils/sizeAvailability';
import { PerfumeImage } from './BrandVisuals';
import { CityDistrictFields } from './CityDistrictField';
import {
  AnimatedPriceOdometer,
  LUXURY_EASE,
  MagneticButton,
} from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface CartAndCheckoutProps {
  lang: Language;
  theme: Theme;
  cart: CartItem[];
  shippingFee: number;
  giftNote: string;
  customAssets: CustomAssetsMap;
  isCartOpen: boolean;
  isCheckoutOpen: boolean;
  onCloseCart: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onUpsellAdd30ml: (perfume: Perfume) => void;
  onUpgradeCartToPack: (
    size: BottleSize,
    skus: string[],
    consumedCounts: Record<string, number>
  ) => void;
  onOpenCheckout: () => void;
  onCloseCheckout: () => void;
  onGoToPacks?: () => void;
  onSubmitCheckout: (
    customer: CustomerInfo,
    coupon?: { code: string; discount: number }
  ) => void;
  onOpenPolicy: (key: PolicyKey) => void;
  recentOrders?: SavedRecentOrder[];
  onReorderItems?: (items: OrderRecord['items']) => void;
}

export function CartAndCheckout({
  lang,
  theme,
  cart,
  shippingFee,
  giftNote,
  customAssets,
  isCartOpen,
  isCheckoutOpen,
  onCloseCart,
  onUpdateQty,
  onRemoveItem,
  onUpsellAdd30ml,
  onUpgradeCartToPack,
  onOpenCheckout,
  onCloseCheckout,
  onGoToPacks,
  onSubmitCheckout,
  onOpenPolicy,
  recentOrders = [],
  onReorderItems,
}: CartAndCheckoutProps) {
  useStoreSizeAvailability();
  const cartTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const checkoutTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [note, setNote] = useState(giftNote);
  const [explicitTermsAccepted, setExplicitTermsAccepted] = useState(false);

  // Real Firestore Promo Coupon State
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  // Complimentary Sample Choice when cart unlocks >= 300 MAD Tier 2
  const [selectedFreeSample, setSelectedFreeSample] = useState<string>(
    'Harmane Rouge 540'
  );

  // Smart 4-Pack Bundle Upgrade selector picks (for 2 or 3 single bottles of the same size)
  const [bundlePick1, setBundlePick1] = useState<string>('');
  const [bundlePick2, setBundlePick2] = useState<string>('');
  const [cartShareStatus, setCartShareStatus] = useState<'idle' | 'copied' | 'shared'>('idle');

  const handleShareCartLink = async () => {
    const url = buildShareableCartUrl(cart);
    if (!url) return;
    triggerHaptic('tap');
    const result = await shareOrCopyUrl({
      url,
      title:
        lang === 'ar'
          ? 'سلة عطور دار حرمن'
          : lang === 'fr'
            ? 'Mon panier Maison Harmane'
            : 'My Maison Harmane Bag',
      text:
        lang === 'ar'
          ? 'شاهد اختياراتي من عطور دار حرمن:'
          : lang === 'fr'
            ? 'Voici ma sélection Maison Harmane :'
            : 'Check out my Maison Harmane fragrance selection:',
    });
    if (result !== 'failed') {
      setCartShareStatus(result);
      window.setTimeout(() => setCartShareStatus('idle'), 2400);
    }
  };

  useEffect(() => {
    setNote(giftNote);
  }, [giftNote]);

  // Returning-customer device-local autofill when opening checkout
  useEffect(() => {
    if (!isCheckoutOpen) return;
    const saved = loadCustomerMemory();
    if (!saved) {
      setHasSavedProfile(false);
      return;
    }
    setHasSavedProfile(true);
    setName((prev) => (prev.trim() ? prev : saved.name));
    setPhone((prev) => (prev.trim() ? prev : saved.phone));
    setCity((prev) => (prev.trim() ? prev : saved.city));
    setAddress((prev) => (prev.trim() ? prev : saved.address));
  }, [isCheckoutOpen]);

  const handleClearSavedProfile = () => {
    clearCustomerMemory();
    setName('');
    setPhone('');
    setCity('');
    setAddress('');
    setHasSavedProfile(false);
  };

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);

  // Auto-clear applied coupon if cart empties or falls below minSubtotal
  useEffect(() => {
    if (cart.length === 0 && appliedCoupon) {
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponError(null);
    } else if (appliedCoupon && subtotal < appliedCoupon.minSubtotal) {
      setAppliedCoupon(null);
      setCouponError(
        translate(lang, 'couponMinNotMet').replace(
          '{min}',
          String(appliedCoupon.minSubtotal)
        )
      );
    }
  }, [cart.length, subtotal, appliedCoupon, lang]);

  const discountAmount = appliedCoupon
    ? calculateCouponDiscount(appliedCoupon, subtotal)
    : 0;
  const tiers = STORE_CONFIG.rewardTiers;
  const hasFreeShippingPack = cart.some(
    (item) => item.type === 'pack' && !item.sku.startsWith('MH-DISCOVERY')
  );
  const isFreeShipping =
    cart.length > 0 && (subtotal >= tiers.freeShipping || hasFreeShippingPack);
  const hasFreeSampleReward = cart.length > 0 && subtotal >= tiers.freeSample;
  const hasRoyalGiftReward = cart.length > 0 && subtotal >= tiers.royalGiftWrap;
  const hasCityEntered = city.trim().length > 0;
  const shippingPendingCity = cart.length > 0 && !isFreeShipping && !hasCityEntered;
  const shipping =
    cart.length === 0 || isFreeShipping
      ? 0
      : hasCityEntered
        ? getCityShippingFee(city, shippingFee)
        : shippingFee;
  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const total = Math.max(0, netSubtotal + shipping);
  const remaining = Math.max(0, tiers.freeShipping - subtotal);
  const remainingToSample = Math.max(0, tiers.freeSample - subtotal);
  const remainingToRoyal = Math.max(0, tiers.royalGiftWrap - subtotal);
  const tierProgressPct = Math.min(
    100,
    Math.round((subtotal / tiers.royalGiftWrap) * 100)
  );
  const rewardSummaryTag = hasRoyalGiftReward
    ? `مكافأة السلة: عينة مجانية (${selectedFreeSample}) + عينة ثانية + تغليف هدية ملكي`
    : hasFreeSampleReward
      ? `مكافأة السلة: عينة فاخرة مجانية (${selectedFreeSample})`
      : '';

  const handleApplyCoupon = async () => {
    if (!couponInput.trim() || cart.length === 0) return;
    setCheckingCoupon(true);
    setCouponError(null);
    const result = await validateCouponInFirestore(couponInput, subtotal);
    setCheckingCoupon(false);
    if (result.status === 'valid') {
      setAppliedCoupon(result.coupon);
      setCouponInput(result.coupon.code);
      setCouponError(null);
    } else if (result.status === 'inactive') {
      setAppliedCoupon(null);
      setCouponError(translate(lang, 'couponInactive'));
    } else if (result.status === 'min_not_met') {
      setAppliedCoupon(null);
      setCouponError(
        translate(lang, 'couponMinNotMet').replace(
          '{min}',
          String(result.minSubtotal ?? 0)
        )
      );
    } else {
      setAppliedCoupon(null);
      setCouponError(translate(lang, 'couponNotFound'));
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
  };

  // Smart 30ml (50 MAD) Free-Shipping Upsell Suggestions
  const cartSkus = new Set(cart.map((item) => item.sku));
  const upsellPerfumes = BEST_SELLER_SKUS.map((sku) => getPerfumeBySku(sku))
    .filter((p): p is Perfume => p !== undefined && !cartSkus.has(p.sku))
    .slice(0, 2);

  // Smart 4-Pack Bundle Upgrade Detection (2, 3, or 4+ single bottles of the same size)
  const smartBundleOffer = (() => {
    const sizes: BottleSize[] = ['30ml', '50ml', '100ml'];
    const candidates: Array<{
      size: BottleSize;
      totalBottles: number;
      consumedCount: number;
      neededCount: number;
      existingSkus: string[];
      consumedCounts: Record<string, number>;
      packPrice: number;
      currentGroupSubtotal: number;
      extraProductCost: number;
      productSavings: number;
      shippingSavings: number;
      effectiveExtraCost: number;
    }> = [];

    for (const size of sizes) {
      const alreadyHasPackOfSize = cart.some(
        (i) =>
          i.type === 'pack' &&
          !i.sku.startsWith('MH-DISCOVERY') &&
          i.size === size
      );
      if (alreadyHasPackOfSize) continue;

      const groupItems = cart.filter(
        (i) =>
          i.type === 'single' &&
          !i.sku.startsWith('MH-DISCOVERY') &&
          i.size === size
      );
      const totalBottles = groupItems.reduce((sum, item) => sum + item.qty, 0);
      if (totalBottles < 2) continue;

      const consumedCount = Math.min(4, totalBottles);
      const neededCount = 4 - consumedCount;
      const existingSkus: string[] = [];
      const consumedCounts: Record<string, number> = {};
      let leftToTake = consumedCount;

      for (const item of groupItems) {
        if (leftToTake <= 0) break;
        const take = Math.min(item.qty, leftToTake);
        if (take > 0) {
          consumedCounts[item.id] = take;
          for (let k = 0; k < take; k += 1) {
            existingSkus.push(item.sku);
          }
          leftToTake -= take;
        }
      }

      const unitPrice = STORE_CONFIG.prices[size];
      const packPrice = STORE_CONFIG.pack4Prices[size].price;
      const currentGroupSubtotal = consumedCount * unitPrice;
      const fullFourSinglePrice = 4 * unitPrice;
      const productSavings = Math.max(0, fullFourSinglePrice - packPrice);
      const extraProductCost = packPrice - currentGroupSubtotal;
      const estimatedShippingNow = isFreeShipping
        ? 0
        : hasCityEntered
          ? getCityShippingFee(city, shippingFee)
          : getCityShippingFee('other', shippingFee);
      const shippingSavings = !isFreeShipping ? estimatedShippingNow : 0;
      const effectiveExtraCost = extraProductCost - shippingSavings;

      // Only propose if upgrading either saves money immediately or unlocks free shipping / bundle value
      if (productSavings > 0 || shippingSavings > 0) {
        candidates.push({
          size,
          totalBottles,
          consumedCount,
          neededCount,
          existingSkus,
          consumedCounts,
          packPrice,
          currentGroupSubtotal,
          extraProductCost,
          productSavings,
          shippingSavings,
          effectiveExtraCost,
        });
      }
    }

    if (candidates.length === 0) return null;
    // Prioritize: 4+ bottles (instant savings) -> 3 bottles (1 away) -> 2 bottles (2 away)
    candidates.sort((a, b) => {
      const rank = (n: number) => (n === 0 ? 0 : n === 1 ? 1 : 2);
      return rank(a.neededCount) - rank(b.neededCount);
    });
    return candidates[0];
  })();

  const defaultBundlePicks = BEST_SELLER_SKUS.filter((sku) => !cartSkus.has(sku));
  const fallbackPick1 = defaultBundlePicks[0] || PERFUMES[0]?.sku || 'MH-BLE-01';
  const fallbackPick2 =
    defaultBundlePicks[1] ||
    PERFUMES.find((p) => p.sku !== fallbackPick1)?.sku ||
    'MH-BAC-32';
  const resolvedPick1 = bundlePick1 || fallbackPick1;
  const resolvedPick2 = bundlePick2 || fallbackPick2;

  const handleConfirmSmartBundleUpgrade = () => {
    if (!smartBundleOffer) return;
    const finalSkus = [...smartBundleOffer.existingSkus];
    if (smartBundleOffer.neededCount >= 1) {
      finalSkus.push(resolvedPick1);
    }
    if (smartBundleOffer.neededCount >= 2) {
      finalSkus.push(resolvedPick2);
    }
    onUpgradeCartToPack(
      smartBundleOffer.size,
      finalSkus.slice(0, 4),
      smartBundleOffer.consumedCounts
    );
    setBundlePick1('');
    setBundlePick2('');
  };

  const combinedGiftNoteForWa = [giftNote.trim(), rewardSummaryTag]
    .filter(Boolean)
    .join(' | ');

  const cartWaUrl = buildWhatsAppUrl(
    STORE_CONFIG.whatsappPrimary,
    buildCartWhatsAppMessage(
      cart,
      subtotal,
      shipping,
      total,
      combinedGiftNoteForWa,
      appliedCoupon?.code,
      discountAmount
    )
  );

  const isPhoneValid = phone.trim().length > 0 && validateMoroccanPhone(phone.trim());
  const checkoutCustomerSummary = [
    name.trim() ? `الاسم: ${name.trim()}` : '',
    phone.trim() ? `الهاتف: ${normalizeMoroccanPhoneInput(phone.trim(), true)}` : '',
    city.trim() ? `المدينة: ${city.trim()}` : '',
    address.trim() ? `العنوان/الحي: ${address.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const checkoutWaMessage = `${buildCartWhatsAppMessage(
    cart,
    subtotal,
    shipping,
    total,
    combinedGiftNoteForWa,
    appliedCoupon?.code,
    discountAmount
  )}${checkoutCustomerSummary ? `\n\nبيانات التوصيل:\n${checkoutCustomerSummary}` : ''}`;
  const checkoutWaUrl = buildWhatsAppUrl(
    STORE_CONFIG.whatsappPrimary,
    checkoutWaMessage
  );

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !city.trim() || !address.trim()) {
      return;
    }
    const normalizedPhone = normalizeMoroccanPhoneInput(phone.trim(), true);
    if (!validateMoroccanPhone(normalizedPhone)) {
      setPhoneError(translate(lang, 'phoneInvalidError'));
      return;
    }
    setPhoneError(null);
    const mergedNote = [note.trim(), rewardSummaryTag].filter(Boolean).join(' | ');
    onSubmitCheckout(
      {
        name: name.trim(),
        phone: normalizedPhone,
        city: city.trim(),
        address: address.trim(),
        giftNote: mergedNote || undefined,
      },
      appliedCoupon && discountAmount > 0
        ? { code: appliedCoupon.code, discount: discountAmount }
        : undefined
    );
    setName('');
    setPhone('');
    setCity('');
    setAddress('');
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
  };

  const renderCouponBox = () => (
    <div className="space-y-2">
      {appliedCoupon ? (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Tag className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span className="font-bold text-emerald-500 truncate">
              {translate(lang, 'couponAppliedLabel')}:{' '}
              <span className="font-mono" dir="ltr">
                {appliedCoupon.code}
              </span>{' '}
              (-{discountAmount} MAD)
            </span>
          </div>
          <button
            type="button"
            onClick={handleRemoveCoupon}
            className="text-[11px] font-bold text-theme-muted hover:text-red-400 shrink-0 cursor-pointer"
          >
            {translate(lang, 'couponRemoveBtn')}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => {
              setCouponInput(e.target.value.toUpperCase());
              if (couponError) setCouponError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleApplyCoupon();
              }
            }}
            placeholder={translate(lang, 'couponPlaceholder')}
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
          />
          <button
            type="button"
            disabled={checkingCoupon || !couponInput.trim()}
            onClick={() => void handleApplyCoupon()}
            className="px-3.5 py-2 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] text-xs font-bold transition-colors shrink-0 disabled:opacity-45 cursor-pointer"
          >
            {checkingCoupon ? '...' : translate(lang, 'couponApplyBtn')}
          </button>
        </div>
      )}
      {couponError && (
        <p className="text-[11px] text-red-400 font-semibold">{couponError}</p>
      )}
    </div>
  );

  return (
    <>
      {/* ANIMATED SLIDE-OVER CART DRAWER */}
      <AnimatePresence>
        {isCartOpen && (
          <motion.div
            key="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end"
            onClick={onCloseCart}
          >
            <motion.div
              key="cart-drawer"
              initial={{ x: lang === 'ar' ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? '-100%' : '100%' }}
              transition={{ duration: 0.3, ease: LUXURY_EASE }}
              className="w-full max-w-md h-full bg-theme-elevated border-s border-theme shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={(e) => {
                if (e.touches.length !== 1) return;
                cartTouchStartRef.current = {
                  x: e.touches[0].clientX,
                  y: e.touches[0].clientY,
                };
              }}
              onTouchEnd={(e) => {
                const start = cartTouchStartRef.current;
                cartTouchStartRef.current = null;
                if (!start || e.changedTouches.length !== 1) return;
                const dx = e.changedTouches[0].clientX - start.x;
                const dy = Math.abs(e.changedTouches[0].clientY - start.y);
                const swipedAway = lang === 'ar' ? dx < -80 : dx > 80;
                if (swipedAway && Math.abs(dx) > dy * 1.4) {
                  triggerHaptic('dismiss');
                  onCloseCart();
                }
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-theme">
                <h2 className="text-lg font-bold text-theme-primary">
                  {translate(lang, 'cartTitle')}
                </h2>
                <button
                  type="button"
                  onClick={onCloseCart}
                  aria-label="Close Cart"
                  className="p-2 rounded-xl border border-theme hover:border-theme-strong text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 3-Tier Luxury Rewards Bar (200 Free Ship · 300 Free Sample · 450 Royal Gift Wrap) */}
              <div className="px-5 py-3.5 border-b border-theme bg-theme-card space-y-2.5">
                <div className="text-xs font-bold text-theme-primary tabular-nums leading-snug">
                  {hasRoyalGiftReward
                    ? lang === 'ar'
                      ? 'مبارك! حصلت على جميع الهدايا: توصيل مجاني + عينتين + تغليف ملكي ✦'
                      : lang === 'fr'
                        ? 'Félicitations ! Livraison gratuite + 2 échantillons + coffret royal débloqués ✦'
                        : 'Unlocked all VIP rewards: Free Shipping + 2 Samples + Royal Gift Wrap ✦'
                    : hasFreeSampleReward
                      ? lang === 'ar'
                        ? `متبقّي ${remainingToRoyal} درهم فقط للحصول على عينة ثانية + تغليف هدية ملكي!`
                        : lang === 'fr'
                          ? `Plus que ${remainingToRoyal} MAD pour un 2e échantillon + coffret royal !`
                          : `Only ${remainingToRoyal} MAD away from a 2nd Sample + Royal Gift Wrap!`
                      : isFreeShipping
                        ? lang === 'ar'
                          ? `تم فتح التوصيل المجاني ✓ · أضف ${remainingToSample} درهم للحصول على عينة فاخرة مجانية!`
                          : lang === 'fr'
                            ? `Livraison gratuite ✓ · Ajoutez ${remainingToSample} MAD pour un échantillon offert !`
                            : `Free Shipping unlocked ✓ · Add ${remainingToSample} MAD for a Free Luxury Sample!`
                        : translate(lang, 'freeShippingRemaining').replace(
                            '{amount}',
                            String(remaining)
                          )}
                </div>

                <div className="w-full h-2 rounded-full bg-theme-input overflow-hidden border border-theme">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#AE8625] via-[#D4AF37] to-[#F1D57A] transition-all duration-300"
                    style={{ width: `${Math.max(isFreeShipping ? 45 : 0, tierProgressPct)}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-1 text-[10px] font-bold tabular-nums">
                  <div
                    className={`flex items-center gap-1 ${
                      isFreeShipping ? 'text-emerald-500' : 'text-theme-muted'
                    }`}
                  >
                    {isFreeShipping && <Check className="w-3 h-3 shrink-0" />}
                    <span className="truncate">
                      200 · {lang === 'ar' ? 'توصيل مجاني' : 'Free Ship'}
                    </span>
                  </div>
                  <div
                    className={`flex items-center justify-center gap-1 ${
                      hasFreeSampleReward ? 'text-emerald-500' : 'text-theme-muted'
                    }`}
                  >
                    {hasFreeSampleReward && <Check className="w-3 h-3 shrink-0" />}
                    <span className="truncate">
                      300 · {lang === 'ar' ? 'عينة مجانية' : 'Free Sample'}
                    </span>
                  </div>
                  <div
                    className={`flex items-center justify-end gap-1 ${
                      hasRoyalGiftReward ? 'text-emerald-500' : 'text-theme-muted'
                    }`}
                  >
                    {hasRoyalGiftReward && <Check className="w-3 h-3 shrink-0" />}
                    <span className="truncate">
                      450 · {lang === 'ar' ? 'تغليف ملكي' : 'Royal Wrap'}
                    </span>
                  </div>
                </div>

                {/* Complimentary Sample Selector when Tier 2 (>=300 MAD) is unlocked */}
                {hasFreeSampleReward && (
                  <div className="pt-2 border-t border-theme flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-theme-gold shrink-0">
                      <Gift className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'اختر عينتك المجانية:'
                          : lang === 'fr'
                            ? 'Votre échantillon offert :'
                            : 'Choose free sample:'}
                      </span>
                    </span>
                    <select
                      aria-label="Choose complimentary sample"
                      value={selectedFreeSample}
                      onChange={(e) => setSelectedFreeSample(e.target.value)}
                      className="px-2 py-1 rounded-lg border border-theme-strong bg-theme-input text-theme-primary text-[11px] font-bold focus:outline-none focus:border-[#D4AF37] max-w-[165px] cursor-pointer"
                    >
                      {BEST_SELLER_SKUS.map((sku) => {
                        const p = getPerfumeBySku(sku);
                        if (!p) return null;
                        return (
                          <option key={sku} value={p.name}>
                            {p.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>

              {/* Items List + Smart Free-Shipping Upsell */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                {cart.length === 0 ? (
                  <div className="text-center py-14 space-y-3">
                    <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                      {translate(lang, 'emptyCartMsg')}
                    </p>
                    <button
                      type="button"
                      onClick={onCloseCart}
                      className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      {translate(lang, 'continueShoppingBtn')}
                    </button>
                  </div>
                ) : (
                  <>
                    {cart.map((item) => {
                      const matchedPerfume =
                        item.type === 'single' ? getPerfumeBySku(item.sku) : undefined;
                      const isFourPackBox =
                        item.type === 'pack' && !item.sku.startsWith('MH-DISCOVERY');
                      const resolvedBoxStyle = isFourPackBox
                        ? inferPackBoxStyleFromItem(item)
                        : null;
                      return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-theme bg-theme-card p-3.5 flex gap-3.5"
                      >
                        {isFourPackBox && resolvedBoxStyle ? (
                          <div className="w-20 h-16 self-center shrink-0 flex items-center justify-center">
                            <img
                              src={PACK_BOX_ASSETS[resolvedBoxStyle].closedCutout}
                              alt={getPackBoxShortLabel(resolvedBoxStyle, lang)}
                              className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.42)]"
                            />
                          </div>
                        ) : (
                          <div className="w-16 h-20 arch-niche overflow-hidden border border-[#D4AF37]/50 shrink-0 relative">
                            <PerfumeImage
                              perfume={matchedPerfume}
                              bottleColor={item.bottleColor}
                              theme={theme}
                              customAssets={customAssets}
                              alt={item.name}
                              className="w-full h-full object-cover object-center"
                              sizeLabel={item.size}
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-theme-primary truncate">
                                {item.name}
                              </div>
                              <div className="text-[11px] text-theme-muted tabular-nums">
                                {item.sku.startsWith('MH-DISCOVERY')
                                  ? `${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize}`
                                  : item.size}{' '}
                                · {item.displaySku}
                              </div>
                              {item.packSummary && (
                                <p className="text-[11px] text-theme-secondary mt-0.5 line-clamp-2">
                                  {item.packSummary}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              aria-label="Remove item"
                              className="p-1 text-theme-muted hover:text-red-400 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center border border-theme rounded-lg bg-theme-elevated">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.id, -1)}
                                aria-label="Decrease quantity"
                                className="p-1.5 text-theme-secondary hover:text-theme-gold cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-extrabold text-theme-primary tabular-nums">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.id, 1)}
                                aria-label="Increase quantity"
                                className="p-1.5 text-theme-secondary hover:text-theme-gold cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-sm font-extrabold text-theme-gold tabular-nums">
                              {item.unitPrice * item.qty} MAD
                            </span>
                          </div>
                        </div>
                      </div>
                      );
                    })}

                    {/* SMART 4-PACK BUNDLE UPGRADE ENGINE */}
                    {smartBundleOffer && (
                      <div
                        data-testid="smart-bundle-upgrade-card"
                        className="rounded-2xl border-2 border-[#D4AF37]/75 bg-gradient-to-br from-[#D4AF37]/14 via-theme-card to-theme-elevated p-4 space-y-3 mt-4 shadow-lg"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#D4AF37] text-[#050505] flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="text-[10px] font-extrabold uppercase tracking-widest text-theme-gold">
                              {lang === 'ar'
                                ? 'ترقية ذكية داخل السلة'
                                : lang === 'fr'
                                  ? 'Mise à niveau intelligente Pack 4'
                                  : 'Smart 4-Pack Cart Upgrade'}
                            </div>
                            <h3 className="text-xs sm:text-sm font-extrabold text-theme-primary leading-snug">
                              {smartBundleOffer.neededCount === 0
                                ? lang === 'ar'
                                  ? `حوّل عطورك الـ 4 (${smartBundleOffer.size}) إلى باقة رباعية بـ ${smartBundleOffer.packPrice} MAD فقط!`
                                  : lang === 'fr'
                                    ? `Convertissez vos 4 parfums (${smartBundleOffer.size}) en Pack à ${smartBundleOffer.packPrice} MAD !`
                                    : `Convert your 4 (${smartBundleOffer.size}) bottles into a 4-Pack for ${smartBundleOffer.packPrice} MAD!`
                                : smartBundleOffer.neededCount === 1
                                  ? lang === 'ar'
                                    ? smartBundleOffer.shippingSavings > 0
                                      ? `أضف عطراً رابعاً (${smartBundleOffer.size}) واحصل على التوصيل المجاني بفارق ${Math.max(0, smartBundleOffer.effectiveExtraCost)} درهم فقط!`
                                      : `أضف عطراً رابعاً (${smartBundleOffer.size}) بـ ${smartBundleOffer.extraProductCost} درهم فقط ووفّر ${smartBundleOffer.productSavings} MAD!`
                                    : lang === 'fr'
                                      ? smartBundleOffer.shippingSavings > 0
                                        ? `Ajoutez un 4e parfum (${smartBundleOffer.size}) + livraison gratuite pour seulement +${Math.max(0, smartBundleOffer.effectiveExtraCost)} MAD net !`
                                        : `Ajoutez un 4e parfum (${smartBundleOffer.size}) pour +${smartBundleOffer.extraProductCost} MAD et économisez ${smartBundleOffer.productSavings} MAD !`
                                      : smartBundleOffer.shippingSavings > 0
                                        ? `Add a 4th (${smartBundleOffer.size}) perfume + Free Shipping for just +${Math.max(0, smartBundleOffer.effectiveExtraCost)} MAD net!`
                                        : `Add a 4th (${smartBundleOffer.size}) perfume for +${smartBundleOffer.extraProductCost} MAD and save ${smartBundleOffer.productSavings} MAD!`
                                  : lang === 'ar'
                                    ? `لديك عطران (${smartBundleOffer.size}) — أكملها لباقة 4 عطور بـ ${smartBundleOffer.packPrice} MAD مع توصيل مجاني!`
                                    : lang === 'fr'
                                      ? `Vous avez 2 parfums (${smartBundleOffer.size}) — passez au Pack 4 à ${smartBundleOffer.packPrice} MAD + livraison offerte !`
                                      : `You have 2 (${smartBundleOffer.size}) bottles — upgrade to a 4-Pack for ${smartBundleOffer.packPrice} MAD + Free Shipping!`}
                            </h3>
                            <p className="text-[11px] text-theme-secondary leading-relaxed tabular-nums">
                              {smartBundleOffer.neededCount === 1 &&
                              smartBundleOffer.shippingSavings > 0
                                ? lang === 'ar'
                                  ? `حالياً: ${smartBundleOffer.currentGroupSubtotal} MAD + ${smartBundleOffer.shippingSavings} MAD توصيل = ${smartBundleOffer.currentGroupSubtotal + smartBundleOffer.shippingSavings} MAD ← الباقة الرباعية بـ ${smartBundleOffer.packPrice} MAD والتوصيل مجاني!`
                                  : lang === 'fr'
                                    ? `Actuel : ${smartBundleOffer.currentGroupSubtotal} MAD + ${smartBundleOffer.shippingSavings} MAD livraison = ${smartBundleOffer.currentGroupSubtotal + smartBundleOffer.shippingSavings} MAD → Pack 4 à ${smartBundleOffer.packPrice} MAD livraison gratuite !`
                                    : `Current: ${smartBundleOffer.currentGroupSubtotal} MAD + ${smartBundleOffer.shippingSavings} MAD shipping = ${smartBundleOffer.currentGroupSubtotal + smartBundleOffer.shippingSavings} MAD → 4-Pack is ${smartBundleOffer.packPrice} MAD with Free Shipping!`
                                : lang === 'ar'
                                  ? `التوفير المباشر: ${smartBundleOffer.productSavings + smartBundleOffer.shippingSavings} MAD · توصيل مجاني شامل لجميع المدن.`
                                  : lang === 'fr'
                                    ? `Économie totale : ${smartBundleOffer.productSavings + smartBundleOffer.shippingSavings} MAD · Livraison gratuite partout au Maroc.`
                                    : `Total savings: ${smartBundleOffer.productSavings + smartBundleOffer.shippingSavings} MAD · Free delivery nationwide.`}
                            </p>
                          </div>
                        </div>

                        {smartBundleOffer.neededCount >= 1 && (
                          <div className="space-y-2">
                            <div>
                              <label className="block text-[11px] font-bold text-theme-gold mb-1">
                                {smartBundleOffer.neededCount === 1
                                  ? lang === 'ar'
                                    ? 'اختر العطر الرابع لإكمال الباقة:'
                                    : lang === 'fr'
                                      ? 'Choisissez votre 4e parfum :'
                                      : 'Choose your 4th perfume:'
                                  : lang === 'ar'
                                    ? 'اختر العطر الثالث:'
                                    : lang === 'fr'
                                      ? 'Choisissez le 3e parfum :'
                                      : 'Choose 3rd perfume:'}
                              </label>
                              <select
                                aria-label="Choose additional perfume 1"
                                value={resolvedPick1}
                                onChange={(e) => setBundlePick1(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-theme-strong bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                              >
                                {PERFUMES.map((p) => (
                                  <option key={p.sku} value={p.sku}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {smartBundleOffer.neededCount >= 2 && (
                              <div>
                                <label className="block text-[11px] font-bold text-theme-gold mb-1">
                                  {lang === 'ar'
                                    ? 'اختر العطر الرابع:'
                                    : lang === 'fr'
                                      ? 'Choisissez le 4e parfum :'
                                      : 'Choose 4th perfume:'}
                                </label>
                                <select
                                  aria-label="Choose additional perfume 2"
                                  value={resolvedPick2}
                                  onChange={(e) => setBundlePick2(e.target.value)}
                                  className="w-full px-3 py-2 rounded-xl border border-theme-strong bg-theme-input text-theme-primary text-xs font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                                >
                                  {PERFUMES.map((p) => (
                                    <option key={p.sku} value={p.sku}>
                                      {p.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleConfirmSmartBundleUpgrade}
                          className="w-full btn-gold py-2.5 px-4 rounded-xl text-xs font-extrabold shadow-md cursor-pointer"
                        >
                          {lang === 'ar'
                            ? `ترقية فورية إلى باقة 4 × ${smartBundleOffer.size} (${smartBundleOffer.packPrice} MAD + توصيل مجاني)`
                            : lang === 'fr'
                              ? `Passer au Pack 4 × ${smartBundleOffer.size} (${smartBundleOffer.packPrice} MAD + livraison offerte)`
                              : `Upgrade to 4 × ${smartBundleOffer.size} Pack (${smartBundleOffer.packPrice} MAD + Free Shipping)`}
                        </button>
                      </div>
                    )}

                    {/* SMART PACK-OF-4 SAVINGS HINT FOR 1-BOTTLE OR MIXED-SIZE CARTS */}
                    {!smartBundleOffer &&
                      !cart.some((i) => i.type === 'pack') &&
                      onGoToPacks && (() => {
                        const singleBottlesCount = cart
                          .filter((i) => i.type === 'single' && !i.sku.startsWith('MH-DISCOVERY'))
                          .reduce((sum, item) => sum + item.qty, 0);
                        if (singleBottlesCount < 1 || singleBottlesCount >= 4) return null;
                        const missingToFour = 4 - singleBottlesCount;
                        const maxSave =
                          STORE_CONFIG.prices['100ml'] * 4 -
                          STORE_CONFIG.pack4Prices['100ml'].price;
                        return (
                          <div className="rounded-2xl border border-[#D4AF37]/50 bg-theme-card p-3.5 space-y-2.5 mt-4">
                            <div className="flex items-start gap-2.5">
                              <Sparkles className="w-4 h-4 text-theme-gold shrink-0 mt-0.5" />
                              <div className="space-y-1 min-w-0">
                                <div className="text-xs font-extrabold text-theme-gold">
                                  {lang === 'ar'
                                    ? `وفّر حتى ${maxSave} درهم + توصيل مجاني مع باقة 4 عطور`
                                    : lang === 'fr'
                                      ? `Économisez jusqu’à ${maxSave} MAD + livraison gratuite en Pack 4`
                                      : `Save up to ${maxSave} MAD + Free Shipping with a 4-Pack`}
                                </div>
                                <p className="text-[11px] text-theme-secondary leading-relaxed tabular-nums">
                                  {lang === 'ar'
                                    ? `أنت على بُعد ${missingToFour} ${missingToFour === 1 ? 'عطر واحد' : 'عطور'} من سعر الباقة الرباعية: 4×30ml بـ ${STORE_CONFIG.pack4Prices['30ml'].price} MAD · 4×50ml بـ ${STORE_CONFIG.pack4Prices['50ml'].price} MAD · 4×100ml بـ ${STORE_CONFIG.pack4Prices['100ml'].price} MAD.`
                                    : lang === 'fr'
                                      ? `Plus que ${missingToFour} parfum(s) pour profiter du tarif Pack 4 : ${STORE_CONFIG.pack4Prices['30ml'].price} MAD (30ml) · ${STORE_CONFIG.pack4Prices['50ml'].price} MAD (50ml) · ${STORE_CONFIG.pack4Prices['100ml'].price} MAD (100ml).`
                                      : `Only ${missingToFour} bottle(s) away from 4-Pack savings: ${STORE_CONFIG.pack4Prices['30ml'].price} MAD (30ml) · ${STORE_CONFIG.pack4Prices['50ml'].price} MAD (50ml) · ${STORE_CONFIG.pack4Prices['100ml'].price} MAD (100ml).`}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onCloseCart();
                                onGoToPacks();
                              }}
                              className="w-full py-2 px-3 rounded-xl border border-[#D4AF37]/70 bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-xs font-extrabold transition-colors cursor-pointer"
                            >
                              {lang === 'ar'
                                ? 'تخصيص باقة 4 عطور وتوفير فوري'
                                : lang === 'fr'
                                  ? 'Composer mon Pack 4 Parfums'
                                  : 'Build a 4-Perfume Pack & Save'}
                            </button>
                          </div>
                        );
                      })()}

                    {/* SMART FREE-SHIPPING UPSELL CARD */}
                    {!smartBundleOffer && !isFreeShipping && upsellPerfumes.length > 0 && (
                      <div className="rounded-2xl border border-theme-strong bg-theme-badge p-3.5 space-y-2.5 mt-4">
                        <div className="flex items-start gap-2">
                          <Sparkles className="w-4 h-4 text-theme-gold shrink-0 mt-0.5" />
                          <div>
                            <div className="text-xs font-extrabold text-theme-gold">
                              {translate(lang, 'upsellTitle')}
                            </div>
                            <div className="text-[11px] text-theme-secondary">
                              {translate(lang, 'upsellSub')}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {upsellPerfumes.map((p) => {
                            const upsellSize = getDefaultAvailableSize(p);
                            const upsellPrice = getPerfumeSizePrice(p, upsellSize);
                            return (
                              <div
                                key={p.sku}
                                className="flex items-center justify-between gap-2.5 rounded-xl border border-theme bg-theme-card p-2"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-9 h-11 arch-niche overflow-hidden border border-[#D4AF37]/45 shrink-0 relative">
                                    <PerfumeImage
                                      perfume={p}
                                      theme={theme}
                                      customAssets={customAssets}
                                      alt={p.imageAlt?.[lang] || p.name}
                                      className="w-full h-full object-cover object-center"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-theme-primary truncate">
                                      {p.name}
                                    </div>
                                    <div className="text-[11px] font-extrabold text-theme-gold tabular-nums">
                                      {upsellSize} · {upsellPrice} MAD
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onUpsellAdd30ml(p)}
                                  className="btn-gold px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  {translate(lang, 'upsellAddBtn')}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* RETURNING CUSTOMER ONE-TAP QUICK REORDER */}
                {recentOrders.length > 0 && onReorderItems && (
                  <div className="rounded-2xl border border-theme bg-theme-card p-3.5 space-y-2.5 mt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-theme-gold">
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'إعادة طلب سابق بلمسة واحدة'
                            : lang === 'fr'
                              ? 'Recommander en un clic'
                              : 'One-Tap Quick Reorder'}
                        </span>
                      </span>
                      <span className="text-[10px] font-semibold text-theme-muted">
                        {lang === 'ar'
                          ? 'محفوظ على جهازك'
                          : lang === 'fr'
                            ? 'Sur cet appareil'
                            : 'Saved locally'}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {recentOrders.slice(0, 2).map((ord) => (
                        <div
                          key={ord.id}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-theme bg-theme-elevated px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-theme-primary truncate">
                              {ord.items
                                .map((it) => `${it.name} (${it.size})`)
                                .join(' + ')}
                            </div>
                            <div className="text-[10px] text-theme-muted tabular-nums mt-0.5">
                              <span dir="ltr">{ord.id}</span> · {ord.total} MAD
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('add');
                              onReorderItems(ord.items);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-[#D4AF37]/60 bg-theme-badge hover:bg-[#D4AF37] hover:text-[#050505] text-theme-gold text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                          >
                            {lang === 'ar'
                              ? 'إعادة الطلب'
                              : lang === 'fr'
                                ? 'Recommander'
                                : 'Reorder'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              {cart.length > 0 && (
                <div className="p-4 sm:p-5 border-t border-theme bg-theme-card space-y-3">
                  {renderCouponBox()}

                  {/* Quick Delivery Zone Selector inside Cart Drawer when Shipping Applies */}
                  {!isFreeShipping && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-bold text-theme-muted">
                        {lang === 'ar'
                          ? 'احسب التوصيل حسب مدينتك فوراً:'
                          : lang === 'fr'
                            ? 'Estimer la livraison selon votre ville :'
                            : 'Estimate shipping by city:'}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold tabular-nums">
                        <button
                          type="button"
                          onClick={() => setCity('الدار البيضاء')}
                          className={`py-2 px-2.5 rounded-xl border transition-colors cursor-pointer ${
                            isCasablancaCity(city)
                              ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                              : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                          }`}
                        >
                          {lang === 'ar'
                            ? 'الدار البيضاء · 20 MAD'
                            : 'Casablanca · 20 MAD'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCity(
                              city && !isCasablancaCity(city)
                                ? city
                                : lang === 'ar'
                                  ? 'الرباط'
                                  : 'Rabat'
                            )
                          }
                          className={`py-2 px-2.5 rounded-xl border transition-colors cursor-pointer ${
                            hasCityEntered && !isCasablancaCity(city)
                              ? 'border-[#D4AF37] bg-theme-badge text-theme-gold'
                              : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong'
                          }`}
                        >
                          {lang === 'ar'
                            ? 'باقي المدن · 40 MAD'
                            : lang === 'fr'
                              ? 'Autres villes · 40 MAD'
                              : 'Other cities · 40 MAD'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5 text-sm tabular-nums pt-1">
                    <div className="flex justify-between text-theme-secondary">
                      <span>{translate(lang, 'subtotalLabel')}</span>
                      <span className="font-bold">
                        <AnimatedPriceOdometer value={subtotal} />
                      </span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-500 font-bold">
                        <span>
                          {translate(lang, 'discountLabel')} ({appliedCoupon?.code})
                        </span>
                        <span>-{discountAmount} MAD</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2 text-theme-secondary">
                      <span>{translate(lang, 'shippingLabel')}</span>
                      <span
                        className={`font-bold text-end ${
                          isFreeShipping ? 'text-emerald-500' : ''
                        }`}
                      >
                        {isFreeShipping
                          ? translate(lang, 'freeLabel')
                          : shippingPendingCity
                            ? lang === 'ar'
                              ? '20 درهم كازا · 40 درهم باقي المدن'
                              : lang === 'fr'
                                ? '20 MAD Casa · 40 MAD autres'
                                : '20 MAD Casa · 40 MAD others'
                            : isCasablancaCity(city)
                              ? lang === 'ar'
                                ? `${shipping} MAD (الدار البيضاء)`
                                : `${shipping} MAD (Casablanca)`
                              : `${shipping} MAD`}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-theme-primary pt-2 border-t border-theme">
                      <span>{translate(lang, 'totalLabel')}</span>
                      <span className="text-theme-gold">
                        {shippingPendingCity ? (
                          <>
                            <AnimatedPriceOdometer value={netSubtotal} />{' '}
                            {lang === 'ar'
                              ? '+ التوصيل'
                              : lang === 'fr'
                                ? '+ livraison'
                                : '+ shipping'}
                          </>
                        ) : (
                          <AnimatedPriceOdometer value={total} />
                        )}
                      </span>
                    </div>
                  </div>

                  <MagneticButton className="w-full" strength={4}>
                    <button
                      type="button"
                      onClick={onOpenCheckout}
                      className="w-full btn-gold py-3.5 rounded-2xl font-extrabold text-sm shadow-lg cursor-pointer"
                    >
                      {translate(lang, 'proceedCodBtn')}
                    </button>
                  </MagneticButton>
                  <a
                    href={cartWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-md"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>{translate(lang, 'orderCartWaBtn')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleShareCartLink()}
                    className="w-full py-2.5 rounded-xl border border-theme bg-theme-elevated hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {cartShareStatus !== 'idle' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="text-emerald-500">
                          {lang === 'ar'
                            ? 'تم نسخ رابط السلة للمشاركة ✓'
                            : lang === 'fr'
                              ? 'Lien du panier copié ✓'
                              : 'Shareable cart link copied ✓'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'مشاركة السلة برابط مباشر'
                            : lang === 'fr'
                              ? 'Partager mon panier par lien'
                              : 'Share Cart Link'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ANIMATED COD CHECKOUT MODAL — Mobile Bottom-Sheet w/ Sticky Thumb CTA + Desktop 2-Column Layout */}
      <AnimatePresence>
        {isCheckoutOpen && (
          <motion.div
            key="checkout-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={onCloseCheckout}
          >
            <motion.div
              key="checkout-card"
              initial={{ opacity: 0, y: 28, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ duration: 0.25, ease: LUXURY_EASE }}
              className="w-full sm:max-w-lg lg:max-w-3xl max-h-[92dvh] sm:max-h-[90vh] rounded-t-3xl sm:rounded-3xl border border-theme-strong bg-theme-elevated shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Fixed Sheet / Modal Header */}
              <div
                className="shrink-0 flex flex-col px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-theme bg-theme-elevated"
                onTouchStart={(e) => {
                  if (e.touches.length !== 1) return;
                  checkoutTouchStartRef.current = {
                    x: e.touches[0].clientX,
                    y: e.touches[0].clientY,
                  };
                }}
                onTouchEnd={(e) => {
                  const start = checkoutTouchStartRef.current;
                  checkoutTouchStartRef.current = null;
                  if (!start || e.changedTouches.length !== 1) return;
                  const dx = Math.abs(e.changedTouches[0].clientX - start.x);
                  const dy = e.changedTouches[0].clientY - start.y;
                  if (dy > 65 && dy > dx * 1.2) {
                    triggerHaptic('dismiss');
                    onCloseCheckout();
                  }
                }}
              >
                <div className="sm:hidden flex justify-center pb-2.5">
                  <span className="w-10 h-1 rounded-full bg-theme-muted/35" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-theme-primary">
                      {translate(lang, 'checkoutModalTitle')}
                    </h3>
                    <p className="text-xs text-theme-muted mt-0.5">
                      {translate(lang, 'checkoutModalSub')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseCheckout}
                    aria-label="Close checkout"
                    className="w-9 h-9 rounded-xl border border-theme text-theme-muted hover:text-theme-primary flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <form
                id="mh-cod-checkout-form"
                onSubmit={handleCheckoutSubmit}
                className="flex-1 min-h-0 flex flex-col overflow-hidden"
              >
                {/* Scrollable Body: Single Column on Mobile, Clean 2-Column Split on Desktop (lg:) */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* ORDER SUMMARY & DELIVERY PROMISE COLUMN (Top on Mobile, Sticky Right/End on Desktop) */}
                    <div className="lg:col-span-5 lg:order-2 lg:sticky lg:top-0 space-y-3">
                      <div className="rounded-2xl border border-theme bg-theme-card p-3.5 text-xs space-y-1.5 tabular-nums">
                        {cart.map((item) => {
                          const sizeDisplay = item.sku.startsWith('MH-DISCOVERY')
                            ? `${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize}`
                            : item.size;
                          return (
                            <div
                              key={item.id}
                              className="flex justify-between gap-2 text-theme-secondary"
                            >
                              <span className="truncate">
                                {item.name} ({sizeDisplay} × {item.qty})
                              </span>
                              <span className="font-bold text-theme-primary shrink-0">
                                {item.unitPrice * item.qty} MAD
                              </span>
                            </div>
                          );
                        })}
                        {discountAmount > 0 && (
                          <div className="flex justify-between text-emerald-500 font-bold pt-1">
                            <span>
                              {translate(lang, 'discountLabel')} ({appliedCoupon?.code})
                            </span>
                            <span>-{discountAmount} MAD</span>
                          </div>
                        )}
                        <div className="flex justify-between gap-2 text-theme-secondary pt-1">
                          <span>{translate(lang, 'shippingLabel')}</span>
                          <span
                            className={
                              isFreeShipping
                                ? 'font-bold text-emerald-500 text-end'
                                : 'font-bold text-theme-primary text-end'
                            }
                          >
                            {isFreeShipping
                              ? translate(lang, 'freeLabel')
                              : shippingPendingCity
                                ? lang === 'ar'
                                  ? '20 كازا · 40 باقي المدن'
                                  : lang === 'fr'
                                    ? '20 Casa · 40 autres'
                                    : '20 Casa · 40 others'
                                : isCasablancaCity(city)
                                  ? lang === 'ar'
                                    ? `${shipping} MAD (الدار البيضاء)`
                                    : `${shipping} MAD (Casablanca)`
                                  : `${shipping} MAD (${city.trim()})`}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm font-extrabold text-theme-primary pt-2 border-t border-theme">
                          <span>{translate(lang, 'totalLabel')}</span>
                          <span className="text-theme-gold">
                            {shippingPendingCity
                              ? lang === 'ar'
                                ? `${netSubtotal} MAD + التوصيل`
                                : lang === 'fr'
                                  ? `${netSubtotal} MAD + livraison`
                                  : `${netSubtotal} MAD + shipping`
                              : `${total} MAD`}
                          </span>
                        </div>
                      </div>

                      {/* Dynamic Delivery Cost & ETA Promise Card */}
                      <div className="rounded-2xl border border-[#D4AF37]/35 bg-theme-card p-3 space-y-1.5 text-[11px] tabular-nums">
                        <div className="flex items-center gap-1.5 font-extrabold text-theme-primary">
                          <Truck className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                          <span>
                            {isFreeShipping
                              ? lang === 'ar'
                                ? 'توصيل مجاني مؤكد لجميع مدن المغرب'
                                : lang === 'fr'
                                  ? 'Livraison gratuite confirmée partout au Maroc'
                                  : 'Free nationwide delivery unlocked'
                              : hasCityEntered
                                ? isCasablancaCity(city)
                                  ? lang === 'ar'
                                    ? 'الدار البيضاء: 20 درهم · التوصيل خلال 24 ساعة'
                                    : lang === 'fr'
                                      ? 'Casablanca : 20 MAD · Livraison en 24h'
                                      : 'Casablanca: 20 MAD · Delivery in 24h'
                                  : lang === 'ar'
                                    ? `${city.trim()}: 40 درهم · التوصيل خلال 24–72 ساعة`
                                    : lang === 'fr'
                                      ? `${city.trim()} : 40 MAD · Livraison en 24–72h`
                                      : `${city.trim()}: 40 MAD · Delivery in 24–72h`
                                : lang === 'ar'
                                  ? 'الدار البيضاء: 20 درهم (24س) · باقي المدن: 40 درهم (24–72س)'
                                  : lang === 'fr'
                                    ? 'Casablanca : 20 MAD (24h) · Autres : 40 MAD (24–72h)'
                                    : 'Casablanca: 20 MAD (24h) · Other cities: 40 MAD (24–72h)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-theme-secondary">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>
                            {lang === 'ar'
                              ? 'الدفع نقداً عند الاستلام بعد فتح الطرد ومعاينته · توصيل مجاني من 200 درهم'
                              : lang === 'fr'
                                ? 'Paiement à la livraison après vérification du colis · Gratuit dès 200 MAD'
                                : 'Inspect parcel before paying cash · Free shipping from 200 MAD'}
                          </span>
                        </div>
                      </div>

                      {renderCouponBox()}

                      {/* Calm 1-Tap WhatsApp Fallback Inside Checkout (Desktop Column) */}
                      <a
                        href={checkoutWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden lg:flex w-full py-2.5 px-3.5 rounded-xl border border-[#1EA952]/40 bg-[#1EA952]/10 hover:bg-[#1EA952]/20 text-[#1EA952] font-bold text-xs items-center justify-center gap-2 transition-colors"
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
                    </div>

                    {/* CUSTOMER DETAILS COLUMN */}
                    <div className="lg:col-span-7 lg:order-1 space-y-3.5">
                      {hasSavedProfile && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/40 bg-theme-badge px-3.5 py-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-bold text-theme-gold">
                            <UserCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? 'تم ملء بياناتك تلقائياً من طلبك السابق'
                                : lang === 'fr'
                                  ? 'Coordonnées pré-remplies depuis votre dernière commande'
                                  : 'Autofilled from your previous order'}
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

                      <div>
                        <label className="block text-xs font-bold text-theme-secondary mb-1.5">
                          {translate(lang, 'fieldName')}
                        </label>
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-sm focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>

                      <CityDistrictFields
                        lang={lang}
                        datalistId="mh-checkout-cities"
                        city={city}
                        address={address}
                        onCityChange={setCity}
                        onAddressChange={setAddress}
                        phoneInputNode={
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <label className="block text-xs font-bold text-theme-secondary">
                                {translate(lang, 'fieldPhone')}
                              </label>
                              {isPhoneValid && !phoneError && (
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
                                placeholder="0660-686876"
                                value={phone}
                                onChange={(e) => {
                                  const formatted = normalizeMoroccanPhoneInput(
                                    e.target.value,
                                    false
                                  );
                                  setPhone(formatted);
                                  if (phoneError) setPhoneError(null);
                                }}
                                onBlur={() => {
                                  if (phone.trim()) {
                                    setPhone(
                                      normalizeMoroccanPhoneInput(phone, true)
                                    );
                                  }
                                }}
                                className={`w-full px-4 py-3 pe-9 rounded-xl border bg-theme-input text-theme-primary text-sm focus:outline-none tabular-nums ${
                                  phoneError
                                    ? 'border-red-500'
                                    : isPhoneValid
                                      ? 'border-emerald-500/70 focus:border-emerald-500'
                                      : 'border-theme focus:border-[#D4AF37]'
                                }`}
                              />
                              {isPhoneValid && !phoneError && (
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

                      <label className="flex items-start gap-2.5 pt-1 text-[11px] sm:text-xs text-theme-muted leading-relaxed cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={explicitTermsAccepted}
                          onChange={(e) => setExplicitTermsAccepted(e.target.checked)}
                          className="mt-0.5 w-4 h-4 rounded border-theme-strong accent-[#D4AF37] shrink-0 cursor-pointer"
                        />
                        <span>
                          {lang === 'ar'
                            ? 'أوافق على'
                            : lang === 'fr'
                              ? 'J’accepte les'
                              : 'I agree to the'}{' '}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              onOpenPolicy('terms');
                            }}
                            className="text-theme-gold underline font-bold cursor-pointer"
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
                            className="text-theme-gold underline font-bold cursor-pointer"
                          >
                            {translate(lang, 'policyPrivacy')}
                          </button>{' '}
                          <span className="opacity-80">
                            {lang === 'ar'
                              ? '(اختياري — تقديم الطلب يعني قبول شروط التوصيل والدفع عند الاستلام).'
                              : lang === 'fr'
                                ? '(optionnel — l’envoi confirme les conditions de livraison COD).'
                                : '(optional — placing your order confirms COD delivery terms).'}
                          </span>
                        </span>
                      </label>

                      {/* Calm 1-Tap WhatsApp Fallback Inside Checkout (Mobile & Tablet) */}
                      <a
                        href={checkoutWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lg:hidden flex w-full py-2.5 px-3.5 rounded-xl border border-[#1EA952]/40 bg-[#1EA952]/10 hover:bg-[#1EA952]/20 text-[#1EA952] font-bold text-xs items-center justify-center gap-2 transition-colors"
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
                    </div>
                  </div>
                </div>

                {/* Sticky Bottom Thumb-Zone Confirm CTA Bar (Always Reachable Even With Mobile Keyboard) */}
                <div
                  className="shrink-0 border-t border-theme bg-theme-card/95 backdrop-blur-md px-4 sm:px-6 pt-3 pb-3 sm:py-4 space-y-2"
                  style={{
                    paddingBottom:
                      'calc(0.75rem + env(safe-area-inset-bottom, 0px))',
                  }}
                >
                  <div className="flex items-center justify-between gap-3 text-xs tabular-nums">
                    <span className="text-theme-secondary font-bold">
                      {lang === 'ar'
                        ? 'الإجمالي عند الاستلام:'
                        : lang === 'fr'
                          ? 'Total à la livraison :'
                          : 'Total on delivery:'}
                    </span>
                    <span className="text-sm sm:text-base font-extrabold text-theme-gold">
                      {shippingPendingCity
                        ? lang === 'ar'
                          ? `${netSubtotal} MAD + التوصيل`
                          : lang === 'fr'
                            ? `${netSubtotal} MAD + livraison`
                            : `${netSubtotal} MAD + shipping`
                        : `${total} MAD`}
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="w-full min-h-[48px] btn-gold py-3.5 rounded-2xl font-extrabold text-sm shadow-lg cursor-pointer"
                  >
                    {translate(lang, 'confirmCodOrderBtn')}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
