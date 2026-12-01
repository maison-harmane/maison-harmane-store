# Maison Harmane Studio — Firestore Security Specification (RBAC & Anti-Privilege Escalation)

## Access Roles
- **Owner (`owner`)**: Bootstrapped super-admin (`harmanedotcom@gmail.com`) or an active `staff/{email}` record with `role == 'owner'`. Full access to all collections including `/expenses`, `/staff`, `/settings`, `/inventory`, `/perfumes`, `/orders`.
- **Manager (`manager`)**: Active `staff/{email}` record with `role == 'manager'`. Access to `/orders`, `/orderTracking`, `/perfumes`, `/inventory`, `/coupons`, `/reviews`, `/subscribers`. Strictly denied `/expenses`, `/staff` management, and `/settings` pixel/shipping mutations.
- **Confirmation Agent (`confirmer`)**: Active `staff/{email}` record with `role == 'confirmer'`. Access strictly scoped to `/orders` (read & status/note confirmation updates; NO delete) and `/orderTracking` status mirroring. Strictly denied `/expenses`, `/inventory`, `/perfumes` writes, `/staff` management, `/coupons` list, `/subscribers`, `/settings`.
- **Public Customer**: Can create COD orders (`status == 'جديد'`), track a single order via `/orderTracking/{orderCode}`, validate a single coupon via `/coupons/{code}`, read public `/perfumes`, read approved `/reviews`, submit moderated reviews (`approved == false`), and subscribe email to `/subscribers`.

## Core Invariants
1. **Default Deny**: `match /{document=**} { allow read, write: if false; }`
2. **No Self-Privilege Escalation**: Only `isOwner()` can create, update, or delete `/staff/{staffEmail}`. Confirmers and managers can only `get` their own `/staff/{email}` record to resolve their session role.
3. **Financial Isolation**: `/expenses/{expenseId}` is strictly `isOwner()` for read and write.
4. **Order Integrity & Manual COD Orders**: Public order creation cannot inject `confirmedBy*`, `assignedTo*`, `callbackAt`, `agentNote`, `activityLog`, or `stockDeducted`, must start at `status == 'جديد'`, and can only use `orderSource == 'storefront'` (or omit it). Verified staff (`isAnyStaff()`) may create manual WhatsApp/Instagram/TikTok/Phone COD orders and update confirmation assignment (`assignedToEmail`, `assignedToName`) and callback reminder (`callbackAt`), without mutating customer PII or financials. Confirmers cannot delete orders.
5. **Anti-Retour Blacklist Isolation**: `/blacklist/{phoneKey}` is strictly restricted to `isAnyStaff()` for reading/creating/updating flagged phones and `isManagerOrOwner()` for deleting bans. Public users have zero read or write access to blacklisted phone numbers (PII isolation).
6. **Sales Targets & Commissions**: `dailySalesTargetMad`, `monthlySalesTargetMad`, and `defaultCommissionMad` in `/settings/store` are strictly `isOwner()` writable and bounded numerically. Managers may list `/staff` solely for order assignment, while all `/staff` mutations remain strictly `isOwner()`.
7. **Bounded Data & Dirty Dozen Defenses**: Every string, number, array (`items <= 20`, `activityLog <= 30`), and document ID (`isValidId`, `isValidPhoneKey`, `isValidEmailId`) is strictly bounded on both create and update to reject shadow fields, unverified email spoofing, type poisoning, and denial-of-wallet payloads.
