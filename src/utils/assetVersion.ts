export const BUILD_VERSION: string =
  typeof __BUILD_VERSION__ === 'string' && __BUILD_VERSION__.trim()
    ? __BUILD_VERSION__.trim()
    : '2';

const HASHED_ASSET_RE = /-[A-Za-z0-9_-]{8}\.(?:webp|jpe?g|png|svg|avif|ico)(?:$|[?#])/i;
const LOCAL_IMAGE_EXT_RE = /\.(?:webp|jpe?g|png|svg|avif|ico)(?:$|[?#])/i;

/**
 * Appends `?v=<BUILD_VERSION>` to local unhashed image URLs so browsers that
 * previously cached them with a long max-age immediately fetch fresh files.
 */
export function withBuildVersion(url: string): string;
export function withBuildVersion(url: string | undefined): string | undefined;
export function withBuildVersion(url?: string): string | undefined {
  if (!url) return url;
  const trimmed = url.trim();
  if (!trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('//')) return trimmed;
  if (!LOCAL_IMAGE_EXT_RE.test(trimmed)) return trimmed;
  if (HASHED_ASSET_RE.test(trimmed)) return trimmed;

  const hashIdx = trimmed.indexOf('#');
  const hashPart = hashIdx >= 0 ? trimmed.slice(hashIdx) : '';
  const withoutHash = hashIdx >= 0 ? trimmed.slice(0, hashIdx) : trimmed;

  const queryIdx = withoutHash.indexOf('?');
  const pathPart = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;
  const queryPart = queryIdx >= 0 ? withoutHash.slice(queryIdx + 1) : '';

  const params = new URLSearchParams(queryPart);
  params.set('v', BUILD_VERSION);
  return `${pathPart}?${params.toString()}${hashPart}`;
}
