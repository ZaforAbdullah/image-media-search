import type { AnalyticsSnapshot } from "./types";

interface AnalyticsStore {
  totalSearches: number;
  queryTimes: number[];
  keywords: Map<string, number>;
}

const store: AnalyticsStore = {
  totalSearches: 0,
  queryTimes: [],
  keywords: new Map(),
};

export function recordSearch(query: string, durationMs: number): void {
  store.totalSearches += 1;

  store.queryTimes.push(durationMs);
  if (store.queryTimes.length > 200) store.queryTimes.shift();

  if (query.trim()) {
    const words = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 2);
    for (const word of words) {
      store.keywords.set(word, (store.keywords.get(word) ?? 0) + 1);
    }
  }
}

export function getSnapshot(): AnalyticsSnapshot {
  const times = store.queryTimes;
  const avgQueryTimeMs =
    times.length > 0
      ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
      : 0;

  const topKeywords = [...store.keywords.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([keyword, count]) => ({ keyword, count }));

  return {
    totalSearches: store.totalSearches,
    avgQueryTimeMs,
    topKeywords,
    recentQueryTimes: [...times].slice(-20),
  };
}
