"use client";

import { useEffect, useState } from "react";
import type { AnalyticsSnapshot } from "@/lib/types";

export default function AnalyticsDashboard({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<AnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Analytics dashboard"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">Search Analytics</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics"
            className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {loading && (
            <div className="flex justify-center py-8 text-gray-400">Loading…</div>
          )}

          {data && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-sm text-blue-700 font-medium">Total searches</p>
                  <p className="mt-1 text-3xl font-bold text-blue-900">{data.totalSearches}</p>
                </div>
                <div className="rounded-xl bg-green-50 p-4">
                  <p className="text-sm text-green-700 font-medium">Avg response time</p>
                  <p className="mt-1 text-3xl font-bold text-green-900">{data.avgQueryTimeMs}ms</p>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-medium text-gray-500 uppercase tracking-wide">
                  Top Keywords
                </h3>
                {data.topKeywords.length === 0 ? (
                  <p className="text-sm text-gray-400 italic">No searches yet</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {data.topKeywords.map(({ keyword, count }) => {
                      const maxCount = data.topKeywords[0]?.count ?? 1;
                      const pct = Math.round((count / maxCount) * 100);
                      return (
                        <div key={keyword} className="flex items-center gap-3">
                          <span className="w-24 shrink-0 text-sm font-medium text-gray-700 truncate">{keyword}</span>
                          <div className="flex-1 overflow-hidden rounded-full bg-gray-100 h-2">
                            <div
                              className="h-full rounded-full bg-blue-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-8 shrink-0 text-right text-xs text-gray-500">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {data.recentQueryTimes.length > 0 && (
                <div>
                  <h3 className="mb-3 text-sm font-medium text-gray-500 uppercase tracking-wide">
                    Recent response times (ms)
                  </h3>
                  <div className="flex items-end gap-0.5 h-12">
                    {data.recentQueryTimes.map((t, i) => {
                      const maxT = Math.max(...data.recentQueryTimes, 1);
                      const heightPct = Math.max((t / maxT) * 100, 4);
                      return (
                        <div
                          key={i}
                          title={`${t}ms`}
                          className="flex-1 rounded-sm bg-blue-400 opacity-70"
                          style={{ height: `${heightPct}%` }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
