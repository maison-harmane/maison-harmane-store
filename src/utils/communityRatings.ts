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
 * Returns strictly genuine saved visitor votes (zero synthetic or seeded baseline counts).
 */
export function getPerfumePerformanceSummary(perfume: Perfume): PerfumeVoteSummary {
  const baseLon: Record<LongevityBucket, number> = {
    moderate: 0,
    long: 0,
    eternal: 0,
  };

  const baseSil: Record<SillageBucket, number> = {
    intimate: 0,
    noticeable: 0,
    strong: 0,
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
