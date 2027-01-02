import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import {
  getStaticPrerenderRoutes,
  injectRouteMetaIntoHtml,
  resolveRouteSeoMeta,
} from './src/utils/routeSeoMeta.ts';
import { generateSitemapXml } from './src/utils/sitemapGenerator.ts';

export default defineConfig(() => {
  const buildVersion = process.env.BUILD_VERSION || Date.now().toString(36);

  return {
    define: {
      __BUILD_VERSION__: JSON.stringify(buildVersion),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'mh-version-unhashed-html-media',
        transformIndexHtml(html: string) {
          return html.replace(
            /(href|src)="(\/(?:apple-touch-icon\.png|favicon-48x48\.png|favicon-32x32\.png|pwa-192x192\.png|favicon\.ico|icon\.svg|og-cover\.jpg))(?:\?[^"]*)?"/g,
            `$1="$2?v=${buildVersion}"`
          );
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [],

        manifest: {
          id: '/',
          name: 'Maison Harmane | ميزون حرمن',
          short_name: 'Harmane',
          description:
            'عطور فاخرة بتركيز Extrait de Parfum — وُلد في المغرب وصُمّم للعالم. التوصيل لجميع مدن المغرب والدفع عند الاستلام.',
          theme_color: '#070604',
          background_color: '#070604',
          display: 'standalone',
          dir: 'rtl',
          lang: 'ar',
          start_url: '/',
          scope: '/',
          shortcuts: [
            {
              name: 'تتبع طلبي',
              short_name: 'تتبع الطلب',
              description: 'تتبع حالة شحنتك في دار حرمن',
              url: '/?action=track',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'باقة 4 عطور بـ 200 درهم',
              short_name: 'باقة 4 عطور',
              description: 'صمّم باقتك من 4 عطور مع توصيل مجاني',
              url: '/?action=packs',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'أخبرني بعطرك المفضّل',
              short_name: 'مطابقة العطر',
              description: 'اكتشف أقرب إبداع لدار حرمن إلى عطرك المفضّل',
              url: '/?action=match',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          importScripts: ['/sw-purge.js'],
          navigateFallback: null,
          globPatterns: ['**/*.{js,css,woff,woff2}'],
          globIgnores: [
            '**/*.html',
            '**/*.webp',
            '**/*.jpg',
            '**/*.jpeg',
            '**/*.png',
            '**/*.svg',
            '**/assets/aistudio/**',
            '**/assets/bottles/**',
            '**/assets/hero/**',
            '**/assets/packs/**',
            'uploads/**',
            'downloads/**',
            'ar/**',
            'fr/**',
            'journal/**',
            'perfume/**',
            'collection/**',
            'sw-purge.js',
          ],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ request }) => request.mode === 'navigate',
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /\/api\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: ({ sameOrigin, url }) =>
                sameOrigin &&
                /\.(?:webp|png|jpg|jpeg|svg|avif|ico)$/i.test(url.pathname) &&
                !/-[A-Za-z0-9_-]{8}\.(?:webp|png|jpg|jpeg|svg|avif|ico)$/i.test(url.pathname),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/, emits Cloudflare Pages SPA 200.html fallback,
      // and generates static SEO-enriched HTML shells for perfumes, collections, legal pages & 404.html
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          const distIndex = path.join(distDir, 'index.html');
          if (fs.existsSync(distIndex)) {
            const baseHtml = fs.readFileSync(distIndex, 'utf-8');
            fs.copyFileSync(distIndex, path.join(distDir, '200.html'));

            // Static pre-rendered HTML with route-specific title, meta, canonical, OG & JSON-LD
            const origin = 'https://www.maisonharman.com';
            for (const routePath of getStaticPrerenderRoutes()) {
              const cleanRel = routePath.replace(/^\/+|\/+$/g, '');
              if (!cleanRel) continue;
              const targetDir = path.resolve(distDir, cleanRel);
              if (!targetDir.startsWith(distDir + path.sep)) continue;
              fs.mkdirSync(targetDir, { recursive: true });
              const meta = resolveRouteSeoMeta(routePath, origin);
              fs.writeFileSync(
                path.join(targetDir, 'index.html'),
                injectRouteMetaIntoHtml(baseHtml, meta),
                'utf-8'
              );
            }

            // Emit real noindex 404.html for static hosts
            const notFoundMeta = resolveRouteSeoMeta('/__not-found__', origin);
            fs.writeFileSync(
              path.join(distDir, '404.html'),
              injectRouteMetaIntoHtml(baseHtml, notFoundMeta),
              'utf-8'
            );

            // Auto-generate fresh bilingual sitemap.xml with Google Image Sitemap extensions
            const freshSitemapXml = generateSitemapXml(origin);
            fs.writeFileSync(path.join(distDir, 'sitemap.xml'), freshSitemapXml, 'utf-8');
          }
          const distRedirects = path.join(distDir, '_redirects');
          if (fs.existsSync(distRedirects)) {
            fs.unlinkSync(distRedirects);
          }
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('/firebase/') || id.includes('/@firebase/')) {
                return 'vendor-firebase';
              }
              if (id.includes('/motion/') || id.includes('/framer-motion/')) {
                return 'vendor-motion';
              }
              if (id.includes('/lucide-react/')) {
                return 'vendor-icons';
              }
              if (
                id.includes('/react/') ||
                id.includes('/react-dom/') ||
                id.includes('/scheduler/')
              ) {
                return 'vendor-react';
              }
            }
            if (
              id.includes('/src/data/seoArticlesCatalog') ||
              id.includes('/src/data/seoArticles')
            ) {
              return 'seo-articles';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
