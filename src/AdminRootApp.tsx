import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { AdminStudioApp } from './components/admin/AdminStudioApp';
import {
  ASSET_SLOT_META,
  STORE_CONFIG,
  syncDynamicPerfumesIntoCatalog,
} from './data/products';
import { translate } from './data/translations';
import {
  DEFAULT_BRAND_LIVE_CONFIG,
  consumeRedirectSignInResult,
  saveBrandLiveConfigInFirestore,
  subscribeAuthState,
  subscribeToBrandLiveConfig,
  subscribeToDynamicPerfumes,
  subscribeToStoreSettings,
} from './firebase';
import type {
  AssetSlotKey,
  BrandLiveConfig,
  CustomAssetsMap,
  Language,
  MarketingPixelsConfig,
  Theme,
} from './types/store';
import {
  DEFAULT_MARKETING_PIXELS,
  initAdPixels,
  sendTestPixelEvent,
} from './utils/adPixels';
import {
  MHAssetDB,
  compressUploadedImage,
  safeGetStorage,
  safeSetStorage,
} from './utils/assetDb';
import { convertImageFileToWebp, uploadWebpToServer } from './utils/webpSeo';

const STOREFRONT_PUBLIC_URL =
  ((import.meta.env.VITE_STOREFRONT_URL as string | undefined) || '').trim() ||
  STORE_CONFIG.website;

interface AdminRootAppProps {
  isStandaloneBuild: boolean;
  onExitToStorefront?: () => void;
}

export function AdminRootApp({
  isStandaloneBuild,
  onExitToStorefront,
}: AdminRootAppProps) {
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
  const [, setCatalogVersion] = useState<number>(0);

  const [shippingFee, setShippingFee] = useState<number>(() => {
    const parsed = Number(safeGetStorage('mh_shipping_fee', '35'));
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 35;
  });

  const [marketingPixels, setMarketingPixels] = useState<MarketingPixelsConfig>(
    DEFAULT_MARKETING_PIXELS
  );

  // Live Brand Identity & Cloud Visual Assets (shared in real time via Firestore settings/brand)
  const [brandConfig, setBrandConfig] = useState<BrandLiveConfig>(
    DEFAULT_BRAND_LIVE_CONFIG
  );
  const [uploadingAssetSlot, setUploadingAssetSlot] = useState<AssetSlotKey | null>(
    null
  );

  // Firebase Auth state (shared with Maison Harmane / ميزون حرمن Firestore project)
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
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

  // Admin Studio document title, manifest swap (when opened via /admin), and noindex meta
  useEffect(() => {
    document.title =
      lang === 'ar'
        ? 'Admin Maison Harmane Studio | لوحة الإدارة المستقلة'
        : 'Admin Maison Harmane Studio | Operations';

    if (!isStandaloneBuild) {
      const manifestLink = document.querySelector(
        'link[rel="manifest"]'
      ) as HTMLLinkElement | null;
      if (manifestLink) {
        manifestLink.setAttribute('href', '/admin-manifest.webmanifest');
      }
    }

    let robotsMeta = document.querySelector(
      'meta[name="robots"]'
    ) as HTMLMetaElement | null;
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = 'noindex, nofollow';
  }, [lang, isStandaloneBuild]);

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

  // Real-time live sync with shared Maison Harmane Firestore (store settings & brand config)
  useEffect(() => {
    const unsubStore = subscribeToStoreSettings((settings) => {
      if (settings.shippingFee !== null) {
        setShippingFee(settings.shippingFee);
        safeSetStorage('mh_shipping_fee', String(settings.shippingFee));
      }
      setMarketingPixels(settings.marketingPixels);
      initAdPixels(settings.marketingPixels);
    });
    const unsubBrand = subscribeToBrandLiveConfig((cfg) => {
      setBrandConfig(cfg);
      setBlendLogos(cfg.blendLogos);
    });
    return () => {
      unsubStore();
      unsubBrand();
    };
  }, []);

  // Live sync dynamic perfumes into shared catalog memory (used by Manual Orders, Calculator & Studio)
  useEffect(() => {
    const unsubPerfumes = subscribeToDynamicPerfumes(
      (records) => {
        syncDynamicPerfumesIntoCatalog(records);
        setCatalogVersion((v) => v + 1);
      },
      () => {
        // Fallback silently to built-in catalog if offline
      }
    );
    return () => {
      unsubPerfumes();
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

  // Effective Visual Assets = Local cache + Cloud live overrides from Firestore settings/brand
  const effectiveCustomAssets: CustomAssetsMap = {
    ...customAssets,
    ...brandConfig.assets,
  };

  const handleSaveBrandIdentity = async (
    patch: Partial<BrandLiveConfig>
  ): Promise<boolean> => {
    try {
      const saved = await saveBrandLiveConfigInFirestore(patch, brandConfig);
      setBrandConfig(saved);
      showToast(
        lang === 'ar'
          ? 'تم حفظ ونشر التعديلات على متجر ميزون حرمن مباشرةً ✦'
          : 'Published live to the storefront ✦'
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
            if (
              /^https:\/\/.+/.test(v) ||
              /^\/uploads\/perfumes\/[a-z0-9-]+\.webp$/.test(v)
            ) {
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
        isStandaloneBuild={isStandaloneBuild}
        storefrontUrl={isStandaloneBuild ? STOREFRONT_PUBLIC_URL : '/'}
        onOpenStorefront={isStandaloneBuild ? undefined : onExitToStorefront}
        onSetLanguage={setLang}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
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

      <OfflineIndicator lang={lang} />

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
