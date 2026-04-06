import type { RawMediaItem, ProcessedMediaItem } from "./types";

// Restriction codes look like: PUBLICATIONxINxGERxSUIxAUTxONLY
const RESTRICTION_REGEX = /\b([A-Z]{2,}(?:x[A-Z]{2,})+)\b/g;
const RESTRICTION_NOISE = new Set(["PUBLICATION", "IN", "AND", "OR", "FOR", "THE"]);

export function extractRestrictions(suchtext: string): string[] {
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  RESTRICTION_REGEX.lastIndex = 0;

  while ((match = RESTRICTION_REGEX.exec(suchtext)) !== null) {
    const parts = match[1].split("x");
    for (const part of parts) {
      if (part.length >= 2 && !RESTRICTION_NOISE.has(part)) {
        found.add(part);
      }
    }
  }

  return [...found].sort();
}

// "DD.MM.YYYY" → "YYYY-MM-DD"
export function parseGermanDate(datum: string): string | null {
  if (!datum) return null;
  const parts = datum.trim().split(".");
  if (parts.length !== 3) return null;
  const [dd, mm, yyyy] = parts;
  if (!dd || !mm || !yyyy || yyyy.length !== 4) return null;
  const iso = `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  if (isNaN(Date.parse(iso))) return null;
  return iso;
}

/**
 * Normalize a fotografen string to extract just the photographer credit,
 * stripping the leading "IMAGO / " agency prefix.
 */
export function normalizeCredit(fotografen: string): string {
  return fotografen.replace(/^IMAGO\s*\/\s*/i, "").trim();
}

const STOP_WORDS = new Set([
  "der", "die", "das", "den", "dem", "des",
  "ein", "eine", "einer", "einem", "einen",
  "und", "oder", "aber", "mit", "von", "zu", "bei",
  "in", "im", "an", "auf", "für", "ist", "war",
  "the", "a", "an", "and", "or", "in", "of", "to",
  "at", "by", "for", "with", "on", "as", "is", "was",
]);

/**
 * Tokenize a string into normalized, meaningful tokens.
 * - Lowercases everything
 * - Splits on non-alphanumeric characters
 * - Removes stop words and very short tokens
 * - Strips trailing restriction-style tokens (all-uppercase, x-joined)
 */
export function tokenize(text: string): string[] {
  if (!text) return [];

  // Remove restriction tokens before tokenizing prose text
  const cleaned = text.replace(RESTRICTION_REGEX, " ");
  RESTRICTION_REGEX.lastIndex = 0;

  return cleaned
    .toLowerCase()
    .split(/[^a-z0-9äöüß]+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

/**
 * Preprocess a single raw item into a ProcessedMediaItem.
 * This runs at application startup (build-time equivalent).
 */
export function preprocessItem(raw: RawMediaItem, index: number): ProcessedMediaItem {
  return {
    ...raw,
    id: raw.bildnummer || String(index),
    datumISO: parseGermanDate(raw.datum),
    restrictions: extractRestrictions(raw.suchtext),
    credit: normalizeCredit(raw.fotografen),
    tokens: {
      suchtext: tokenize(raw.suchtext),
      fotografen: tokenize(raw.fotografen),
      bildnummer: raw.bildnummer,
    },
  };
}

/**
 * Preprocess the full dataset.
 */
export function preprocessDataset(items: RawMediaItem[]): ProcessedMediaItem[] {
  return items.map(preprocessItem);
}
