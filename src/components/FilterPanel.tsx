"use client";

interface FilterState {
  credit: string;
  dateFrom: string;
  dateTo: string;
  restrictions: string[];
  sort: "asc" | "desc";
}

interface Props {
  filters: FilterState;
  credits: string[];
  restrictions: string[];
  onFilterChange: (filters: Partial<FilterState>) => void;
}

export default function FilterPanel({ filters, credits, restrictions, onFilterChange }: Props) {
  const toggleRestriction = (code: string) => {
    const next = filters.restrictions.includes(code)
      ? filters.restrictions.filter((r) => r !== code)
      : [...filters.restrictions, code];
    onFilterChange({ restrictions: next });
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap gap-4">
        <div className="flex min-w-[180px] flex-1 flex-col gap-1">
          <label htmlFor="filter-credit" className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            Photographer
          </label>
          <select
            id="filter-credit"
            value={filters.credit}
            onChange={(e) => onFilterChange({ credit: e.target.value })}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">All photographers</option>
            {credits.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-[140px] flex-1 flex-col gap-1">
          <label htmlFor="filter-date-from" className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            Date from
          </label>
          <input
            id="filter-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => onFilterChange({ dateFrom: e.target.value })}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="flex min-w-[140px] flex-1 flex-col gap-1">
          <label htmlFor="filter-date-to" className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            Date to
          </label>
          <input
            id="filter-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => onFilterChange({ dateTo: e.target.value })}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="flex min-w-[140px] flex-1 flex-col gap-1">
          <label htmlFor="filter-sort" className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            Sort by date
          </label>
          <select
            id="filter-sort"
            value={filters.sort}
            onChange={(e) => onFilterChange({ sort: e.target.value as "asc" | "desc" })}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>
      </div>

      {restrictions.length > 0 && (
        <div className="mt-3">
          <p className="mb-2 text-xs font-medium text-gray-500 uppercase tracking-wide">
            Usage restrictions
          </p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by restriction">
            {restrictions.map((code) => {
              const active = filters.restrictions.includes(code);
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => toggleRestriction(code)}
                  aria-pressed={active}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
                    active
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(filters.credit || filters.dateFrom || filters.dateTo || filters.restrictions.length > 0) && (
        <div className="mt-3 flex items-center justify-end">
          <button
            type="button"
            onClick={() => onFilterChange({ credit: "", dateFrom: "", dateTo: "", restrictions: [] })}
            className="text-xs text-blue-600 hover:text-blue-800 focus:outline-none"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
