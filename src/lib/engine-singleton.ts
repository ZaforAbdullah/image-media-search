/**
 * Lazy-initializes the SearchEngine singleton once on first use.
 * The engine is built from data/media-items.json at startup.
 *
 * In a production system this would be replaced by:
 *   - An external search service (Elasticsearch)
 *   - Or a background job that rebuilds the index on a schedule
 */

import path from "path";
import fs from "fs";
import { SearchEngine } from "./search-engine";
import { preprocessDataset } from "./preprocessor";
import type { RawMediaItem } from "./types";

let engine: SearchEngine | null = null;

export function getEngine(): SearchEngine {
  if (engine) return engine;

  const dataPath = path.join(process.cwd(), "data", "media-items.json");
  const raw: RawMediaItem[] = JSON.parse(fs.readFileSync(dataPath, "utf-8"));

  engine = new SearchEngine();
  engine.initialize(preprocessDataset(raw));

  return engine;
}
