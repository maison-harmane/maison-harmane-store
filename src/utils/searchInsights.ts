export interface MissingSearchEntry {
  query: string;
  count: number;
  lastSeenAt: string;
  source: 'search' | 'matcher';
}

export interface ProductDemandEntry {
  sku: string;
  name: string;
  views: number;
  cartAdds: number;
  lastViewedAt: string;
}

export interface SearchInsightsSnapshot {
  missingSearches: MissingSearchEntry[];
  productDemand: ProductDemandEntry[];
}

const INSIGHTS_KEY = 'mh_owner_demand_insights_v1';

function readSnapshot(): SearchInsightsSnapshot {
  if (typeof window === 'undefined') {
    return { missingSearches: [], productDemand: [] };
  }
  try {
    const raw = window.localStorage.getItem(INSIGHTS_KEY);
    if (!raw) return { missingSearches: [], productDemand: [] };
    const parsed = JSON.parse(raw) as Partial<SearchInsightsSnapshot>;
    return {
      missingSearches: Array.isArray(parsed.missingSearches)
        ? parsed.missingSearches
        : [],
      productDemand: Array.isArray(parsed.productDemand)
        ? parsed.productDemand
        : [],
    };
  } catch {
    return { missingSearches: [], productDemand: [] };
  }
}

function writeSnapshot(snapshot: SearchInsightsSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INSIGHTS_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordMissingSearch(
  rawQuery: string,
  source: 'search' | 'matcher'
): void {
  const clean = rawQuery.trim().replace(/\s+/g, ' ').slice(0, 80);
  if (clean.length < 3) return;
  const normalizedKey = clean.toLowerCase();
  const snapshot = readSnapshot();
  const now = new Date().toISOString().slice(0, 10);

  const existing = snapshot.missingSearches.find(
    (entry) => entry.query.toLowerCase() === normalizedKey
  );
  if (existing) {
    existing.count += 1;
    existing.lastSeenAt = now;
  } else {
    snapshot.missingSearches.unshift({
      query: clean,
      count: 1,
      lastSeenAt: now,
      source,
    });
  }

  snapshot.missingSearches = snapshot.missingSearches
    .sort((a, b) => b.count - a.count)
    .slice(0, 60);
  writeSnapshot(snapshot);
}

export function recordPerfumeView(sku: string, name: string): void {
  if (!sku) return;
  const snapshot = readSnapshot();
  const now = new Date().toISOString().slice(0, 10);
  const existing = snapshot.productDemand.find((p) => p.sku === sku);
  if (existing) {
    existing.views += 1;
    existing.lastViewedAt = now;
  } else {
    snapshot.productDemand.push({
      sku,
      name,
      views: 1,
      cartAdds: 0,
      lastViewedAt: now,
    });
  }
  snapshot.productDemand = snapshot.productDemand
    .sort((a, b) => b.views - a.views)
    .slice(0, 45);
  writeSnapshot(snapshot);
}

export function recordPerfumeCartAdd(sku: string, name: string): void {
  if (!sku) return;
  const snapshot = readSnapshot();
  const now = new Date().toISOString().slice(0, 10);
  const existing = snapshot.productDemand.find((p) => p.sku === sku);
  if (existing) {
    existing.cartAdds += 1;
    existing.lastViewedAt = now;
  } else {
    snapshot.productDemand.push({
      sku,
      name,
      views: 1,
      cartAdds: 1,
      lastViewedAt: now,
    });
  }
  writeSnapshot(snapshot);
}

export function getSearchInsightsSnapshot(): SearchInsightsSnapshot {
  return readSnapshot();
}

export function clearSearchInsights(): void {
  writeSnapshot({ missingSearches: [], productDemand: [] });
}

export function exportSearchInsightsCsv(): string {
  const snap = readSnapshot();
  const rows: string[] = [
    'Section,QueryOrPerfume,CountOrViews,CartAdds,SourceOrSku,LastDate',
  ];
  for (const m of snap.missingSearches) {
    rows.push(
      `MissingSearch,"${m.query.replace(/"/g, '""')}",${m.count},0,${m.source},${m.lastSeenAt}`
    );
  }
  for (const p of snap.productDemand) {
    rows.push(
      `ProductDemand,"${p.name.replace(/"/g, '""')}",${p.views},${p.cartAdds},${p.sku},${p.lastViewedAt}`
    );
  }
  return rows.join('\n');
}
