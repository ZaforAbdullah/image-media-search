"use client";

import type { SearchResultItem } from "@/lib/types";

interface Props {
  result: SearchResultItem;
  query: string;
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Highlights query terms within a snippet string. */
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <span>{text}</span>;

  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length); // longest first to avoid nested replacements

  if (!terms.length) return <span>{text}</span>;

  const pattern = new RegExp(`(${terms.map(escapeRegex).join("|")})`, "gi");
  const parts = text.split(pattern);

  return (
    <span>
      {parts.map((part, i) =>
        pattern.test(part) ? (
          <mark key={i} className="bg-yellow-200 text-yellow-900 rounded-sm px-0.5">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
}

function formatDate(isoDate: string | null, raw: string): string {
  if (isoDate) {
    return new Date(isoDate).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  return raw || "—";
}

function aspectRatioLabel(hoehe: string, breite: string): string {
  const h = Number(hoehe);
  const w = Number(breite);
  if (!h || !w) return "";
  const ratio = w / h;
  if (ratio > 1.4) return "Landscape";
  if (ratio < 0.8) return "Portrait";
  return "Square";
}

export default function ResultCard({ result, query }: Props) {
  const { item, highlight } = result;
  const displayDate = formatDate(item.datumISO, item.datum);
  const orientation = aspectRatioLabel(item.hoehe, item.breite);
  const w = Number(item.breite);
  const h = Number(item.hoehe);

  return (
    <article className="flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-blue-500/30">
      <div
        className="flex items-center justify-center rounded-t-xl bg-gray-100 overflow-hidden"
        style={{ aspectRatio: w && h ? `${w}/${h}` : "3/2", maxHeight: "200px" }}
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-1 text-gray-400">
          <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3 5.25h18A2.25 2.25 0 0123.25 7.5v9A2.25 2.25 0 0121 18.75H3A2.25 2.25 0 01.75 16.5v-9A2.25 2.25 0 013 5.25z" />
          </svg>
          {orientation && <span className="text-xs">{orientation}</span>}
          {w && h ? <span className="text-xs">{w}×{h}</span> : null}
        </div>
      </div>

      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-gray-400">#{item.bildnummer}</span>
          {item.restrictions.length > 0 && (
            <div className="flex flex-wrap gap-1" aria-label="Usage restrictions">
              {item.restrictions.slice(0, 3).map((r) => (
                <span key={r} className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
                  {r}
                </span>
              ))}
              {item.restrictions.length > 3 && (
                <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
                  +{item.restrictions.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">
          <Highlight text={highlight ?? item.suchtext.slice(0, 120)} query={query} />
        </p>

        <div className="mt-auto flex flex-col gap-0.5 pt-1 border-t border-gray-100">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
            </svg>
            <span className="truncate">{item.fotografen}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 9v7.5" />
            </svg>
            <time dateTime={item.datumISO ?? undefined}>{displayDate}</time>
          </div>
        </div>
      </div>
    </article>
  );
}
