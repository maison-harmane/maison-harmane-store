# Bait At-Tayibat (بَيْتُ الطَّيِّبَات) — Master Upgrade Specification for Antigravity

> **Source Audit Date:** December 29, 2026  
> **Audited Live URL:** `https://bait-attayibat.cloud.run/`  
> **Reference Architecture:** Maison Harmane storefront patterns (speed, quota safety, technical SEO, PWA, ad-policy compliance, Moroccan COD conversion)  
> **How to use this file:** Give this entire document directly to Antigravity in the Bait At-Tayibat project workspace and instruct it to execute **Phase 0 → Phase 5** sequentially, verifying compilation and live checks after each phase.

---

## 0. Verified Live Audit Snapshot (What Was Actually Found)

The live Bait At-Tayibat storefront already has a strong foundation:
- React + Vite SPA served by Express on Google Cloud Run (`HTTP 200`, `dir="rtl"`, `lang="ar"`).
- Elegant warm identity (`Amiri`, `Cairo`, `Libre Baskerville`, `Plus Jakarta Sans`), Day/Night theme toggle, dual dark/light product images.
- Strong Moroccan product lineup: raw honeys (Daghmous, Thyme, Berkane Citrus, Zaqqum, Rosemary, Sidr mentions), Atlas olive oil (5L family canister, dark glass table bottle, unfiltered early harvest), Amlou (Royal almond/argan/honey & unsweetened athlete edition), culinary argan oil (roasted & virgin unroasted), Royal Trio & Family bundles, Discovery Box, Quiz, Compare, Wishlist, Search, Order Tracking, Coupon codes, COD with parcel inspection, Policies, FAQ, Reviews, Admin panel, and Firebase Firestore integration.

### Confirmed Critical Gaps & Risks Found on Live Site
1. **Zero SEO / PWA / Social files exist** — all of these return `index.html` (`1305` bytes, `text/html`) instead of real files:
   - `/robots.txt`
   - `/sitemap.xml`
   - `/manifest.webmanifest`
   - `/sw.js`
   - `/llms.txt`
   - `/favicon.ico`
   - `/og-cover.jpg`
2. **Missing OpenGraph, Twitter Card & Schema.org JSON-LD** — `<head>` only contains `<title>` and `<meta name="description">`. No `og:title`, `og:description`, `og:image`, `canonical`, `hreflang`, or structured data (`Organization`, `Product`, `BreadcrumbList`, `FAQPage`, `Article`).
3. **Oversized JS bundle & heavy JPG media:**
   - Single monolithic JS bundle: **`1,469 KB`** (no dynamic `import()` code-splitting detected).
   - CSS bundle: **`45 KB`**.
   - **Zero WebP assets** (all product/hero photos are large JPGs, totaling **~5.4 MB+** for just the 12 product shots):
     - `honey-dark.jpg` (`469 KB`), `honey-light.jpg` (`454 KB`)
     - `olive500-dark.jpg` (`407 KB`), `olive500-light.jpg` (`403 KB`)
     - `amlou-dark.jpg` (`448 KB`), `amlou-light.jpg` (`409 KB`)
     - `argan-dark.jpg` (`561 KB`), `argan-light.jpg` (`603 KB`)
     - `coffret-dark.jpg` (`343 KB`), `coffret-light.jpg` (`343 KB`)
     - `olive5l-dark.jpg` (`478 KB`), `olive5l-light.jpg` (`467 KB`)
     - `hero-night.jpg` (`467 KB`)
