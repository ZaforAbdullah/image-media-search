
import type {
  ProcessedMediaItem,
  SearchParams,
  SearchResponse,
  SearchResultItem,
} from "./types";
import { tokenize } from "./preprocessor";

type TokenIndex = Map<string, Map<string, number>>;

const SCORE = {
  bildnummer: 5.0,
  suchtext: 3.0,
  fotografen: 2.0,
  prefixModifier: 0.7,
};

// Binary search: first index where arr[i] >= target
function lowerBound(arr: string[], target: string): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function generateHighlight(suchtext: string, query: string): string {
  const queryTokens = tokenize(query);
  if (!queryTokens.length) return suchtext.slice(0, 160);

  const lower = suchtext.toLowerCase();
  let bestPos = -1;

  for (const token of queryTokens) {
    const pos = lower.indexOf(token);
    if (pos !== -1 && (bestPos === -1 || pos < bestPos)) bestPos = pos;
  }

  if (bestPos === -1) return suchtext.slice(0, 160);

  const start = Math.max(0, bestPos - 40);
  const end = Math.min(suchtext.length, bestPos + 120);
  return (start > 0 ? "…" : "") + suchtext.slice(start, end) + (end < suchtext.length ? "…" : "");
}

function compareDates(a: ProcessedMediaItem, b: ProcessedMediaItem, sort: "asc" | "desc"): number {
  const aDate = a.datumISO ?? "";
  const bDate = b.datumISO ?? "";
  const cmp = aDate < bDate ? -1 : aDate > bDate ? 1 : 0;
  return sort === "asc" ? cmp : -cmp;
}

export class SearchEngine {
  private items: ProcessedMediaItem[] = [];
  private tokenIndex: TokenIndex = new Map();
  private sortedTokens: string[] = [];

  get itemCount(): number {
    return this.items.length;
  }

  initialize(items: ProcessedMediaItem[]): void {
    this.items = items;
    this.buildIndex();
  }

  appendItem(item: ProcessedMediaItem): void {
    this.items.push(item);
    this.indexItem(item);
    this.sortedTokens = [...this.tokenIndex.keys()].sort();
  }

  private buildIndex(): void {
    this.tokenIndex.clear();
    for (const item of this.items) this.indexItem(item);
    this.sortedTokens = [...this.tokenIndex.keys()].sort();
  }

  private indexItem(item: ProcessedMediaItem): void {
    this.addToken(item.tokens.bildnummer.toLowerCase(), item.id, SCORE.bildnummer);
    for (const token of item.tokens.fotografen) this.addToken(token, item.id, SCORE.fotografen);
    for (const token of item.tokens.suchtext) this.addToken(token, item.id, SCORE.suchtext);
  }

  private addToken(token: string, id: string, score: number): void {
    if (!this.tokenIndex.has(token)) this.tokenIndex.set(token, new Map());
    const existing = this.tokenIndex.get(token)!.get(id) ?? 0;
    this.tokenIndex.get(token)!.set(id, Math.max(existing, score));
  }

  search(params: SearchParams): Omit<SearchResponse, "queryTimeMs"> {
    const scores = new Map<string, number>();

    if (params.q?.trim()) {
      for (const qToken of tokenize(params.q)) {
        const exactMap = this.tokenIndex.get(qToken);
        if (exactMap) {
          for (const [id, score] of exactMap) {
            scores.set(id, (scores.get(id) ?? 0) + score);
          }
        }

        // Prefix matches via binary search
        const startIdx = lowerBound(this.sortedTokens, qToken);
        for (let i = startIdx; i < this.sortedTokens.length; i++) {
          const indexToken = this.sortedTokens[i];
          if (!indexToken.startsWith(qToken)) break;
          if (indexToken === qToken) continue;

          const prefixMap = this.tokenIndex.get(indexToken)!;
          for (const [id, score] of prefixMap) {
            scores.set(id, (scores.get(id) ?? 0) + score * SCORE.prefixModifier);
          }
        }
      }
    }

    let candidates: ProcessedMediaItem[] = params.q?.trim()
      ? this.items.filter((item) => (scores.get(item.id) ?? 0) > 0)
      : [...this.items];

    if (params.credit) {
      const creditLower = params.credit.toLowerCase();
      candidates = candidates.filter(
        (item) =>
          item.fotografen.toLowerCase().includes(creditLower) ||
          item.credit.toLowerCase().includes(creditLower)
      );
    }

    if (params.dateFrom) {
      candidates = candidates.filter(
        (item) => item.datumISO != null && item.datumISO >= params.dateFrom!
      );
    }

    if (params.dateTo) {
      candidates = candidates.filter(
        (item) => item.datumISO != null && item.datumISO <= params.dateTo!
      );
    }

    if (params.restrictions?.length) {
      candidates = candidates.filter((item) =>
        params.restrictions!.some((r) => item.restrictions.includes(r))
      );
    }

    const sortDir = params.sort ?? "desc";
    if (params.q?.trim()) {
      candidates.sort((a, b) => {
        const diff = (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0);
        return diff !== 0 ? diff : compareDates(a, b, sortDir);
      });
    } else {
      candidates.sort((a, b) => compareDates(a, b, sortDir));
    }

    const total = candidates.length;
    const pageSize = Math.min(Math.max(params.pageSize ?? 12, 1), 100);
    const page = Math.max(params.page ?? 1, 1);
    const start = (page - 1) * pageSize;
    const pageItems = candidates.slice(start, start + pageSize);

    const resultItems: SearchResultItem[] = pageItems.map((item) => ({
      item,
      score: scores.get(item.id) ?? 0,
      highlight: params.q?.trim() ? generateHighlight(item.suchtext, params.q) : null,
    }));

    return {
      items: resultItems,
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  getCredits(): string[] {
    return [...new Set(this.items.map((item) => item.credit))].sort();
  }

  getRestrictions(): string[] {
    const restrictions = new Set<string>();
    for (const item of this.items) {
      for (const r of item.restrictions) restrictions.add(r);
    }
    return [...restrictions].sort();
  }
}
