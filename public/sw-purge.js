// Purge outdated runtime image and stale storefront caches on SW activation
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((cacheName) => {
            const isActiveFontCache =
              cacheName === 'google-fonts-cache' || cacheName === 'gstatic-fonts-cache';
            const isCurrentWorkboxPrecache = cacheName.startsWith('workbox-precache-v2-');
            if (!isActiveFontCache && !isCurrentWorkboxPrecache) {
              return caches.delete(cacheName);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});
