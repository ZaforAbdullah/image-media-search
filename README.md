# IMAGO Media Search — Coding Challenge

A lightweight, in-memory media search engine built with **Next.js 16**, **TypeScript**, and **Tailwind CSS v4**.

**[Live Demo →](https://foto-search.vercel.app/)**

## Running locally

**Prerequisites:** Node.js ≥ 18

```bash
npm install
npm run dev        # → http://localhost:3000
```

> **Note (Node 25 compatibility):** The `npm run` scripts invoke `node node_modules/next/dist/bin/next` directly to work around a known shim resolution issue with Node.js v25.

## Running with Docker

**Prerequisites:** Docker Engine + Docker Compose v2

```bash
# Build and start (production mode)
docker compose up --build

# Run in the background
docker compose up --build -d

# Stop
docker compose down
```

The app is served at **http://localhost:3000**.

### Docker image overview

The `Dockerfile` uses a three-stage build to keep the final image small:

| Stage | Base | Purpose |
|---|---|---|
| `deps` | `node:20-alpine` | `npm ci` — install dependencies only |
| `builder` | `node:20-alpine` | Copy source + deps, run `next build` |
| `runner` | `node:20-alpine` | Production runtime — `.next`, `node_modules`, `data/` only |

The runner stage drops to a non-root `nextjs` user and sets `NODE_ENV=production`. A health check polls `/api/filters` every 30 seconds.

## High-level approach

The app is split into three layers:

| Layer | Location | Responsibility |
|---|---|---|
| Preprocessing | `src/lib/preprocessor.ts` | Normalize raw data at startup |
| Search engine | `src/lib/search-engine.ts` | Weighted inverted index, filtering, sorting |
| API routes | `src/app/api/` | HTTP handlers (`/search`, `/filters`, `/analytics`) |
| Frontend | `src/app/page.tsx` + `src/components/` | React UI with debounced search |

---

## Assumptions

1. **No real images** — `bildnummer` is the identifier; placeholder tiles show orientation and dimensions.
2. **Date format is always `DD.MM.YYYY`** — items with unparsable dates are still indexed but excluded from date-range filters.
3. **"IMAGO / Photographer"** is the canonical credit format; the UI normalises this to just the photographer name for filtering.
4. **In-memory store is sufficient** for the demo — analytics and the index are held in Node.js module-level globals (survive across requests in a single process, reset on restart).
5. **Restriction codes** are the uppercase `x`-joined tokens like `PUBLICATIONxINxGERxSUIxAUTxONLY`; noise words (`PUBLICATION`, `IN`, `AND`) are filtered out.

---

## Design decisions

### Search & relevance

**Inverted index** — at startup, every token from every item is stored in a `Map<token, Map<itemId, score>>`.

**Scoring weights:**
- `bildnummer` exact match → **5.0** (most specific identifier)
- `suchtext` token match → **3.0** (primary prose field)
- `fotografen` token match → **2.0** (secondary)
- Prefix match modifier → **×0.7** (partial credit for prefix hits)

**Prefix matching** — the sorted token array (`sortedTokens`) enables binary search to find the first matching prefix in O(log N), then a forward scan collects all matching keys before breaking.

**Tokenization** — lowercased, split on non-alphanumeric characters, stop words (German + English) removed, tokens shorter than 2 chars dropped. Restriction tokens (`PUBLICATIONxINx...`) are stripped before tokenising prose text.

### Preprocessing (build-time / startup)

Performed once when the engine singleton is first initialized (`src/lib/engine-singleton.ts`):

- **Date parsing** — German `DD.MM.YYYY` → ISO `YYYY-MM-DD` for lexicographic comparison
- **Restriction extraction** — regex `[A-Z]{2,}(x[A-Z]{2,})+` extracts geographic/legal codes
- **Credit normalization** — strips `"IMAGO / "` prefix for the filter dropdown
- **Tokenization** — stored on the item so queries can re-use without re-tokenising

### Filtering

Applied post-scoring as a pass over the candidate set:
- **credit** — substring match on `fotografen`
- **dateFrom / dateTo** — ISO string comparison (lexicographic = chronological for YYYY-MM-DD)
- **restrictions** — item must contain at least one of the selected codes

### Sorting

When a text query is present, items are sorted by **relevance score descending**, with date as a tiebreaker. With no query (browse mode), items are sorted **by date** (configurable asc/desc).

### Analytics

In-memory `Map` + rolling array, updated synchronously on every API call. Tracks total searches, per-keyword counts (top 10 surfaced in the UI), and a 200-sample rolling window of query times.

---

## Limitations

- **No real image delivery** — images would need a CDN/proxy integration.
- **In-memory only** — the index and analytics are lost on process restart.
- **Single-process** — the global singleton doesn't work in a multi-process or serverless deployment.
- **No fuzzy / typo matching** — only exact and prefix matching; "manchestr" won't match "manchester".
- **No stemming** — "running" and "run" are separate tokens.

---

## What I would do next

1. **Replace the inverted index with Elasticsearch** for production scale, fuzzy matching, and language-aware tokenization.
2. **Add a proper ingestion pipeline** (see below).
3. **Persist analytics** to ClickHouse or Postgres with a time-series schema.
4. **Add image proxy** — serve thumbnails via a CDN with signed URLs.
5. **A/B test** relevance changes — log query + clicked item to measure click-through rate.
6. **Add faceted counts** — show how many results each filter option would return before applying it.
7. **Add stemming** (e.g., `natural` / `compromise` library) to match morphological variants.
8. **Add tests** — Vitest for unit tests on the search engine and preprocessor; Playwright for end-to-end search and filter flows.

---

## Scaling to millions of items + continuous ingestion

### Search index

For millions of items, move to a dedicated search engine:

- **Elasticsearch** — supports incremental indexing, BM25 relevance, fuzzy matching, and horizontal scaling.
- **Schema**: map `suchtext` / `fotografen` to `text` fields with weights; store `datumISO`, `restrictions`, and `credit` as filterable/sortable fields.

### Continuous ingestion (~1 item/minute)

```
New item arrives
      │
      ▼
┌─────────────┐   async   ┌──────────────────────────┐
│  Ingest API │ ────────► │  Message queue (e.g. SQS) │
└─────────────┘           └────────────┬─────────────┘
                                       │ worker polls
                                       ▼
                          ┌────────────────────────────┐
                          │  Preprocessor worker        │
                          │  · parse date               │
                          │  · extract restrictions     │
                          │  · tokenize                 │
                          └────────────┬───────────────┘
                                       │
                          ┌────────────▼───────────────┐
                          │  Upsert into search index   │
                          │  (Elasticsearch)  │
                          └────────────────────────────┘
```

At ~1 item/min the ingestion worker is trivially fast. Preprocessing happens in the worker, not the query path, so read latency stays low. The search index holds a consistent read view; new items appear within seconds of being processed.

For **bursty ingestion** (e.g. sports events with thousands of photos per hour), scale the worker horizontally — the queue provides back-pressure and ordering guarantees.

### Updating the in-memory demo index

The `SearchEngine.appendItem()` method in this demo supports incremental updates. A production equivalent would poll the database for new items since the last watermark, or listen to a Postgres logical replication slot / Kafka topic.

---

## API reference

### `GET /api/search`

| Param | Type | Description |
|---|---|---|
| `q` | string | Keyword query |
| `credit` | string | Filter by photographer (substring match) |
| `dateFrom` | string | ISO date `YYYY-MM-DD` lower bound |
| `dateTo` | string | ISO date `YYYY-MM-DD` upper bound |
| `restrictions` | string | Comma-separated restriction codes |
| `sort` | `asc` \| `desc` | Sort by date (default `desc`) |
| `page` | number | 1-based page index (default `1`) |
| `pageSize` | number | Items per page, max 100 (default `12`) |

Response:

```json
{
  "items": [...],
  "page": 1,
  "pageSize": 12,
  "total": 35,
  "totalPages": 3,
  "queryTimeMs": 2
}
```

### `GET /api/filters`

Returns available filter options for the UI.

### `GET /api/analytics`

Returns search usage statistics.
