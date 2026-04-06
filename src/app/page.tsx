"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import SearchInput from "@/components/SearchInput";
import FilterPanel from "@/components/FilterPanel";
import ResultCard from "@/components/ResultCard";
import Pagination from "@/components/Pagination";
import AnalyticsDashboard from "@/components/AnalyticsDashboard";
import type { SearchResponse, FiltersResponse } from "@/lib/types";

interface FilterState {
  credit: string;
  dateFrom: string;
  dateTo: string;
  restrictions: string[];
  sort: "asc" | "desc";
}

const DEFAULT_FILTERS: FilterState = {
  credit: "",
  dateFrom: "",
  dateTo: "",
  restrictions: [],
  sort: "desc",
};

const PAGE_SIZE = 12;

function buildUrl(q: string, filters: FilterState, page: number): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (filters.credit) params.set("credit", filters.credit);
  if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
  if (filters.dateTo) params.set("dateTo", filters.dateTo);
  if (filters.restrictions.length) {
    params.set("restrictions", filters.restrictions.join(","));
  }
  params.set("sort", filters.sort);
  params.set("page", String(page));
  params.set("pageSize", String(PAGE_SIZE));
  return `/api/search?${params.toString()}`;
}

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);

  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filterOptions, setFilterOptions] = useState<FiltersResponse>({ credits: [], restrictions: [] });
  const [showAnalytics, setShowAnalytics] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    fetch("/api/filters")
      .then((r) => r.json())
      .then(setFilterOptions)
      .catch(() => {});
  }, []);

  const fetchResults = useCallback(
    (q: string, f: FilterState, p: number) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      fetch(buildUrl(q, f, p), { signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data: SearchResponse) => {
          setResults(data);
          setLoading(false);
        })
        .catch((err) => {
          if (err.name === "AbortError") return;
          setError("Something went wrong. Please try again.");
          setLoading(false);
        });
    },
    []
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const delay = page !== 1 ? 0 : 300;
    debounceRef.current = setTimeout(() => {
      fetchResults(query, filters, page);
    }, delay);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, filters, page, fetchResults]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  const handleFilterChange = (partial: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
    setPage(1);
  };

  const handlePageChange = (p: number) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeFilterCount =
    (filters.credit ? 1 : 0) +
    (filters.dateFrom ? 1 : 0) +
    (filters.dateTo ? 1 : 0) +
    filters.restrictions.length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-sm">
                IM
              </div>
              <span className="font-semibold text-gray-900 text-sm sm:text-base">Image Media Search</span>
            </div>
            <div className="flex-1">
              <SearchInput value={query} onChange={handleQueryChange} />
            </div>
            <button
              type="button"
              onClick={() => setShowAnalytics(true)}
              title="View analytics"
              className="shrink-0 flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
              </svg>
              <span className="hidden sm:inline">Analytics</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <section aria-label="Search filters" className="mb-6">
          <FilterPanel
            filters={filters}
            credits={filterOptions.credits}
            restrictions={filterOptions.restrictions}
            onFilterChange={handleFilterChange}
          />
        </section>

        {results && (
          <div className="mb-4 flex items-center justify-between text-sm text-gray-500">
            <p>
              {loading ? (
                <span className="animate-pulse">Searching…</span>
              ) : (
                <>
                  <span className="font-medium text-gray-900">{results.total.toLocaleString()}</span>{" "}
                  {results.total === 1 ? "result" : "results"}
                  {query && (
                    <>
                      {" "}for{" "}
                      <span className="font-medium text-gray-700">&ldquo;{query}&rdquo;</span>
                    </>
                  )}
                  {activeFilterCount > 0 && (
                    <span className="ml-1 text-blue-600">
                      · {activeFilterCount} filter{activeFilterCount > 1 ? "s" : ""} active
                    </span>
                  )}
                </>
              )}
            </p>
            {results.queryTimeMs != null && !loading && (
              <p className="text-xs text-gray-400">{results.queryTimeMs}ms</p>
            )}
          </div>
        )}

        {loading && !results && (
          <div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            aria-busy="true"
            aria-label="Loading results"
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-xl border border-gray-200 bg-white">
                <div className="h-36 rounded-t-xl bg-gray-200" />
                <div className="p-3 flex flex-col gap-2">
                  <div className="h-3 w-24 rounded bg-gray-200" />
                  <div className="h-3 w-full rounded bg-gray-200" />
                  <div className="h-3 w-3/4 rounded bg-gray-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            {error}
          </div>
        )}

        {!loading && !error && results && results.items.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <svg className="h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <p className="text-lg font-medium text-gray-700">No results found</p>
            <p className="text-sm text-gray-500 max-w-xs">
              Try a different search term or clear some filters.
            </p>
          </div>
        )}

        {!loading && results && results.items.length > 0 && (
          <>
            <section
              aria-label="Search results"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {results.items.map((result) => (
                <ResultCard key={result.item.id} result={result} query={query} />
              ))}
            </section>

            <div className="mt-8">
              <Pagination
                page={results.page}
                totalPages={results.totalPages}
                onPageChange={handlePageChange}
              />
              <p className="mt-3 text-center text-xs text-gray-400">
                Page {results.page} of {results.totalPages} · {results.total} total items
              </p>
            </div>
          </>
        )}
      </main>

      {showAnalytics && <AnalyticsDashboard onClose={() => setShowAnalytics(false)} />}
    </div>
  );
}