4. **Stale HTML caching:** Server returns `Cache-Control: public, max-age=3600` on `index.html`, causing phones to keep serving stale versions for up to an hour after deployments.
5. **Ad-policy & Moroccan food-law risk (Medical/Healing Claims):** Multiple live Arabic copy lines claim healing/treatment properties that trigger **Meta/TikTok/Google Ads rejections** and regulatory risk (see exact flagged quotes in Phase 0).
6. **Unverified ONSSA wording risk:** Multiple lines claim `ONSSA` approval/agreements — ensure ONLY genuine, verified license numbers actually held by the merchant or partner cooperatives are displayed, with exact traceable documentation.
7. **Zero Marketing Pixels / Analytics:** No Meta Pixel (`fbq`), TikTok Pixel (`ttq`), or GA4 (`gtag`) detected.
8. **Language switcher gap:** French & English strings exist inside the bundle (`Daghmous du Souss`, `Traçabilité & ONSSA`, `Lab-Verified & ONSSA`), yet no standard toggle (`toggleLang`/`setLang`/`Français`) or localized SEO routes (`/ar`, `/fr`, `/en`) were detected.
9. **Firestore free-tier read quota risk:** Direct client Firestore connection without a shared server-side `/api/public-catalog` cache (5-min TTL + 429 backoff + IndexedDB snapshot hydration) risks exhausting daily free-tier reads (HTTP `429 Quota limit exceeded`), making new products fail to appear on mobile.
10. **Owner email exposed in public bundle:** `harmanedotcom@gmail.com` appears inside the public frontend JS alongside `bayttayibat@gmail.com`. Move admin email checks cleanly out of public customer-facing display/copy.
11. **Missing high-converting modules (vs. Maison Harmane):**
    - No Private WhatsApp VIP Harvest Club (`chat.whatsapp.com` seasonal drops).
    - No Gift Note / Calligraphy Card (`giftNote`) inside checkout.
    - No In-Cart Complementary Upsell (olive wood spoon, mini amlou, 125g honey sampler).
    - No Abandoned Carts recovery (`abandonedCarts` Firestore collection).
    - No Knowledge Journal / SEO Blog (`/journal`).
    - No Quick "La Carte" / fast reorder view.
    - Limited image variety: only **6 `imageKey`s** (`honey`, `olive500`, `amlou`, `argan`, `coffret`, `olive5l`) shared across multiple distinct honeys/oils.
    - Hosting is still on a preview/staging URL (`bait-attayibat.cloud.run`), not a custom domain (`X-Robots-Tag: noindex, nofollow` must protect staging hosts until custom domain is connected).

---

## Global Rules & Guardrails (Strictly Enforce Before Editing)

1. **Preserve working code & brand identity:** Do NOT break checkout, cart, coupons, tracking, admin panel, theme toggle, or existing data models. Create a safety backup branch/tarball before major refactors.
2. **100% Honest Copy & Social Proof:**
   - Zero fake/seeded reviews, zero fake star counts, zero fabricated customer quotes, zero invented countdowns or fake stock alerts.
   - Zero invented `ONSSA` license numbers — only display numbers provided by the merchant.
   - Zero medical, therapeutic, disease-curing, or drug-like claims in Arabic, French, or English.
3. **Zero secrets or hardcoded admin PII in client UI:** Keep API keys server-side (`process.env`), do not render `harmanedotcom@gmail.com` anywhere in the public storefront UI or footer; keep only the official store email `bayttayibat@gmail.com` for customers.
4. **Clean Moroccan Arabic & Responsive Craft:** Keep RTL layout crisp, mobile-first (`360px`+), zero horizontal overflow, zero inner SVG borders or badges overlapping product jars/bottles/photos.

---

## Phase 0 — Legal, Ad-Policy & Compliance Rewrite (CRITICAL FIRST)

Search the entire codebase (Arabic, French, and English) for medical, therapeutic, healing, immunity, disease, or unverified certification claims. Replace them immediately with truthful culinary, heritage, origin, and taste language.

### Exact Live Flagged Strings to Replace
| Flagged Live Text Found | Problem | Compliant Replacement Direction (AR) |
|---|---|---|
| `أشهر وأقوى الأعسال المغربية العلاجية... بدعمه القوي للمناعة والجهاز التنفسي.` | Disease/organ/immunity claim | `من أشهر الأعسال المغربية التقليدية، يُجنى من رحيق نبتة الدغموس البرية في جنوب سوس. عسل خام غير مسخّن، يتميّز بلذعته الدافئة وطعمه الغني في التراث المغربي.` |
| `...مثالي للمناعة ومقاومة نزلات البرد.` | Immunity / cold treatment claim | `...بنكهة عطرية عميقة، مثالي للتحلية الصباحية أو مع المشروبات الدافئة في فصل الشتاء.` |
| `...ناعماً يذوب في الفم، مثالي لفطور الأطفال والكبار ودعم الكبد.` | Organ-health claim (`دعم الكبد`) | `...قوام ناعم يذوب في الفم، مثالي لمائدة الفطور اليومية ومع الخبز البلدي أو المشروبات الدافئة.` |
| `...يُقتنى كعلاج طبيعي مركز.` | Explicit medical claim (`علاج طبيعي`) | `...قطفة موسمية نادرة ذات طابع نباتي قوي ومذاق لاذع مميّز، يُقدَّم بكميات محدودة لعشاق الأعسال البرية.` |
| `...يحفظ كامل الإنزيمات والشفاء` | Explicit healing claim (`الشفاء`) | `...غير مسخّن وغير مبستر — يحفظ قوامه الطبيعي ورائحته الأصلية ومذاقه الخام.` |
| `أقوى الأعسال المغربية العلاجية من سوس والأطلس وباني` | Therapeutic claim (`العلاجية`) | `مختارات الأعسال المغربية البرية من سوس والأطلس وباني، بلذعة دافئة ومذاق نباتي أصيل.` |

