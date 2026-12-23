export type UnifiedImageMode = 'transparent' | 'photo';

export interface UnifiedPerfumeImageResult {
  mode: UnifiedImageMode;
  src: string;
}

let perfumeImagesSynced = false;
let perfumeImagesSyncVersion = 0;
const syncListeners = new Set<() => void>();

export function isPerfumeImagesSynced(): boolean {
  return perfumeImagesSynced;
}

export function getPerfumeImagesSyncVersion(): number {
  return perfumeImagesSyncVersion;
}

export function markPerfumeImagesSynced(): void {
  perfumeImagesSynced = true;
  perfumeImagesSyncVersion += 1;
  syncListeners.forEach((listener) => listener());
}

export function subscribePerfumeImagesSynced(listener: () => void): () => void {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

if (typeof window !== 'undefined') {
  window.setTimeout(() => {
    markPerfumeImagesSynced();
  }, 1800);
}

const MAX_CACHE_ENTRIES = 90;
const resultCache = new Map<string, UnifiedPerfumeImageResult>();
const inFlightCache = new Map<string, Promise<UnifiedPerfumeImageResult>>();

function rememberResult(
  key: string,
  value: UnifiedPerfumeImageResult
): UnifiedPerfumeImageResult {
  if (resultCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = resultCache.keys().next().value;
    if (oldestKey) resultCache.delete(oldestKey);
  }
  resultCache.set(key, value);
  return value;
}

export function getCachedUnifiedPerfumeImage(
  src: string | undefined
): UnifiedPerfumeImageResult | null {
  if (!src) return null;
  return resultCache.get(src) ?? null;
}

function isSameOriginOrData(src: string): boolean {
  if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/')) {
    return true;
  }
  if (typeof window === 'undefined') return false;
  try {
    const parsed = new URL(src, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

function loadImageForCanvas(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!isSameOriginOrData(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Non-destructive perfume image analyzer:
 * - Never erases or alters any opaque pixels (so dark bottles on dark backgrounds
 *   or light bottles on light backgrounds are always 100% intact).
 * - If the image is already a transparent cutout (PNG/WebP with alpha), trims
 *   only excess empty transparent margins so the bottle stands cleanly on the
 *   unified LuxuryStudioStage plinth at the exact same scale as default bottles.
 * - If the image has an opaque background, keeps it completely intact in 'photo'
 *   mode with gentle studio edge harmonization.
 */
function processLoadedImage(
  originalSrc: string,
  img: HTMLImageElement
): UnifiedPerfumeImageResult {
  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(16, Math.round(img.naturalWidth * scale));
  const h = Math.max(16, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { mode: 'photo', src: originalSrc };
  }

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch {
    // Tainted canvas (CORS blocked on external URL) -> display intact
    return { mode: 'photo', src: originalSrc };
  }

  const data = imageData.data;

  // Detect whether the uploaded image already has a transparent background
  const inset = Math.min(2, Math.floor(Math.min(w, h) / 16));
  const cornerCoords = [
    [inset, inset],
    [w - 1 - inset, inset],
    [inset, h - 1 - inset],
    [w - 1 - inset, h - 1 - inset],
  ];
  let transparentCorners = 0;
  for (const [cx, cy] of cornerCoords) {
    const a = data[(cy * w + cx) * 4 + 3];
    if (a < 45) transparentCorners += 1;
  }

  let borderSampleCount = 0;
  let borderTransparentCount = 0;
  const stepX = Math.max(1, Math.floor(w / 80));
  const stepY = Math.max(1, Math.floor(h / 80));

  const sampleBorderAlpha = (x: number, y: number) => {
    const a = data[(y * w + x) * 4 + 3];
    borderSampleCount += 1;
    if (a < 210) {
      borderTransparentCount += 1;
    }
  };

  for (let x = inset; x < w - inset; x += stepX) {
    sampleBorderAlpha(x, inset);
    sampleBorderAlpha(x, h - 1 - inset);
  }
  for (let y = inset; y < h - inset; y += stepY) {
    sampleBorderAlpha(inset, y);
    sampleBorderAlpha(w - 1 - inset, y);
  }

  const isTransparentCutout =
    transparentCorners >= 3 ||
    (borderSampleCount > 0 && borderTransparentCount / borderSampleCount >= 0.3);

  if (!isTransparentCutout) {
    // Keep opaque images 100% intact without erasing any pixels
    return { mode: 'photo', src: originalSrc };
  }

  // Transparent cutout detected: trim empty transparent margins (ignoring faint border
  // dust/shadow haze < 48 alpha) so uploaded bottles stand at full natural scale on the plinth.
  const minRowSolidPixels = Math.max(2, Math.floor(w * 0.008));
  const minColSolidPixels = Math.max(2, Math.floor(h * 0.008));
  const rowCounts = new Uint16Array(h);
  const colCounts = new Uint16Array(w);

  for (let y = 0; y < h; y += 1) {
    const rowOffset = y * w;
    for (let x = 0; x < w; x += 1) {
      const a = data[(rowOffset + x) * 4 + 3];
      if (a >= 48) {
        rowCounts[y] += 1;
        colCounts[x] += 1;
      }
    }
  }

  let minY = 0;
  while (minY < h && rowCounts[minY] < minRowSolidPixels) minY += 1;
  let maxY = h - 1;
  while (maxY > minY && rowCounts[maxY] < minRowSolidPixels) maxY -= 1;

  let minX = 0;
  while (minX < w && colCounts[minX] < minColSolidPixels) minX += 1;
  let maxX = w - 1;
  while (maxX > minX && colCounts[maxX] < minColSolidPixels) maxX -= 1;

  // Preserve soft anti-aliased edge pixels cleanly
  const edgeSafety = 3;
  minX = Math.max(0, minX - edgeSafety);
  minY = Math.max(0, minY - edgeSafety);
  maxX = Math.min(w - 1, maxX + edgeSafety);
  maxY = Math.min(h - 1, maxY + edgeSafety);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const hasSignificantEmptyMargin =
    cropW > 0 &&
    cropH > 0 &&
    cropW >= w * 0.12 &&
    cropH >= h * 0.15 &&
    (cropW < w * 0.96 || cropH < h * 0.96);

  if (!hasSignificantEmptyMargin) {
    return { mode: 'transparent', src: originalSrc };
  }

  const pad = Math.max(2, Math.round(Math.max(cropW, cropH) * 0.012));
  const outCanvas = document.createElement('canvas');
  outCanvas.width = cropW + pad * 2;
  outCanvas.height = cropH + pad * 2;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    return { mode: 'transparent', src: originalSrc };
  }

  outCtx.clearRect(0, 0, outCanvas.width, outCanvas.height);
  outCtx.drawImage(canvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);

  let dataUrl = '';
  try {
    dataUrl = outCanvas.toDataURL('image/webp', 0.94);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = outCanvas.toDataURL('image/png');
    }
  } catch {
    dataUrl = outCanvas.toDataURL('image/png');
  }

  if (!dataUrl || dataUrl.length < 100) {
    return { mode: 'transparent', src: originalSrc };
  }

  return { mode: 'transparent', src: dataUrl };
}

export function analyzeAndUnifyPerfumeImage(
  src: string
): Promise<UnifiedPerfumeImageResult> {
  const cached = resultCache.get(src);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightCache.get(src);
  if (existing) return existing;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve({ mode: 'photo', src });
  }

  const promise = (async () => {
    try {
      const img = await loadImageForCanvas(src);
      if (!img) {
        return rememberResult(src, { mode: 'photo', src });
      }
      const processed = processLoadedImage(src, img);
      return rememberResult(src, processed);
    } catch {
      return rememberResult(src, { mode: 'photo', src });
    } finally {
      inFlightCache.delete(src);
    }
  })();

  inFlightCache.set(src, promise);
  return promise;
}
