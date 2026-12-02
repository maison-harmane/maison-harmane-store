import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __MH_DEFERRED_INSTALL_PROMPT__?: BeforeInstallPromptEvent | null;
    __MH_APP_INSTALLED__?: boolean;
  }
}

export type PWAInstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

interface EnvironmentInfo {
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isDesktop: boolean;
  isMac: boolean;
  isSafari: boolean;
  isInIframe: boolean;
  isInAppBrowser: boolean;
  inAppBrowserName: string;
  isDevPreviewHost: boolean;
}

function detectEnvironment(): EnvironmentInfo {
  if (typeof window === 'undefined') {
    return {
      isInstalled: false,
      isIOS: false,
      isAndroid: false,
      isDesktop: true,
      isMac: false,
      isSafari: false,
      isInIframe: false,
      isInAppBrowser: false,
      inAppBrowserName: '',
      isDevPreviewHost: false,
    };
  }

  const ua = window.navigator.userAgent || '';
  const uaLower = ua.toLowerCase();

  let isStandalone = Boolean(window.__MH_APP_INSTALLED__);
  try {
    if (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: window-controls-overlay)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    ) {
      isStandalone = true;
    }
  } catch {
    // Ignore matchMedia errors
  }

  const isIOS =
    /iphone|ipad|ipod/.test(uaLower) ||
    (window.navigator.platform === 'MacIntel' && (window.navigator.maxTouchPoints || 0) > 1);
  const isAndroid = /android/.test(uaLower);
  const isDesktop = !isIOS && !isAndroid;
  const isMac = /macintosh|mac os x/.test(uaLower) && !isIOS;
  const isSafari =
    /safari/.test(uaLower) && !/chrome|crios|fxios|edg|opr|opera|brave/.test(uaLower);

  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }

  let inAppBrowserName = '';
  if (/whatsapp/i.test(ua)) inAppBrowserName = 'WhatsApp';
  else if (/instagram/i.test(ua)) inAppBrowserName = 'Instagram';
  else if (/fban|fbav|fb_iab|messenger/i.test(ua)) inAppBrowserName = 'Facebook / Messenger';
  else if (/tiktok|bytedance|musical_ly/i.test(ua)) inAppBrowserName = 'TikTok';
  else if (/snapchat/i.test(ua)) inAppBrowserName = 'Snapchat';
  else if (/telegram/i.test(ua)) inAppBrowserName = 'Telegram';
  else if (/\bline\//i.test(ua)) inAppBrowserName = 'Line';
  else if (/(; wv\)|webview)/i.test(ua) && isAndroid) inAppBrowserName = 'In-App Browser';

  const isDevPreviewHost = window.location.hostname.startsWith('ais-dev-');

  return {
    isInstalled: isStandalone,
    isIOS,
    isAndroid,
    isDesktop,
    isMac,
    isSafari,
    isInIframe,
    isInAppBrowser: Boolean(inAppBrowserName),
    inAppBrowserName,
    isDevPreviewHost,
  };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__MH_DEFERRED_INSTALL_PROMPT__ ?? null : null
  );
  const [env, setEnv] = useState<EnvironmentInfo>(() => detectEnvironment());

  useEffect(() => {
    setEnv(detectEnvironment());
    if (window.__MH_DEFERRED_INSTALL_PROMPT__) {
      setDeferredPrompt(window.__MH_DEFERRED_INSTALL_PROMPT__);
    }

    const syncFromWindow = () => {
      setDeferredPrompt(window.__MH_DEFERRED_INSTALL_PROMPT__ ?? null);
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__MH_DEFERRED_INSTALL_PROMPT__ = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      window.__MH_DEFERRED_INSTALL_PROMPT__ = null;
      window.__MH_APP_INSTALLED__ = true;
      setDeferredPrompt(null);
      setEnv((prev) => ({ ...prev, isInstalled: true }));
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('mh-pwa-prompt-ready', syncFromWindow);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('mh-pwa-installed', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('mh-pwa-prompt-ready', syncFromWindow);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('mh-pwa-installed', handleAppInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<PWAInstallOutcome> => {
    const activePrompt = deferredPrompt || window.__MH_DEFERRED_INSTALL_PROMPT__ || null;
    if (!activePrompt) return 'unavailable';
    try {
      await activePrompt.prompt();
      const { outcome } = await activePrompt.userChoice;
      if (outcome === 'accepted') {
        window.__MH_DEFERRED_INSTALL_PROMPT__ = null;
        window.__MH_APP_INSTALLED__ = true;
        setDeferredPrompt(null);
        setEnv((prev) => ({ ...prev, isInstalled: true }));
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    ...env,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