### Additional Compliance Audit
- Search regexes across all `src/` files:
  - AR: `علاج|يعالج|يشفي|شفاء|دواء|مضاد للسرطان|السكري|الكبد|الجهاز التنفسي|نزلات البرد|المناعة|يقضي على`
  - FR: `guéri|traitement|médicinal|thérapeutique|immunité|rhume|foie|diabète|cancer`
  - EN: `cure|healing|treat|medical|therapeutic|immunity|cold|liver|diabetes|cancer`
- Note on **Infants/Children**: For any honey product description mentioning kids (`الأطفال`), include a standard honest food-safety note in FAQ/PDP that honey is **not recommended for infants under 12 months**.
- Audit every `ONSSA` mention:
  - If the merchant provides a real `ONSSA` authorization number (`CAP...` / `M...` / cooperative approval), show that exact number per product or cooperative.
  - Otherwise, soften broad claims (`معتمدون من ONSSA` / `agréés ONSSA`) to honest sourcing statements (`منعاونيات ومنتجين محليين موثوقين مع ختم أمان وإمكانية معاينة الطرد قبل الأداء`) until the real certificates are uploaded.

---

## Phase 1 — Performance, Image Optimization & Quota-Safe Data Sync

### 1.1 Convert All Product & Hero JPGs to Optimized WebP
- Convert every `.jpg` / `.png` inside `public/assets/` (keep original backups outside `dist/`):
  - `honey-dark/light`, `olive500-dark/light`, `amlou-dark/light`, `argan-dark/light`, `coffret-dark/light`, `olive5l-dark/light`, `hero-night/day`, `coffret-square`.
- Target dimensions & quality:
  - Product cards/arch images: max `1200px` wide (or `1000×1333` for `3:4`), WebP quality `80–82` (target **`45–110 KB`** per file instead of `400–600 KB`).
  - Hero images: max `1600px` wide, WebP quality `80` (target **`100–180 KB`** instead of `467 KB`).
  - Keep `loading="lazy"` + `decoding="async"` on below-the-fold images; set `fetchPriority="high"` + `loading="eager"` only on the Hero image.
  - Strip EXIF/XMP metadata (`convert -strip ...` or `sharp`).
  - Add explicit `width`/`height` or `aspect-[...]` containers to eliminate CLS (layout shift).

### 1.2 Split the Monolithic 1.47 MB JS Bundle
In `vite.config.ts`, configure `build.rollupOptions.output.manualChunks`:
- `vendor-react`: `react`, `react-dom`, `scheduler`
- `vendor-firebase`: `firebase`, `@firebase`
- `vendor-motion`: `motion`, `framer-motion` (if used)
- `vendor-icons`: `lucide-react`
- Lazy-load heavy non-initial modals/sections using `React.lazy()` + `<Suspense>`:
  - Admin Dashboard / Studio (NEVER ship admin UI inside initial storefront bundle!)
  - Checkout / Cart Drawer
  - Quiz / Comparison Modal
  - Policies / Legal Pages
  - Journal / Articles Reader
- Target: initial storefront JS chunk `< 250 KB` gzipped.

### 1.3 Fix Stale Caching on Express Server & Headers
In `server.ts` and `public/_headers`:
- **`index.html`, `/*.html`, `/sw.js`, `/registerSW.js`, `/manifest.webmanifest`:**
  - `Cache-Control: no-cache, no-store, must-revalidate`
- **`/assets/*` and `/uploads/*` (hashed or versioned media):**
  - `Cache-Control: public, max-age=31536000, immutable`
