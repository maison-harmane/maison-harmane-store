# Maison Harmane Storefront (`maisonharman.com`) — Technical Fix Spec for Google AI Studio

> **Instructions for Google AI Studio:**
> Apply ONLY the fixes listed below to the Maison Harmane storefront. Work carefully and preserve all existing working features, layout structure, and design quality.

---

## 0. STRICT GUARDRAILS (DO NOT BREAK)
1. **Product Images:** **DO NOT** modify, replace, or remove any product photography (keep all existing Maison Harmane bottle images and blurred background inspiration bottles exactly as they are).
2. **Design & Theme:** **DO NOT** change the Day/Night color palette (ivory/gold/charcoal in Day mode, obsidian/gold in Night mode), hero visuals, or remove working features (Pack 4 builder, Gift Box selector, Discovery Box 10×5ml, Day-to-Night Duos, Cart drawer, COD Checkout, Order Tracking, Spray Simulator, Olfactory Timeline, 91-city calculator, PWA install, Sound toggle).
3. **Exact Naming & Domain Rule (CRITICAL):**
   - **Brand Name:** `Maison Harmane` (with `e`) / `دار حرمن`
   - **Social Media Handles & Links:** Keep **with `e`** (`@maisonharmane` on Instagram, TikTok, Facebook).
   - **Website Domain & Emails:** Keep **without `e`**:
     - Website: `www.maisonharman.com` / `https://maisonharman.com`
     - Emails: `contact@maisonharman.com`, `commandes@maisonharman.com`
   - Ensure every reference across the site (header, footer, legal pages, meta tags, canonicals, JSON-LD) strictly follows this distinction.

---

## 1. Fix Desktop Header Overflow in French (`1280px` Viewport)
- **Current Bug:** On desktop (`1280×712`), French navigation labels are wider than Arabic labels, pushing the **Jour / Nuit** theme buttons and the **Panier (Cart)** button off-screen to the right.
- **Required Fix:**
  - Tighten horizontal padding/gaps between French nav items on `lg`/`xl` breakpoints (`1024px–1366px`).
  - Ensure the header container never overflows horizontally (`overflow-x: clip` or responsive flex wrapping/compact sizing) and that **Cart (`Panier`)** and **Theme toggle (`Jour / Nuit`)** remain 100% visible and clickable at `1280px` width in all 3 languages (`AR`, `FR`, `EN`).
  - If needed at `1024px–1320px`, condense secondary utility buttons (e.g., show icon-only for `Installer l'app` or move it into a utility menu) so primary nav + Cart always fit comfortably.

---

