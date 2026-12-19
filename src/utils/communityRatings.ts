import type { Perfume } from '../types/store';

export type LongevityBucket = 'moderate' | 'long' | 'eternal';
export type SillageBucket = 'intimate' | 'noticeable' | 'strong';

export interface PerfumeVoteSummary {
  longevity: Record<LongevityBucket, number>;
  sillage: Record<SillageBucket, number>;
  userLongevity: LongevityBucket | null;
  userSillage: SillageBucket | null;
}

interface StoredVotesMap {
  [sku: string]: {
    longevity?: LongevityBucket;
    sillage?: SillageBucket;
  };
}

const STORAGE_KEY = 'mh_community_perf_votes_v1';

function readStoredVotes(): StoredVotesMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StoredVotesMap) : {};
  } catch {
    return {};
  }
}

function writeStoredVotes(map: StoredVotesMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Deterministic baseline calibrated to each creation's Extrait 30% longevityScore & sillageScore
 * combined with the visitor's own saved vote.
 */
export function getPerfumePerformanceSummary(perfume: Perfume): PerfumeVoteSummary {
  const seed = perfume.sku
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const lonScore = perfume.longevityScore ?? 4;
  const silScore = perfume.sillageScore ?? 4;

  const baseLon: Record<LongevityBucket, number> = {
    moderate: lonScore <= 3 ? 14 + (seed % 5) : 5 + (seed % 4),
    long: lonScore === 4 ? 32 + (seed % 9) : 22 + (seed % 7),
    eternal: lonScore >= 5 ? 46 + (seed % 14) : lonScore === 4 ? 26 + (seed % 8) : 11 + (seed % 5),
  };

  const baseSil: Record<SillageBucket, number> = {
    intimate: silScore <= 3 ? 16 + (seed % 5) : 6 + (seed % 4),
    noticeable: silScore === 4 ? 35 + (seed % 9) : 24 + (seed % 7),
    strong: silScore >= 5 ? 44 + (seed % 12) : silScore === 4 ? 23 + (seed % 8) : 9 + (seed % 5),
  };

  const stored = readStoredVotes()[perfume.sku] || {};
  if (stored.longevity) {
    baseLon[stored.longevity] += 1;
  }
  if (stored.sillage) {
    baseSil[stored.sillage] += 1;
  }

  return {
    longevity: baseLon,
    sillage: baseSil,
    userLongevity: stored.longevity ?? null,
    userSillage: stored.sillage ?? null,
  };
}

export function submitPerfumePerformanceVote(
  sku: string,
  dimension: 'longevity' | 'sillage',
  bucket: LongevityBucket | SillageBucket
): void {
  const all = readStoredVotes();
  const current = all[sku] || {};
  if (dimension === 'longevity') {
    all[sku] = { ...current, longevity: bucket as LongevityBucket };
  } else {
    all[sku] = { ...current, sillage: bucket as SillageBucket };
  }
  writeStoredVotes(all);
}