- Never serve stale `public, max-age=3600` on the SPA HTML fallback (`app.get('*')`).

### 1.4 Prevent Firestore Free-Tier Quota Exhaustion (HTTP 429)
Replicate the exact Maison Harmane quota-safe pattern so phones ALWAYS show newly added products immediately without exhausting daily free-tier read units:
1. **Express endpoint `GET /api/public-catalog`:**
   - Fetches **only public non-PII collections** (`products`, `reviews` where `approved == true`, `articles` where `published == true`, `settings/store`, `settings/brand`) via Firestore REST API using `projectId` & `firestoreDatabaseId` from `firebase-applet-config.json`.
   - Shared in-memory cache with **5-minute TTL** across ALL visitors (1,000 visitors = ~12 refreshes/hour instead of 50,000+ reads!).
   - **Single-flight deduplication** (concurrent requests share one in-flight fetch promise).
   - **HTTP 429 backoff (10 minutes)** + **stale-while-revalidate persistence to `/tmp/bait-attayibat-public-catalog.json`** so even if Firestore hits quota or container restarts, the server keeps serving the last valid catalog!
   - Response headers: `Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=600`.
2. **Client-side IndexedDB snapshot cache (`BaitAttayibatCacheDB`):**
   - Hydrate immediately on mount from IndexedDB so returning phones render the last synced catalog in milliseconds (even offline or during 429).
   - Call `/api/public-catalog` first (0 per-visitor Firestore reads).
   - Only fall back to one-shot `getDocs`/`getDoc` if `/api/public-catalog` is unavailable (static hosting) AND local cache is missing or older than **15 minutes**.
   - Avoid opening multiple always-on `onSnapshot` listeners for anonymous storefront visitors.
   - Re-check `/api/public-catalog` quietly on `document.visibilitychange` when hidden > 2 minutes.
3. **Gate any startup `testConnection()` probe** (`getDocFromServer`) strictly behind `import.meta.env.DEV` so anonymous visitors never waste 1 read unit per page load.
4. **Verify `firestore.rules` matches every field written by Admin** (add any newer product/image/size/batch fields to both `isValid...` `hasOnly(...)` and `allow update` `affectedKeys().hasOnly(...)`, then deploy rules).

---

## Phase 2 — Full Technical SEO, Social Sharing & PWA Setup

Create real, valid files served with exact MIME types (never falling through to `index.html`):

1. **`public/robots.txt` (and dynamic `/robots.txt` route in `server.ts`):**
   - On staging/preview hosts (`*.cloud.run`, `*.run.app`, `localhost`), emit `X-Robots-Tag: noindex, nofollow` header AND `Disallow: /` in `/robots.txt`.
   - On the official custom production domain, allow crawling of public storefront, collections, products, and journal; disallow `/api/`, `/checkout`, `/order-confirmation`, `/admin`; include `Sitemap: https://<OFFICIAL_DOMAIN>/sitemap.xml`.
2. **Dynamic `sitemap.xml`:**
   - Include homepage, collection pages, every product page (`/product/:slug`), every published journal article (`/journal/:slug`), and policy pages.
   - Emit `xhtml:link` `hreflang="ar-MA"`, `hreflang="fr-MA"`, `hreflang="en"`, and `x-default` alternates plus Google Image Sitemap `<image:image>` tags.
3. **`public/llms.txt`:**
   - Clean concise brand, origin, products, prices, COD policy, and delivery zones overview in plain text for AI search crawlers.
4. **Real Brand Assets & Favicons:**
   - `public/favicon.ico`, `favicon-32x32.png`, `favicon-48x48.png`, `apple-touch-icon.png` (`180×180`), `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`.
   - `public/og-cover.jpg` (`1200×630`, < 200 KB) featuring Bait At-Tayibat honey, olive oil, amlou & argan so WhatsApp/Facebook/Instagram links look ultra-luxury.
