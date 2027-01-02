import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Register PWA Service Worker safely (checks aggressively for new deployments on phones)
try {
  if (typeof window !== 'undefined' && 'caches' in window) {
    // Purge legacy runtime image caches left behind by previous service worker builds
    window.caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) =>
                name === 'maison-harmane-studio-media' ||
                name.startsWith('maison-harmane-')
            )
            .map((name) => window.caches.delete(name))
        )
      )
      .catch(() => {});
  }

  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        // Check right away for any newly published build
        registration.update().catch(() => {});
        // Re-check whenever user returns to the phone tab / installed app
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {});
          }
        });
      },
      onRegisterError() {
        // Ignore SW registration errors in private browsing or restricted iframes
      },
    });
  }
} catch {
  // Ignore SW registration errors
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
