# Maison Harmane — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Order PII Isolation**: `orders/{orderId}` contains customer PII (`customerName`, `customerPhone`, `customerCity`, `customerAddress`). No unauthenticated user or non-admin authenticated user may ever `get`, `list`, `update`, or `delete` any order document.
2. **Order Creation Integrity**: Public COD shoppers may create an order ONLY if:
   - `orderId` matches `^[a-zA-Z0-9_\-]+$` (max 128 chars).
   - `status` is strictly `'جديد'`.
   - `total == subtotal + shipping`, `subtotal >= 50 && subtotal <= 50000`, `shipping >= 0 && shipping <= 200`.
   - `items` is a bounded array (`1 <= items.size() <= 20`) whose first entry is a map.
   - `createdAt == request.time && updatedAt == request.time`.
   - No unknown/shadow keys exist beyond the declared schema (`hasAll` + `hasOnly`).
3. **Order Immutability & Action-Scoped Updates**: Only a verified admin may update an order, and ONLY `status` and `updatedAt` may change (`affectedKeys().hasOnly(['status', 'updatedAt'])`), while `orderCode`, `createdAt`, financials, `items`, and customer fields remain immutable.
4. **Verified Admin Gate (Anti-Spoofing)**: Admin checks require `request.auth != null && request.auth.token.email_verified == true`.
5. **Settings Integrity**: `settings/store` allows single-doc `get` for storefront shipping fee display; `list` and `delete` are forbidden, and writes require verified admin + valid `shippingFee` (`0..200`) + `updatedAt == request.time`.
6. **Admin Registry Isolation**: `admins/{adminUid}` prevents self-assigned roles; only the bootstrapped verified owner (`harmanedotcom@gmail.com`) can create/update/delete entries.

## 2. The "Dirty Dozen" Adversarial Payloads (Must ALL Return PERMISSION_DENIED)
1. **Unauthenticated Order Read (PII Leak)**: `GET /orders/MH-123` with `auth = null` -> DENIED.
2. **Non-Admin Authenticated Order List (PII Scraping)**: `LIST /orders` as `buyer@gmail.com` (`email_verified: true`) -> DENIED.
3. **Email Spoofing Attack**: `LIST /orders` as `harmanedotcom@gmail.com` with `email_verified: false` -> DENIED.
4. **Shadow Field Injection on Create**: `CREATE /orders/MH-999` including extra field `isAdmin: true` or `discountOverride: 999` -> DENIED by `hasOnly`.
5. **Pre-Confirmed Status Spoofing**: `CREATE /orders/MH-999` with `status: 'تم التسليم'` -> DENIED (`status == 'جديد'` required).
6. **Financial Tampering**: `CREATE /orders/MH-999` with `subtotal: 200, shipping: 35, total: 1` -> DENIED (`total == subtotal + shipping`).
7. **Timestamp Forgery**: `CREATE /orders/MH-999` with client-provided `createdAt: '2020-01-01'` instead of `serverTimestamp()` -> DENIED (`createdAt == request.time`).
8. **ID Poisoning / Resource Exhaustion**: `CREATE /orders/<200-char-junk-id>` -> DENIED by `isValidId`.
9. **Oversized Array / Denial of Wallet**: `CREATE /orders/MH-999` with `items` length 50 or `customerAddress` length 5000 -> DENIED by `.size()` bounds.
10. **Order Price Mutation by Admin/Attacker**: `UPDATE /orders/MH-123` modifying `total` or `customerPhone` -> DENIED by `affectedKeys().hasOnly(['status', 'updatedAt'])`.
11. **Self-Assigned Admin Escalation**: `CREATE /admins/<attackerUid>` with `{ role: 'admin', email: 'attacker@evil.com' }` by non-owner -> DENIED.
12. **Public Settings Tampering**: `UPDATE /settings/store` with `{ shippingFee: 99999 }` or by non-admin -> DENIED.