5. **PWA (`vite-plugin-pwa`):**
   - `registerType: 'autoUpdate'`, `manifest.webmanifest` (`dir: 'rtl'`, `lang: 'ar'`, `display: 'standalone'`, brand theme colors, shortcuts: Track Order, Family Pack, Discovery Box).
   - Workbox settings:
     - `cleanupOutdatedCaches: true`
     - `skipWaiting: true`
     - `clientsClaim: true`
     - `globIgnores: ['**/assets/media/**', 'downloads/**', 'ar/**', 'fr/**', 'journal/**', 'product/**', 'collection/**']`
     - `runtimeCaching`: `StaleWhileRevalidate` for product/studio media (7d), `NetworkOnly` for `/api/*`, `CacheFirst` for Google Fonts (1y).
     - **`devOptions: { enabled: false }`** (never let dev-mode SW trap stale preview builds!).
   - In `src/main.tsx`: register SW with `hadController`-guarded `controllerchange` reload + `registration.update()` on mount and `visibilitychange`.
6. **Route-Level `<head>` Meta & Schema.org JSON-LD:**
   - Server-side inject route-specific `<title>`, `<meta name="description">`, `<link rel="canonical">`, `og:title`, `og:description`, `og:image`, `twitter:card="summary_large_image"` in `server.ts` for crawlers & WhatsApp previews.
   - Inject structured data JSON-LD:
     - `Organization` (official logo, contact, Morocco service area)
     - `Product` + `Offer` (price in `MAD`, availability, real image, SKU, category)
     - `BreadcrumbList`
     - `FAQPage` (matching visible FAQ items)
     - `Article` (for Journal posts)
   - Emit real HTTP `404` + `noindex` HTML for unknown URLs and `301` redirects for legacy slugs.

---

## Phase 3 — True Trilingual Switcher & Localized Routes

Since French and English strings already exist in parts of the bundle:
1. Audit and complete missing AR / FR / EN translations cleanly (zero mixed-language fragments!).
2. Wire a prominent, persistent **AR / FR / EN** switcher in the Header & Mobile menu that:
   - Updates `document.documentElement.lang` and `document.documentElement.dir` (`rtl` for AR, `ltr` for FR/EN).
   - Supports clean localized URLs (`/ar/...`, `/fr/...`, `/en/...`) and persists user choice safely in `localStorage`.
   - Formats numbers, currency (`MAD` / `د.م`), and reading direction cleanly (always keep announcement ticker reading order correct in both RTL and LTR).

---

## Phase 4 — Conversion, Trust & Brand Upgrades (Maison Harmane Level)

1. **Harvest Transparency & Batch Traceability Card (on every PDP & Quick View):**
   - Origin region (e.g. Souss, Haut Atlas, Berkane, Tata/Bani, Taroudant)
   - Harvest season & date (real batch data editable from Admin!)
   - Extraction method (Cold stone-pressed / Raw unheated / Hand-stone-ground)
   - Batch number + optional real lab certificate photo modal (only show when a real document is uploaded — never placeholders).
2. **Dedicated Photography per Product Variety:**
   - Expand beyond the current 6 shared `imageKey`s so each honey (Daghmous, Thyme, Berkane Citrus, Zaqqum, Rosemary, Sidr), each olive oil (5L, 500ml dark glass, unfiltered early harvest), each Amlou (Royal, Unsweetened), and each Argan (Roasted, Virgin) has its own authentic visual in both Dark & Light modes.
   - Keep outer golden/arch borders clean with **zero inner frames or badges overlapping the jar/bottle**.
   - Place category/origin/spotlight metadata cleanly **below** the image so top text is never clipped.
3. **Private WhatsApp VIP Harvest Club (`WhatsAppVipClubSection`):**
   - Invite loyal customers to join private seasonal drop groups via real `chat.whatsapp.com` links configured in `STORE_CONFIG` (e.g. Rare Harvest Alerts for October early-harvest oil, Zaqqum honey, fresh stone-ground Amlou batches).
   - Validate invite URLs safely with `/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]+/` (preserving query parameters).
4. **Checkout & Cart Conversion Boosters:**
   - **Double-submit protection** (`isSubmitting` lock + loading state + live total inside the sticky Confirm COD button).
   - **Explicit city shipping fees** shown clearly before confirming (e.g. Casablanca vs. other Moroccan cities; free delivery threshold clearly highlighted for bundles/Discovery Box).
   - **Gift Note / Card (`giftNote`)** textarea inside Checkout & Bundle builder for weddings, Eid, Ramadan, and family visits.
   - **In-Cart Complementary Upsell:** Suggest 1–2 small add-ons inside the cart drawer (e.g., olive wood honey dipper/spoon, 125g mini honey tasting jar, or 100g mini amlou jar) with 1-tap add.
   - **Abandoned Cart Recovery:** Save unfinished checkout leads (phone + items + subtotal, status `open`) to `abandonedCarts` Firestore collection (with staff-only read rules) so the team can follow up politely on WhatsApp.
   - **Returning-Visitor Cart Reminder:** Gentle dismissible bar if cart has items from a previous visit.
   - **Monthly Family Pantry Refill / Quick Reorder:** One-tap reorder of past COD order items from local order memory / recent orders.
