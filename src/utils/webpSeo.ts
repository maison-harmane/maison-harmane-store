import { auth } from '../firebase';
import type {
  BottleColor,
  CategoryId,
  PerfumeScentDirection,
  PerfumeSeason,
  SeoArticleCategory,
  SeoArticleFaq,
  SeoArticleSection,
  TrilingualText,
} from '../types/store';

export interface ConvertedWebpResult {
  webpDataUrl: string;
  originalBytes: number;
  webpBytes: number;
  savingsPct: number;
  width: number;
  height: number;
  originalFormat: string;
}

export interface UploadedWebpResult {
  url: string;
  fileName: string;
  bytes: number;
  mimeType: string;
}

export interface AiPerfumeSeoResponse {
  seoImageFilename: string;
  imageAlt: TrilingualText;
  imageTitle: TrilingualText;
  imageCaption: TrilingualText;
  seoTitle: TrilingualText;
  seoDescription: TrilingualText;
  marketingHook: TrilingualText;
  top: TrilingualText;
  heart: TrilingualText;
  base: TrilingualText;
  scentFamily: PerfumeScentDirection;
  season: PerfumeSeason;
  longevityScore: number;
  sillageScore: number;
  seoKeywords: string[];
}

export interface AiArticleResponse {
  slug: string;
  category: SeoArticleCategory;
  readTimeMin: number;
  eyebrow: TrilingualText;
  title: TrilingualText;
  excerpt: TrilingualText;
  seoTitle: TrilingualText;
  seoDescription: TrilingualText;
  coverImageAlt: TrilingualText;
  keywords: string[];
  featuredSkus: string[];
  sections: SeoArticleSection[];
  faq: SeoArticleFaq[];
}

export interface FragranceNotePreset {
  id: string;
  layer: 'top' | 'heart' | 'base';
  ar: string;
  fr: string;
  en: string;
}

export const FRAGRANCE_NOTE_PRESETS: FragranceNotePreset[] = [
  // Top Notes
  { id: 'bergamot', layer: 'top', ar: 'برغموت', fr: 'Bergamote', en: 'Bergamot' },
  { id: 'saffron', layer: 'top', ar: 'زعفران', fr: 'Safran', en: 'Saffron' },
  { id: 'lemon', layer: 'top', ar: 'ليمون صقلي', fr: 'Citron de Sicile', en: 'Sicilian Lemon' },
  { id: 'pink-pepper', layer: 'top', ar: 'فلفل وردي', fr: 'Poivre Rose', en: 'Pink Pepper' },
  { id: 'lavender', layer: 'top', ar: 'خزامى', fr: 'Lavande', en: 'Lavender' },
  { id: 'pineapple', layer: 'top', ar: 'أناناس', fr: 'Ananas', en: 'Pineapple' },
  { id: 'cardamom', layer: 'top', ar: 'هيل', fr: 'Cardamome', en: 'Cardamom' },
  { id: 'apple', layer: 'top', ar: 'تفاح أخضر', fr: 'Pomme Verte', en: 'Green Apple' },
  { id: 'mandarin', layer: 'top', ar: 'يوسفي', fr: 'Mandarine', en: 'Mandarin' },
  { id: 'cinnamon', layer: 'top', ar: 'قرفة', fr: 'Cannelle', en: 'Cinnamon' },
  // Heart Notes
  { id: 'rose', layer: 'heart', ar: 'ورد تركي', fr: 'Rose Turque', en: 'Turkish Rose' },
  { id: 'jasmine', layer: 'heart', ar: 'ياسمين سامباك', fr: 'Jasmin Sambac', en: 'Jasmine Sambac' },
  { id: 'orange-blossom', layer: 'heart', ar: 'زهر البرتقال', fr: 'Fleur d’Oranger', en: 'Orange Blossom' },
  { id: 'amber', layer: 'heart', ar: 'عنبر ذهبي', fr: 'Ambre Doré', en: 'Golden Amber' },
  { id: 'honey', layer: 'heart', ar: 'عسل طبيعي', fr: 'Miel', en: 'Honey' },
  { id: 'coffee', layer: 'heart', ar: 'قهوة محمّصة', fr: 'Café Torréfié', en: 'Roasted Coffee' },
  { id: 'iris', layer: 'heart', ar: 'سوسن', fr: 'Iris', en: 'Iris' },
  { id: 'praline', layer: 'heart', ar: 'برالين', fr: 'Praliné', en: 'Praline' },
  { id: 'dates', layer: 'heart', ar: 'تمر فاخر', fr: 'Dattes', en: 'Dates' },
  { id: 'incense', layer: 'heart', ar: 'بخور ملكي', fr: 'Encens Royal', en: 'Royal Incense' },
  // Base Notes
  { id: 'oud', layer: 'base', ar: 'عود كمبودي', fr: 'Oud du Cambodge', en: 'Cambodian Oud' },
  { id: 'vanilla', layer: 'base', ar: 'فانيليا مدغشقر', fr: 'Vanille de Madagascar', en: 'Madagascar Vanilla' },
  { id: 'musk', layer: 'base', ar: 'مسك أبيض', fr: 'Musc Blanc', en: 'White Musk' },
  { id: 'sandalwood', layer: 'base', ar: 'خشب الصندل', fr: 'Bois de Santal', en: 'Sandalwood' },
  { id: 'tonka', layer: 'base', ar: 'حبوب التونكا', fr: 'Fève Tonka', en: 'Tonka Bean' },
  { id: 'leather', layer: 'base', ar: 'جلد فاخر', fr: 'Cuir Noble', en: 'Fine Leather' },
  { id: 'patchouli', layer: 'base', ar: 'باتشولي', fr: 'Patchouli', en: 'Patchouli' },
  { id: 'cedar', layer: 'base', ar: 'خشب الأرز', fr: 'Bois de Cèdre', en: 'Cedarwood' },
  { id: 'tobacco', layer: 'base', ar: 'أوراق التبغ', fr: 'Feuilles de Tabac', en: 'Tobacco Leaf' },
  { id: 'ambroxan', layer: 'base', ar: 'أمبروكسان', fr: 'Ambroxan', en: 'Ambroxan' },
];

