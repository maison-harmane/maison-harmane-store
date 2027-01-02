import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { PERFUMES, getPerfumeSlug } from './src/data/products.ts';
import { BUILTIN_SEO_ARTICLES } from './src/data/seoArticles.ts';
import { SEO_COLLECTION_LANDINGS } from './src/data/seoCollections.ts';
import {
  POLICY_ROUTE_PATHS,
  injectRouteMetaIntoHtml,
  resolveLegacyRedirect,
  resolveRouteSeoMeta,
} from './src/utils/routeSeoMeta.ts';

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const PUBLIC_UPLOADS_DIR = path.resolve(ROOT_DIR, 'public', 'uploads', 'perfumes');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const DIST_UPLOADS_DIR = path.resolve(DIST_DIR, 'uploads', 'perfumes');
const FIREBASE_CONFIG_PATH = path.resolve(ROOT_DIR, 'firebase-applet-config.json');

fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });

let firebaseWebApiKey = '';
let firebaseProjectId = '';
let firebaseDatabaseId = '(default)';
try {
  const rawConfig = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf-8')) as {
    apiKey?: string;
    projectId?: string;
    firestoreDatabaseId?: string;
  };
  if (typeof rawConfig.apiKey === 'string') {
    firebaseWebApiKey = rawConfig.apiKey.trim();
  }
  if (typeof rawConfig.projectId === 'string') {
    firebaseProjectId = rawConfig.projectId.trim();
  }
  if (typeof rawConfig.firestoreDatabaseId === 'string' && rawConfig.firestoreDatabaseId.trim()) {
    firebaseDatabaseId = rawConfig.firestoreDatabaseId.trim();
  }
} catch {
  firebaseWebApiKey = '';
}

type FirestoreRestValue = {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string | number;
  doubleValue?: number;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: FirestoreRestValue[] };
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
};

interface FirestoreRestDoc {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
}

function decodeFirestoreValue(val: FirestoreRestValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) {
    const n = Number(val.integerValue);
    return Number.isFinite(n) ? n : 0;
  }
  if ('doubleValue' in val) return val.doubleValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    const items = Array.isArray(val.arrayValue?.values) ? val.arrayValue!.values! : [];
    return items.map((item) => decodeFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDoc(docObj: FirestoreRestDoc): { id: string; data: Record<string, unknown> } {
  const id = (docObj.name || '').split('/').pop() || '';
  const data: Record<string, unknown> = {};
  const fields = docObj.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    data[k] = decodeFirestoreValue(v);
  }
  return { id, data };
}

interface PublicCatalogSnapshot {
  perfumes: Array<{ id: string; data: Record<string, unknown> }>;
  reviews: Array<{ id: string; data: Record<string, unknown> }>;
  articles: Array<{ id: string; data: Record<string, unknown> }>;
  storeSettings: Record<string, unknown> | null;
  brandSettings: Record<string, unknown> | null;
  fetchedAt: number;
  quotaLimited?: boolean;
}

const PUBLIC_CATALOG_CACHE_FILE = '/tmp/mh-public-catalog-cache.json';
const PUBLIC_CATALOG_TTL_MS = 5 * 60 * 1000; // 5 minutes shared across ALL visitors
const PUBLIC_CATALOG_429_BACKOFF_MS = 10 * 60 * 1000; // Back off 10 min on Firestore quota 429

let publicCatalogCache: PublicCatalogSnapshot | null = null;
let publicCatalogBackoffUntil = 0;
let publicCatalogInFlight: Promise<PublicCatalogSnapshot | null> | null = null;

try {
  if (fs.existsSync(PUBLIC_CATALOG_CACHE_FILE)) {
    const raw = JSON.parse(fs.readFileSync(PUBLIC_CATALOG_CACHE_FILE, 'utf-8')) as PublicCatalogSnapshot;
    if (
      raw &&
      typeof raw.fetchedAt === 'number' &&
      Array.isArray(raw.perfumes) &&
      raw.perfumes.length > 0
    ) {
      publicCatalogCache = raw;
    }
  }
} catch {
  // Ignore unreadable /tmp cache
}

async function fetchFirestorePublicJson(url: string): Promise<{
  status: number;
  json: unknown;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const json = await res.json().catch(() => null);
    return { status: res.status, json };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFirestorePublicQuery(
  runQueryUrl: string,
  structuredQuery: Record<string, unknown>
): Promise<{ status: number; json: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(runQueryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery }),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, json };
  } finally {
    clearTimeout(timer);
  }
}