## 2. Wire Up `"Trouvez votre parfum en 30s"` (Keep & Make Functional)
- **Current Bug:** Clicking `"Trouvez votre parfum en 30s"` inside the `Collection` dropdown closes the dropdown and does nothing (dead trigger).
- **Required Fix:**
  - **Keep** this button/entry in the menu (in `FR`, `AR`, and `EN`).
  - Wire it to open a sleek, interactive **3-Step Fragrance Finder Quiz Modal** (matching the site's luxury Day/Night styling and `role="dialog"`):
    1. **Step 1 — Gender / Style:** For Him / For Her / Unisex (or Any).
    2. **Step 2 — Moment / Vibe:** Fresh & Daily (Day) / Warm & Sensual (Evening) / Oud & Luxury (Events & Night).
    3. **Step 3 — Scent Family:** Fresh Citrus / Woody & Spicy / Sweet Vanilla & Amber / Floral & Musk / Oud & Oriental.
  - **Result Screen:** Recommend the top **3 matching perfumes** from the actual 32-perfume catalog with direct **"Add to Cart (50 MAD)"** and **"View Perfume"** buttons, plus a **"Add All to Pack 4 (200 MAD · Free Delivery)"** CTA.
  - Ensure full translation in **Arabic (RTL)**, **French (LTR)**, and **English (LTR)**.

---

## 3. Unify Perfume Count (`32` Dynamically) & Clarify `50ml / 100ml` Status
- **Current Bug:**
  - Navigation (`Collection (33)`), dropdown (`Tous (33) (32)`), and footer (`33 Créations`) display **33**, while the catalog actually contains **32** perfumes (`32 sur 32`, `1/32`).
  - In the Hero section, `50ml 80 MAD` and `100ml 120 MAD` appear struck-through without immediately explaining they are `"Coming Soon / Bientôt / قريباً"` until the user interacts with size buttons.
- **Required Fix:**
  - Replace all hardcoded `33` counts in the Header, Dropdowns, Catalog counters, and Footer with the dynamic count from the products array (`products.length`).
  - Fix the duplicate badge `"Tous (33) (32)"` so it renders cleanly as `"Tous (32)"` (and equivalent in AR/EN).
  - In the Hero pricing strip, add a clean subtle badge next to `50ml` and `100ml` (`قريباً` / `Bientôt` / `Soon`) so users immediately understand `30ml (50 MAD)` is the currently available format.

---

## 4. Fix Remaining Localization & Mixed-Language Leaks (FR / AR / EN)
Fix every untranslated or mixed-language string found during testing:
1. **FR Mobile Hero floating card:** Replace `"Top Pack · 4 Scents · 200 DH"` with `"Top Pack · 4 Parfums · 200 DH"` (and proper Arabic equivalent in AR).
2. **Recently Viewed card CTA (FR):** Replace `"+ Bag"` with `"+ Panier"` (and `"+ السلة"` in AR).
3. **Product Page daily spray cost calculator (FR):** Replace `"≈ 0.86 MAD / day"` with `"≈ 0,86 DH / jour"` (and `"≈ 0.86 د.م / يوم"` in AR).
4. **91-City Delivery Estimator (FR & EN):** Display localized city names according to active language — e.g., `"Livraison (Casablanca)"` in FR/EN instead of `"Livraison (الدار البيضاء)"`.
5. **Breadcrumb Link (`/fr/privacy-policy`):** Fix `"Accueil"` breadcrumb so it links to `/fr` instead of `/` (Arabic root). Check all `/fr/*` and `/en/*` breadcrumbs to ensure they preserve the active locale prefix.
6. **Document `<title>` Metadata (`/fr/contact`, `/fr/terms`, etc.):** Ensure initial page `<title>` and meta description match the active route locale (`FR` on `/fr/*`, `EN` on `/en/*`, `AR` on `/ar/*`) instead of defaulting to Arabic.

---

## 5. Fix Overlapping Fixed Elements, VIP Popup & Arabic Line-Height
1. **Cookie Consent Banner:** Position the cookie banner cleanly at the bottom edge with a compact bar (or higher z-index with non-obstructive height) so it does not cover the main Hero CTAs on initial desktop load.
2. **Floating Action Buttons (WhatsApp + `"تخفيف الحركة"` / Reduce Motion):**
   - Adjust bottom/side spacing and z-index so they do not overlap Hero CTAs on desktop or bottom navigation / text on `375px` mobile viewports.
   - On mobile (`< 768px`), place floating utility buttons cleanly *above* the fixed bottom navigation bar with proper clearance (`bottom: calc(64px + 12px)`).
3. **VIP Popup (`دعوة خاصة`):**
   - Delay trigger so it does not interrupt users mid-scroll immediately (e.g., show after 25–30 seconds OR on exit intent, and remember dismissal in `localStorage` for at least 7 days).
   - **Arabic Typography Fix:** Increase `line-height` (to at least `1.45`–`1.6`) on Arabic display headings inside modals (such as `"احصل على كوبونات الخصم الحصرية والإصدارات الجديدة أولاً"`) so Arabic diacritics/tashkeel (`أولاً`) do not collide with the line above.

---

## 6. Checkout & Accessibility Polish
1. **Checkout Form Bottom Clipping (`/ar/checkout`, `/fr/checkout`, `/en/checkout`):**
   - Add sufficient `padding-bottom` (e.g., `pb-28` / `112px`) to the scrollable checkout form container so the reassurance text below the T&C checkbox is never vertically clipped by the sticky bottom CTA bar.
   - Ensure long Pack 4 summaries and the coupon input placeholder wrap cleanly without awkward truncation.
2. **Accessibility (`a11y`):**
   - Add `role="dialog"` and `aria-modal="true"` to the Checkout overlay, Cart drawer, VIP modal, Gift Box modal, and Quiz modal.
   - Add proper `<label htmlFor="...">` associations to the **Full Name** input (and all other checkout form inputs) for better screen-reader and mobile tap usability.

---

## 7. Verification Checklist (Confirm Before Finishing)
- [ ] `1280×712` French Desktop: Header fits with zero overflow; `Jour/Nuit` and `Panier` are fully visible.
- [ ] `375×812` Arabic RTL & French LTR Mobile: Zero horizontal overflow; floating buttons clear bottom nav bar.
- [ ] Clicking `"Trouvez votre parfum en 30s"` opens the working 3-step quiz and recommends real catalog perfumes.
- [ ] All catalog counters dynamically show `32` (no `33`, no `Tous (33) (32)`).
- [ ] Zero English/Arabic text leaks in French mode (Hero card, `+ Panier`, `/ jour`, French city names, `/fr` breadcrumbs & `<title>`).
- [ ] Checkout reassurance line is completely visible above the sticky bottom bar.
- [ ] Product images are 100% untouched; `Maison Harmane` & `@maisonharmane` keep `e`; `maisonharman.com` & emails stay without `e`.