export function slugifySeoFile(text: string, fallback = 'maison-harmane-perfume'): string {
  const cleaned = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.webp$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return cleaned.length >= 3 ? cleaned : fallback;
}

/**
 * Converts any uploaded PNG, JPG, JPEG, or WebP image File directly into a
 * crisp, SEO-ready compressed WebP data URL right in the browser.
 */
export async function convertImageFileToWebp(
  file: File,
  maxDimension = 1000,
  quality = 0.84
): Promise<ConvertedWebpResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('يرجى اختيار ملف صورة صالح (PNG / JPG / WebP).');
  }

  const originalFormat = (file.type.split('/')[1] || 'image').toUpperCase();
  const originalBytes = file.size;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذّر قراءة الصورة المختارة.'));
      el.src = objectUrl;
    });

    const ratio = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * ratio));
    const height = Math.max(1, Math.round(img.height * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    const webpDataUrl = canvas.toDataURL('image/webp', quality);
    if (!webpDataUrl.startsWith('data:image/webp;base64,')) {
      throw new Error('المتصفح الحالي لا يدعم التحويل إلى WebP.');
    }

    const base64Len = webpDataUrl.length - 'data:image/webp;base64,'.length;
    const webpBytes = Math.round((base64Len * 3) / 4);
    const savingsPct =
      originalBytes > 0
        ? Math.max(0, Math.round(((originalBytes - webpBytes) / originalBytes) * 100))
        : 0;

    return {
      webpDataUrl,
      originalBytes,
      webpBytes,
      savingsPct,
      width,
      height,
      originalFormat,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function getAuthHeaders(forceRefresh = false): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('يرجى تسجيل الدخول في تطبيق الإدارة أولاً.');
  }
  const token = await user.getIdToken(forceRefresh);
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function fetchAuthedApi(url: string, body: unknown): Promise<Response> {
  const headers = await getAuthHeaders(false);
  let res = await fetch(url, {
    method: 'POST',
    headers,
    cache: 'no-store',
    body: JSON.stringify(body),
  });
  if (res.status === 401 && auth.currentUser) {
    const refreshedHeaders = await getAuthHeaders(true);
    res = await fetch(url, {
      method: 'POST',
      headers: refreshedHeaders,
      cache: 'no-store',
      body: JSON.stringify(body),
    });
  }
  return res;
}

async function parseApiResponse<T>(res: Response, fallbackError: string): Promise<T> {
  const raw = await res.text();
  let parsed: (T & { error?: string }) | null = null;
  if (raw.trim().length > 0) {
    try {
      parsed = JSON.parse(raw) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }
  if (!res.ok) {
    throw new Error(parsed?.error || `${fallbackError} (HTTP ${res.status})`);
  }
  if (!parsed) {
    const trimmed = raw.trim().toLowerCase();
    if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) {
      throw new Error(
        'تعذّر الوصول إلى خادم الذكاء الاصطناعي حالياً (استجابة غير صالحة من الخادم). أعد تحديث الصفحة ثم حاول مرة أخرى.'
      );
    }
    throw new Error(fallbackError);
  }
  return parsed;
}

export async function uploadWebpToServer(params: {
  webpDataUrl: string;
  seoSlug: string;
  scope?: 'perfume' | 'article' | 'brand';
}): Promise<UploadedWebpResult> {
  const res = await fetchAuthedApi('/api/upload-perfume-webp', params);
  return parseApiResponse<UploadedWebpResult>(res, 'فشل رفع صورة WebP إلى الخادم.');
}

export async function generatePerfumeSeoWithAi(params: {
  name: string;
  sku?: string;
  category: Exclude<CategoryId, 'all'>;
  defaultBottle: BottleColor;
  inspiredBy?: string;
  topAr?: string;
  heartAr?: string;
  baseAr?: string;
  imageBase64?: string;
}): Promise<AiPerfumeSeoResponse> {
  const res = await fetchAuthedApi('/api/ai/perfume-seo', params);
  return parseApiResponse<AiPerfumeSeoResponse>(
    res,
    'تعذّر توليد تفاصيل الـ SEO عبر الذكاء الاصطناعي.'
  );
}

export async function generateSeoArticleWithAi(params: {
  topic: string;
  targetKeyword?: string;
  availableCatalog?: string;
  existingArticle?: {
    slug?: string;
    titleAr?: string;
    excerptAr?: string;
    sectionsSummary?: string;
  };
}): Promise<AiArticleResponse> {
  const res = await fetchAuthedApi('/api/ai/generate-article', params);
  return parseApiResponse<AiArticleResponse>(
    res,
    'تعذّر توليد مقال الـ SEO عبر الذكاء الاصطناعي.'
  );
}

export function formatBytesReadable(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