async function refreshPublicCatalogFromFirestore(): Promise<PublicCatalogSnapshot | null> {
  if (!firebaseProjectId) return publicCatalogCache;
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseProjectId
  )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents`;
  const runQueryUrl = `${baseUrl}:runQuery`;

  const [perfumesRes, reviewsRes, articlesRes, storeRes, brandRes] = await Promise.all([
    fetchFirestorePublicQuery(runQueryUrl, {
      from: [{ collectionId: 'perfumes' }],
      limit: 200,
    }),
    fetchFirestorePublicQuery(runQueryUrl, {
      from: [{ collectionId: 'reviews' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'approved' },
          op: 'EQUAL',
          value: { booleanValue: true },
        },
      },
      limit: 60,
    }),
    fetchFirestorePublicQuery(runQueryUrl, {
      from: [{ collectionId: 'articles' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'published' },
          op: 'EQUAL',
          value: { booleanValue: true },
        },
      },
      limit: 50,
    }),
    fetchFirestorePublicJson(`${baseUrl}/settings/store`),
    fetchFirestorePublicJson(`${baseUrl}/settings/brand`),
  ]);

  const hitQuota = [perfumesRes, reviewsRes, articlesRes, storeRes, brandRes].some(
    (r) => r.status === 429
  );
  if (hitQuota) {
    publicCatalogBackoffUntil = Date.now() + PUBLIC_CATALOG_429_BACKOFF_MS;
    if (publicCatalogCache) {
      return { ...publicCatalogCache, quotaLimited: true };
    }
    return {
      perfumes: [],
      reviews: [],
      articles: [],
      storeSettings: null,
      brandSettings: null,
      fetchedAt: 0,
      quotaLimited: true,
    };
  }

  const extractQueryList = (res: { status: number; json: unknown }) => {
    if (res.status !== 200 || !Array.isArray(res.json)) return [];
    const docs: FirestoreRestDoc[] = [];
    for (const row of res.json) {
      if (row && typeof row === 'object' && 'document' in row) {
        const docObj = (row as { document?: FirestoreRestDoc }).document;
        if (docObj && docObj.fields) {
          docs.push(docObj);
        }
      }
    }
    return docs.map(decodeFirestoreDoc).filter((d) => Boolean(d.id));
  };

  const extractSingle = (res: { status: number; json: unknown }) => {
    if (res.status !== 200 || !res.json || typeof res.json !== 'object') return null;
    const obj = res.json as FirestoreRestDoc;
    if (!obj.fields) return null;
    return decodeFirestoreDoc(obj).data;
  };

  const nextPerfumes = extractQueryList(perfumesRes);
  const nextReviews = extractQueryList(reviewsRes)
    .filter((r) => r.data.approved === true)
    .slice(0, 60);
  const nextArticles = extractQueryList(articlesRes)
    .filter((a) => a.data.published === true)
    .slice(0, 50);
  const nextStore = extractSingle(storeRes);
  const nextBrand = extractSingle(brandRes);

  const anySucceeded =
    perfumesRes.status === 200 ||
    storeRes.status === 200 ||
    brandRes.status === 200 ||
    reviewsRes.status === 200 ||
    articlesRes.status === 200;

  if (!anySucceeded) {
    publicCatalogBackoffUntil = Date.now() + 60_000;
    return publicCatalogCache;
  }

  const snapshot: PublicCatalogSnapshot = {
    perfumes:
      perfumesRes.status === 200 && (nextPerfumes.length > 0 || !publicCatalogCache?.perfumes.length)
        ? nextPerfumes
        : publicCatalogCache?.perfumes || [],
    reviews: reviewsRes.status === 200 ? nextReviews : publicCatalogCache?.reviews || [],
    articles: articlesRes.status === 200 ? nextArticles : publicCatalogCache?.articles || [],
    storeSettings: storeRes.status === 200 ? nextStore : publicCatalogCache?.storeSettings || null,
    brandSettings: brandRes.status === 200 ? nextBrand : publicCatalogCache?.brandSettings || null,
    fetchedAt: Date.now(),
    quotaLimited: false,
  };

  publicCatalogCache = snapshot;
  publicCatalogBackoffUntil = 0;
  try {
    if (snapshot.perfumes.length > 0) {
      fs.writeFileSync(PUBLIC_CATALOG_CACHE_FILE, JSON.stringify(snapshot), 'utf-8');
    }
  } catch {
    // Ignore disk cache write errors
  }
  return snapshot;
}

async function getSharedPublicCatalog(force = false): Promise<PublicCatalogSnapshot | null> {
  const now = Date.now();
  const isFresh =
    publicCatalogCache &&
    publicCatalogCache.fetchedAt > 0 &&
    publicCatalogCache.perfumes.length > 0 &&
    now - publicCatalogCache.fetchedAt < PUBLIC_CATALOG_TTL_MS;

  if (!force && isFresh) {
    return publicCatalogCache;
  }
  if (!force && now < publicCatalogBackoffUntil) {
    return (
      publicCatalogCache || {
        perfumes: [],
        reviews: [],
        articles: [],
        storeSettings: null,
        brandSettings: null,
        fetchedAt: 0,
        quotaLimited: true,
      }
    );
  }
  if (!publicCatalogInFlight) {
    publicCatalogInFlight = refreshPublicCatalogFromFirestore().finally(() => {
      publicCatalogInFlight = null;
    });
  }
  return publicCatalogInFlight;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractJsonFromModelText(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
    }
    throw new Error('INVALID_AI_JSON_RESPONSE');
  }
}

const GEMINI_TEXT_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

async function generateWithModelFailover<T>(
  fn: (model: (typeof GEMINI_TEXT_MODELS)[number]) => Promise<T>,
  maxRounds = 2
): Promise<T> {
  let lastErr: unknown;
  let attemptIndex = 0;

  for (let round = 0; round < maxRounds; round++) {
    for (const model of GEMINI_TEXT_MODELS) {
      attemptIndex += 1;
      try {
        return await fn(model);
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isPermanent =
          msg === 'MISSING_GEMINI_API_KEY' ||
          msg.includes('403') ||
          msg.includes('API_KEY_INVALID') ||
          msg.includes('PERMISSION_DENIED');
        if (isPermanent) {
          throw err;
        }
        const isLastAttempt =
          round === maxRounds - 1 && model === GEMINI_TEXT_MODELS[GEMINI_TEXT_MODELS.length - 1];
        if (!isLastAttempt) {
          await new Promise((r) => setTimeout(r, Math.min(2400, 750 * attemptIndex)));
        }
      }
    }
  }
  throw lastErr;
}

function normalizeTrilingual(
  value: unknown,
  fallbackAr: string,
  fallbackFr = fallbackAr,
  fallbackEn = fallbackFr
): { ar: string; fr: string; en: string } {
  const obj = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const ar = typeof obj.ar === 'string' && obj.ar.trim() ? obj.ar.trim() : fallbackAr;
  const fr = typeof obj.fr === 'string' && obj.fr.trim() ? obj.fr.trim() : fallbackFr;
  const en = typeof obj.en === 'string' && obj.en.trim() ? obj.en.trim() : fallbackEn;
  return { ar, fr, en };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface VerifiedCaller {
  uid: string;
  email: string;
}

async function verifyFirebaseIdToken(req: Request): Promise<VerifiedCaller | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192 || !firebaseWebApiKey) {
    return null;
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const payload = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = payload.users?.[0];
    if (!user?.localId || !user?.email) {
      return null;
    }
    return {
      uid: user.localId,
      email: user.email.toLowerCase(),
    };
  } catch {
    return null;
  }
}

async function requireVerifiedStaff(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const caller = await verifyFirebaseIdToken(req);
  if (!caller) {
    res.status(401).json({
      error: 'Authentication required. Please sign in to Maison Harmane Studio.',
    });
    return;
  }
  res.locals.caller = caller;
  next();
}

function sanitizeSeoSlug(input: string, fallback = 'maison-harmane-perfume'): string {
  const cleaned = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.webp$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 76);
  return cleaned.length >= 3 ? cleaned : fallback;
}

function isValidWebpBuffer(buf: Buffer): boolean {
  if (buf.length < 16) return false;
  const riff = buf.subarray(0, 4).toString('ascii');
  const webp = buf.subarray(8, 12).toString('ascii');
  return riff === 'RIFF' && webp === 'WEBP';
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === 'MISSING_GEMINI_API_KEY') {
    return {
      status: 503,
      message:
        'مفتاح الذكاء الاصطناعي GEMINI_API_KEY غير مُفعّل بعد في الإعدادات (Settings > Secrets). يرجى إضافته ثم إعادة المحاولة.',
    };
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'مفتاح Gemini API غير صالح أو مرفوض. يرجى التحقق من GEMINI_API_KEY في Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'تم بلوغ حد طلبات الذكاء الاصطناعي مؤقتاً. يرجى الانتظار قليلاً ثم المحاولة مجدداً.',
    };
  }
  if (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.toLowerCase().includes('high demand') ||
    msg.toLowerCase().includes('overloaded')
  ) {
    return {
      status: 503,
      message:
        'خادم الذكاء الاصطناعي يشهد ضغطاً مؤقتاً حالياً. يرجى الضغط على "توليد المقال بالـ AI" مجدداً بعد ثوانٍ قليلة.',
    };
  }
  if (msg === 'INVALID_AI_JSON_RESPONSE') {
    return {
      status: 502,
      message: 'أعاد الذكاء الاصطناعي استجابة غير مكتملة. يرجى الضغط على توليد مرة أخرى.',
    };
  }
  return {
    status: 502,
    message: `تعذّر التوليد بالذكاء الاصطناعي: ${msg.slice(0, 180)}`,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));

  const HASHED_BUNDLE_RE = /-[A-Za-z0-9_-]{8}\.(?:js|css)$/i;
  const UNHASHED_IMAGE_RE = /\.(?:webp|jpe?g|png|svg|avif|ico)$/i;
  const HASHED_IMAGE_RE = /-[A-Za-z0-9_-]{8}\.(?:webp|jpe?g|png|svg|avif|ico)$/i;

  const applyStaticCacheHeaders = (res: Response, filePath: string): void => {
    const normalized = filePath.replace(/\\/g, '/');
    const baseName = path.basename(normalized);

    if (
      normalized.endsWith('.html') ||
      baseName === 'sw.js' ||
      baseName === 'sw-purge.js' ||
      baseName === 'registerSW.js' ||
      baseName === 'manifest.webmanifest'
    ) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return;
    }

    if (HASHED_BUNDLE_RE.test(baseName)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return;
    }

    if (UNHASHED_IMAGE_RE.test(baseName) && !HASHED_IMAGE_RE.test(baseName)) {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      return;
    }
  };

  // Serve uploaded WebP perfume & article images with ETag revalidation (never immutable on unhashed paths)
  app.use(
    '/uploads',
    express.static(path.resolve(ROOT_DIR, 'public', 'uploads'), {
      etag: true,
      maxAge: 0,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.webp')) {
          res.setHeader('Content-Type', 'image/webp');
        }
        res.setHeader('X-Content-Type-Options', 'nosniff');
        applyStaticCacheHeaders(res, filePath);
      },
    })
  );

  // 0) Quota-safe shared public storefront catalog snapshot (1 Firestore refresh / 5 min for ALL visitors)
  app.get('/api/public-catalog', async (_req: Request, res: Response) => {
    try {
      const snapshot = await getSharedPublicCatalog(false);
      if (!snapshot) {
        res.status(503).json({
          perfumes: [],
          reviews: [],
          articles: [],
          storeSettings: null,
          brandSettings: null,
          fetchedAt: 0,
          quotaLimited: false,
        });
        return;
      }
      res.setHeader(
        'Cache-Control',
        snapshot.perfumes.length === 0
          ? 'no-store'
          : snapshot.quotaLimited
            ? 'public, max-age=30, stale-while-revalidate=300'
            : 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
      );
      res.json(snapshot);
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.status(502).json({
        perfumes: publicCatalogCache?.perfumes || [],
        reviews: publicCatalogCache?.reviews || [],
        articles: publicCatalogCache?.articles || [],
        storeSettings: publicCatalogCache?.storeSettings || null,
        brandSettings: publicCatalogCache?.brandSettings || null,
        fetchedAt: publicCatalogCache?.fetchedAt || 0,
        quotaLimited: true,
      });
    }
  });

  // 1) Authenticated WebP Image Upload Endpoint (strict WebP magic-bytes + SEO slug filename)
  app.post('/api/upload-perfume-webp', requireVerifiedStaff, (req: Request, res: Response) => {
    try {
      const body = req.body as {
        webpDataUrl?: unknown;
        seoSlug?: unknown;
        scope?: unknown;
      };

      if (typeof body.webpDataUrl !== 'string') {
        res.status(400).json({ error: 'Missing webpDataUrl string.' });
        return;
      }

      const prefix = 'data:image/webp;base64,';
      if (!body.webpDataUrl.startsWith(prefix)) {
        res.status(400).json({ error: 'Image must be converted to WebP format before upload.' });
        return;
      }

      const base64Data = body.webpDataUrl.slice(prefix.length);
      if (base64Data.length > 2_200_000) {
        res.status(413).json({ error: 'Converted WebP image exceeds 1.5MB limit.' });
        return;
      }

      const buffer = Buffer.from(base64Data, 'base64');
      if (buffer.length < 32 || buffer.length > 1_572_864 || !isValidWebpBuffer(buffer)) {
        res.status(400).json({ error: 'Invalid WebP binary payload.' });
        return;
      }

      const rawSlug = typeof body.seoSlug === 'string' ? body.seoSlug : '';
      const scope =
        body.scope === 'article' ? 'article' : body.scope === 'brand' ? 'brand' : 'perfume';
      const baseSlug = sanitizeSeoSlug(
        rawSlug,
        scope === 'article'
          ? 'maison-harmane-journal'
          : scope === 'brand'
            ? 'maison-harmane-brand'
            : 'maison-harmane-extrait'
      );
      const uniqueSuffix = Date.now().toString(36).slice(-4);
      const fileName = `${baseSlug}-${uniqueSuffix}.webp`;

      const targetPath = path.resolve(PUBLIC_UPLOADS_DIR, fileName);
      if (!targetPath.startsWith(PUBLIC_UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid file destination.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);

      // Mirror into dist/uploads/perfumes if dist exists (production build consistency)
      if (fs.existsSync(DIST_DIR)) {
        fs.mkdirSync(DIST_UPLOADS_DIR, { recursive: true });
        const distTarget = path.resolve(DIST_UPLOADS_DIR, fileName);
        if (distTarget.startsWith(DIST_UPLOADS_DIR + path.sep)) {
          fs.writeFileSync(distTarget, buffer);
        }
      }

      res.json({
        url: `/uploads/perfumes/${fileName}`,
        fileName,
        bytes: buffer.length,
        mimeType: 'image/webp',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      res.status(500).json({ error: msg });
    }
  });

  // 2) Server-Side Gemini AI: Perfume Image & Product SEO Expert Generator
  app.post('/api/ai/perfume-seo', requireVerifiedStaff, async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        name?: unknown;
        sku?: unknown;
        category?: unknown;
        defaultBottle?: unknown;
        inspiredBy?: unknown;
        topAr?: unknown;
        heartAr?: unknown;
        baseAr?: unknown;
        imageBase64?: unknown;
      };

      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
      const sku = typeof body.sku === 'string' ? body.sku.trim().slice(0, 40) : '';
      const category =
        body.category === 'men' || body.category === 'women' || body.category === 'unisex'
          ? body.category
          : 'unisex';
      const defaultBottle = body.defaultBottle === 'beige' ? 'beige' : 'black';
      const inspiredBy =
        typeof body.inspiredBy === 'string' ? body.inspiredBy.trim().slice(0, 120) : '';
      const topAr = typeof body.topAr === 'string' ? body.topAr.trim().slice(0, 240) : '';
      const heartAr = typeof body.heartAr === 'string' ? body.heartAr.trim().slice(0, 240) : '';
      const baseAr = typeof body.baseAr === 'string' ? body.baseAr.trim().slice(0, 240) : '';

      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter the perfume name first.' });
        return;
      }

      const ai = getGeminiClient();

      const promptText = [
        `You are a Senior Luxury Fragrance E-Commerce SEO Specialist for "Maison Harmane | ميزون حرمن" in Morocco (Extrait de Parfum 30%, Cash on Delivery nationwide in Morocco, 30ml / 50ml / 100ml).`,
        `Generate complete, high-ranking SEO metadata for this perfume AND its WebP product image in Arabic (ar), French (fr), and English (en):`,
        `- Perfume Name: ${name}`,
        sku ? `- SKU: ${sku}` : '',
        `- Category: ${category}`,
        `- Bottle Aesthetic: ${defaultBottle === 'beige' ? 'Champagne Beige luxury glass flacon with gold details' : 'Royal Matte Black luxury glass flacon with gold label'}`,
        inspiredBy ? `- Olfactory Direction / Accord Profile: ${inspiredBy}` : '',
        topAr ? `- Top Notes (Arabic input): ${topAr}` : '',
        heartAr ? `- Heart Notes (Arabic input): ${heartAr}` : '',
        baseAr ? `- Base Notes (Arabic input): ${baseAr}` : '',
        `Rules:`,
        `1. seoImageFilename: lowercase ASCII kebab-case slug without extension (e.g. "harmane-amber-extrait-de-parfum-maroc"), 4-7 words max. Never include third-party trademark brand names or words like clone/inspired/dupe.`,
        `2. imageAlt: rich, natural, descriptive Google Images alt text (80-130 chars) mentioning visual bottle look, perfume name, Extrait de Parfum, and Maison Harmane Morocco.`,
        `3. imageTitle: crisp SEO image title attribute (40-70 chars).`,
        `4. imageCaption: refined editorial figcaption for Schema.org ImageObject.`,
        `5. seoTitle: 45-62 chars optimized page title with brand name.`,
        `6. seoDescription: 130-158 chars persuasive Moroccan COD meta description mentioning Extrait de Parfum 30% and nationwide delivery.`,
        `7. marketingHook: 1 concise luxury tagline (max 90 chars) that boosts conversion without unverifiable guarantees.`,
        `8. top, heart, base: If notes were provided in Arabic, keep/refine them and provide accurate luxury French & English translations. If empty, infer authentic olfactory pyramid notes matching this perfume name.`,
        `9. scentFamily: one of "oriental", "woody", "gourmand", "fresh", "floral", "leather".`,
        `10. season: one of "all", "winter", "summer", "night".`,
        `11. longevityScore & sillageScore: integers 3 to 5.`,
        `12. seoKeywords: 6 to 10 targeted Arabic/French/English Moroccan fragrance search keywords (no third-party brand trademarks).`,
      ]
        .filter(Boolean)
        .join('\n');

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (
        typeof body.imageBase64 === 'string' &&
        body.imageBase64.startsWith('data:image/webp;base64,') &&
        body.imageBase64.length < 1_800_000
      ) {
        parts.push({
          inlineData: {
            mimeType: 'image/webp',
            data: body.imageBase64.slice('data:image/webp;base64,'.length),
          },
        });
      }
      parts.push({ text: promptText });

      const trilingualSchema = {
        type: Type.OBJECT,
        properties: {
          ar: { type: Type.STRING },
          fr: { type: Type.STRING },
          en: { type: Type.STRING },
        },
        required: ['ar', 'fr', 'en'],
      };

      const response = await generateWithModelFailover((model) =>
        ai.models.generateContent({
          model,
          contents: { parts },
          config: {
            ...(model === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                seoImageFilename: { type: Type.STRING },
                imageAlt: trilingualSchema,
                imageTitle: trilingualSchema,
                imageCaption: trilingualSchema,
                seoTitle: trilingualSchema,
                seoDescription: trilingualSchema,
                marketingHook: trilingualSchema,
                top: trilingualSchema,
                heart: trilingualSchema,
                base: trilingualSchema,
                scentFamily: { type: Type.STRING },
                season: { type: Type.STRING },
                longevityScore: { type: Type.INTEGER },
                sillageScore: { type: Type.INTEGER },
                seoKeywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'seoImageFilename',
                'imageAlt',
                'imageTitle',
                'imageCaption',
                'seoTitle',
                'seoDescription',
                'marketingHook',
                'top',
                'heart',
                'base',
                'scentFamily',
                'season',
                'longevityScore',
                'sillageScore',
                'seoKeywords',
              ],
            },
          },
        })
      );

      const parsed = extractJsonFromModelText(response.text ?? '{}');
      res.json({
        ...parsed,
        seoImageFilename: sanitizeSeoSlug(
          typeof parsed.seoImageFilename === 'string' ? parsed.seoImageFilename : name,
          sanitizeSeoSlug(name)
        ),
      });
    } catch (err) {
      console.error('[AI Perfume SEO Error]', err instanceof Error ? err.message : err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 3) Server-Side Gemini AI: Complete Trilingual SEO Magazine Article Generator & Editor
  app.post('/api/ai/generate-article', requireVerifiedStaff, async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        topic?: unknown;
        targetKeyword?: unknown;
        availableCatalog?: unknown;
        existingArticle?: {
          slug?: unknown;
          titleAr?: unknown;
          excerptAr?: unknown;
          sectionsSummary?: unknown;
          mode?: unknown;
        };
      };

      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 220) : '';
      const targetKeyword =
        typeof body.targetKeyword === 'string' ? body.targetKeyword.trim().slice(0, 120) : '';
      const catalogHint =
        typeof body.availableCatalog === 'string'
          ? body.availableCatalog.trim().slice(0, 2000)
          : '';
      const existing =
        body.existingArticle && typeof body.existingArticle === 'object'
          ? body.existingArticle
          : null;
      const existingSlug =
        existing && typeof existing.slug === 'string' ? existing.slug.trim().slice(0, 96) : '';
      const existingTitleAr =
        existing && typeof existing.titleAr === 'string' ? existing.titleAr.trim().slice(0, 180) : '';
      const existingSummary =
        existing && typeof existing.sectionsSummary === 'string'
          ? existing.sectionsSummary.trim().slice(0, 1200)
          : '';
      const isImproveMode = Boolean(existing && (existingTitleAr || existingSummary));

      if (topic.length < 4 && !isImproveMode) {
        res.status(400).json({ error: 'يرجى كتابة موضوع المقال (4 أحرف على الأقل).' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        `You are an elite Luxury Fragrance Content Strategist & Technical SEO Expert writing for "Maison Harmane | ميزون حرمن" (Morocco's Extrait de Parfum 30% perfume house — 30ml 50 MAD, 50ml 80 MAD, 100ml 120 MAD, 4-Pack 200 MAD with free nationwide delivery, Cash on Delivery with parcel inspection across Casablanca, Rabat, Marrakech, Tangier, Fes, Agadir).`,
        isImproveMode
          ? `Rewrite, expand, and SEO-upgrade the following existing article in Arabic (ar), French (fr), and English (en) so it ranks #1 on Google Morocco while sounding ultra-luxurious and persuasive:`
          : `Write an authoritative, high-converting, Google-SEO-optimized luxury editorial article in Arabic (ar), French (fr), and English (en) about:`,
        `Topic / Instruction: ${topic || existingTitleAr}`,
        existingTitleAr ? `Current Article Title (AR): ${existingTitleAr}` : '',
        existingSummary ? `Current Draft Outline: ${existingSummary}` : '',
        targetKeyword ? `Primary SEO Keyword: ${targetKeyword}` : '',
        catalogHint
          ? `Available Maison Harmane Perfumes (choose 3-4 matching SKUs strictly from this list for featuredSkus, and naturally mention 2-3 of their exact perfume names inside the section paragraphs for internal linking): ${catalogHint}`
          : '',
        `Requirements:`,
        `- slug: ${existingSlug ? `keep exact slug "${existingSlug}"` : 'clean ASCII kebab-case URL slug (4-8 words, e.g. "best-summer-extrait-perfumes-morocco")'}.`,
        `- category: one of "guide", "seasons", "longevity", "gifting", "niche".`,
        `- readTimeMin: integer 3 to 6.`,
        `- seoTitle: 48-62 chars tailored for Google Search CTR.`,
        `- seoDescription: 130-158 chars compelling meta description.`,
        `- keywords: 6-10 high-intent Moroccan fragrance SEO keywords.`,
        `- sections: exactly 3 well-structured sections, each with a clear H2 heading and a rich, authoritative paragraph (55-85 words per language) with zero HTML tags.`,
        `- faq: 2 to 3 targeted Q&A items tailored for Google FAQPage rich snippets.`,
        `- coverImageAlt: rich SEO alt text describing a luxury editorial fragrance photograph for this article.`,
      ]
        .filter(Boolean)
        .join('\n');

      const trilingualSchema = {
        type: Type.OBJECT,
        properties: {
          ar: { type: Type.STRING },
          fr: { type: Type.STRING },
          en: { type: Type.STRING },
        },
        required: ['ar', 'fr', 'en'],
      };

      const response = await generateWithModelFailover((model) =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            ...(model === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                slug: { type: Type.STRING },
                category: { type: Type.STRING },
                readTimeMin: { type: Type.INTEGER },
                eyebrow: trilingualSchema,
                title: trilingualSchema,
                excerpt: trilingualSchema,
                seoTitle: trilingualSchema,
                seoDescription: trilingualSchema,
                coverImageAlt: trilingualSchema,
                keywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                featuredSkus: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                sections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      heading: trilingualSchema,
                      body: trilingualSchema,
                    },
                    required: ['heading', 'body'],
                  },
                },
                faq: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: trilingualSchema,
                      answer: trilingualSchema,
                    },
                    required: ['question', 'answer'],
                  },
                },
              },
              required: [
                'slug',
                'category',
                'readTimeMin',
                'eyebrow',
                'title',
                'excerpt',
                'seoTitle',
                'seoDescription',
                'coverImageAlt',
                'keywords',
                'featuredSkus',
                'sections',
                'faq',
              ],
            },
          },
        })
      );

      const parsed = extractJsonFromModelText(response.text ?? '{}');
      const allowedCategories = new Set(['guide', 'seasons', 'longevity', 'gifting', 'niche']);
      const safeCategory =
        typeof parsed.category === 'string' && allowedCategories.has(parsed.category)
          ? parsed.category
          : 'guide';
      const safeReadTime =
        typeof parsed.readTimeMin === 'number' && parsed.readTimeMin >= 2 && parsed.readTimeMin <= 12
          ? Math.round(parsed.readTimeMin)
          : 4;
      const safeTitle = normalizeTrilingual(
        parsed.title,
        topic || existingTitleAr || 'دليل العطور الفاخرة في المغرب',
        'Guide Parfumerie de Luxe au Maroc',
        'Luxury Extrait de Parfum Guide in Morocco'
      );
      const safeSections = Array.isArray(parsed.sections)
        ? parsed.sections
            .filter((s) => s && typeof s === 'object')
            .map((s) => {
              const sec = s as Record<string, unknown>;
              return {
                heading: normalizeTrilingual(sec.heading, safeTitle.ar, safeTitle.fr, safeTitle.en),
                body: normalizeTrilingual(sec.body, '', '', ''),
              };
            })
            .filter((s) => s.heading.ar.length > 0 && s.body.ar.length > 0)
        : [];
      const safeFaq = Array.isArray(parsed.faq)
        ? parsed.faq
            .filter((f) => f && typeof f === 'object')
            .map((f) => {
              const item = f as Record<string, unknown>;
              return {
                question: normalizeTrilingual(item.question, '', '', ''),
                answer: normalizeTrilingual(item.answer, '', '', ''),
              };
            })
            .filter((f) => f.question.ar.length > 0 && f.answer.ar.length > 0)
        : [];
      const safeKeywords = Array.isArray(parsed.keywords)
        ? parsed.keywords.filter((k): k is string => typeof k === 'string' && k.trim().length > 0).slice(0, 12)
        : [];
      const safeFeaturedSkus = Array.isArray(parsed.featuredSkus)
        ? parsed.featuredSkus.filter((k): k is string => typeof k === 'string' && k.trim().length > 0).slice(0, 4)
        : [];

      res.json({
        slug: existingSlug
          ? sanitizeSeoSlug(existingSlug, `journal-${Date.now().toString(36)}`)
          : sanitizeSeoSlug(
              typeof parsed.slug === 'string' ? parsed.slug : topic,
              `journal-${Date.now().toString(36)}`
            ),
        category: safeCategory,
        readTimeMin: safeReadTime,
        eyebrow: normalizeTrilingual(
          parsed.eyebrow,
          'مجلة ميزون حرمن',
          'Journal Maison Harmane',
          'Maison Harmane Journal'
        ),
        title: safeTitle,
        excerpt: normalizeTrilingual(parsed.excerpt, safeTitle.ar, safeTitle.fr, safeTitle.en),
        seoTitle: normalizeTrilingual(parsed.seoTitle, safeTitle.ar, safeTitle.fr, safeTitle.en),
        seoDescription: normalizeTrilingual(
          parsed.seoDescription,
          safeTitle.ar,
          safeTitle.fr,
          safeTitle.en
        ),
        coverImageAlt: normalizeTrilingual(
          parsed.coverImageAlt,
          safeTitle.ar,
          safeTitle.fr,
          safeTitle.en
        ),
        keywords: safeKeywords,
        featuredSkus: safeFeaturedSkus,
        sections: safeSections,
        faq: safeFaq,
      });
    } catch (err) {
      console.error('[AI Article Generator Error]', err instanceof Error ? err.message : err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 4) Dynamic Storefront SEO Crawlers (/robots.txt & /sitemap.xml) + Staging Host Protection
  const isOfficialProdHost = (rawHost: string | undefined): boolean => {
    const cleanHost = (rawHost || '').split(':')[0].toLowerCase();
    return cleanHost === 'www.maisonharman.com' || cleanHost === 'maisonharman.com';
  };

  // Prevent staging/backup hosts (workers.dev, run.app, localhost) from being indexed
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!isOfficialProdHost(req.get('host'))) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const host = req.get('host') || 'www.maisonharman.com';
    if (!isOfficialProdHost(host)) {
      res.send('User-agent: *\nDisallow: /\n');
      return;
    }
    const origin = 'https://www.maisonharman.com';
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /checkout',
      'Disallow: /order-confirmation',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
      '',
    ].join('\n');
    res.send(body);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const host = req.get('host') || 'www.maisonharman.com';
    const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
    const origin = isOfficialProdHost(host) ? 'https://www.maisonharman.com' : `${proto}://${host}`;
    const today = new Date().toISOString().slice(0, 10);

    const baseEntries: Array<{ basePath: string; changefreq: string; priority: string }> = [
      { basePath: '/', changefreq: 'daily', priority: '1.0' },
      { basePath: '/journal', changefreq: 'weekly', priority: '0.85' },
      ...SEO_COLLECTION_LANDINGS.map((c) => ({
        basePath: `/collection/${c.slug}`,
        changefreq: 'weekly',
        priority: '0.9',
      })),
      ...PERFUMES.map((p) => ({
        basePath: `/perfume/${getPerfumeSlug(p)}`,
        changefreq: 'weekly',
        priority: '0.85',
      })),
      ...BUILTIN_SEO_ARTICLES.filter((a) => a.published).map((a) => ({
        basePath: `/journal/${a.slug}`,
        changefreq: 'monthly',
        priority: '0.8',
      })),
      ...Object.values(POLICY_ROUTE_PATHS).map((policyPath) => ({
        basePath: policyPath,
        changefreq: 'yearly',
        priority: '0.5',
      })),
    ];

    const urlBlocks: string[] = [];
    for (const entry of baseEntries) {
      const enLoc = entry.basePath === '/' ? `${origin}/` : `${origin}${entry.basePath}`;
      const arLoc = entry.basePath === '/' ? `${origin}/ar` : `${origin}/ar${entry.basePath}`;
      const frLoc = entry.basePath === '/' ? `${origin}/fr` : `${origin}/fr${entry.basePath}`;
      const alternatesXml =
        `<xhtml:link rel="alternate" hreflang="ar-MA" href="${escapeXml(arLoc)}" />` +
        `<xhtml:link rel="alternate" hreflang="fr-MA" href="${escapeXml(frLoc)}" />` +
        `<xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enLoc)}" />` +
        `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(arLoc)}" />`;

      urlBlocks.push(
        `  <url><loc>${escapeXml(arLoc)}</loc>${alternatesXml}<lastmod>${today}</lastmod><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`
      );
      urlBlocks.push(
        `  <url><loc>${escapeXml(frLoc)}</loc>${alternatesXml}<lastmod>${today}</lastmod><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`
      );
      urlBlocks.push(
        `  <url><loc>${escapeXml(enLoc)}</loc>${alternatesXml}<lastmod>${today}</lastmod><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`
      );
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ...urlBlocks,
      '</urlset>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  // 4.5) Direct download endpoints for Claude website-only master specification & official assets bundle
  app.get('/api/download-transfer-guide', (_req: Request, res: Response) => {
    const filePath = path.resolve(
      ROOT_DIR,
      'public',
      'downloads',
      'maison-harmane-claude-website-spec.txt'
    );
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Specification file not found');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.download(filePath, 'maison-harmane-claude-website-spec.txt');
  });

  app.get('/api/download-transfer-pack', (_req: Request, res: Response) => {
    const filePath = path.resolve(
      ROOT_DIR,
      'public',
      'downloads',
      'maison-harmane-claude-website-and-official-assets.zip'
    );
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Assets pack not found');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.download(filePath, 'maison-harmane-claude-website-and-official-assets.zip');
  });

  app.get('/api/download-oussama-answers', (_req: Request, res: Response) => {
    const filePath = path.resolve(
      ROOT_DIR,
      'public',
      'downloads',
      'ajwiba-si-mohamed-l-oussama.md'
    );
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Answers file not found');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.download(filePath, 'ajwiba-si-mohamed-l-oussama.md');
  });

  app.get('/api/download-bait-attayibat-plan', (_req: Request, res: Response) => {
    const filePath = path.resolve(
      ROOT_DIR,
      'public',
      'downloads',
      'bait-attayibat-antigravity-master-plan.md'
    );
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Plan file not found');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.download(filePath, 'bait-attayibat-antigravity-master-plan.md');
  });

  // 5) Permanent 301 Redirects for legacy / old-slug / SKU routes (SEO equity preservation)
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const target = resolveLegacyRedirect(req.path);
    if (target) {
      const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.redirect(301, `${target}${qs}`);
      return;
    }
    next();
  });

  const httpServer = http.createServer(app);

  // Dev vs Production SPA mounting:
  // - Never use static dist/ when running `npm run dev` or when dist/index.html does not exist
  // - Use static dist/ in production (`NODE_ENV=production`, `npm start`, or Cloud Run with built dist/)
  const distIndexHtml = path.join(DIST_DIR, 'index.html');
  const hasBuiltDist = fs.existsSync(distIndexHtml);
  const isDevLifecycle = process.env.npm_lifecycle_event === 'dev';
  const isProdRuntime =
    !isDevLifecycle &&
    hasBuiltDist &&
    (process.env.NODE_ENV === 'production' ||
      process.env.npm_lifecycle_event === 'start' ||
      Boolean(process.env.K_SERVICE));

  if (!isProdRuntime) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
      },
      plugins: [
        {
          name: 'attach-express-ws-server',
          config() {
            return {
              server: {
                allowedHosts: true,
                ws: { server: httpServer },
                hmr: process.env.DISABLE_HMR === 'true' ? false : true,
              },
            };
          },
        },
      ],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const baseProdHtml = fs.readFileSync(distIndexHtml, 'utf-8');
    app.use(
      express.static(DIST_DIR, {
        etag: true,
        maxAge: 0,
        setHeaders: (res, filePath) => {
          applyStaticCacheHeaders(res, filePath);
        },
      })
    );
    app.get('*', (req: Request, res: Response) => {
      const proto =
        (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() ||
        req.protocol ||
        'https';
      const host = req.get('host') || 'www.maisonharman.com';
      const origin = isOfficialProdHost(host) ? 'https://www.maisonharman.com' : `${proto}://${host}`;
      const meta = resolveRouteSeoMeta(req.path, origin);

      if (meta.status === 301 && meta.redirectTo) {
        res.redirect(301, meta.redirectTo);
        return;
      }

      const renderedHtml = injectRouteMetaIntoHtml(baseProdHtml, meta);
      res.status(meta.status);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.send(renderedHtml);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Maison Harmane Storefront server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
