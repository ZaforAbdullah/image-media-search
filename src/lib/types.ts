export interface RawMediaItem {
  suchtext: string;
  bildnummer: string;
  fotografen: string;
  datum: string;
  hoehe: string;
  breite: string;
}

export interface ProcessedMediaItem extends RawMediaItem {
  id: string;
  datumISO: string | null;
  restrictions: string[];
  credit: string;
  tokens: {
    suchtext: string[];
    fotografen: string[];
    bildnummer: string;
  };
}

export interface SearchResultItem {
  item: ProcessedMediaItem;
  score: number;
  highlight: string | null;
}

export interface SearchResponse {
  items: SearchResultItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  queryTimeMs: number;
}

export interface SearchParams {
  q?: string;
  credit?: string;
  dateFrom?: string;
  dateTo?: string;
  restrictions?: string[];
  sort?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface FiltersResponse {
  credits: string[];
  restrictions: string[];
}

export interface AnalyticsSnapshot {
  totalSearches: number;
  avgQueryTimeMs: number;
  topKeywords: Array<{ keyword: string; count: number }>;
  recentQueryTimes: number[];
}
