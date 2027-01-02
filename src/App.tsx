import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { TrustAtelierStrip } from './components/ArchShowcaseSections';
import { CatalogSection } from './components/CatalogSection';
import { DeferredViewportMount } from './components/DeferredViewportMount';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { HouseSpotlightsSection } from './components/HouseSpotlightsSection';
import {
  CustomerTestimonialsSection,
  InteractiveSections,
  OrderTrackingModal,
} from './components/InteractiveSections';
import {
  AmbientGoldCursor,
  FlyToBagLayer,
  GoldenClickRippleLayer,
  GoldenMistBurst,
  LuxuryCelebrationBurst,
  ScrollProgressBar,
  ThemeCurtainPulse,
  triggerBoxFlyToBag,
  triggerFlyToBag,
} from './components/LuxuryMotion';
import {
  FreeShippingMiniBar,
  MobileBottomAppBar,
  WelcomeVipOfferModal,
} from './components/MobileAppBarAndPopups';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { ModalsAndFooter } from './components/ModalsAndFooter';
import {
  DiscoverySampleBoxSection,
  RecentlyViewedRail,
} from './components/GlobalLuxuryModules';
import { PacksSection } from './components/PacksSection';
import { OfflineIndicator } from './components/PWAInstallBanner';
import {
  MaisonStudioTabbedHub,
  OrderJourneyAndHoursSection,
  WhatsAppVipClubSection,
} from './components/MaisonCredibilitySections';
import { SavedCartReminderBar } from './components/SavedCartReminderBar';
import {
  PackBoxRitualOverlay,
  type PackBoxRitualRequest,
} from './components/PackBoxRitualOverlay';
import { DayNightMomentsSection } from './components/MoroccanArchAtelier';
import { TransferDownloadBanner } from './components/TransferDownloadBanner';
import { getLiveHour, type TimeMomentId } from './data/momentsAndMaterials';
import { SizeUnavailableModal } from './components/SizeUnavailableModal';
import {
  getDefaultAvailableSize,
  isBottleSizeAvailable,
  isSizeAvailableForAllPerfumes,
  setGlobalStoreSizeAvailability,
  triggerUnavailableSizeNotice,
  useStoreSizeAvailability,
} from './utils/sizeAvailability';
import {
  PERFUMES,
  STORE_CONFIG,
  getCityShippingFee,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeBySlugOrSku,
  getPerfumePath,
  getPerfumeSizePrice,
  syncBrandLiveConfigIntoStore,
  syncDynamicPerfumesIntoCatalog,
  type OccasionCuration,
} from './data/products';
import {
  SEO_CITY_LANDINGS,
  SEO_COLLECTION_LANDINGS,
  SEO_COMPARISON_LANDINGS,
  SEO_NOTE_LANDINGS,
  findSeoCollectionBySlug,
  getMatchingPerfumesForCollection,
} from './data/seoCollections';
import { translate } from './data/translations';
import {
  DEFAULT_BRAND_LIVE_CONFIG,
  createOrderInFirestore,
  fetchPublicStorefrontCatalog,
  parsePublicCatalogPayload,
  submitCustomerReviewInFirestore,
  subscribeEmailInFirestore,
  type PublicStorefrontCatalog,
} from './firebase';
import type {
  BottleColor,
  BottleSize,
  BrandLiveConfig,
  CartItem,
  CategoryId,
  CustomAssetsMap,
  CustomerInfo,
  CustomerReviewRecord,
  Language,
  MarketingPixelsConfig,
  OrderRecord,
  PackBoxStyle,
  Perfume,
  PolicyKey,
  ScentFamilyId,
  SeoArticleRecord,
  Theme,
  ThemeMode,
} from './types/store';
import {
  DEFAULT_MARKETING_PIXELS,
  initAdPixels,
  trackAddToCart,
  trackInitiateCheckout,
  trackPurchase,
  trackViewContent,
} from './utils/adPixels';
import {
  MHAssetDB,
  MHPerfumeCacheDB,
  safeGetStorage,
  safeReadJSON,
  safeSetStorage,
} from './utils/assetDb';
import {
  loadRecentOrdersMemory,
  saveCustomerMemory,
  saveRecentOrderMemory,
  type SavedRecentOrder,
} from './utils/customerMemory';
import {
  isSoundEnabled,
  playDrawerWhoosh,
  playOrderSuccessChord,
  playPerfumeSpritz,
  playSoftTap,
  setSoundEnabled,
} from './utils/luxurySound';
import {
  formatPackSummaryWithBox,
  getPackBoxLabel,
  resolveAutoPackBoxStyle,
} from './utils/packBox';
import { markPerfumeImagesSynced } from './utils/perfumeImageStage';
import { recordPerfumeCartAdd, recordPerfumeView } from './utils/searchInsights';
import { syncDynamicSeo } from './utils/seo';
import {
  parseSharedCartParamDetailed,
  parseSharedPackParam,
} from './utils/shareCart';
import {
  POLICY_ROUTE_PATHS,
  findPolicyKeyByPathname,
  getRouteLangFromPath,
  resolveLegacyRedirectLite,
  stripLangPrefix,
  withLangPrefix,
} from './utils/urlRouting';

// Code-split heavy views, overlays, and below-the-fold studio/journal modules
const ProductDetailView = lazy(() =>
  import('./components/ProductDetailView').then((m) => ({
    default: m.ProductDetailView,
  }))
);
const CartAndCheckout = lazy(() =>
  import('./components/CartAndCheckout').then((m) => ({
    default: m.CartAndCheckout,
  }))
);
const QuickViewAndWishlistModals = lazy(() =>
  import('./components/QuickViewAndWishlistModals').then((m) => ({
    default: m.QuickViewAndWishlistModals,
  }))
);
const InstantSearchOverlay = lazy(() =>
  import('./components/InstantSearchOverlay').then((m) => ({
    default: m.InstantSearchOverlay,
  }))
);
const FragranceFinderModal = lazy(() =>
  import('./components/FragranceFinderModal').then((m) => ({
    default: m.FragranceFinderModal,
  }))
);
const PerfumeCompareModal = lazy(() =>
  import('./components/PerfumeCompareModal').then((m) => ({
    default: m.PerfumeCompareModal,
  }))
);
const CompareFloatingBar = lazy(() =>
  import('./components/PerfumeCompareModal').then((m) => ({
    default: m.CompareFloatingBar,
  }))
);
const OrderThankYouPage = lazy(() =>
  import('./components/OrderThankYouPage').then((m) => ({
    default: m.OrderThankYouPage,
  }))
);
const LegalPolicyPage = lazy(() =>
  import('./components/LegalPolicyPage').then((m) => ({
    default: m.LegalPolicyPage,
  }))
);
const InteractiveLayeringLabSection = lazy(() =>
  import('./components/WorldClassAtelierModules').then((m) => ({
    default: m.InteractiveLayeringLabSection,
  }))
);
const RoyalGiftConciergeAndAdvisorSection = lazy(() =>
  import('./components/WorldClassAtelierModules').then((m) => ({
    default: m.RoyalGiftConciergeAndAdvisorSection,
  }))
);
const SeoEditorialGuidesSection = lazy(() =>
  import('./components/SeoEditorialGuidesSection').then((m) => ({
    default: m.SeoEditorialGuidesSection,
  }))
);
const SearchInsightsModal = lazy(() =>
  import('./components/SearchInsightsModal').then((m) => ({
    default: m.SearchInsightsModal,
  }))
);

function normalizeInitialLocation(): string {
  if (typeof window === 'undefined') return '/';
  const legacyTarget = resolveLegacyRedirectLite(window.location.pathname);
  if (legacyTarget && legacyTarget !== window.location.pathname) {
    try {
      window.history.replaceState(null, '', legacyTarget);
    } catch {
      // Ignore History API errors in restricted contexts
    }
    return legacyTarget;
  }
  return window.location.pathname;
}

function readInitialRouteSku(): string | null {
  if (typeof window === 'undefined') return null;
  const pathname = stripLangPrefix(normalizeInitialLocation());
  const pathMatch = pathname.match(/^\/perfume\/([^/]+)\/?$/i);
  if (pathMatch) {
    const foundBySlug = getPerfumeBySlugOrSku(pathMatch[1]);
    if (foundBySlug) return foundBySlug.sku;
  }
  const hashMatch = window.location.hash.match(/^#product\/([A-Za-z0-9-]+)$/);
  if (hashMatch) {
    const foundByHash = getPerfumeBySlugOrSku(hashMatch[1]);
    if (foundByHash) return foundByHash.sku;
  }
  return null;
}

function readInitialArticleSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const pathname = stripLangPrefix(normalizeInitialLocation());
  const match = pathname.match(/^\/journal\/([^/]+)\/?$/i);
  return match ? decodeURIComponent(match[1]).toLowerCase() : null;
}

function readInitialCollectionSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const pathname = stripLangPrefix(normalizeInitialLocation());
  const match = pathname.match(/^\/collection\/([^/]+)\/?$/i);
  if (!match) return null;
  const slug = decodeURIComponent(match[1]).toLowerCase();
  return findSeoCollectionBySlug(slug)?.slug ?? null;
}

function readInitialPolicyRoute(): PolicyKey | null {
  if (typeof window === 'undefined') return null;
  return findPolicyKeyByPathname(normalizeInitialLocation());
}

function readInitialIsJournalIndex(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = stripLangPrefix(normalizeInitialLocation()).replace(/\/+$/, '') || '/';
  return pathname === '/journal';
}

function readInitialIsCheckout(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = stripLangPrefix(normalizeInitialLocation()).replace(/\/+$/, '') || '/';
  return pathname === '/checkout';
}