5. **Slow, Refined Top Announcement Ticker:**
   - Smooth slow marquee (`~55–60s` cycle) inside `dir="ltr"` track with proper inner RTL/LTR direction.
   - 5 concise, non-repeating messages (e.g. Royal Trio savings, Raw unheated harvest, COD with parcel inspection, 24–72h nationwide Morocco delivery, Discovery Box pricing).
   - Play/Pause toggle + hover pause + dismiss button.
6. **Quick "La Carte" Menu View:**
   - Compact fast-scan table/list mode alongside photo cards showing Origin · Weight/Volume · Harvest · Price · 1-tap Add / Order Now.
7. **Marketing Pixels & PII-Free Funnel Events:**
   - Admin-configurable `Meta Pixel`, `TikTok Pixel`, and `GA4 Measurement ID` (stored in `settings/store`, never hardcoded secrets).
   - Fire standard PII-free events: `PageView`, `ViewContent`, `Search`, `AddToCart`, `CitySelected`, `BundleCompleted`, `InitiateCheckout`, `Purchase`, `WhatsAppClick` (tracking source: `hero`/`pdp`/`cart`/`discovery`/`club`/`checkout`).
8. **SEO Knowledge Journal (`/journal`):**
   - Publish 5 high-intent Moroccan starter guides linked directly to relevant products:
     1. كيف تميّز العسل المغربي الحر وتفهم سر تبلوره الطبيعي (Why raw honey crystallizes naturally)
     2. الفرق بين زيت أركان الغذائي المحمّص والبكر غير المحمّص
     3. كيف تحفظ زيت الزيتون الأطلسي البكر للحفاظ على نكهته وطراوته
     4. أملو باللوز البلدي وأركان بدون سكر: خيار طبيعي للفطور والرياضيين
     5. دليل الهدايا المغربية الأصيلة للمناسبات والأعياد ورمضان
   - Support dynamic Admin CRUD articles via `articles` Firestore collection (cached through `/api/public-catalog`).

---

## Phase 5 — Security, Admin & Code Hygiene

1. **Remove personal admin email from public storefront bundle/UI:**
   - Do not expose `harmanedotcom@gmail.com` in public footer/contact strings or customer JS where avoidable; keep `bayttayibat@gmail.com` as the public customer email. Enforce admin RBAC strictly via Firebase Auth + Firestore Security Rules (`request.auth.token.email_verified == true` + staff collection).
2. **Double-check Firestore Security Rules:**
   - Default deny `/{document=**}`.
   - Public `read` only on `products`, approved `reviews`, published `articles`, `settings/store`, `settings/brand`.
   - Single-doc `get` only (no `list`) on `orderTracking/{code}` (zero PII) and `coupons/{code}`.
   - Staff-only `read` on `orders`, `abandonedCarts`, `subscribers`, `blacklist`, `auditLogs`.
   - Validate all image URLs strictly (`^https://...` or safe relative `/assets/` / `/uploads/` raster paths — no `javascript:` or inline SVG XSS).
3. **Admin Operations Polish (Parity with Maison Harmane):**
   - Weight/volume-aware inventory (`kg`, `g`, `L`, `ml`, glass jars, lids, wooden spoons, gift boxes).
   - Live harvest batch manager (toggle seasonal sold-out, set batch number & real certificate image).
   - Order statuses + WhatsApp 1-click confirmation templates + anti-retour phone blacklist + real net-profit ledger (COGS, shipping, retour losses, ad spend).
   - Safe honest customer reviews moderation (start at `0`, mark `verifiedPurchase` only when linked to a real order code).

---

## Ready-to-Paste Execution Prompt for Antigravity

Copy and paste the block below into Antigravity along with this file:

```text
Please read `bait-attayibat-antigravity-master-plan.md` carefully and execute the upgrades on this Bait At-Tayibat codebase in order from Phase 0 through Phase 5.

Rules:
1. First audit the repository structure and inspect existing files so you reuse existing components/patterns cleanly without breaking working checkout, cart, coupons, tracking, theme toggle, or admin functionality.
2. Phase 0 first: rewrite all flagged medical/healing/immunity/organ claims across AR/FR/EN into compliant truthful culinary and heritage copy, soften unverified ONSSA wording where no real license number exists, and add the under-12-months honey safety note.
3. Phase 1: convert heavy JPG product/hero assets to optimized WebP (preserving backups outside dist/), split the JS bundle with manualChunks and React.lazy(), set HTML/SW Cache-Control to no-cache/must-revalidate, implement shared server-side GET /api/public-catalog (5-min TTL, single-flight dedup, 10-min 429 backoff, /tmp persistence) + IndexedDB snapshot hydration, gate testConnection() to DEV only, and sync firestore.rules with all written fields.
4. Phase 2: implement real /robots.txt (noindex on staging/cloud.run hosts), dynamic /sitemap.xml with hreflang + image tags, /llms.txt, manifest.webmanifest, real favicons/PWA icons/og-cover.jpg, VitePWA with cleanupOutdatedCaches/skipWaiting/clientsClaim/devOptions:false, dynamic route meta/OG/Twitter tags, and Schema.org JSON-LD (Organization, Product, BreadcrumbList, FAQPage, Article).
5. Phase 3: verify and wire a clean AR/FR/EN switcher with proper RTL/LTR direction and localized routes.
6. Phase 4: add Harvest Transparency batch cards, giftNote checkout field, in-cart complementary upsell, abandonedCarts recovery, returning-visitor cart reminder, double-submit checkout lock, WhatsApp VIP Harvest Club section (safe invite URL config ready for real links), slow 5-message announcement ticker, La Carte fast menu, Meta/TikTok/GA4 pixel settings + PII-free funnel events, and the 5-article SEO Journal.
7. Phase 5: remove personal admin email exposure from public storefront copy/UI, verify hardened Firestore rules, and keep zero fake/seeded reviews.
8. After changes, run `npm run build`, `npx tsc --noEmit`, verify /robots.txt, /sitemap.xml, /manifest.webmanifest, /sw.js, /api/public-catalog, and confirm no medical claim strings or broken images remain. Give me a concise summary of what was completed and what real inputs I still need to supply (official domain, real WhatsApp VIP group invite links, real ONSSA/lab certificates, pixel IDs, and individual photos per honey variety).
```

---

## Final Acceptance Checklist (Verify Before Deploying)

- [ ] Zero medical/healing/organ/immunity claims in AR/FR/EN grep checks.
- [ ] Under-12-months honey safety note visible on honey PDPs & FAQ.
- [ ] Unverified ONSSA claims softened (or backed by real uploaded certificates/numbers).
- [ ] Product/hero images converted to WebP (`< 120 KB` product, `< 180 KB` hero) with proper `aspect-*` containers.
- [ ] JS bundle split cleanly (no single `1.4+ MB` chunk); Admin lazy-loaded.
- [ ] `GET /api/public-catalog` returns HTTP `200`, caches for 5 min, survives Firestore `429`.
- [ ] `index.html`, `/sw.js`, `/manifest.webmanifest` served with `no-cache`.
- [ ] `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/manifest.webmanifest`, `/sw.js`, `/favicon.ico`, `/og-cover.jpg` return their real MIME types (NOT `text/html`).
- [ ] Staging `*.cloud.run` host returns `X-Robots-Tag: noindex, nofollow`.
- [ ] Dynamic OG/Twitter tags + Schema.org JSON-LD verified in HTML output.
- [ ] AR / FR / EN switcher flips `lang` and `dir` cleanly with zero broken text.
- [ ] Checkout double-submit lock, `giftNote`, explicit city shipping fee, upsell, and `abandonedCarts` tested.
- [ ] Personal owner email removed from public storefront UI.
- [ ] `npm run build` and `tsc --noEmit` succeed with zero errors.
- [ ] Still needed from owner: official custom domain, real WhatsApp VIP invite links, real lab/ONSSA certificates (if any), ad pixel IDs, and distinct photography per honey/oil variety.
