import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArchCollectionsShowcase,
  TrustAtelierStrip,
} from './components/ArchShowcaseSections';
import { CartAndCheckout } from './components/CartAndCheckout';
import { CatalogSection } from './components/CatalogSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InstantSearchOverlay } from './components/InstantSearchOverlay';
import {
  CustomerTestimonialsSection,
  InteractiveSections,
  ScentFinderCalloutBanner,
} from './components/InteractiveSections';
import {
  AtelierCraftsmanshipSection,
  EditorialLookbookSection,
  MoroccanHairlineDivider,
  ScentMoodBoardSection,
  TypographicLuxuryMarquee,
} from './components/AtelierLuxuryShowcase';
import {
  InteractiveLayeringLabSection,
  RoyalGiftConciergeAndAdvisorSection,
} from './components/WorldClassAtelierModules';
import { CinematicSpritzShowcase } from './components/CinematicSpritzShowcase';
import { IngredientsAndExtraitShowcase } from './components/LuxuryExperienceSections';
import {
  AmbientGoldCursor,
  FlyToBagLayer,
  GoldenClickRippleLayer,
  GoldenMistBurst,
  LuxuryCelebrationBurst,
  MonogramIntroSplash,
  ScrollProgressBar,
  ThemeCurtainPulse,
  triggerFlyToBag,
} from './components/LuxuryMotion';
import {
  FreeShippingMiniBar,
  MobileBottomAppBar,
  WelcomeVipOfferModal,
} from './components/MobileAppBarAndPopups';
import { ModalsAndFooter } from './components/ModalsAndFooter';
import {
  DiscoverySampleBoxSection,
  RecentlyViewedRail,
} from './components/GlobalLuxuryModules';
import { HonestyAndDeliverySection } from './components/HonestyAndDeliverySection';
import { OrderThankYouPage } from './components/OrderThankYouPage';
import { PacksSection } from './components/PacksSection';
import {
  CompareFloatingBar,
  PerfumeCompareModal,
} from './components/PerfumeCompareModal';
import { ProductDetailView } from './components/ProductDetailView';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { QuickViewAndWishlistModals } from './components/QuickViewAndWishlistModals';
import { SeoEditorialGuidesSection } from './components/SeoEditorialGuidesSection';
import { WhatsAppAtelierClub } from './components/WhatsAppAtelierClub';
import { AdminStudioApp } from './components/admin/AdminStudioApp';
import {
  ASSET_SLOT_META,
  PERFUMES,
  STORE_CONFIG,
  getCityShippingFee,
  getDisplaySku,
  getPerfumeBySku,
  getPerfumeBySlugOrSku,
  getPerfumePath,
  getPerfumeSizePrice,
  syncDynamicPerfumesIntoCatalog,
  type OccasionCuration,
} from './data/products';
import { BUILTIN_SEO_ARTICLES } from './data/seoArticles';
import {
  SEO_COLLECTION_LANDINGS,
  findSeoCollectionBySlug,
} from './data/seoCollections';
import { translate } from './data/translations';
import {
  DEFAULT_BRAND_LIVE_CONFIG,
  consumeRedirectSignInResult,
  createOrderInFirestore,
  saveBrandLiveConfigInFirestore,
  submitCustomerReviewInFirestore,
  subscribeAuthState,
  subscribeEmailInFirestore,
  subscribeToApprovedReviews,
  subscribeToBrandLiveConfig,
  subscribeToDynamicPerfumes,
  subscribeToPublishedArticles,
  subscribeToStoreSettings,
} from './firebase';
import type {
  AssetSlotKey,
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
  Perfume,
  PolicyKey,
  ScentFamilyId,
  SeoArticleRecord,
  Theme,
} from './types/store';
import {
  DEFAULT_MARKETING_PIXELS,
  initAdPixels,
  sendTestPixelEvent,
  trackAddToCart,
  trackInitiateCheckout,
  trackPurchase,
  trackViewContent,
} from './utils/adPixels';
import { convertImageFileToWebp, uploadWebpToServer } from './utils/webpSeo';
import {
  MHAssetDB,
  compressUploadedImage,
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
import { syncDynamicSeo } from './utils/seo';

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === '/admin' ||
    path.startsWith('/admin/') ||
    hash === '#admin' ||
    hash.startsWith('#admin/')
  );
}

function readInitialRouteSku(): string | null {
  if (typeof window === 'undefined') return null;
  if (isAdminLocation()) return null;
  const pathMatch = window.location.pathname.match(/^\/perfume\/([^/]+)\/?$/i);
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
  if (isAdminLocation()) return null;
  const match = window.location.pathname.match(/^\/journal\/([^/]+)\/?$/i);
  return match ? decodeURIComponent(match[1]).toLowerCase() : null;
}

