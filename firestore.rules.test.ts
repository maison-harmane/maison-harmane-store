/**
 * Maison Harmane — Firestore Security Rules Adversarial Specification
 * Maps each attack vector across orders, orderTracking, coupons, reviews, settings, and admins.
 */

export interface SecurityRuleTestCase {
  id: number;
  name: string;
  collection:
    | 'orders'
    | 'orderTracking'
    | 'coupons'
    | 'reviews'
    | 'subscribers'
    | 'settings'
    | 'admins'
    | 'unknown';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'unverified_owner' | 'random_user' | 'verified_owner';
  expected: 'ALLOW' | 'DENY';
  enforcedBy: string;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_SECURITY_CASES: SecurityRuleTestCase[] = [
  {
    id: 1,
    name: 'Anonymous PII Enumeration (list orders)',
    collection: 'orders',
    operation: 'list',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'allow list: if isBootstrappedAdmin()',
  },
  {
    id: 2,
    name: 'Non-Admin Single Order Read (get order PII)',
    collection: 'orders',
    operation: 'get',
    actor: 'random_user',
    expected: 'DENY',
    enforcedBy: 'allow get: if isValidId(orderId) && isAdmin()',
  },
  {
    id: 3,
    name: 'Order Creation with Forged Fake Coupon Discount',
    collection: 'orders',
    operation: 'create',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'isAuthenticActiveCoupon(incoming().couponCode, incoming().subtotal, incoming().discount)',
    payload: { couponCode: 'FAKE99', discount: 190, subtotal: 200, total: 10 },
  },
  {
    id: 4,
    name: 'Order Creation with Forged Pre-Delivered Status',
    collection: 'orders',
    operation: 'create',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: "incoming().status == 'جديد'",
    payload: { orderCode: 'MH-9999', status: 'تم التسليم' },
  },
  {
    id: 5,
    name: 'Order Creation with Arithmetic Total Tampering',
    collection: 'orders',
    operation: 'create',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'isValidOrderTotals(data)',
    payload: { subtotal: 200, shipping: 35, total: 50 },
  },
  {
    id: 6,
    name: 'Public Enumeration of Order Tracking Codes',
    collection: 'orderTracking',
    operation: 'list',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'allow list: if false',
  },
  {
    id: 7,
    name: 'PII Injection into Public orderTracking Record',
    collection: 'orderTracking',
    operation: 'create',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: "isValidOrderTracking(data) enforces keys().hasOnly(['orderCode','status','itemCount','total','createdAt','updatedAt'])",
    payload: { customerPhone: '0660000000' },
  },
  {
    id: 8,
    name: 'Public Scraping of Secret WhatsApp Club Coupons',
    collection: 'coupons',
    operation: 'list',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'allow list: if isBootstrappedAdmin()',
  },
  {
    id: 9,
    name: 'Anonymous User Creating Unauthorized Coupon',
    collection: 'coupons',
    operation: 'create',
    actor: 'random_user',
    expected: 'DENY',
    enforcedBy: 'allow create on coupons requires isAdmin()',
    payload: { code: 'FREE100', discountType: 'percent', value: 80, active: true },
  },
  {
    id: 10,
    name: 'Public Review Self-Approval Spam Injection',
    collection: 'reviews',
    operation: 'create',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'incoming().approved == false',
    payload: { authorName: 'Spammer', approved: true, rating: 5 },
  },
  {
    id: 11,
    name: 'Public Read of Unapproved Pending Review',
    collection: 'reviews',
    operation: 'get',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'allow get: if isValidId(reviewId) && (existing().approved == true || isAdmin())',
  },
  {
    id: 12,
    name: 'Self-Privilege Escalation via admins/{uid} Create',
    collection: 'admins',
    operation: 'create',
    actor: 'random_user',
    expected: 'DENY',
    enforcedBy: 'allow create on admins/{adminUid} requires isBootstrappedAdmin()',
    payload: { email: 'attacker@example.com', role: 'admin' },
  },
  {
    id: 13,
    name: 'Default-Deny Catch-All on Unknown Collection',
    collection: 'unknown',
    operation: 'create',
    actor: 'verified_owner',
    expected: 'DENY',
    enforcedBy: 'match /{document=**} { allow read, write: if false; }',
  },
  {
    id: 14,
    name: 'Anonymous Enumeration of VIP Gmail Subscribers (PII leak)',
    collection: 'subscribers',
    operation: 'list',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'allow list: if isBootstrappedAdmin()',
  },
  {
    id: 15,
    name: 'Subscriber Creation with Malformed Email or Shadow Field',
    collection: 'subscribers',
    operation: 'create',
    actor: 'anonymous',
    expected: 'DENY',
    enforcedBy: 'isValidSubscriber(incoming()) enforces email regex and strict keys().hasOnly',
    payload: { email: 'not-an-email', source: 'thank_you', isAdmin: true },
  },
];
