/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * Content Pack Guard — Pure headless validation & normalization helpers.
 *
 * Isolates empty, null, or placeholder JSON structures inside `content-packs/`
 * so future-planned files never crash or pollute runtime registries.
 * Zero DOM, Svelte, or Vite dependencies.
 *
 * @module content-pack-guard
 */

export interface RawQuoteCandidate {
  readonly text: string;
  readonly source: string;
}

/**
 * Type guard for non-null plain JSON objects (excluding arrays).
 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Type guard for strings with at least one non-whitespace character.
 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Safely parses raw JSON text (from `?raw` imports) or passes through an already-parsed value.
 * Empty, whitespace-only, BOM-only, or invalid stub strings resolve to `null` instead of throwing.
 */
export function parseContentPackJson(raw: unknown): unknown {
  if (typeof raw !== 'string') {
    return raw ?? null;
  }
  const trimmed = raw.replace(/^\uFEFF/, '').trim();
  if (trimmed.length === 0) {
    return null;
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return null;
  }
}

/**
 * Safely normalizes a `_list.json` manifest payload into a validated entry array.
 * Empty/null/non-array payloads return `[]` instead of throwing.
 */
export function normalizeManifestEntries<T>(
  raw: unknown,
  isValidEntry: (item: unknown) => item is T,
): T[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const result: T[] = [];
  for (const item of raw) {
    if (isValidEntry(item)) {
      result.push(item);
    }
  }
  return result;
}

/**
 * Extracts valid trimmed quote items from either:
 * - an array of `{ text, source }`
 * - an object wrapper `{ items: [{ text, source }] }`
 * Returns `[]` for `null`, `undefined`, `{}`, `[]`, or malformed placeholders.
 */
export function extractRawQuotes(raw: unknown): readonly RawQuoteCandidate[] {
  let candidates: unknown[] | undefined;

  if (Array.isArray(raw)) {
    candidates = raw;
  } else if (isPlainObject(raw) && Array.isArray(raw.items)) {
    candidates = raw.items;
  }

  if (!candidates || candidates.length === 0) {
    return [];
  }

  const valid: RawQuoteCandidate[] = [];
  for (const item of candidates) {
    if (!isPlainObject(item)) continue;
    if (!isNonEmptyString(item.text) || !isNonEmptyString(item.source)) continue;
    valid.push({
      text: item.text.trim(),
      source: item.source.trim(),
    });
  }
  return valid;
}