function readInitialCollectionSlug(): string | null {
  if (typeof window === 'undefined') return null;
  if (isAdminLocation()) return null;
  const match = window.location.pathname.match(/^\/collection\/([^/]+)\/?$/i);
  if (!match) return null;
  const slug = decodeURIComponent(match[1]).toLowerCase();
  return findSeoCollectionBySlug(slug)?.slug ?? null;
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = safeGetStorage('mh_lang', 'ar');
    return saved === 'fr' || saved === 'en' ? saved : 'ar';
  });

  const [theme, setTheme] = useState<Theme>(() => {
    const saved = safeGetStorage('mh_theme', 'dark');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });

  const [blendLogos, setBlendLogos] = useState<boolean>(
    () => safeGetStorage('mh_blend_logos', 'false') === 'true'
  );
  const [customAssets, setCustomAssets] = useState<CustomAssetsMap>({});
  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadJSON<CartItem[]>('mh_cart', [])
  );
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminLocation);
  const [, setCatalogVersion] = useState<number>(0);
  const [approvedReviews, setApprovedReviews] = useState<CustomerReviewRecord[]>([]);
  const [pdpStickyBarVisible, setPdpStickyBarVisible] = useState<boolean>(false);
  const [shippingFee, setShippingFee] = useState<number>(() => {
    const parsed = Number(safeGetStorage('mh_shipping_fee', '35'));
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 35;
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
  const [uploadingAssetSlot, setUploadingAssetSlot] = useState<AssetSlotKey | null>(
    null
  );

  // Firebase Auth state
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);

  // Navigation & Filters
  const [activeProductSku, setActiveProductSku] = useState<string | null>(
    readInitialRouteSku
  );
  const [activeArticleSlug, setActiveArticleSlug] = useState<string | null>(
    readInitialArticleSlug
  );
  const [activeCollectionSlug, setActiveCollectionSlug] = useState<string | null>(
    readInitialCollectionSlug
  );
  const [publishedArticles, setPublishedArticles] = useState<SeoArticleRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId>(() => {
    const initialCol = readInitialCollectionSlug();
    return initialCol ? findSeoCollectionBySlug(initialCol)?.filterCategory ?? 'all' : 'all';
  });
  const [activeFamily, setActiveFamily] = useState<ScentFamilyId>('all');
  const [activeOccasionId, setActiveOccasionId] = useState<
    OccasionCuration['id'] | null
  >(null);
  const [isCatalogExpanded, setIsCatalogExpanded] = useState<boolean>(() =>
    Boolean(readInitialCollectionSlug())
  );

  // Overlays & Modals
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [quickViewPerfume, setQuickViewPerfume] = useState<Perfume | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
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

  // Dynamic SEO, Standalone Admin Manifest Swap, and noindex for /admin
  useEffect(() => {
    const manifestLink = document.querySelector(
      'link[rel="manifest"]'
    ) as HTMLLinkElement | null;
    let robotsMeta = document.querySelector(
      'meta[name="robots"]'
    ) as HTMLMetaElement | null;

    if (isAdminRoute) {
      document.title =
        lang === 'ar'
          ? 'Maison Harmane Studio | لوحة الإدارة المستقلة'
          : 'Maison Harmane Studio | Operations';
      if (manifestLink) {
        manifestLink.setAttribute('href', '/admin-manifest.webmanifest');
      }
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.name = 'robots';
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.content = 'noindex, nofollow';
      return;
    }

    if (manifestLink && manifestLink.getAttribute('href') === '/admin-manifest.webmanifest') {
      manifestLink.setAttribute('href', '/manifest.webmanifest');
    }
    if (robotsMeta) {
      robotsMeta.content = 'index, follow';
    }

    const currentPerfume = activeProductSku
      ? (getPerfumeBySku(activeProductSku) ?? null)
      : null;
    const currentArticle = activeArticleSlug
      ? (publishedArticles.find((a) => a.slug === activeArticleSlug) ??
          BUILTIN_SEO_ARTICLES.find((a) => a.slug === activeArticleSlug) ??
          null)
      : null;
    const currentCollection = activeCollectionSlug
      ? (findSeoCollectionBySlug(activeCollectionSlug) ?? null)
      : null;
    syncDynamicSeo({
      perfume: currentPerfume,
      article: currentArticle,
      collection: currentCollection,
      lang,
      approvedReviews,
    });
  }, [
    isAdminRoute,
    activeProductSku,
    activeArticleSlug,
    activeCollectionSlug,
    publishedArticles,
    lang,
    approvedReviews,
  ]);

  // Track ViewContent ad pixel event when a perfume detail page is opened
  useEffect(() => {
    if (!activeProductSku) return;
    const currentPerfume = getPerfumeBySku(activeProductSku);
    if (currentPerfume) {
      trackViewContent(currentPerfume, getPerfumeSizePrice(currentPerfume, '30ml'));
    }
  }, [activeProductSku]);

  // Subscribe to Firebase Auth state (+ consume mobile redirect result & boot failsafe)
  useEffect(() => {
    let active = true;
    void consumeRedirectSignInResult().then((redirectUser) => {
      if (active && redirectUser) {
        setAuthUser(redirectUser);
        setAuthReady(true);
      }
    });
    const failsafe = window.setTimeout(() => {
      if (active) setAuthReady(true);
    }, 5000);
    const unsubscribe = subscribeAuthState((user) => {
      if (!active) return;
      window.clearTimeout(failsafe);
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => {
      active = false;
      window.clearTimeout(failsafe);
      unsubscribe();
    };
  }, []);

  // Real-time live sync: store settings (shippingFee + ad pixels), approved reviews, and brand identity/images
  useEffect(() => {
    const unsubStore = subscribeToStoreSettings((settings) => {
      if (settings.shippingFee !== null) {
        setShippingFee(settings.shippingFee);
        safeSetStorage('mh_shipping_fee', String(settings.shippingFee));
      }
      setMarketingPixels(settings.marketingPixels);
      initAdPixels(settings.marketingPixels);
    });
    const unsubReviews = subscribeToApprovedReviews((list) => {
      setApprovedReviews(list);
    });
    const unsubBrand = subscribeToBrandLiveConfig((cfg) => {
      setBrandConfig(cfg);
      setBlendLogos(cfg.blendLogos);
    });
    return () => {
      unsubStore();
      unsubReviews();
      unsubBrand();
    };
  }, []);

  // Re-initialize ad pixels whenever admin updates pixel configuration
  useEffect(() => {
    initAdPixels(marketingPixels);
  }, [marketingPixels]);

  // Live sync dynamic perfumes & SEO articles published from Maison Harmane Studio
  useEffect(() => {
    const unsubPerfumes = subscribeToDynamicPerfumes(
      (records) => {
        syncDynamicPerfumesIntoCatalog(records);
        setCatalogVersion((v) => v + 1);
      },
      () => {
        // Fallback silently to built-in 33 perfumes if offline
      }
    );
    const unsubArticles = subscribeToPublishedArticles(
      (list) => setPublishedArticles(list),
      () => {
        // Fallback silently to built-in SEO articles if offline
      }
    );
    return () => {
      unsubPerfumes();
      unsubArticles();
    };
  }, []);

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

  // Sync HTML data-theme & Tailwind v4 .dark class
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    safeSetStorage('mh_theme', theme);
  }, [theme]);

  // Persist cart & wishlist locally
  useEffect(() => {
    try {
      localStorage.setItem('mh_cart', JSON.stringify(cart));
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

  // Listen to browser History API popstate & legacy hashchange for all 33 perfume routes
  useEffect(() => {
    // Normalize legacy #product/<sku> URLs to clean /perfume/<slug> URLs on mount
    if (window.location.hash.startsWith('#product/')) {
      const legacySku = readInitialRouteSku();
      const legacyPerfume = legacySku ? getPerfumeBySku(legacySku) : undefined;
      if (legacyPerfume) {
        try {
          window.history.replaceState(null, '', getPerfumePath(legacyPerfume));
        } catch {
          // Ignore History API errors in restricted contexts
        }
      }
    }

    const syncRouteFromLocation = () => {
      const adminNow = isAdminLocation();
      setIsAdminRoute(adminNow);
      setActiveProductSku(adminNow ? null : readInitialRouteSku());
      setActiveArticleSlug(adminNow ? null : readInitialArticleSlug());
      const colSlug = adminNow ? null : readInitialCollectionSlug();
      setActiveCollectionSlug(colSlug);
      if (colSlug) {
        const col = findSeoCollectionBySlug(colSlug);
        if (col) {
          setActiveCategory(col.filterCategory);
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

  // Ensure entering any product detail view always starts cleanly at the top
  useEffect(() => {
    if (activeProductSku) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeProductSku]);

  // Escape closes modals/drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeArticleSlug) {
        setActiveArticleSlug(null);
        if (window.location.pathname.startsWith('/journal/')) {
          try {
            window.history.pushState(null, '', '/');
          } catch {
            // ignore
          }
        }
      } else if (activePolicy) setActivePolicy(null);
      else if (confirmedOrder) setConfirmedOrder(null);
      else if (isCheckoutOpen) setIsCheckoutOpen(false);
      else if (isCompareOpen) setIsCompareOpen(false);
      else if (isSearchOpen) setIsSearchOpen(false);
      else if (quickViewPerfume) setQuickViewPerfume(null);
      else if (isWishlistOpen) setIsWishlistOpen(false);
      else if (isCartOpen) setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeArticleSlug,
    activePolicy,
    confirmedOrder,
    isCheckoutOpen,
    isCompareOpen,
    isSearchOpen,
    quickViewPerfume,
    isWishlistOpen,
    isCartOpen,
  ]);

  const scrollToSection = useCallback((sectionId: string) => {
    setConfirmedOrder(null);
    setActiveProductSku(null);
    if (sectionId === 'catalogSection') {
      setIsCatalogExpanded(true);
    }
    if (
      window.location.pathname.startsWith('/perfume/') ||
      window.location.hash.startsWith('#product/')
    ) {
      try {
        window.history.pushState(null, '', '/');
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
  }, []);

  const navigateHome = useCallback(() => {
    setConfirmedOrder(null);
    setActiveProductSku(null);
    setActiveCollectionSlug(null);
    if (window.location.pathname !== '/' || window.location.hash) {
      try {
        window.history.pushState(null, '', '/');
      } catch {
        // Ignore History API errors
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openCollection = useCallback((slug: string) => {
    const col = findSeoCollectionBySlug(slug);
    if (!col) return;
    setConfirmedOrder(null);
    setActiveProductSku(null);
    setActiveArticleSlug(null);
    setActiveCollectionSlug(col.slug);
    setActiveCategory(col.filterCategory);
    setActiveFamily('all');
    setActiveOccasionId(null);
    setSearchQuery('');
    setIsCatalogExpanded(true);
    const cleanPath = `/collection/${col.slug}`;
    if (window.location.pathname !== cleanPath) {
      try {
        window.history.pushState({ collectionSlug: col.slug }, '', cleanPath);
      } catch {
        // ignore
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openProduct = useCallback((sku: string) => {
    const targetPerfume = getPerfumeBySku(sku);
    setConfirmedOrder(null);
    setActiveArticleSlug(null);
    setActiveProductSku(sku);
    if (targetPerfume) {
      const cleanPath = getPerfumePath(targetPerfume);
      if (window.location.pathname !== cleanPath || window.location.hash) {
        try {
          window.history.pushState({ sku }, '', cleanPath);
        } catch {
          window.location.hash = `#product/${sku}`;
        }
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openArticle = useCallback((slug: string | null) => {
    setActiveArticleSlug(slug);
    if (slug) {
      const cleanPath = `/journal/${slug}`;
      if (window.location.pathname !== cleanPath) {
        try {
          window.history.pushState({ articleSlug: slug }, '', cleanPath);
        } catch {
          // ignore
        }
      }
    } else if (window.location.pathname.startsWith('/journal/')) {
      try {
        window.history.pushState(null, '', '/');
      } catch {
        // ignore
      }
    }
  }, []);

  const addSinglePerfumeToCart = useCallback(
    (
      perfume: Perfume,
      size: BottleSize = '50ml',
      bottleColor: BottleColor = perfume.defaultBottle,
      qty = 1
    ) => {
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
        sku: perfume.sku,
        name: `${perfume.name} (${size})`,
        value: unitPrice * qty,
        qty,
      });
      showToast(translate(lang, 'toastAddedCart'));
    },
    [lang, showToast]
  );

  const addLayeringDuoToCart = useCallback(
    (base: Perfume, top: Perfume, size: BottleSize) => {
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
        sku: `${base.sku}_${top.sku}`,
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
    (size: BottleSize, skus: string[]) => {
      const pricing = STORE_CONFIG.pack4Prices[size];
      const summary = skus
        .map((sku) => getPerfumeBySku(sku)?.name || sku)
        .join(' · ');
      const packKey = `CUSTOM4_${size}_${skus.join('_')}`;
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
            bottleColor: 'black',
            unitPrice: pricing.price,
            qty: 1,
            packSkus: skus,
            packSummary: summary,
          },
        ];
      });
      trackAddToCart({
        sku: `MH-PACK4-${size.toUpperCase()}`,
        name: `Pack 4 × ${size}`,
        value: pricing.price,
        qty: 1,
      });
    },
    [lang]
  );

  const addCustomPackToCart = useCallback(
    (size: BottleSize, skus: string[]) => {
      pushCustomPackToCart(size, skus);
      playPerfumeSpritz();
      setMistBurstKey((k) => k + 1);
      triggerFlyToBag('black');
      showToast(translate(lang, 'toastPackAdded'));
      setIsCartOpen(true);
    },
    [lang, pushCustomPackToCart, showToast]
  );

  const handleUpgradeCartToPack = useCallback(
    (
      size: BottleSize,
      skus: string[],
      consumedCounts: Record<string, number>
    ) => {
      const pricing = STORE_CONFIG.pack4Prices[size];
      const summary = skus
        .map((sku) => getPerfumeBySku(sku)?.name || sku)
        .join(' · ');
      const packKey = `CUSTOM4_${size}_${skus.join('_')}`;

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
            bottleColor: 'black',
            unitPrice: pricing.price,
            qty: 1,
            packSkus: skus,
            packSummary: summary,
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
    (size: BottleSize, skus: string[]) => {
      pushCustomPackToCart(size, skus);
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
        sku: 'MH-DISCOVERY-10X5',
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

  const openThankYouPage = useCallback((order: OrderRecord) => {
    setActiveProductSku(null);
    if (
      window.location.pathname.startsWith('/perfume/') ||
      window.location.hash.startsWith('#product/')
    ) {
      try {
        window.history.replaceState(null, '', '/');
      } catch {
        // Ignore History API errors
      }
    }
    setConfirmedOrder(order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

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

  // Effective Visual Assets = Local cache + Cloud live overrides from Firestore settings/brand
  const effectiveCustomAssets: CustomAssetsMap = {
    ...customAssets,
    ...brandConfig.assets,
  };

  // Live Brand Identity & Visual Asset Studio Handlers (Synced Directly to Website via Firestore)
  const handleSaveBrandIdentity = async (
    patch: Partial<BrandLiveConfig>
  ): Promise<boolean> => {
    try {
      const saved = await saveBrandLiveConfigInFirestore(patch, brandConfig);
      setBrandConfig(saved);
      showToast(
        lang === 'ar'
          ? 'تم حفظ ونشر التعديلات على الموقع مباشرةً ✦'
          : 'Published live to the website ✦'
      );
      return true;
    } catch {
      showToast(
        lang === 'ar'
          ? 'تعذّر حفظ الهوية في السحابة، تأكد من تسجيل الدخول بحساب المالك.'
          : 'Failed to publish brand identity.'
      );
      return false;
    }
  };

  const handleToggleBlendLogos = async (enabled: boolean) => {
    setBlendLogos(enabled);
    safeSetStorage('mh_blend_logos', String(enabled));
    try {
      const saved = await saveBrandLiveConfigInFirestore(
        { blendLogos: enabled },
        brandConfig
      );
      setBrandConfig(saved);
      showToast(translate(lang, 'toastBlendUpdated'));
    } catch {
      showToast(translate(lang, 'toastBlendUpdated'));
    }
  };

  const handleUploadAsset = async (slotKey: AssetSlotKey, file: File) => {
    setUploadingAssetSlot(slotKey);
    try {
      const maxDim = slotKey.startsWith('hero') ? 1600 : 1000;
      const converted = await convertImageFileToWebp(file, maxDim, 0.86);
      const uploaded = await uploadWebpToServer({
        webpDataUrl: converted.webpDataUrl,
        seoSlug: `brand-${slotKey}`,
        scope: 'brand',
      });
      const nextCloudAssets: CustomAssetsMap = {
        ...brandConfig.assets,
        [slotKey]: uploaded.url,
      };
      const saved = await saveBrandLiveConfigInFirestore(
        { assets: nextCloudAssets },
        brandConfig
      );
      setBrandConfig(saved);
      setCustomAssets((prev) => ({ ...prev, [slotKey]: uploaded.url }));
      await MHAssetDB.set(slotKey, uploaded.url);
      showToast(
        lang === 'ar'
          ? 'تم رفع الصورة (WebP) ونشرها على الموقع مباشرةً ✦'
          : 'Uploaded (WebP) and published live to website ✦'
      );
    } catch {
      // Fallback to local preview if server upload fails
      try {
        const dataUrl = await compressUploadedImage(file, slotKey);
        if (!dataUrl) {
          showToast(translate(lang, 'toastUploadError'));
          return;
        }
        setCustomAssets((prev) => ({ ...prev, [slotKey]: dataUrl }));
        await MHAssetDB.set(slotKey, dataUrl);
        showToast(
          lang === 'ar'
            ? 'تم حفظ الصورة محلياً فقط (تعذّر الرفع السحابي — أعد المحاولة).'
            : 'Saved locally only (cloud upload failed).'
        );
      } catch {
        showToast(translate(lang, 'toastUploadError'));
      }
    } finally {
      setUploadingAssetSlot(null);
    }
  };

  const handleApplyAssetUrl = async (slotKey: AssetSlotKey, url: string) => {
    const trimmed = url.trim();
    const isValid =
      /^https:\/\/.+/i.test(trimmed) ||
      /^\/uploads\/perfumes\/[a-z0-9-]+\.webp$/i.test(trimmed);
    if (!isValid) {
      showToast(
        lang === 'ar'
          ? 'الرابط غير صالح — يجب أن يبدأ بـ https:// أو يكون صورة مرفوعة.'
          : translate(lang, 'toastUrlInvalid')
      );
      return;
    }
    setUploadingAssetSlot(slotKey);
    try {
      const nextCloudAssets: CustomAssetsMap = {
        ...brandConfig.assets,
        [slotKey]: trimmed,
      };
      const saved = await saveBrandLiveConfigInFirestore(
        { assets: nextCloudAssets },
        brandConfig
      );
      setBrandConfig(saved);
      setCustomAssets((prev) => ({ ...prev, [slotKey]: trimmed }));
      await MHAssetDB.set(slotKey, trimmed);
      showToast(
        lang === 'ar'
          ? 'تم نشر الرابط على الموقع مباشرةً لجميع الزبناء ✦'
          : translate(lang, 'toastUrlApplied')
      );
    } catch {
      showToast(translate(lang, 'toastUploadError'));
    } finally {
      setUploadingAssetSlot(null);
    }
  };

  const handleRemoveAsset = async (slotKey: AssetSlotKey) => {
    setUploadingAssetSlot(slotKey);
    try {
      const nextCloudAssets: CustomAssetsMap = { ...brandConfig.assets };
      delete nextCloudAssets[slotKey];
      const saved = await saveBrandLiveConfigInFirestore(
        { assets: nextCloudAssets },
        brandConfig
      );
      setBrandConfig(saved);
      setCustomAssets((prev) => {
        const next = { ...prev };
        delete next[slotKey];
        return next;
      });
      await MHAssetDB.remove(slotKey);
      showToast(
        lang === 'ar'
          ? 'تم إرجاع الصورة الافتراضية على الموقع ✦'
          : 'Restored default image live ✦'
      );
    } catch {
      showToast(translate(lang, 'toastUploadError'));
    } finally {
      setUploadingAssetSlot(null);
    }
  };

  const handleResetAssets = async () => {
    try {
      const saved = await saveBrandLiveConfigInFirestore(
        { assets: {} },
        brandConfig
      );
      setBrandConfig(saved);
      setCustomAssets({});
      await MHAssetDB.clearAll();
      showToast(translate(lang, 'toastAssetsReset'));
    } catch {
      showToast(translate(lang, 'toastUploadError'));
    }
  };

  const handleCopyAssetsCode = async () => {
    const merged: Record<string, string> = {};
    ASSET_SLOT_META.forEach((slot) => {
      const val = effectiveCustomAssets[slot.key];
      merged[slot.key] =
        val && (/^https?:\/\//i.test(val) || val.startsWith('/uploads/'))
          ? val
          : slot.defaultPathLabel;
    });
    const code = `const BRAND_ASSETS = ${JSON.stringify(merged, null, 2)};`;
    try {
      await navigator.clipboard.writeText(code);
      showToast(translate(lang, 'toastCodeCopied'));
    } catch {
      showToast(translate(lang, 'toastUploadError'));
    }
  };

  const handleExportAssetsBackup = () => {
    if (Object.keys(effectiveCustomAssets).length === 0) {
      showToast(translate(lang, 'toastNoAssetsToBackup'));
      return;
    }
    const blob = new Blob([JSON.stringify(effectiveCustomAssets)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'maison-harmane-images.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(translate(lang, 'toastBackupSaved'));
  };

  const handleImportAssetsBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || '{}')) as Record<
          string,
          unknown
        >;
        const nextAssets: CustomAssetsMap = { ...effectiveCustomAssets };
        const cloudAssets: CustomAssetsMap = { ...brandConfig.assets };
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string') {
            const slotKey = k as AssetSlotKey;
            if (/^https:\/\/.+/.test(v) || /^\/uploads\/perfumes\/[a-z0-9-]+\.webp$/.test(v)) {
              nextAssets[slotKey] = v;
              cloudAssets[slotKey] = v;
              await MHAssetDB.set(slotKey, v);
            } else if (v.startsWith('data:image/')) {
              nextAssets[slotKey] = v;
              await MHAssetDB.set(slotKey, v);
            }
          }
        }
        setCustomAssets(nextAssets);
        if (Object.keys(cloudAssets).length > 0) {
          const saved = await saveBrandLiveConfigInFirestore(
            { assets: cloudAssets },
            brandConfig
          );
          setBrandConfig(saved);
        }
        showToast(translate(lang, 'toastBackupRestored'));
      } catch {
        showToast(translate(lang, 'toastUploadError'));
      }
    };
    reader.readAsText(file);
  };

  const handleSubmitCustomerReview = async (data: {
    authorName: string;
    city: string;
    perfumeName: string;
    rating: number;
    comment: string;
  }): Promise<boolean> => {
    try {
      await submitCustomerReviewInFirestore(data);
      showToast(translate(lang, 'reviewSuccessToast'));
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

  // STANDALONE ADMIN STUDIO APPLICATION (/admin) — 100% Isolated from Public Storefront
  if (isAdminRoute) {
    return (
      <>
        <AdminStudioApp
          lang={lang}
          theme={theme}
          authReady={authReady}
          authUser={authUser}
          shippingFee={shippingFee}
          marketingPixels={marketingPixels}
          customAssets={effectiveCustomAssets}
          blendLogos={blendLogos}
          brandConfig={brandConfig}
          uploadingAssetSlot={uploadingAssetSlot}
          onSetLanguage={setLang}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenStorefront={() => {
            try {
              window.history.pushState(null, '', '/');
            } catch {
              window.location.hash = '';
            }
            setIsAdminRoute(false);
            setActiveProductSku(null);
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onShippingFeeUpdated={(fee) => {
            setShippingFee(fee);
            safeSetStorage('mh_shipping_fee', String(fee));
          }}
          onMarketingPixelsUpdated={(config) => {
            setMarketingPixels(config);
            initAdPixels(config);
          }}
          onSendTestPixel={() => sendTestPixelEvent()}
          onSaveBrandIdentity={handleSaveBrandIdentity}
          onToggleBlendLogos={handleToggleBlendLogos}
          onUploadAsset={handleUploadAsset}
          onApplyAssetUrl={handleApplyAssetUrl}
          onRemoveAsset={handleRemoveAsset}
          onResetAssets={handleResetAssets}
          onCopyAssetsCode={handleCopyAssetsCode}
          onExportAssetsBackup={handleExportAssetsBackup}
          onImportAssetsBackup={handleImportAssetsBackup}
          onShowToast={showToast}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[70] w-max max-w-[92vw] px-4 py-2.5 rounded-2xl border border-[#D4AF37] bg-[#0B0A08]/95 backdrop-blur-md text-[#F5EFE6] text-xs sm:text-sm font-bold shadow-2xl toast-animate text-center whitespace-normal leading-snug"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const cartHasPack = cart.some((item) => item.type === 'pack');
  const activePerfume = activeProductSku
    ? getPerfumeBySku(activeProductSku)
    : undefined;
  const activeCollection = activeCollectionSlug
    ? findSeoCollectionBySlug(activeCollectionSlug)
    : undefined;
  const anyOverlayOpen =
    isCartOpen ||
    isCheckoutOpen ||
    isWishlistOpen ||
    isCompareOpen ||
    isSearchOpen ||
    Boolean(activeArticleSlug) ||
    Boolean(quickViewPerfume) ||
    Boolean(activePolicy) ||
    Boolean(confirmedOrder);
  const hideMobileBottomNav =
    anyOverlayOpen || Boolean(activePerfume && pdpStickyBarVisible);

  return (
    <div className="min-h-screen flex flex-col bg-theme-page text-theme-primary overflow-x-clip">
      <ScrollProgressBar />
      <AmbientGoldCursor />
      <MonogramIntroSplash />
      <ThemeCurtainPulse pulseKey={themePulseKey} theme={theme} />

      <Header
        lang={lang}
        theme={theme}
        soundEnabled={soundEnabled}
        cartCount={totalCartItems}
        wishlistCount={wishlistSkus.length}
        customAssets={effectiveCustomAssets}
        blendLogos={blendLogos}
        brandConfig={brandConfig}
        onSetLanguage={setLang}
        onToggleTheme={() => {
          playSoftTap();
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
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
                    `/?track=${encodeURIComponent(confirmedOrder.id)}`
                  );
                } catch {
                  // Ignore History API errors
                }
              }
              scrollToSection('orderTrackingSection');
            }}
            onSubscribeEmail={handleSubscribeEmail}
          />
        ) : activePerfume ? (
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
                      {lang === 'ar' ? 'الصفحة الرئيسية' : 'Home'}
                    </button>
                  </div>
                  <div className="pt-3 flex flex-wrap items-center justify-center gap-2">
                    {SEO_COLLECTION_LANDINGS.map((col) => {
                      const active = col.slug === activeCollection.slug;
                      return (
                        <a
                          key={col.slug}
                          href={`/collection/${col.slug}`}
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
                          {col.eyebrow[lang]}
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
                onScrollToCatalog={() => scrollToSection('collectionsSection')}
              />
            )}

            <TypographicLuxuryMarquee />

            <TrustAtelierStrip lang={lang} />

            <RecentlyViewedRail
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              skus={recentlyViewedSkus}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p) => addSinglePerfumeToCart(p, '50ml')}
            />

            <ArchCollectionsShowcase
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              wishlistSkus={wishlistSkus}
              compareSkus={compareSkus}
              onToggleWishlist={toggleWishlist}
              onToggleCompare={toggleCompareSku}
              onQuickView={setQuickViewPerfume}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
              onExploreCategoryInCatalog={(category) => {
                setActiveCategory(category);
                setActiveFamily('all');
                setActiveOccasionId(null);
                setSearchQuery('');
                setIsCatalogExpanded(true);
                scrollToSection('catalogSection');
              }}
              onExploreOccasionInCatalog={(occasion) => {
                setActiveOccasionId(occasion.id);
                setActiveCategory('all');
                setActiveFamily('all');
                setSearchQuery('');
                setIsCatalogExpanded(true);
                scrollToSection('catalogSection');
              }}
            />

            <CinematicSpritzShowcase
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
            />

            <ScentMoodBoardSection
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
            />

            <ScentFinderCalloutBanner
              lang={lang}
              onStartQuiz={() => scrollToSection('scentQuizSection')}
            />

            <PacksSection
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              onAddCustomPack={addCustomPackToCart}
              onOrderCustomPackNow={orderCustomPackNow}
              onNotifyIncomplete={() =>
                showToast(translate(lang, 'packIncompleteToast'))
              }
            />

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

            {/* Real WhatsApp Customer Reviews placed high right beside Packs & Discovery Box */}
            <CustomerTestimonialsSection
              lang={lang}
              approvedReviews={approvedReviews}
              onSubmitReview={handleSubmitCustomerReview}
            />

            <HonestyAndDeliverySection
              lang={lang}
              shippingFee={shippingFee}
              onScrollToPacks={() => scrollToSection('packsSection')}
              onScrollToDiscoveryBox={() => scrollToSection('discoveryBoxSection')}
            />

            <InteractiveLayeringLabSection
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              onOpenProduct={openProduct}
              onAddLayeringDuo={addLayeringDuoToCart}
            />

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

            <EditorialLookbookSection
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              onOpenProduct={openProduct}
            />

            <CatalogSection
              lang={lang}
              theme={theme}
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
            />

            <IngredientsAndExtraitShowcase
              lang={lang}
              onSelectIngredientFamily={(fam) => {
                setActiveFamily(fam);
                setActiveCategory('all');
                setActiveOccasionId(null);
                setSearchQuery('');
                setIsCatalogExpanded(true);
                scrollToSection('catalogSection');
              }}
              onScrollToPacks={() => scrollToSection('packsSection')}
            />

            <div id="brandStorySection" className="scroll-mt-24">
              <AtelierCraftsmanshipSection
                lang={lang}
                onScrollToCatalog={() => scrollToSection('catalogSection')}
              />
            </div>

            <MoroccanHairlineDivider />

            <WhatsAppAtelierClub
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
            />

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

            <InteractiveSections
              lang={lang}
              theme={theme}
              customAssets={effectiveCustomAssets}
              blendLogos={blendLogos}
              approvedReviews={approvedReviews}
              recentOrders={recentOrders}
              includeTestimonials={false}
              onSubmitReview={handleSubmitCustomerReview}
              onOpenProduct={openProduct}
              onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
              onReorderItems={handleReorderItems}
            />
          </>
        )}
      </main>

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
        onUpsellAdd30ml={(p) => addSinglePerfumeToCart(p, '30ml')}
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
        onSubmitCheckout={handleCartCheckoutSubmit}
        onOpenPolicy={setActivePolicy}
      />

      <ModalsAndFooter
        lang={lang}
        theme={theme}
        customAssets={effectiveCustomAssets}
        blendLogos={blendLogos}
        brandConfig={brandConfig}
        hideFloatingWa={Boolean(activePerfume && pdpStickyBarVisible)}
        liftFloatingWa={
          cart.length > 0 &&
          !cart.some((i) => i.type === 'pack') &&
          cartSubtotal < STORE_CONFIG.freeShippingThreshold
        }
        activePolicy={activePolicy}
        onClosePolicy={() => setActivePolicy(null)}
        onOpenPolicy={setActivePolicy}
        onOpenCollection={openCollection}
      />

      <InstantSearchOverlay
        isOpen={isSearchOpen}
        lang={lang}
        theme={theme}
        customAssets={effectiveCustomAssets}
        onClose={() => setIsSearchOpen(false)}
        onOpenProduct={openProduct}
        onQuickAddPerfume={(p, size) => addSinglePerfumeToCart(p, size)}
      />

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

      <CompareFloatingBar
        lang={lang}
        compareSkus={compareSkus}
        hidden={anyOverlayOpen || Boolean(activePerfume && pdpStickyBarVisible)}
        onOpenModal={() => setIsCompareOpen(true)}
        onRemoveSku={removeCompareSku}
        onClearAll={() => setCompareSkus([])}
      />

      <FreeShippingMiniBar
        lang={lang}
        subtotal={cartSubtotal}
        hasPack={cartHasPack}
        hidden={
          anyOverlayOpen ||
          compareSkus.length > 0 ||
          Boolean(activePerfume && pdpStickyBarVisible)
        }
        onOpenCart={() => setIsCartOpen(true)}
      />

      <MobileBottomAppBar
        lang={lang}
        cartCount={totalCartItems}
        wishlistCount={wishlistSkus.length}
        hidden={hideMobileBottomNav}
        onNavigateHome={navigateHome}
        onOpenPacks={() => scrollToSection('packsSection')}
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
        suppressed={anyOverlayOpen}
        onSubscribeEmail={handleSubscribeEmail}
      />

      <GoldenClickRippleLayer />
      <LuxuryCelebrationBurst triggerKey={celebrationKey} />
      <GoldenMistBurst burstKey={mistBurstKey} />
      <FlyToBagLayer />
      <OfflineIndicator lang={lang} />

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