function readInitialIsNotFound(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = stripLangPrefix(normalizeInitialLocation()).replace(/\/+$/, '') || '/';
  if (
    pathname === '/' ||
    pathname === '/journal' ||
    pathname === '/checkout' ||
    pathname === '/order-confirmation'
  ) {
    return false;
  }
  if (findPolicyKeyByPathname(pathname)) return false;
  const perfumeMatch = pathname.match(/^\/perfume\/([^/]+)$/i);
  if (perfumeMatch && getPerfumeBySlugOrSku(perfumeMatch[1])) return false;
  const colMatch = pathname.match(/^\/collection\/([^/]+)$/i);
  if (colMatch && findSeoCollectionBySlug(decodeURIComponent(colMatch[1]).toLowerCase())) {
    return false;
  }
  // Journal slugs are validated lazily once the code-split seoArticles chunk resolves
  if (/^\/journal\/[^/]+$/i.test(pathname)) {
    return false;
  }
  return true;
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const routeLang = getRouteLangFromPath(window.location.pathname);
      if (routeLang) return routeLang;
    }
    const saved = safeGetStorage('mh_lang', 'ar');
    return saved === 'fr' || saved === 'en' ? saved : 'ar';
  });

  const resolveAutoTheme = useCallback((): Theme => {
    const hour = getLiveHour();
    return hour >= 6 && hour < 19 ? 'light' : 'dark';
  }, []);

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const savedMode = safeGetStorage('mh_theme_mode', '');
    if (savedMode === 'auto' || savedMode === 'light' || savedMode === 'dark') {
      return savedMode;
    }
    const legacySaved = safeGetStorage('mh_theme', '');
    if (legacySaved === 'light' || legacySaved === 'dark') {
      return legacySaved;
    }
    return 'auto';
  });

  const [autoResolvedTheme, setAutoResolvedTheme] = useState<Theme>(() => {
    const hour = getLiveHour();
    return hour >= 6 && hour < 19 ? 'light' : 'dark';
  });

  const theme: Theme = themeMode === 'auto' ? autoResolvedTheme : themeMode;

  const [externalMomentRequest, setExternalMomentRequest] = useState<{
    id: TimeMomentId;
    seq: number;
  } | null>(null);

  const [blendLogos, setBlendLogos] = useState<boolean>(
    () => safeGetStorage('mh_blend_logos', 'false') === 'true'
  );
  const [customAssets, setCustomAssets] = useState<CustomAssetsMap>({});
  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadJSON<CartItem[]>('mh_cart', [])
  );
  const [packRitualRequest, setPackRitualRequest] =
    useState<PackBoxRitualRequest | null>(null);
  const packRitualSeqRef = useRef(1);
  const cartOpenAfterBoxFlightTimerRef = useRef<number | null>(null);
  const pendingSharedCartEntriesRef = useRef<string[]>([]);
  const pendingSharedCartNotifiedRef = useRef(false);
  const [catalogVersion, setCatalogVersion] = useState<number>(0);
  useStoreSizeAvailability();
  const [approvedReviews, setApprovedReviews] = useState<CustomerReviewRecord[]>([]);
  const [pdpStickyBarVisible, setPdpStickyBarVisible] = useState<boolean>(false);
  const [shippingFee, setShippingFee] = useState<number>(() => {
    const parsed = Number(safeGetStorage('mh_shipping_fee', '40'));
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 40;
  });
  const [marketingPixels, setMarketingPixels] = useState<MarketingPixelsConfig>(
    DEFAULT_MARKETING_PIXELS
  );
  const [giftNote, setGiftNote] = useState<string>(
    () => safeGetStorage('mh_gift_note', '')
  );
  const [wishlistSkus, setWishlistSkus] = useState<string[]>(() =>
    safeReadJSON<string[]>('mh_wishlist', [])
  );
  const [compareSkus, setCompareSkus] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [recentlyViewedSkus, setRecentlyViewedSkus] = useState<string[]>(() =>
    safeReadJSON<string[]>('mh_recently_viewed', [])
  );
  const [recentOrders, setRecentOrders] = useState<SavedRecentOrder[]>(() =>
    loadRecentOrdersMemory()
  );

  // Live Brand Identity & Cloud Visual Assets (synced in real time via Firestore settings/brand)
  const [brandConfig, setBrandConfig] = useState<BrandLiveConfig>(
    DEFAULT_BRAND_LIVE_CONFIG
  );

  // Navigation & Filters
  const [activeProductSku, setActiveProductSku] = useState<string | null>(
    readInitialRouteSku
  );
  const [activeArticleSlug, setActiveArticleSlug] = useState<string | null>(
    readInitialArticleSlug
  );
  const [isJournalIndexRoute, setIsJournalIndexRoute] = useState<boolean>(
    readInitialIsJournalIndex
  );
  const [activeCollectionSlug, setActiveCollectionSlug] = useState<string | null>(
    readInitialCollectionSlug
  );
  const [activePolicyPage, setActivePolicyPage] = useState<PolicyKey | null>(
    readInitialPolicyRoute
  );
  const [isNotFoundRoute, setIsNotFoundRoute] = useState<boolean>(
    readInitialIsNotFound
  );
  const [publishedArticles, setPublishedArticles] = useState<SeoArticleRecord[]>([]);
  const [builtinArticles, setBuiltinArticles] = useState<SeoArticleRecord[]>([]);
  const [builtinArticlesLoaded, setBuiltinArticlesLoaded] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId>(() => {
    const initialCol = readInitialCollectionSlug();
    return initialCol ? findSeoCollectionBySlug(initialCol)?.filterCategory ?? 'all' : 'all';
  });
  const [activeFamily, setActiveFamily] = useState<ScentFamilyId>(() => {
    const initialCol = readInitialCollectionSlug();
    return initialCol ? findSeoCollectionBySlug(initialCol)?.filterFamily ?? 'all' : 'all';
  });
  const [activeOccasionId, setActiveOccasionId] = useState<
    OccasionCuration['id'] | null
  >(null);
  const [isCatalogExpanded, setIsCatalogExpanded] = useState<boolean>(() =>
    Boolean(readInitialCollectionSlug())
  );
  const [externalDiscoveryTab, setExternalDiscoveryTab] = useState<
    'family' | 'ritual' | 'occasion' | 'match' | null
  >(null);
  const [sharedPackOverride, setSharedPackOverride] = useState<{
    size: BottleSize;
    skus: string[];
  } | null>(null);

  // Overlays & Modals
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isInsightsOpen, setIsInsightsOpen] = useState(false);
  const [cookieBannerVisible, setCookieBannerVisible] = useState(false);
  const [freeShipBarVisible, setFreeShipBarVisible] = useState(false);
  const [activeMobileSection, setActiveMobileSection] = useState<'home' | 'packs'>('home');
  const [showCartReminder, setShowCartReminder] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      if (window.sessionStorage.getItem('mh_cart_reminder_dismissed') === '1') {
        return false;
      }
      const savedCart = safeReadJSON<CartItem[]>('mh_cart', []);
      if (savedCart.length === 0) return false;
      const lastUpdated = Number(window.localStorage.getItem('mh_cart_last_updated') || '0');
      // Show gentle reminder if the saved cart is from an earlier visit (>= 3 minutes old)
      return lastUpdated > 0 && Date.now() - lastUpdated >= 3 * 60 * 1000;
    } catch {
      return false;
    }
  });
  const cartPersistenceInitRef = useRef(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const code = (new URLSearchParams(window.location.search).get('track') || '').trim();
    return /^MH-[A-Z0-9-]+$/i.test(code);
  });
  const [quickViewPerfume, setQuickViewPerfume] = useState<Perfume | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(readInitialIsCheckout);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyKey | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mistBurstKey, setMistBurstKey] = useState<number>(0);
  const [themePulseKey, setThemePulseKey] = useState<number>(0);
  const [celebrationKey, setCelebrationKey] = useState<number>(0);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() =>
    isSoundEnabled()
  );
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) {
        playSoftTap();
      }
      showToast(
        next
          ? lang === 'ar'
            ? 'تم تفعيل المؤثرات الصوتية الفاخرة ✦'
            : lang === 'fr'
              ? 'Effets sonores de luxe activés ✦'
              : 'Luxury sound effects enabled ✦'
          : lang === 'ar'
            ? 'تم كتم المؤثرات الصوتية'
            : lang === 'fr'
              ? 'Effets sonores coupés'
              : 'Sound effects muted'
      );
      return next;
    });
  }, [lang, showToast]);

  // Lazily load built-in SEO articles chunk when /journal or /journal/:slug route is active
  useEffect(() => {
    if ((!activeArticleSlug && !isJournalIndexRoute) || builtinArticlesLoaded) return;
    let active = true;
    import('./data/seoArticles')
      .then((mod) => {
        if (!active) return;
        setBuiltinArticles(mod.BUILTIN_SEO_ARTICLES);
        setBuiltinArticlesLoaded(true);
      })
      .catch(() => {
        if (active) setBuiltinArticlesLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [activeArticleSlug, isJournalIndexRoute, builtinArticlesLoaded]);

  // Dynamic SEO for Storefront routes
  useEffect(() => {
    const currentPerfume = activeProductSku
      ? (getPerfumeBySku(activeProductSku) ?? null)
      : null;
    const currentArticle = activeArticleSlug
      ? (publishedArticles.find((a) => a.slug.toLowerCase() === activeArticleSlug.toLowerCase()) ??
          builtinArticles.find((a) => a.slug.toLowerCase() === activeArticleSlug.toLowerCase()) ??
          null)
      : null;
    const missingJournalArticle =
      Boolean(activeArticleSlug) && builtinArticlesLoaded && !currentArticle;
    const currentCollection = activeCollectionSlug
      ? (findSeoCollectionBySlug(activeCollectionSlug) ?? null)
      : null;
    const resolvedNotFound =
      (isNotFoundRoute || missingJournalArticle) &&
      !currentPerfume &&
      !currentArticle &&
      !isJournalIndexRoute &&
      !currentCollection &&
      !activePolicyPage &&
      !confirmedOrder;
    syncDynamicSeo({
      perfume: currentPerfume,
      article: currentArticle,
      collection: currentCollection,
      policyPage: activePolicyPage,
      isJournalIndexPage: isJournalIndexRoute && !currentArticle,
      isCheckoutOpen,
      isThankYouPage: Boolean(confirmedOrder),
      isNotFoundPage: resolvedNotFound,
      lang,
      approvedReviews,
    });
  }, [
    activeProductSku,
    activeArticleSlug,
    isJournalIndexRoute,
    activeCollectionSlug,
    activePolicyPage,
    confirmedOrder,
    isCheckoutOpen,
    isNotFoundRoute,
    publishedArticles,
    builtinArticles,
    builtinArticlesLoaded,
    lang,
    approvedReviews,
    catalogVersion,
    brandConfig,
  ]);

  // Track ViewContent ad pixel event + local demand insights when a perfume detail page is opened
  useEffect(() => {
    if (!activeProductSku) return;
    const currentPerfume = getPerfumeBySku(activeProductSku);
    if (currentPerfume) {
      const defaultSize = getDefaultAvailableSize(currentPerfume);
      trackViewContent(currentPerfume, getPerfumeSizePrice(currentPerfume, defaultSize));
      recordPerfumeView(currentPerfume.sku, currentPerfume.name);
    }
  }, [activeProductSku]);

  // Handle URL query parameters on initial load: ?q=, ?action=, ?share_cart=, ?share_pack=, ?insights=1
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    let shouldStripQuery = false;

    const qParam = (params.get('q') || '').trim();
    if (qParam) {
      setSearchQuery(qParam);
      setIsCatalogExpanded(true);
      shouldStripQuery = true;
      window.setTimeout(() => {
        document.getElementById('catalogSection')?.scrollIntoView({ behavior: 'smooth' });
      }, 180);
    }

    const actionParam = (params.get('action') || '').trim().toLowerCase();
    if (actionParam === 'track') {
      setIsTrackingOpen(true);
      shouldStripQuery = true;
    } else if (actionParam === 'packs') {
      shouldStripQuery = true;
      window.setTimeout(() => {
        document.getElementById('packsSection')?.scrollIntoView({ behavior: 'smooth' });
      }, 180);
    } else if (actionParam === 'match') {
      setExternalDiscoveryTab('match');
      shouldStripQuery = true;
      window.setTimeout(() => {
        document.getElementById('scentFamilySection')?.scrollIntoView({ behavior: 'smooth' });
      }, 180);
    }

    const shareCartParam = params.get('share_cart');
    if (shareCartParam) {
      const { items: parsedItems, missingEntries } = parseSharedCartParamDetailed(
        shareCartParam,
        lang
      );
      if (missingEntries.length > 0) {
        pendingSharedCartEntriesRef.current = missingEntries;
      }
      if (parsedItems.length > 0) {
        pendingSharedCartNotifiedRef.current = true;
        setCart((prev) => {
          const next = [...prev];
          for (const item of parsedItems) {
            const idx = next.findIndex((x) => x.id === item.id);
            if (idx >= 0) {
              next[idx] = { ...next[idx], qty: next[idx].qty + item.qty };
            } else {
              next.push(item);
            }
          }
          return next;
        });
        setIsCartOpen(true);
        showToast(
          lang === 'ar'
            ? 'تم فتح السلة المشاركة بنجاح ✦'
            : lang === 'fr'
              ? 'Panier partagé chargé avec succès ✦'
              : 'Shared cart loaded into your bag ✦'
        );
      }
      shouldStripQuery = true;
    }

    const sharePackParam = params.get('share_pack');
    if (sharePackParam) {
      const parsedPack = parseSharedPackParam(sharePackParam);
      if (parsedPack) {
        setSharedPackOverride(parsedPack);
        showToast(
          lang === 'ar'
            ? 'تم تحميل اختيارات الباقة المشاركة ✦'
            : lang === 'fr'
              ? 'Sélection du Pack 4 partagé chargée ✦'
              : 'Shared 4-Pack selection loaded ✦'
        );
        window.setTimeout(() => {
          document.getElementById('packsSection')?.scrollIntoView({ behavior: 'smooth' });
        }, 200);
      }
      shouldStripQuery = true;
    }

    if (params.get('insights') === '1') {
      setIsInsightsOpen(true);
      shouldStripQuery = true;
    }

    if (shouldStripQuery) {
      params.delete('q');
      params.delete('action');
      params.delete('share_cart');
      params.delete('share_pack');
      params.delete('insights');
      const remaining = params.toString();
      const nextUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}${window.location.hash}`;
      try {
        window.history.replaceState(null, '', nextUrl);
      } catch {
        // Ignore History API errors
      }
    }
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-resolve any custom Firestore perfumes from ?share_cart= once catalog finishes hydrating
  useEffect(() => {
    if (catalogVersion === 0) return;
    const pending = pendingSharedCartEntriesRef.current;
    if (pending.length === 0) return;
    const { items: resolvedItems, missingEntries } = parseSharedCartParamDetailed(
      pending.join(','),
      lang
    );
    pendingSharedCartEntriesRef.current = missingEntries;
    if (resolvedItems.length > 0) {
      setCart((prev) => {
        const next = [...prev];
        for (const item of resolvedItems) {
          const idx = next.findIndex((x) => x.id === item.id);
          if (idx >= 0) {
            next[idx] = { ...next[idx], qty: next[idx].qty + item.qty };
          } else {
            next.push(item);
          }
        }
        return next;
      });
      setIsCartOpen(true);
      if (!pendingSharedCartNotifiedRef.current) {
        pendingSharedCartNotifiedRef.current = true;
        showToast(
          lang === 'ar'
            ? 'تم فتح السلة المشاركة بنجاح ✦'
            : lang === 'fr'
              ? 'Panier partagé chargé avec succès ✦'
              : 'Shared cart loaded into your bag ✦'
        );
      }
    }
  }, [catalogVersion, lang, showToast]);

  // Quota-safe live storefront sync:
  // 1) Hydrate instantly from IndexedDB cache (survives Firestore 429 & offline).
  // 2) Load shared /api/public-catalog (1 server refresh / 5 min across ALL visitors).
  // 3) Only fall back to one-shot Firestore reads if API is unavailable AND cache is >15 min old.
  useEffect(() => {
    let active = true;
    let lastSyncAttemptAt = 0;
    const DIRECT_FALLBACK_TTL_MS = 15 * 60 * 1000;
    const VISIBILITY_RECHECK_MS = 2 * 60 * 1000;

    const applyCatalog = (catalog: PublicStorefrontCatalog) => {
      if (!active) return;
      if (catalog.storeSettings) {
        if (catalog.storeSettings.shippingFee !== null) {
          setShippingFee(catalog.storeSettings.shippingFee);
          safeSetStorage('mh_shipping_fee', String(catalog.storeSettings.shippingFee));
        }
        setGlobalStoreSizeAvailability(catalog.storeSettings.sizeAvailability);
        setMarketingPixels(catalog.storeSettings.marketingPixels);
        initAdPixels(catalog.storeSettings.marketingPixels);
      }
      if (catalog.reviews.length > 0 || (!catalog.quotaLimited && catalog.fetchedAt > 0)) {
        setApprovedReviews(catalog.reviews);
      }
      if (catalog.brandConfig) {
        syncBrandLiveConfigIntoStore(catalog.brandConfig);
        setBrandConfig(catalog.brandConfig);
        setBlendLogos(catalog.brandConfig.blendLogos);
      }
      if (catalog.perfumes.length > 0) {
        syncDynamicPerfumesIntoCatalog(catalog.perfumes);
        setCatalogVersion((v) => v + 1);
      }
      if (catalog.articles.length > 0 || (!catalog.quotaLimited && catalog.fetchedAt > 0)) {
        setPublishedArticles(catalog.articles);
      }
      markPerfumeImagesSynced();
    };

    const runSync = async (isInitial: boolean) => {
      const now = Date.now();
      if (!isInitial && now - lastSyncAttemptAt < VISIBILITY_RECHECK_MS) {
        return;
      }
      lastSyncAttemptAt = now;

      let cacheSavedAt = 0;
      if (isInitial) {
        const snapshotCache = await MHPerfumeCacheDB.loadSnapshot();
        if (active && snapshotCache) {
          if (snapshotCache.perfumes.length > 0) {
            cacheSavedAt = snapshotCache.savedAt;
          }
          if (snapshotCache.rawSnapshot) {
            applyCatalog(parsePublicCatalogPayload(snapshotCache.rawSnapshot));
          } else if (snapshotCache.perfumes.length > 0) {
            syncDynamicPerfumesIntoCatalog(snapshotCache.perfumes);
            markPerfumeImagesSynced();
            setCatalogVersion((v) => v + 1);
          }
        } else {
          const legacyCached = await MHPerfumeCacheDB.load();
          if (active && legacyCached && legacyCached.length > 0) {
            syncDynamicPerfumesIntoCatalog(legacyCached);
            markPerfumeImagesSynced();
            setCatalogVersion((v) => v + 1);
          }
        }
      }

      const allowDirectFallback =
        isInitial && (cacheSavedAt === 0 || Date.now() - cacheSavedAt > DIRECT_FALLBACK_TTL_MS);

      const { catalog, raw } = await fetchPublicStorefrontCatalog({ allowDirectFallback });
      if (!active) return;

      if (catalog && !catalog.quotaLimited && (catalog.perfumes.length > 0 || catalog.brandConfig || catalog.storeSettings)) {
        applyCatalog(catalog);
        if (catalog.perfumes.length > 0) {
          void MHPerfumeCacheDB.saveSnapshot({
            perfumes: catalog.perfumes,
            savedAt: Date.now(),
            rawSnapshot: raw,
          });
        }
      } else if (catalog && catalog.perfumes.length > 0) {
        // Server returned a stale-while-revalidate snapshot while Firestore quota was limited
        applyCatalog(catalog);
      } else {
        markPerfumeImagesSynced();
      }
    };

    void runSync(true);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void runSync(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    initAdPixels(marketingPixels);
  }, [marketingPixels]);

  // Load IndexedDB custom uploaded assets on mount
  useEffect(() => {
    let mounted = true;
    MHAssetDB.getAll().then((saved) => {
      if (mounted && Object.keys(saved).length > 0) {
        setCustomAssets(saved);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync HTML lang & dir
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    safeSetStorage('mh_lang', lang);
  }, [lang]);

  // Refresh auto Day/Night theme based on live hour
  useEffect(() => {
    if (themeMode !== 'auto') return;
    const syncAuto = () => setAutoResolvedTheme(resolveAutoTheme());
    syncAuto();
    const timer = window.setInterval(syncAuto, 60_000);
    return () => window.clearInterval(timer);
  }, [themeMode, resolveAutoTheme]);

  // Sync HTML data-theme & Tailwind v4 .dark class
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    safeSetStorage('mh_theme', theme);
    safeSetStorage('mh_theme_mode', themeMode);
  }, [theme, themeMode]);

  // Persist cart & wishlist locally (recording timestamp on user updates for returning-visitor reminder)
  useEffect(() => {
    try {
      localStorage.setItem('mh_cart', JSON.stringify(cart));
      if (cartPersistenceInitRef.current) {
        if (cart.length > 0) {
          localStorage.setItem('mh_cart_last_updated', String(Date.now()));
        } else {
          localStorage.removeItem('mh_cart_last_updated');
          setShowCartReminder(false);
        }
      } else {
        cartPersistenceInitRef.current = true;
        if (cart.length > 0 && !localStorage.getItem('mh_cart_last_updated')) {
          localStorage.setItem('mh_cart_last_updated', String(Date.now()));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('mh_wishlist', JSON.stringify(wishlistSkus));
    } catch {
      // Ignore storage errors
    }
  }, [wishlistSkus]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'mh_recently_viewed',
        JSON.stringify(recentlyViewedSkus)
      );
    } catch {
      // Ignore storage errors
    }
  }, [recentlyViewedSkus]);

  useEffect(() => {
    if (!activeProductSku) return;
    setRecentlyViewedSkus((prev) =>
      [activeProductSku, ...prev.filter((id) => id !== activeProductSku)].slice(
        0,
        8
      )
    );
  }, [activeProductSku]);

  const toggleWishlist = useCallback(
    (sku: string) => {
      playSoftTap();
      setWishlistSkus((prev) => {
        const exists = prev.includes(sku);
        showToast(translate(lang, exists ? 'wishlistRemoved' : 'wishlistAdded'));
        return exists ? prev.filter((id) => id !== sku) : [sku, ...prev];
      });
    },
    [lang, showToast]
  );

  const toggleCompareSku = useCallback(
    (sku: string) => {
      playSoftTap();
      setCompareSkus((prev) => {
        if (prev.includes(sku)) {
          return prev.filter((id) => id !== sku);
        }
        if (prev.length >= 3) {
          showToast(
            lang === 'ar'
              ? 'يمكنك مقارنة 3 عطور كحد أقصى في نفس الوقت.'
              : lang === 'fr'
                ? 'Vous pouvez comparer jusqu’à 3 parfums maximum.'
                : 'You can compare up to 3 perfumes at once.'
          );
          return prev;
        }
        showToast(
          lang === 'ar'
            ? 'تمت إضافة العطر إلى قائمة المقارنة.'
            : lang === 'fr'
              ? 'Parfum ajouté au comparateur.'
              : 'Added perfume to comparison.'
        );
        return [...prev, sku];
      });
    },
    [lang, showToast]
  );

  const removeCompareSku = useCallback((sku: string) => {
    setCompareSkus((prev) => prev.filter((id) => id !== sku));
  }, []);

  const handleSetLanguage = useCallback((nextLang: Language) => {
    setLang(nextLang);
    if (typeof window !== 'undefined') {
      const nextPath = withLangPrefix(window.location.pathname, nextLang);
      const nextUrl = `${nextPath}${window.location.search}${window.location.hash}`;
      if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
        try {
          window.history.replaceState(null, '', nextUrl);
        } catch {
          // Ignore History API errors
        }
      }
    }
  }, []);

  // Sync /checkout URL cleanly when checkout modal opens or closes
  const preCheckoutPathRef = useRef<string | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const checkoutPath = withLangPrefix('/checkout', lang);
    if (isCheckoutOpen) {
      if (stripLangPrefix(window.location.pathname) !== '/checkout') {
        preCheckoutPathRef.current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        try {
          window.history.pushState({ checkout: true }, '', checkoutPath);
        } catch {
          // Ignore History API errors
        }
      }
    } else if (stripLangPrefix(window.location.pathname) === '/checkout' && !confirmedOrder) {
      const restoreTarget = preCheckoutPathRef.current || withLangPrefix('/', lang);
      preCheckoutPathRef.current = null;
      try {
        window.history.replaceState(null, '', restoreTarget);
      } catch {
        // Ignore History API errors
      }
    }
  }, [isCheckoutOpen, confirmedOrder, lang]);

  // Listen to browser History API popstate & legacy hashchange
  useEffect(() => {
    if (window.location.hash.startsWith('#product/')) {
      const legacySku = readInitialRouteSku();
      const legacyPerfume = legacySku ? getPerfumeBySku(legacySku) : undefined;
      if (legacyPerfume) {
        try {
          const targetLang: Language = getRouteLangFromPath(window.location.pathname) || 'ar';
          window.history.replaceState(
            null,
            '',
            withLangPrefix(getPerfumePath(legacyPerfume), targetLang)
          );
        } catch {
          // Ignore History API errors in restricted contexts
        }
      }
    }

    const syncRouteFromLocation = () => {
      normalizeInitialLocation();
      const routeLang = getRouteLangFromPath(window.location.pathname);
      if (routeLang) {
        setLang(routeLang);
      }
      setActiveProductSku(readInitialRouteSku());
      setActiveArticleSlug(readInitialArticleSlug());
      setIsJournalIndexRoute(readInitialIsJournalIndex());
      setActivePolicyPage(readInitialPolicyRoute());
      setIsNotFoundRoute(readInitialIsNotFound());
      if (stripLangPrefix(window.location.pathname) !== '/checkout') {
        setIsCheckoutOpen(false);
      }
      const colSlug = readInitialCollectionSlug();
      setActiveCollectionSlug(colSlug);
      if (colSlug) {
        const col = findSeoCollectionBySlug(colSlug);
        if (col) {
          setActiveCategory(col.filterCategory);
          setActiveFamily(col.filterFamily ?? 'all');
          setIsCatalogExpanded(true);
        }
      }
    };
    window.addEventListener('popstate', syncRouteFromLocation);
    window.addEventListener('hashchange', syncRouteFromLocation);
    return () => {
      window.removeEventListener('popstate', syncRouteFromLocation);
      window.removeEventListener('hashchange', syncRouteFromLocation);
    };
  }, []);

  useEffect(() => {
    if (activeProductSku) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeProductSku]);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      setConfirmedOrder(null);
      setActiveProductSku(null);
      setActiveArticleSlug(null);
      setIsJournalIndexRoute(false);
      setActivePolicyPage(null);
      setIsNotFoundRoute(false);
      if (sectionId === 'catalogSection') {
        setIsCatalogExpanded(true);
      }
      const homePath = withLangPrefix('/', lang);
      if (
        window.location.pathname !== homePath ||
        window.location.hash.startsWith('#product/')
      ) {
        try {
          window.history.pushState(null, '', homePath);
        } catch {
          // Ignore History API errors
        }
      }
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    },
    [lang]
  );

  const navigateHome = useCallback(() => {
    setConfirmedOrder(null);
    setActiveProductSku(null);
    setActiveArticleSlug(null);
    setIsJournalIndexRoute(false);
    setActiveCollectionSlug(null);
    setActivePolicyPage(null);
    setIsNotFoundRoute(false);
    const homePath = withLangPrefix('/', lang);
    if (window.location.pathname !== homePath || window.location.hash) {
      try {
        window.history.pushState(null, '', homePath);
      } catch {
        // Ignore History API errors
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [lang]);

  const openJournalIndex = useCallback(() => {
    setConfirmedOrder(null);
    setActiveProductSku(null);
    setActiveArticleSlug(null);
    setActiveCollectionSlug(null);
    setActivePolicyPage(null);
    setActivePolicy(null);
    setIsNotFoundRoute(false);
    setIsJournalIndexRoute(true);
    const cleanPath = withLangPrefix('/journal', lang);
    if (window.location.pathname !== cleanPath || window.location.hash) {
      try {
        window.history.pushState({ journalIndex: true }, '', cleanPath);
      } catch {
        // Ignore History API errors
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [lang]);

  const openPolicyPage = useCallback(
    (key: PolicyKey) => {
      setConfirmedOrder(null);
      setActiveProductSku(null);
      setActiveArticleSlug(null);
      setIsJournalIndexRoute(false);
      setActiveCollectionSlug(null);
      setActivePolicy(null);
      setIsNotFoundRoute(false);
      setActivePolicyPage(key);
      const cleanPath = withLangPrefix(POLICY_ROUTE_PATHS[key], lang);
      if (window.location.pathname !== cleanPath || window.location.hash) {
        try {
          window.history.pushState({ policyKey: key }, '', cleanPath);
        } catch {
          // Ignore History API errors
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang]
  );

  const openCollection = useCallback(
    (slug: string) => {
      const col = findSeoCollectionBySlug(slug);
      if (!col) return;
      setConfirmedOrder(null);
      setActiveProductSku(null);
      setActiveArticleSlug(null);
      setIsJournalIndexRoute(false);
      setActivePolicyPage(null);
      setIsNotFoundRoute(false);
      setActiveCollectionSlug(col.slug);
      setActiveCategory(col.filterCategory);
      setActiveFamily(col.filterFamily ?? 'all');
      setActiveOccasionId(null);
      setSearchQuery('');
      setIsCatalogExpanded(true);
      const cleanPath = withLangPrefix(`/collection/${col.slug}`, lang);
      if (window.location.pathname !== cleanPath) {
        try {
          window.history.pushState({ collectionSlug: col.slug }, '', cleanPath);
        } catch {
          // ignore
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang]
  );

  const openProduct = useCallback(
    (sku: string) => {
      const targetPerfume = getPerfumeBySku(sku);
      setConfirmedOrder(null);
      setActiveArticleSlug(null);
      setIsJournalIndexRoute(false);
      setActivePolicyPage(null);
      setIsNotFoundRoute(false);
      setActiveProductSku(sku);
      if (targetPerfume) {
        const cleanPath = withLangPrefix(getPerfumePath(targetPerfume), lang);
        if (window.location.pathname !== cleanPath || window.location.hash) {
          try {
            window.history.pushState({ sku }, '', cleanPath);
          } catch {
            window.location.hash = `#product/${sku}`;
          }
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang]
  );

  // Desktop keyboard shortcuts: "/" or Cmd/Ctrl+K for instant search, Escape closes overlays/PDP, Left/Right switches perfumes in PDP
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + Shift + I opens private Owner Demand & Missing-Search Insights modal
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setIsInsightsOpen((prev) => !prev);
        return;
      }

      // Cmd/Ctrl + K opens Instant Search from anywhere
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!isSearchOpen) {
          playDrawerWhoosh();
          setIsSearchOpen(true);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (isInsightsOpen) {
          setIsInsightsOpen(false);
        } else if (activeArticleSlug) {
          setActiveArticleSlug(null);
          if (stripLangPrefix(window.location.pathname).startsWith('/journal/')) {
            try {
              window.history.pushState(null, '', withLangPrefix('/', lang));
            } catch {
              // ignore
            }
          }
        } else if (activePolicy) setActivePolicy(null);
        else if (confirmedOrder) setConfirmedOrder(null);
        else if (isCheckoutOpen) setIsCheckoutOpen(false);
        else if (isQuizModalOpen) setIsQuizModalOpen(false);
        else if (isCompareOpen) setIsCompareOpen(false);
        else if (isSearchOpen) setIsSearchOpen(false);
        else if (quickViewPerfume) setQuickViewPerfume(null);
        else if (isWishlistOpen) setIsWishlistOpen(false);
        else if (isCartOpen) setIsCartOpen(false);
        else if (isTrackingOpen) setIsTrackingOpen(false);
        else if (activeProductSku) navigateHome();
        return;
      }

      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;

      // "/" opens Instant Search quickly
      if (e.key === '/') {
        e.preventDefault();
        if (!isSearchOpen) {
          playDrawerWhoosh();
          setIsSearchOpen(true);
        }
        return;
      }

      // Left / Right arrows navigate perfumes when viewing a Product Detail Page with no overlay open
      const hasAnyOverlayOpen = Boolean(
        activeArticleSlug ||
          activePolicy ||
          confirmedOrder ||
          isCheckoutOpen ||
          isQuizModalOpen ||
          isCompareOpen ||
          isSearchOpen ||
          quickViewPerfume ||
          isWishlistOpen ||
          isCartOpen ||
          isTrackingOpen
      );

      if (
        activeProductSku &&
        !hasAnyOverlayOpen &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
        PERFUMES.length > 1
      ) {
        const currentIdx = PERFUMES.findIndex((p) => p.sku === activeProductSku);
        if (currentIdx === -1) return;
        const goNext =
          lang === 'ar' ? e.key === 'ArrowLeft' : e.key === 'ArrowRight';
        const targetIdx = goNext
          ? (currentIdx + 1) % PERFUMES.length
          : (currentIdx - 1 + PERFUMES.length) % PERFUMES.length;
        const targetPerfume = PERFUMES[targetIdx];
        if (targetPerfume) {
          e.preventDefault();
          playSoftTap();
          openProduct(targetPerfume.sku);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeArticleSlug,
    activePolicy,
    activeProductSku,
    confirmedOrder,
    isCheckoutOpen,
    isQuizModalOpen,
    isCompareOpen,
    isInsightsOpen,
    isSearchOpen,
    isTrackingOpen,
    quickViewPerfume,
    isWishlistOpen,
    isCartOpen,
    lang,
    navigateHome,
    openProduct,
  ]);

  const openArticle = useCallback(
    (slug: string | null) => {
      setActiveArticleSlug(slug);
      if (slug) {
        setConfirmedOrder(null);
        setActiveProductSku(null);
        setActivePolicyPage(null);
        setIsNotFoundRoute(false);
        const cleanPath = withLangPrefix(`/journal/${slug}`, lang);
        if (window.location.pathname !== cleanPath) {
          try {
            window.history.pushState({ articleSlug: slug }, '', cleanPath);
          } catch {
            // ignore
          }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (stripLangPrefix(window.location.pathname).startsWith('/journal/')) {
        const backPath = isJournalIndexRoute
          ? withLangPrefix('/journal', lang)
          : withLangPrefix('/', lang);
        try {
          window.history.pushState(null, '', backPath);
        } catch {
          // ignore
        }
      }
    },
    [isJournalIndexRoute, lang]
  );

  const addSinglePerfumeToCart = useCallback(
    (
      perfume: Perfume,
      size: BottleSize = getDefaultAvailableSize(perfume),
      bottleColor: BottleColor = perfume.defaultBottle,
      qty = 1
    ) => {
      if (!isBottleSizeAvailable(size, perfume)) {
        triggerUnavailableSizeNotice(size);
        return;
      }
      const itemId = `${perfume.sku}_${size}_${bottleColor}`;
      const unitPrice = getPerfumeSizePrice(perfume, size);
      setCart((prev) => {
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) =>
            i.id === itemId ? { ...i, qty: i.qty + qty } : i
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            type: 'single',
            sku: perfume.sku,
            displaySku: getDisplaySku(perfume),
            name: perfume.name,
            size,
            bottleColor,
            unitPrice,
            qty,
          },
        ];
      });
      playPerfumeSpritz();
      setMistBurstKey((k) => k + 1);
      triggerFlyToBag(bottleColor);
      trackAddToCart({
        sku: getDisplaySku(perfume),
        name: `${perfume.name} (${size})`,
        value: unitPrice * qty,
        qty,
      });
      recordPerfumeCartAdd(perfume.sku, perfume.name);
      showToast(translate(lang, 'toastAddedCart'));
    },
    [lang, showToast]
  );

  const orderSinglePerfumeNow = useCallback(
    (
      perfume: Perfume,
      size: BottleSize = getDefaultAvailableSize(perfume),
      bottleColor: BottleColor = perfume.defaultBottle
    ) => {
      if (!isBottleSizeAvailable(size, perfume)) {
        triggerUnavailableSizeNotice(size);
        return;
      }
      const itemId = `${perfume.sku}_${size}_${bottleColor}`;
      const unitPrice = getPerfumeSizePrice(perfume, size);
      setCart((prev) => {
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) =>
            i.id === itemId ? { ...i, qty: i.qty + 1 } : i
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            type: 'single',
            sku: perfume.sku,
            displaySku: getDisplaySku(perfume),
            name: perfume.name,
            size,
            bottleColor,
            unitPrice,
            qty: 1,
          },
        ];
      });
      playSoftTap();
      trackAddToCart({
        sku: getDisplaySku(perfume),
        name: `${perfume.name} (${size})`,
        value: unitPrice,
        qty: 1,
      });
      recordPerfumeCartAdd(perfume.sku, perfume.name);
      trackInitiateCheckout({
        value: unitPrice,
        itemCount: 1,
      });
      setIsCartOpen(false);
      setIsCheckoutOpen(true);
    },
    []
  );

  const addLayeringDuoToCart = useCallback(
    (base: Perfume, top: Perfume, size: BottleSize) => {
      if (!isSizeAvailableForAllPerfumes(size, [base, top])) {
        triggerUnavailableSizeNotice(size);
        return;
      }
      const addOne = (prev: CartItem[], p: Perfume): CartItem[] => {
        const unitPrice = getPerfumeSizePrice(p, size);
        const itemId = `${p.sku}_${size}_${p.defaultBottle}`;
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) =>
            i.id === itemId ? { ...i, qty: i.qty + 1 } : i
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            type: 'single',
            sku: p.sku,
            displaySku: getDisplaySku(p),
            name: p.name,
            size,
            bottleColor: p.defaultBottle,
            unitPrice,
            qty: 1,
          },
        ];
      };
      setCart((prev) => addOne(addOne(prev, base), top));
      playPerfumeSpritz();
      setMistBurstKey((k) => k + 1);
      triggerFlyToBag(base.defaultBottle);
      trackAddToCart({
        sku: `${getDisplaySku(base)}_${getDisplaySku(top)}`,
        name: `Duo ${base.name} + ${top.name} (${size})`,
        value: getPerfumeSizePrice(base, size) + getPerfumeSizePrice(top, size),
        qty: 2,
      });
      showToast(
        lang === 'ar'
          ? `تمت إضافة ثنائي المزج (${base.name} + ${top.name}) إلى السلة`
          : lang === 'fr'
            ? `Duo Layering (${base.name} + ${top.name}) ajouté au panier`
            : `Layering Duo (${base.name} + ${top.name}) added to bag`
      );
      setIsCartOpen(true);
    },
    [lang, showToast]
  );

  const orderDuoNow = useCallback(
    (dayPerfume: Perfume, nightPerfume: Perfume, size: BottleSize) => {
      if (!isSizeAvailableForAllPerfumes(size, [dayPerfume, nightPerfume])) {
        triggerUnavailableSizeNotice(size);
        return;
      }
      const addOne = (prev: CartItem[], p: Perfume): CartItem[] => {
        const unitPrice = getPerfumeSizePrice(p, size);
        const itemId = `${p.sku}_${size}_${p.defaultBottle}`;
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) =>
            i.id === itemId ? { ...i, qty: i.qty + 1 } : i
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            type: 'single',
            sku: p.sku,
            displaySku: getDisplaySku(p),
            name: p.name,
            size,
            bottleColor: p.defaultBottle,
            unitPrice,
            qty: 1,
          },
        ];
      };
      const totalDuoValue =
        getPerfumeSizePrice(dayPerfume, size) +
        getPerfumeSizePrice(nightPerfume, size);
      setCart((prev) => addOne(addOne(prev, dayPerfume), nightPerfume));
      playSoftTap();
      trackAddToCart({
        sku: `${getDisplaySku(dayPerfume)}_${getDisplaySku(nightPerfume)}`,
        name: `Duo ${dayPerfume.name} + ${nightPerfume.name} (${size})`,
        value: totalDuoValue,
        qty: 2,
      });
      trackInitiateCheckout({
        value: totalDuoValue,
        itemCount: 2,
      });
      setIsCartOpen(false);
      setIsCheckoutOpen(true);
    },
    []
  );

  const handleSharePerfume = useCallback(
    async (perfume: Perfume) => {
      const shareUrl = `${window.location.origin}${getPerfumePath(perfume)}`;
      const shareText = `Maison Harmane — ${perfume.name} (Extrait de Parfum)`;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: shareText,
            text: `${shareText} · ${perfume.top[lang]}`,
            url: shareUrl,
          });
          return;
        } catch {
          // User dismissed or share unavailable — fallback to clipboard
        }
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast(translate(lang, 'shareCopiedToast'));
      } catch {
        showToast(translate(lang, 'shareCopiedToast'));
      }
    },
    [lang, showToast]
  );

  const pushCustomPackToCart = useCallback(
    (size: BottleSize, skus: string[], boxStyle: PackBoxStyle = 'men') => {
      const pricing = STORE_CONFIG.pack4Prices[size];
      const summary = formatPackSummaryWithBox(skus, boxStyle, lang);
      const packKey = `CUSTOM4_${size}_${boxStyle}_${skus.join('_')}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.id === packKey);
        if (existing) {
          return prev.map((i) =>
            i.id === packKey ? { ...i, qty: i.qty + 1 } : i
          );
        }
        return [
          ...prev,
          {
            id: packKey,
            type: 'pack',
            sku: `MH-PACK4-${size.toUpperCase()}`,
            displaySku: `MH-PACK4-${size.toUpperCase()}`,
            name:
              lang === 'ar'
                ? `باقتك الرباعية الخاصة (4 × ${size})`
                : lang === 'fr'
                  ? `Mon Pack Quatuor Sur-Mesure (4 × ${size})`
                  : `Custom 4-Perfume Pack (4 × ${size})`,
            size,
            bottleColor: boxStyle === 'women' ? 'beige' : 'black',
            unitPrice: pricing.price,
            qty: 1,
            packSkus: skus,
            packSummary: summary,
            packBoxStyle: boxStyle,
          },
        ];
      });
      trackAddToCart({
        sku: `MH-PACK4-${size.toUpperCase()}`,
        name: `Pack 4 × ${size} (${boxStyle})`,
        value: pricing.price,
        qty: 1,
      });
    },
    [lang]
  );

  const addCustomPackToCart = useCallback(
    (size: BottleSize, skus: string[], preferredBoxStyle?: PackBoxStyle) => {
      const packPerfumes = skus
        .map((sku) => getPerfumeBySku(sku))
        .filter((p): p is Perfume => Boolean(p));
      if (!isSizeAvailableForAllPerfumes(size, packPerfumes)) {
        triggerUnavailableSizeNotice(size);
        return;
      }
      playSoftTap();
      setPackRitualRequest({
        id: packRitualSeqRef.current++,
        size,
        skus,
        mode: 'cart',
        preferredBoxStyle,
      });
    },
    []
  );

  const handlePackRitualComplete = useCallback(
    (
      req: PackBoxRitualRequest,
      chosenBoxStyle: PackBoxStyle,
      launchCoords?: { x: number; y: number }
    ) => {
      setPackRitualRequest(null);
      pushCustomPackToCart(req.size, req.skus, chosenBoxStyle);

      if (req.mode === 'order_now') {
        trackInitiateCheckout({
          value: STORE_CONFIG.pack4Prices[req.size].price,
          itemCount: 1,
        });
        setIsCartOpen(false);
        setIsCheckoutOpen(true);
        return;
      }

      // Launch the sealed official box straight into the live Cart icon!
      triggerBoxFlyToBag(chosenBoxStyle, launchCoords);
      setMistBurstKey((k) => k + 1);
      const boxLabel = getPackBoxLabel(chosenBoxStyle, lang);
      showToast(
        lang === 'ar'
          ? `تمت إضافة الباقة إلى السلة (${boxLabel}) ✦`
          : lang === 'fr'
            ? `Pack ajouté au panier (${boxLabel}) ✦`
            : `4-Perfume Pack added (${boxLabel}) ✦`
      );

      // Let the closed box finish gliding into the Cart icon before smoothly opening the Cart drawer
      if (cartOpenAfterBoxFlightTimerRef.current) {
        window.clearTimeout(cartOpenAfterBoxFlightTimerRef.current);
      }
      cartOpenAfterBoxFlightTimerRef.current = window.setTimeout(() => {
        setIsCartOpen(true);
        cartOpenAfterBoxFlightTimerRef.current = null;
      }, 1180);
    },
    [lang, pushCustomPackToCart, showToast]
  );

  useEffect(() => {
    return () => {
      if (cartOpenAfterBoxFlightTimerRef.current) {
        window.clearTimeout(cartOpenAfterBoxFlightTimerRef.current);
      }
    };
  }, []);

  const handleUpgradeCartToPack = useCallback(
    (
      size: BottleSize,
      skus: string[],
      consumedCounts: Record<string, number>
    ) => {
      const packPerfumes = skus
        .map((sku) => getPerfumeBySku(sku))
        .filter((p): p is Perfume => Boolean(p));
      if (!isSizeAvailableForAllPerfumes(size, packPerfumes)) {
        triggerUnavailableSizeNotice(size);
        return;
      }
      const pricing = STORE_CONFIG.pack4Prices[size];
      const autoStyle = resolveAutoPackBoxStyle(skus);
      const resolvedBoxStyle: PackBoxStyle = autoStyle === 'women' ? 'women' : 'men';
      const summary = formatPackSummaryWithBox(skus, resolvedBoxStyle, lang);
      const packKey = `CUSTOM4_${size}_${resolvedBoxStyle}_${skus.join('_')}`;

      setCart((prev) => {
        const remainingItems = prev
          .map((item) => {
            const consumed = consumedCounts[item.id] || 0;
            if (!consumed) return item;
            return { ...item, qty: item.qty - consumed };
          })
          .filter((item) => item.qty > 0);

        const existingPack = remainingItems.find((i) => i.id === packKey);
        if (existingPack) {
          return remainingItems.map((i) =>
            i.id === packKey ? { ...i, qty: i.qty + 1 } : i
          );
        }

        return [
          ...remainingItems,
          {
            id: packKey,
            type: 'pack',
            sku: `MH-PACK4-${size.toUpperCase()}`,
            displaySku: `MH-PACK4-${size.toUpperCase()}`,
            name:
              lang === 'ar'
                ? `باقتك الرباعية الخاصة (4 × ${size})`
                : lang === 'fr'
                  ? `Mon Pack Quatuor Sur-Mesure (4 × ${size})`
                  : `Custom 4-Perfume Pack (4 × ${size})`,
            size,
            bottleColor: resolvedBoxStyle === 'women' ? 'beige' : 'black',
            unitPrice: pricing.price,
            qty: 1,
            packSkus: skus,
            packSummary: summary,
            packBoxStyle: resolvedBoxStyle,
          },
        ];
      });

      playOrderSuccessChord();
      setCelebrationKey((k) => k + 1);
      setMistBurstKey((k) => k + 1);
      trackAddToCart({
        sku: `MH-PACK4-${size.toUpperCase()}`,
        name: `Smart Upgraded Pack 4 × ${size}`,
        value: pricing.price,
        qty: 1,
      });
      showToast(
        lang === 'ar'
          ? `تمت الترقية الذكية بنجاح! باقة 4 × ${size} بـ ${pricing.price} MAD + توصيل مجاني ✦`
          : lang === 'fr'
            ? `Pack 4 × ${size} activé (${pricing.price} MAD + livraison offerte) ✦`
            : `Smart upgrade complete! 4 × ${size} Pack (${pricing.price} MAD + Free Shipping) ✦`
      );
    },
    [lang, showToast]
  );

  const orderCustomPackNow = useCallback(
    (size: BottleSize, skus: string[], preferredBoxStyle?: PackBoxStyle) => {
      const packPerfumes = skus
        .map((sku) => getPerfumeBySku(sku))
        .filter((p): p is Perfume => Boolean(p));
      if (!isSizeAvailableForAllPerfumes(size, packPerfumes)) {
        triggerUnavailableSizeNotice(size);
        return;
      }
      const autoStyle = resolveAutoPackBoxStyle(skus);
      if (!preferredBoxStyle && autoStyle === 'mixed') {
        playSoftTap();
        setPackRitualRequest({
          id: packRitualSeqRef.current++,
          size,
          skus,
          mode: 'order_now',
        });
        return;
      }
      const chosenStyle: PackBoxStyle =
        preferredBoxStyle ?? (autoStyle === 'women' ? 'women' : 'men');
      pushCustomPackToCart(size, skus, chosenStyle);
      trackInitiateCheckout({
        value: STORE_CONFIG.pack4Prices[size].price,
        itemCount: 1,
      });
      setIsCartOpen(false);
      setIsCheckoutOpen(true);
    },
    [pushCustomPackToCart]
  );

  const pushDiscoveryBoxToCart = useCallback(
    (skus: string[]) => {
      const cfg = STORE_CONFIG.discoveryBox;
      const summary = skus
        .map((sku) => getPerfumeBySku(sku)?.name || sku)
        .join(' · ');
      const boxKey = `DISCOVERY10_${skus.join('_')}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.id === boxKey);
        if (existing) {
          return prev.map((i) =>
            i.id === boxKey ? { ...i, qty: i.qty + 1 } : i
          );
        }
        return [
          ...prev,
          {
            id: boxKey,
            type: 'pack',
            sku: 'MH-DISCOVERY-10X5',
            displaySku: 'MH-DISC-10X5',
            name:
              lang === 'ar'
                ? `صندوق التجربة الملكي (${cfg.count} × ${cfg.vialSize})`
                : lang === 'fr'
                  ? `Coffret Découverte Royal (${cfg.count} × ${cfg.vialSize})`
                  : `Royal Discovery Sample Box (${cfg.count} × ${cfg.vialSize})`,
            size: '30ml',
            bottleColor: 'black',
            unitPrice: cfg.price,
            qty: 1,
            packSkus: skus,
            packSummary: summary,
          },
        ];
      });
      trackAddToCart({
        sku: 'MH-DISC-10X5',
        name: `Discovery Box ${cfg.count}x${cfg.vialSize}`,
        value: cfg.price,
        qty: 1,
      });
    },
    [lang]
  );

  const addDiscoveryBoxToCart = useCallback(
    (skus: string[]) => {
      pushDiscoveryBoxToCart(skus);
      playPerfumeSpritz();
      setMistBurstKey((k) => k + 1);
      triggerFlyToBag('beige');
      showToast(
        lang === 'ar'
          ? `تمت إضافة صندوق التجربة الملكي (${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize}) إلى السلة`
          : lang === 'fr'
            ? `Coffret Découverte Royal (${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize}) ajouté au panier`
            : `Royal Discovery Box (${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize}) added to bag`
      );
      setIsCartOpen(true);
    },
    [lang, pushDiscoveryBoxToCart, showToast]
  );

  const orderDiscoveryBoxNow = useCallback(
    (skus: string[]) => {
      pushDiscoveryBoxToCart(skus);
      trackInitiateCheckout({
        value: STORE_CONFIG.discoveryBox.price,
        itemCount: 1,
      });
      setIsCartOpen(false);
      setIsCheckoutOpen(true);
    },
    [pushDiscoveryBoxToCart]
  );

  const updateCartQty = useCallback((itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === itemId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }, []);

  const removeCartItem = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((i) => i.id !== itemId));
  }, []);

  const createOrderRecord = (
    items: CartItem[],
    customer: CustomerInfo,
    coupon?: { code: string; discount: number }
  ): OrderRecord => {
    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
    const hasFreeShippingPack = items.some(
      (i) => i.type === 'pack' && !i.sku.startsWith('MH-DISCOVERY')
    );
    const shipping =
      subtotal >= STORE_CONFIG.freeShippingThreshold || hasFreeShippingPack
        ? 0
        : getCityShippingFee(customer.city, shippingFee);
    const appliedDiscount =
      coupon && coupon.code && coupon.discount > 0
        ? Math.min(subtotal, Math.round(coupon.discount))
        : 0;
    const total = Math.max(0, subtotal - appliedDiscount + shipping);
    const yearShort = new Date().getFullYear().toString().slice(-2);
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const suffix = Date.now().toString(36).toUpperCase().slice(-2);
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 16).replace('T', ' ');

    return {
      id: `MH-${yearShort}${suffix}-${randomCode}`,
      date: dateStr,
      customer,
      items: items.map((i) => ({
        name: i.name,
        displaySku: i.displaySku,
        size: i.size,
        bottleColor: i.bottleColor,
        qty: i.qty,
        unitPrice: i.unitPrice,
        packSummary: i.packSummary,
      })),
      subtotal,
      couponCode: appliedDiscount > 0 && coupon ? coupon.code : undefined,
      discount: appliedDiscount > 0 ? appliedDiscount : undefined,
      shipping,
      total,
      status: 'جديد',
    };
  };

  const openThankYouPage = useCallback(
    (order: OrderRecord) => {
      setActiveProductSku(null);
      setActiveArticleSlug(null);
      setIsJournalIndexRoute(false);
      setActivePolicyPage(null);
      preCheckoutPathRef.current = null;
      const confirmPath = withLangPrefix('/order-confirmation', lang);
      if (window.location.pathname !== confirmPath || window.location.hash) {
        try {
          window.history.replaceState({ orderId: order.id }, '', confirmPath);
        } catch {
          // Ignore History API errors
        }
      }
      setConfirmedOrder(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang]
  );

  const handleCartCheckoutSubmit = async (
    customer: CustomerInfo,
    coupon?: { code: string; discount: number }
  ) => {
    if (cart.length === 0) return;
    const order = createOrderRecord(cart, customer, coupon);
    try {
      await createOrderInFirestore(order);
      trackPurchase(order);
      saveCustomerMemory(customer);
      setRecentOrders(saveRecentOrderMemory(order));
      setCart([]);
      setIsCheckoutOpen(false);
      setIsCartOpen(false);
      playOrderSuccessChord();
      setCelebrationKey((k) => k + 1);
      openThankYouPage(order);
      showToast(translate(lang, 'toastOrderCloudSaved'));
    } catch {
      showToast(translate(lang, 'toastOrderCloudError'));
    }
  };

  const handleDirectCodOrder = async (params: {
    perfume: Perfume;
    size: BottleSize;
    bottleColor: BottleColor;
    qty: number;
    customer: CustomerInfo;
  }) => {
    if (!isBottleSizeAvailable(params.size, params.perfume)) {
      triggerUnavailableSizeNotice(params.size);
      return;
    }
    const singleItem: CartItem = {
      id: `${params.perfume.sku}_${params.size}_${params.bottleColor}`,
      type: 'single',
      sku: params.perfume.sku,
      displaySku: getDisplaySku(params.perfume),
      name: params.perfume.name,
      size: params.size,
      bottleColor: params.bottleColor,
      unitPrice: getPerfumeSizePrice(params.perfume, params.size),
      qty: params.qty,
    };
    const order = createOrderRecord([singleItem], params.customer);
    try {
      await createOrderInFirestore(order);
      trackPurchase(order);
      saveCustomerMemory(params.customer);
      setRecentOrders(saveRecentOrderMemory(order));
      playOrderSuccessChord();
      setCelebrationKey((k) => k + 1);
      openThankYouPage(order);
      showToast(translate(lang, 'toastOrderCloudSaved'));
    } catch {
      showToast(translate(lang, 'toastOrderCloudError'));
    }
  };

  const handleReorderItems = (items: OrderRecord['items']) => {
    if (!items || items.length === 0) return;
    const restoredItems: CartItem[] = items.map((item, idx) => {
      const matchedPerfume = PERFUMES.find(
        (p) =>
          p.name.trim().toLowerCase() === item.name.trim().toLowerCase() ||
          getDisplaySku(p).toLowerCase() === item.displaySku.trim().toLowerCase()
      );
      const isPack = Boolean(item.packSummary) || !matchedPerfume;
      const bottleColor: BottleColor =
        item.bottleColor === 'beige'
          ? 'beige'
          : matchedPerfume
            ? matchedPerfume.defaultBottle
            : 'black';
      return {
        id: isPack
          ? `REORDER_${Date.now()}_${idx}`
          : `${matchedPerfume.sku}_${item.size}_${bottleColor}`,
        type: isPack ? 'pack' : 'single',
        sku: matchedPerfume ? matchedPerfume.sku : item.displaySku,
        displaySku: item.displaySku,
        name: item.name,
        size: item.size,
        bottleColor,
        unitPrice: item.unitPrice,
        qty: item.qty,
        packSummary: item.packSummary,
      };
    });

    setCart((prev) => {
      const next = [...prev];
      for (const entry of restoredItems) {
        const existingIdx = next.findIndex((c) => c.id === entry.id);
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            qty: next[existingIdx].qty + entry.qty,
          };
        } else {
          next.push(entry);
        }
      }
      return next;
    });
    setIsCartOpen(true);
    showToast(
      lang === 'ar'
        ? 'تمت إعادة إضافة طلبك السابق إلى السلة'
        : lang === 'fr'
          ? 'Votre commande précédente a été ajoutée au panier'
          : 'Your previous order has been added back to your bag'
    );
  };

  const handleSaveGiftNote = (note: string) => {
    setGiftNote(note);
    safeSetStorage('mh_gift_note', note);
    showToast(translate(lang, 'toastGiftSaved'));
  };

  const effectiveCustomAssets: CustomAssetsMap = {
    ...customAssets,
    ...brandConfig.assets,
  };

  const handleSubmitCustomerReview = async (data: {
    authorName: string;
    city: string;
    perfumeName: string;
    rating: number;
    comment: string;
    orderCode?: string;
  }): Promise<boolean> => {
    try {
      const result = await submitCustomerReviewInFirestore(data);
      if (result.verifiedPurchase) {
        showToast(
          lang === 'ar'
            ? 'تم توثيق رقم طلبك بنجاح ✓ سيتم نشر تقييمك بشارة «مشترٍ موثّق» بعد المراجعة السريعة.'
            : lang === 'fr'
              ? 'Commande vérifiée ✓ Votre avis portera le badge « Achat vérifié » après validation.'
              : 'Order verified ✓ Your review will display the “Verified Buyer” mark once approved.'
        );
      } else {
        showToast(translate(lang, 'reviewSuccessToast'));
      }
      return true;
    } catch {
      showToast(translate(lang, 'reviewErrorToast'));
      return false;
    }
  };

  const handleSubscribeEmail = async (params: {
    email: string;
    name?: string;
    city?: string;
    orderCode?: string;
    source: 'thank_you' | 'storefront';
  }): Promise<boolean> => {
    try {
      await subscribeEmailInFirestore(params);
      showToast(
        lang === 'ar'
          ? 'تم تسجيل بريدك الإلكتروني بنجاح في القائمة الذهبية.'
          : lang === 'fr'
            ? 'Votre e-mail est bien enregistré dans notre liste VIP.'
            : 'Your email has been added to the VIP list.'
      );
      return true;
    } catch {
      showToast(translate(lang, 'toastOrderCloudError'));
      return false;
    }
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const cartHasPack = cart.some((item) => item.type === 'pack');
  const activePerfume = activeProductSku
    ? getPerfumeBySku(activeProductSku)
    : undefined;
  const activeCollection = activeCollectionSlug
    ? findSeoCollectionBySlug(activeCollectionSlug)
    : undefined;
  const activeCollectionSkus =
    activeCollection && (activeCollection.filterSkus?.length || activeCollection.filterFamily)
      ? getMatchingPerfumesForCollection(activeCollection, PERFUMES).map((p) => p.sku)
      : null;
  const anyOverlayOpen =
    isCartOpen ||
    isCheckoutOpen ||
    isWishlistOpen ||
    isCompareOpen ||
    isSearchOpen ||
    isQuizModalOpen ||
    isTrackingOpen ||
    isInsightsOpen ||
    Boolean(activeArticleSlug) ||
    Boolean(quickViewPerfume) ||
    Boolean(activePolicy) ||
    Boolean(confirmedOrder) ||
    Boolean(packRitualRequest);
  const hideMobileBottomNav =
    anyOverlayOpen || Boolean(activePerfume && pdpStickyBarVisible);

  // Strict single-banner priority queue above the mobile bottom app bar:
  // 1. Compare Bar  2. Cookie Consent  3. Saved Cart Reminder  4. Free Shipping Mini Bar
  const isCompareBarVisible =
    compareSkus.length > 0 && !anyOverlayOpen && !(activePerfume && pdpStickyBarVisible);
  const isSavedCartReminderVisible =
    showCartReminder &&
    totalCartItems > 0 &&
    !anyOverlayOpen &&
    !(activePerfume && pdpStickyBarVisible) &&
    !isCompareBarVisible &&
    !cookieBannerVisible;
  const hideFreeShipMiniBar =
    anyOverlayOpen ||
    isCompareBarVisible ||
    cookieBannerVisible ||
    isSavedCartReminderVisible ||
    Boolean(activePerfume && pdpStickyBarVisible);
  const isAnyBottomFloatingBarVisible =
    isCompareBarVisible ||
    cookieBannerVisible ||
    isSavedCartReminderVisible ||
    freeShipBarVisible;
  const activeMobileTab: 'home' | 'packs' | 'search' | 'wishlist' | 'cart' = isCartOpen
    ? 'cart'
    : isWishlistOpen
      ? 'wishlist'
      : isSearchOpen
        ? 'search'
        : activeMobileSection === 'packs' && !activePerfume
          ? 'packs'
          : 'home';

  return (
    <div className="min-h-screen flex flex-col bg-theme-page text-theme-primary overflow-x-clip">
      <ScrollProgressBar />
      <AmbientGoldCursor />
      <ThemeCurtainPulse pulseKey={themePulseKey} theme={theme} />

      <Header
        lang={lang}
        theme={theme}
        themeMode={themeMode}
        soundEnabled={soundEnabled}
        cartCount={totalCartItems}
        wishlistCount={wishlistSkus.length}
        customAssets={effectiveCustomAssets}
        blendLogos={blendLogos}
        brandConfig={brandConfig}
        catalogVersion={catalogVersion}
        onSetLanguage={handleSetLanguage}
        onSetThemeMode={(mode) => {
          playSoftTap();
          setThemeMode(mode);
          setThemePulseKey((k) => k + 1);
        }}
        onToggleTheme={() => {
          playSoftTap();
          setThemeMode((prev) =>
            prev === 'auto' ? 'light' : prev === 'light' ? 'dark' : 'auto'
          );
          setThemePulseKey((k) => k + 1);
        }}
        onToggleSound={handleToggleSound}
        onOpenCart={() => {
          playDrawerWhoosh();
          setIsCartOpen(true);
        }}
        onOpenWishlist={() => {
          playSoftTap();
          setIsWishlistOpen(true);
        }}
        onOpenSearch={() => {
          playDrawerWhoosh();
          setIsSearchOpen(true);
        }}
        onOpenQuizModal={() => {
          playSoftTap();
          setIsQuizModalOpen(true);
        }}
        onOpenOrderTracking={() => {
          playSoftTap();
          setIsTrackingOpen(true);
        }}
        onNavigateHome={navigateHome}
        onScrollToSection={scrollToSection}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveFamily('all');
          setActiveOccasionId(null);
          setSearchQuery('');
          setIsCatalogExpanded(true);
          scrollToSection('catalogSection');
        }}
        onSelectFamily={(fam) => {
          setActiveFamily(fam);
          setActiveCategory('all');
          setActiveOccasionId(null);
          setSearchQuery('');
          setIsCatalogExpanded(true);
          scrollToSection('catalogSection');
        }}
      />

      <main className="flex-1">
        {confirmedOrder ? (
          <Suspense fallback={<div className="min-h-[60vh]" />}>
            <OrderThankYouPage
              order={confirmedOrder}
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              blendLogos={blendLogos}
              onContinueShopping={navigateHome}
              onTrackOrder={() => {
                if (confirmedOrder?.id) {
                  try {
                    window.history.replaceState(
                      null,
                      '',
                      `${withLangPrefix('/', lang)}?track=${encodeURIComponent(confirmedOrder.id)}`
                    );
                  } catch {
                    // Ignore History API errors
                  }
                }
                setConfirmedOrder(null);
                setIsTrackingOpen(true);
              }}
              onSubscribeEmail={handleSubscribeEmail}
            />
          </Suspense>
        ) : activePolicyPage ? (
          <Suspense fallback={<div className="min-h-[60vh]" />}>
            <LegalPolicyPage
              policyKey={activePolicyPage}
              lang={lang}
              brandConfig={brandConfig}
              onSelectPolicy={openPolicyPage}
              onNavigateHome={navigateHome}
            />
          </Suspense>
        ) : activePerfume ? (
          <Suspense fallback={<div className="min-h-[70vh]" />}>
            <ProductDetailView
              perfume={activePerfume}
              lang={lang}
              theme={theme}
              shippingFee={shippingFee}
              defaultGiftNote={giftNote}
              customAssets={effectiveCustomAssets}
              approvedReviews={approvedReviews}
              isWishlisted={wishlistSkus.includes(activePerfume.sku)}
              isCompared={compareSkus.includes(activePerfume.sku)}
              onToggleWishlist={toggleWishlist}
              onToggleCompare={toggleCompareSku}
              onBackToCatalog={() => scrollToSection('catalogSection')}
              onOpenProduct={openProduct}
              onAddToCart={addSinglePerfumeToCart}
              onSubmitDirectCodOrder={handleDirectCodOrder}
              onSubmitReview={handleSubmitCustomerReview}
              onOpenPolicy={setActivePolicy}
              onSharePerfume={(p) => void handleSharePerfume(p)}
              onStickyBarVisibilityChange={setPdpStickyBarVisible}
            />
          </Suspense>
        ) : (isNotFoundRoute ||
            (Boolean(activeArticleSlug) &&
              builtinArticlesLoaded &&
              !publishedArticles.some(
                (a) => a.slug.toLowerCase() === activeArticleSlug!.toLowerCase()
              ) &&
              !builtinArticles.some(
                (a) => a.slug.toLowerCase() === activeArticleSlug!.toLowerCase()
              ))) ? (
          <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto text-center space-y-6">
            <span className="inline-block text-xs font-bold tracking-[0.28em] uppercase text-theme-gold">
              404 · MAISON HARMANE
            </span>
            <h1 className="font-serif-luxury text-4xl sm:text-5xl font-bold text-theme-primary">
              {lang === 'ar'
                ? 'الصفحة التي تبحث عنها غير موجودة'
                : lang === 'fr'
                  ? 'Page introuvable'
                  : 'Page Not Found'}
            </h1>
            <p className="text-sm sm:text-base text-theme-secondary leading-relaxed max-w-xl mx-auto">
              {lang === 'ar'
                ? `ربما تم تحديث الرابط أو نقله. يمكنك العودة إلى الرئيسية أو تصفح عطورنا (${PERFUMES.length}) بتركيز Extrait de Parfum.`
                : lang === 'fr'
                  ? `Ce lien a peut-être été déplacé ou mis à jour. Retournez à l’accueil ou découvrez nos ${PERFUMES.length} créations Extrait de Parfum.`
                  : `This link may have been moved or updated. Return home or explore our complete collection of ${PERFUMES.length} Extrait de Parfum creations.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={navigateHome}
                className="btn-gold px-6 py-3 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                {lang === 'ar'
                  ? 'العودة إلى الرئيسية'
                  : lang === 'fr'
                    ? 'Retour à l’accueil'
                    : 'Return Home'}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('catalogSection')}
                className="px-6 py-3 rounded-xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-primary text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                {lang === 'ar'
                  ? `تصفح جميع العطور (${PERFUMES.length})`
                  : lang === 'fr'
                    ? `Voir les ${PERFUMES.length} Parfums`
                    : `Browse All ${PERFUMES.length} Scents`}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('packsSection')}
                className="px-6 py-3 rounded-xl border border-theme bg-theme-elevated hover:border-theme-strong text-theme-gold text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                {lang === 'ar'
                  ? 'عروض 4 عطور (200 درهم)'
                  : lang === 'fr'
                    ? 'Packs 4 Parfums (200 MAD)'
                    : '4-Perfume Packs (200 MAD)'}
              </button>
            </div>
          </section>
        ) : isJournalIndexRoute || Boolean(activeArticleSlug) ? (
          <Suspense fallback={<div className="min-h-[65vh]" />}>
            <SeoEditorialGuidesSection
              lang={lang}
              articles={publishedArticles}
              activeArticleSlug={activeArticleSlug}
              isDedicatedPage
              onNavigateHome={navigateHome}
              onOpenArticle={openArticle}
              onOpenCollection={openCollection}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
              onScrollToPacks={() => scrollToSection('packsSection')}
              onScrollToDiscovery={() => scrollToSection('discoveryBoxSection')}
            />
          </Suspense>
        ) : (
          <>
            {activeCollection ? (
              <section className="relative overflow-hidden border-b border-theme bg-gradient-to-b from-[#D4AF37]/10 via-theme-page to-theme-page pt-8 pb-10 sm:pt-12 sm:pb-14">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-4">
                  <div className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-theme-gold">
                    {activeCollection.eyebrow[lang]}
                  </div>
                  <h1 className="font-serif-luxury text-3xl sm:text-5xl font-bold text-theme-primary leading-tight">
                    {activeCollection.h1[lang]}
                  </h1>
                  <p className="max-w-3xl mx-auto text-sm sm:text-base text-theme-secondary leading-relaxed">
                    {activeCollection.lead[lang]}
                  </p>
                  {activeCollection.comparisonSummary && (
                    <div className="max-w-3xl mx-auto rounded-2xl border border-[#D4AF37]/45 bg-theme-card/90 p-4 sm:p-5 text-start shadow-luxury">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-theme-gold mb-1.5">
                        {lang === 'ar'
                          ? 'خلاصة المقارنة من خبير دار حرمن'
                          : lang === 'fr'
                            ? 'Verdict du Parfumeur Maison Harmane'
                            : 'Maison Harmane Perfumer Verdict'}
                      </div>
                      <p className="text-xs sm:text-sm text-theme-primary leading-relaxed">
                        {activeCollection.comparisonSummary[lang]}
                      </p>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        scrollToSection(
                          activeCollection.highlightPack ? 'packsSection' : 'catalogSection'
                        )
                      }
                      className="btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      {activeCollection.highlightPack
                        ? lang === 'ar'
                          ? 'صمّم باقة 4 × 30ml الآن (200 MAD)'
                          : 'Build 4 × 30ml Pack (200 MAD)'
                        : lang === 'ar'
                          ? 'تصفّح عطور هذه المجموعة ↓'
                          : 'Browse Collection ↓'}
                    </button>
                    <button
                      type="button"
                      onClick={navigateHome}
                      className="px-4 py-2.5 rounded-xl border border-theme bg-theme-card text-xs font-bold text-theme-secondary hover:text-theme-gold cursor-pointer"
                    >
                      {lang === 'ar' ? 'الصفحة الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home'}
                    </button>
                  </div>
                  <div className="pt-3 flex flex-wrap items-center justify-center gap-2">
                    {(activeCollection.kind === 'note'
                      ? SEO_NOTE_LANDINGS
                      : activeCollection.kind === 'comparison'
                        ? SEO_COMPARISON_LANDINGS
                        : activeCollection.cityLabel
                          ? SEO_CITY_LANDINGS
                          : SEO_COLLECTION_LANDINGS
                    ).map((col) => {
                      const active = col.slug === activeCollection.slug;
                      return (
                        <a
                          key={col.slug}
                          href={withLangPrefix(`/collection/${col.slug}`, lang)}
                          onClick={(e) => {
                            if (
                              e.metaKey ||
                              e.ctrlKey ||
                              e.shiftKey ||
                              e.altKey ||
                              e.button !== 0
                            ) {
                              return;
                            }
                            e.preventDefault();
                            openCollection(col.slug);
                          }}
                          className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                              : 'border-theme bg-theme-card text-theme-secondary hover:border-[#D4AF37] hover:text-theme-gold'
                          }`}
                        >
                          {col.cityLabel ? col.cityLabel[lang] : col.eyebrow[lang]}
                        </a>
                      );
                    })}
                  </div>
                </div>
              </section>
            ) : (
              <HeroSection
                lang={lang}
                theme={theme}
                customAssets={effectiveCustomAssets}
                blendLogos={blendLogos}
                brandConfig={brandConfig}
                onScrollToPacks={() => scrollToSection('packsSection')}
                onScrollToCatalog={() => scrollToSection('catalogSection')}
                onQuickAddPack={addCustomPackToCart}
                onOrderPackNow={orderCustomPackNow}
              />
            )}

            {/* STAGE 1: FAST PRODUCT DISCOVERY & UNIFIED FLAGSHIP CATALOG */}
            <TrustAtelierStrip lang={lang} />

            {/* STANDALONE BEST SELLERS & NEW ARRIVALS SPOTLIGHT (SEPARATED FROM 3-ARCH CATALOG BY DAY/NIGHT MOMENTS & SCENT DISCOVERY) */}
            <HouseSpotlightsSection
              lang={lang}
              theme={theme}
              catalogVersion={catalogVersion}
              customAssets={effectiveCustomAssets}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
              onOrderPerfumeNow={(p, size) => orderSinglePerfumeNow(p, size)}
            />

            {/* LIVE CLOCK-AWARE DAY & NIGHT 4-MOMENTS EXPERIENCE */}
            <DayNightMomentsSection
              lang={lang}
              theme={theme}
              catalogVersion={catalogVersion}
              customAssets={effectiveCustomAssets}
              externalMomentRequest={externalMomentRequest}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
            />

            <RecentlyViewedRail
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              skus={recentlyViewedSkus}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p) =>
                addSinglePerfumeToCart(p, getDefaultAvailableSize(p))
              }
            />

            <CatalogSection
              lang={lang}
              theme={theme}
              catalogVersion={catalogVersion}
              customAssets={effectiveCustomAssets}
              wishlistSkus={wishlistSkus}
              compareSkus={compareSkus}
              searchQuery={searchQuery}
              activeCategory={activeCategory}
              activeFamily={activeFamily}
              activeOccasionId={activeOccasionId}
              isCatalogExpanded={isCatalogExpanded}
              onToggleCatalogExpanded={setIsCatalogExpanded}
              onSearchChange={setSearchQuery}
              onCategoryChange={(cat) => {
                setActiveCategory(cat);
                setActiveOccasionId(null);
              }}
              onFamilyChange={(fam, shouldScroll) => {
                setActiveFamily(fam);
                setActiveOccasionId(null);
                if (fam !== 'all') {
                  setIsCatalogExpanded(true);
                }
                if (shouldScroll) {
                  scrollToSection('catalogSection');
                }
              }}
              onSelectOccasion={(occasion) => {
                setActiveOccasionId(occasion ? occasion.id : null);
                if (occasion) {
                  setActiveCategory('all');
                  setActiveFamily('all');
                  setSearchQuery('');
                  setIsCatalogExpanded(true);
                }
              }}
              onClearOccasion={() => setActiveOccasionId(null)}
              onResetFilters={() => {
                setSearchQuery('');
                setActiveCategory('all');
                setActiveFamily('all');
                setActiveOccasionId(null);
              }}
              onToggleWishlist={toggleWishlist}
              onToggleCompare={toggleCompareSku}
              onQuickView={setQuickViewPerfume}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
              onOrderPerfumeNow={(p, size) => orderSinglePerfumeNow(p, size)}
              activeCollectionSkus={activeCollectionSkus}
              externalDiscoveryTab={externalDiscoveryTab}
            />

            <PacksSection
              lang={lang}
              theme={theme}
              catalogVersion={catalogVersion}
              customAssets={effectiveCustomAssets}
              onAddCustomPack={addCustomPackToCart}
              onOrderCustomPackNow={orderCustomPackNow}
              onAddDuoToCart={addLayeringDuoToCart}
              onOrderDuoNow={orderDuoNow}
              initialSharedPack={sharedPackOverride}
              onNotifyIncomplete={() =>
                showToast(translate(lang, 'packIncompleteToast'))
              }
            />

            {/* STAGE 2: DISCOVERY BOX FOR UNDECIDED SHOPPERS */}
            <DiscoverySampleBoxSection
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              onAddDiscoveryBox={addDiscoveryBoxToCart}
              onOrderDiscoveryBoxNow={orderDiscoveryBoxNow}
              onNotifyIncomplete={() =>
                showToast(translate(lang, 'packIncompleteToast'))
              }
            />

            {/* STAGE 3: SOCIAL PROOF, REAL PACKAGING & MOROCCAN COD TRUST */}
            <CustomerTestimonialsSection
              lang={lang}
              approvedReviews={approvedReviews}
              onSubmitReview={handleSubmitCustomerReview}
            />

            <OrderJourneyAndHoursSection
              lang={lang}
              brandConfig={brandConfig}
              onScrollToTrack={() => {
                playSoftTap();
                setIsTrackingOpen(true);
              }}
            />

            {/* RESTORED PRIVATE WHATSAPP VIP CLUB (MEN & WOMEN SEPARATE GROUPS) */}
            <WhatsAppVipClubSection
              lang={lang}
              brandConfig={brandConfig}
            />

            {/* STAGE 4: STREAMLINED MAISON STUDIO (QUIZ + LAYERING + DESKTOP GIFTS) */}
            <DeferredViewportMount minHeightClass="min-h-[340px]">
              <MaisonStudioTabbedHub
                lang={lang}
                renderQuiz={() => (
                  <InteractiveSections
                    lang={lang}
                    theme={theme}
                    customAssets={effectiveCustomAssets}
                    blendLogos={blendLogos}
                    approvedReviews={approvedReviews}
                    recentOrders={recentOrders}
                    includeTestimonials={false}
                    sections={['quiz']}
                    embedded
                    onSubmitReview={handleSubmitCustomerReview}
                    onOpenProduct={openProduct}
                    onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
                    onReorderItems={handleReorderItems}
                  />
                )}
                renderLayeringLab={() => (
                  <Suspense fallback={<div className="min-h-[320px]" />}>
                    <InteractiveLayeringLabSection
                      lang={lang}
                      theme={theme}
                      customAssets={effectiveCustomAssets}
                      onOpenProduct={openProduct}
                      onAddLayeringDuo={addLayeringDuoToCart}
                    />
                  </Suspense>
                )}
                renderGiftConcierge={() => (
                  <Suspense fallback={<div className="min-h-[320px]" />}>
                    <RoyalGiftConciergeAndAdvisorSection
                      lang={lang}
                      theme={theme}
                      customAssets={effectiveCustomAssets}
                      savedGiftNote={giftNote}
                      onSaveGiftNote={handleSaveGiftNote}
                      onOpenProduct={openProduct}
                      onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
                      onScrollToPacks={() => scrollToSection('packsSection')}
                      onScrollToDiscoveryBox={() => scrollToSection('discoveryBoxSection')}
                    />
                  </Suspense>
                )}
              />
            </DeferredViewportMount>

            {/* STAGE 5: FAQ & SEO JOURNAL (BEFORE FOOTER) */}
            <InteractiveSections
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              blendLogos={blendLogos}
              approvedReviews={approvedReviews}
              recentOrders={recentOrders}
              includeTestimonials={false}
              sections={['faq']}
              onSubmitReview={handleSubmitCustomerReview}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
              onReorderItems={handleReorderItems}
            />

            <DeferredViewportMount
              id="fragranceGuidesSection"
              forceMount={Boolean(activeArticleSlug)}
              minHeightClass="min-h-[300px]"
            >
              <SeoEditorialGuidesSection
                lang={lang}
                articles={publishedArticles}
                activeArticleSlug={activeArticleSlug}
                onOpenArticle={openArticle}
                onOpenCollection={openCollection}
                onOpenProduct={openProduct}
                onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
                onScrollToPacks={() => scrollToSection('packsSection')}
                onScrollToDiscovery={() => scrollToSection('discoveryBoxSection')}
              />
            </DeferredViewportMount>
          </>
        )}
      </main>

      {(quickViewPerfume || isWishlistOpen) && (
        <Suspense fallback={null}>
          <QuickViewAndWishlistModals
            lang={lang}
            theme={theme}
            customAssets={effectiveCustomAssets}
            quickViewPerfume={quickViewPerfume}
            isWishlistOpen={isWishlistOpen}
            wishlistSkus={wishlistSkus}
            onCloseQuickView={() => setQuickViewPerfume(null)}
            onCloseWishlist={() => setIsWishlistOpen(false)}
            onToggleWishlist={toggleWishlist}
            onOpenProduct={openProduct}
            onAddToCart={(p, size, color, qty) => addSinglePerfumeToCart(p, size, color, qty)}
          />
        </Suspense>
      )}

      {(isCartOpen || isCheckoutOpen) && (
        <Suspense fallback={null}>
          <CartAndCheckout
            lang={lang}
            theme={theme}
            cart={cart}
            shippingFee={shippingFee}
            giftNote={giftNote}
            customAssets={effectiveCustomAssets}
            isCartOpen={isCartOpen}
            isCheckoutOpen={isCheckoutOpen}
            onCloseCart={() => setIsCartOpen(false)}
            onUpdateQty={updateCartQty}
            onRemoveItem={removeCartItem}
            onUpsellAdd30ml={(p) =>
              addSinglePerfumeToCart(p, getDefaultAvailableSize(p))
            }
            onUpgradeCartToPack={handleUpgradeCartToPack}
            onOpenCheckout={() => {
              trackInitiateCheckout({
                value: cartSubtotal,
                itemCount: totalCartItems,
              });
              setIsCartOpen(false);
              setIsCheckoutOpen(true);
            }}
            onCloseCheckout={() => setIsCheckoutOpen(false)}
            onGoToPacks={() => scrollToSection('packsSection')}
            onSubmitCheckout={handleCartCheckoutSubmit}
            onOpenPolicy={setActivePolicy}
            recentOrders={recentOrders}
            onReorderItems={handleReorderItems}
          />
        </Suspense>
      )}

      <ModalsAndFooter
        lang={lang}
        theme={theme}
        customAssets={effectiveCustomAssets}
        blendLogos={blendLogos}
        brandConfig={brandConfig}
        catalogVersion={catalogVersion}
        hideFloatingWa={
          Boolean(activePerfume && pdpStickyBarVisible) || isAnyBottomFloatingBarVisible
        }
        liftFloatingWa={false}
        activePolicy={activePolicy}
        onClosePolicy={() => setActivePolicy(null)}
        onOpenPolicy={openPolicyPage}
        onOpenCollection={openCollection}
        onOpenProduct={openProduct}
        onOpenOrderTracking={() => {
          playSoftTap();
          setIsTrackingOpen(true);
        }}
        onOpenJournal={openJournalIndex}
      />

      <OrderTrackingModal
        isOpen={isTrackingOpen}
        lang={lang}
        theme={theme}
        customAssets={effectiveCustomAssets}
        blendLogos={blendLogos}
        recentOrders={recentOrders}
        onClose={() => setIsTrackingOpen(false)}
        onOpenProduct={openProduct}
        onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
        onReorderItems={handleReorderItems}
      />

      {isQuizModalOpen && (
        <Suspense fallback={null}>
          <FragranceFinderModal
            isOpen={isQuizModalOpen}
            lang={lang}
            theme={theme}
            customAssets={effectiveCustomAssets}
            onClose={() => setIsQuizModalOpen(false)}
            onOpenProduct={openProduct}
            onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
            onAddPack4={(skus, size) => addCustomPackToCart(size, skus)}
          />
        </Suspense>
      )}

      {isSearchOpen && (
        <Suspense fallback={null}>
          <InstantSearchOverlay
            isOpen={isSearchOpen}
            lang={lang}
            theme={theme}
            customAssets={effectiveCustomAssets}
            onClose={() => setIsSearchOpen(false)}
            onOpenProduct={openProduct}
            onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
            onExploreMoment={(momentId) => {
              setIsSearchOpen(false);
              setExternalMomentRequest((prev) => ({
                id: momentId,
                seq: (prev?.seq || 0) + 1,
              }));
              window.setTimeout(() => scrollToSection('dayNightMomentsSection'), 120);
            }}
          />
        </Suspense>
      )}

      {isCompareOpen && (
        <Suspense fallback={null}>
          <PerfumeCompareModal
            isOpen={isCompareOpen}
            lang={lang}
            theme={theme}
            customAssets={effectiveCustomAssets}
            compareSkus={compareSkus}
            onClose={() => setIsCompareOpen(false)}
            onAddSku={toggleCompareSku}
            onRemoveSku={removeCompareSku}
            onOpenProduct={openProduct}
            onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
          />
        </Suspense>
      )}

      {compareSkus.length > 0 && (
        <Suspense fallback={null}>
          <CompareFloatingBar
            lang={lang}
            compareSkus={compareSkus}
            hidden={anyOverlayOpen || Boolean(activePerfume && pdpStickyBarVisible)}
            onOpenModal={() => setIsCompareOpen(true)}
            onRemoveSku={removeCompareSku}
            onClearAll={() => setCompareSkus([])}
          />
        </Suspense>
      )}

      <FreeShippingMiniBar
        lang={lang}
        subtotal={cartSubtotal}
        hasPack={cartHasPack}
        hidden={hideFreeShipMiniBar}
        onOpenCart={() => setIsCartOpen(true)}
        onVisibilityChange={setFreeShipBarVisible}
      />

      <MobileBottomAppBar
        lang={lang}
        cartCount={totalCartItems}
        wishlistCount={wishlistSkus.length}
        hidden={hideMobileBottomNav}
        activeTab={activeMobileTab}
        onNavigateHome={() => {
          setActiveMobileSection('home');
          navigateHome();
        }}
        onOpenPacks={() => {
          setActiveMobileSection('packs');
          scrollToSection('packsSection');
        }}
        onOpenSearch={() => {
          playDrawerWhoosh();
          setIsSearchOpen(true);
        }}
        onOpenWishlist={() => {
          playSoftTap();
          setIsWishlistOpen(true);
        }}
        onOpenCart={() => {
          playDrawerWhoosh();
          setIsCartOpen(true);
        }}
      />

      <WelcomeVipOfferModal
        lang={lang}
        suppressed={anyOverlayOpen || Boolean(activePerfume) || cart.length > 0}
        onSubscribeEmail={handleSubscribeEmail}
      />

      <PackBoxRitualOverlay
        request={packRitualRequest}
        lang={lang}
        theme={theme}
        onCancel={() => setPackRitualRequest(null)}
        onComplete={handlePackRitualComplete}
      />

      <GoldenClickRippleLayer />
      <LuxuryCelebrationBurst triggerKey={celebrationKey} />
      <GoldenMistBurst burstKey={mistBurstKey} />
      <FlyToBagLayer />
      <TransferDownloadBanner />
      <OfflineIndicator lang={lang} />
      <CookieConsentBanner
        lang={lang}
        suppressed={
          anyOverlayOpen ||
          isCompareBarVisible ||
          Boolean(activePerfume && pdpStickyBarVisible)
        }
        onOpenPolicy={openPolicyPage}
        onVisibilityChange={setCookieBannerVisible}
      />

      <SavedCartReminderBar
        lang={lang}
        visible={isSavedCartReminderVisible}
        itemCount={totalCartItems}
        subtotal={cartSubtotal}
        onOpenCart={() => {
          setShowCartReminder(false);
          try {
            window.sessionStorage.setItem('mh_cart_reminder_dismissed', '1');
          } catch {
            // ignore
          }
          playDrawerWhoosh();
          setIsCartOpen(true);
        }}
        onDismiss={() => {
          setShowCartReminder(false);
          try {
            window.sessionStorage.setItem('mh_cart_reminder_dismissed', '1');
          } catch {
            // ignore
          }
        }}
      />

      {isInsightsOpen && (
        <Suspense fallback={null}>
          <SearchInsightsModal
            lang={lang}
            isOpen={isInsightsOpen}
            onClose={() => setIsInsightsOpen(false)}
          />
        </Suspense>
      )}

      <SizeUnavailableModal lang={lang} />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-[60] w-max max-w-[92vw] px-4 py-2.5 rounded-2xl border border-[#D4AF37] bg-[#0B0A08]/95 backdrop-blur-md text-[#F5EFE6] text-xs sm:text-sm font-bold shadow-2xl toast-animate text-center whitespace-normal leading-snug"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
