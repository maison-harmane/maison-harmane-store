import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const ADMIN_HTML_HEAD_META = `    <meta name="apple-mobile-web-app-title" content="MH Studio" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=4" />
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=4" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=4" />
    <link rel="icon" type="image/png" sizes="192x192" href="/pwa-192x192.png?v=4" />
    <link rel="shortcut icon" href="/favicon.ico?v=4" />
    <link rel="icon" type="image/svg+xml" href="/icon.svg?v=4" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Admin Maison Harmane Studio | لوحة الإدارة المستقلة</title>
    <meta
      name="description"
      content="تطبيق الإدارة المستقل لمتجر Maison Harmane / ميزون حرمن — مركز تأكيد الطلبات، المنتجات، العروض، المخزون، المحاسبة، وصلاحيات الفريق بمزامنة لحظية عبر Firestore."
    />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Admin Maison Harmane Studio" />
    <meta property="og:title" content="Admin Maison Harmane Studio | لوحة الإدارة المستقلة" />
    <meta
      property="og:description"
      content="بوابة العمليات المستقلة لإدارة طلبات ومنتجات ومخزون وفريق متجر Maison Harmane / ميزون حرمن بمزامنة لحظية."
    />`;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const appMode = (process.env.VITE_APP_MODE || env.VITE_APP_MODE || '')
    .trim()
    .toLowerCase();
  const isAdminBuild = appMode === 'admin';

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Rewrite index.html <head> cleanly when building standalone Admin Studio (VITE_APP_MODE=admin)
      {
        name: 'maison-harmane-mode-html-transform',
        transformIndexHtml(html) {
          if (!isAdminBuild) return html;
          return html.replace(
            /<meta name="apple-mobile-web-app-title"[\s\S]*?<\/script>\s*(?=<link rel="preconnect")/,
            `${ADMIN_HTML_HEAD_META}\n    `
          );
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: isAdminBuild
          ? [
              'favicon.ico',
              'favicon-32x32.png',
              'favicon-48x48.png',
              'icon.svg',
              'apple-touch-icon.png',
              'pwa-192x192.png',
              'pwa-512x512.png',
              'pwa-maskable-512x512.png',
            ]
          : [
              'favicon.ico',
              'favicon-32x32.png',
              'favicon-48x48.png',
              'icon.svg',
              'apple-touch-icon.png',
              'pwa-192x192.png',
              'pwa-512x512.png',
              'pwa-maskable-512x512.png',
              'og-cover.jpg',
              'robots.txt',
              'sitemap.xml',
              'admin-manifest.webmanifest',
            ],
        manifest: isAdminBuild
          ? {
              id: '/',
              name: 'Admin Maison Harmane Studio',
              short_name: 'MH Studio',
              description:
                'تطبيق الإدارة المستقل لمتجر Maison Harmane / ميزون حرمن — تأكيد الطلبات، المنتجات، العروض، المخزون، المحاسبة وصلاحيات الفريق بمزامنة لحظية.',
              theme_color: '#070604',
              background_color: '#070604',
              display: 'standalone',
              orientation: 'any',
              dir: 'rtl',
              lang: 'ar',
              start_url: '/',
              scope: '/',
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
            }
          : {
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
          globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff,woff2}'],
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/uploads\//,
            /^\/robots\.txt$/,
            /^\/sitemap\.xml$/,
            /^\/admin-manifest\.webmanifest$/,
          ],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\/api\/.*/i,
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
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ and finalizes mode-specific crawler files for Cloudflare Pages
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          const distIndex = path.join(distDir, 'index.html');
          if (fs.existsSync(distIndex)) {
            fs.copyFileSync(distIndex, path.join(distDir, '200.html'));
          }
          const distRedirects = path.join(distDir, '_redirects');
          if (fs.existsSync(distRedirects)) {
            fs.unlinkSync(distRedirects);
          }
          if (isAdminBuild && fs.existsSync(distDir)) {
            fs.writeFileSync(
              path.join(distDir, 'robots.txt'),
              'User-agent: *\nDisallow: /\n',
              'utf-8'
            );
            const distSitemap = path.join(distDir, 'sitemap.xml');
            if (fs.existsSync(distSitemap)) {
              fs.unlinkSync(distSitemap);
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
