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
 * Quote Loader — Auto-discovers and normalizes quote JSON files.
 *
 * Uses Vite's `import.meta.glob` with `eager: true` to resolve all quote
 * files at build time driven by `/content-packs/quotes/_list.json`.
 * Each JSON file is a plain array of `{ text, source }`.
 * The loader auto-computes `length` from `text.length` and generates
 * deterministic `id` values, eliminating redundant metadata from content files.
 *
 * @module quote-loader
 * @version 2.0.1
 */

import type { QuoteItem } from '@/core/typing-engine/generators/quote';
import {
  extractRawQuotes,
  isNonEmptyString,
  isPlainObject,
  normalizeManifestEntries,
  parseContentPackJson,
  type RawQuoteCandidate,
} from './content-pack-guard';
import quotesManifestRaw from '../../../content-packs/quotes/_list.json?raw';
import techManifestRaw from '../../../content-packs/tech/_list.json?raw';

export interface QuoteManifestEntry {
  readonly code: string;
  readonly folder: string;
  readonly file?: string;
  readonly name: string;
  readonly nativeName: string;
  readonly flag: string;
  readonly aliases?: readonly string[];
  readonly category?: 'quote' | 'tech';
}

export interface QuoteLanguageEntry {
  readonly code: string;
  readonly name: string;
  readonly nativeName: string;
  readonly flag: string;
  readonly count: number;
  readonly folder?: string;
  readonly file?: string;
  readonly aliases?: readonly string[];
  readonly category: 'quote' | 'tech';
}

function isQuoteManifestEntry(raw: unknown): raw is QuoteManifestEntry {
  return (
    isPlainObject(raw) &&
    isNonEmptyString(raw.code) &&
    isNonEmptyString(raw.folder) &&
    isNonEmptyString(raw.name)
  );
}

/**
 * Eagerly import all quote & tech JSON files as raw strings at build time.
 * Using `?raw` bypasses `builtin:vite-json` so empty placeholder `.json` files never crash Vite.
 * Glob pattern matches:
 * - content-packs/quotes/<folder>/<category>/<file>.json
 * - content-packs/tech/<folder>/<category>/<file>.json
 */
const quoteFilesGlob: Record<string, string> = import.meta.glob<string>(
  '../../../content-packs/quotes/*/**/*.json',
  { query: '?raw', eager: true, import: 'default' },
);

const techFilesGlob: Record<string, string> = import.meta.glob<string>(
  '../../../content-packs/tech/*/**/*.json',
  { query: '?raw', eager: true, import: 'default' },
);

const allFilesGlob: Record<string, string> = {
  ...quoteFilesGlob,
  ...techFilesGlob,
};

// Index file paths by uppercase folder at zero JSON-parse cost; parse file payloads lazily on demand.
const parsedQuotesByPath = new Map<string, readonly RawQuoteCandidate[]>();
const filesByFolder = new Map<string, string[]>();

for (const path of Object.keys(allFilesGlob).sort()) {
  if (path.endsWith('/_list.json') || path.endsWith('\\_list.json') || path.endsWith('_list.json')) continue;
  const match = path.match(/\/content-packs\/(?:quotes|tech)\/([^/]+)\//i);
  const matchedFolder = match?.[1];
  if (!matchedFolder) continue;
  const folder = matchedFolder.toUpperCase();
  const list = filesByFolder.get(folder) ?? [];
  list.push(path);
  filesByFolder.set(folder, list);
}

function getParsedQuotesForPath(path: string): readonly RawQuoteCandidate[] {
  const cached = parsedQuotesByPath.get(path);
  if (cached !== undefined) return cached;
  const extracted = extractRawQuotes(parseContentPackJson(allFilesGlob[path]));
  parsedQuotesByPath.set(path, extracted);
  return extracted;
}

// Maps of quotes indexed by canonical code and aliases (populated lazily per pack)
const quotesByCode = new Map<string, readonly QuoteItem[]>();
const quotesByAlias = new Map<string, readonly QuoteItem[]>();
const parsedEntryCodes = new Set<string>();

const manifestEntries: readonly QuoteManifestEntry[] = [
  ...normalizeManifestEntries(parseContentPackJson(quotesManifestRaw), isQuoteManifestEntry),
  ...normalizeManifestEntries(parseContentPackJson(techManifestRaw), isQuoteManifestEntry),
];

const entryByLookupKey = new Map<string, QuoteManifestEntry>();
for (const entry of manifestEntries) {
  entryByLookupKey.set(entry.code.toLowerCase(), entry);
  if (!entry.file) {
    entryByLookupKey.set(entry.folder.toLowerCase(), entry);
  }
  if (entry.aliases) {
    for (const alias of entry.aliases) {
      entryByLookupKey.set(alias.toLowerCase(), entry);
    }
  }
}

function resolveCategory(entry: QuoteManifestEntry): 'quote' | 'tech' {
  if (entry.category) return entry.category;
  const upper = entry.folder.toUpperCase();
  return upper === 'INFRA' || upper === 'TECH' || upper === 'CODE' ? 'tech' : 'quote';
}

function ensureEntryParsed(entry: QuoteManifestEntry): readonly QuoteItem[] | undefined {
  const codeKey = entry.code.toLowerCase();
  if (parsedEntryCodes.has(codeKey)) {
    return quotesByCode.get(codeKey);
  }
  parsedEntryCodes.add(codeKey);

  const folderKey = entry.folder.toUpperCase();
  const filePaths = filesByFolder.get(folderKey) ?? [];
  const items: QuoteItem[] = [];
  const langPrefix = entry.code.slice(0, 2).toLowerCase();

  for (const path of filePaths) {
    if (entry.file && !path.endsWith(`/${entry.file}`)) continue;
    const rawList = getParsedQuotesForPath(path);
    if (rawList.length === 0) continue;

    for (const raw of rawList) {
      items.push({
        id: `${langPrefix}-${items.length}`,
        text: raw.text,
        source: raw.source,
        length: raw.text.length,
      });
    }
  }

  // Skip empty/placeholder packs so fallbacks remain safe and UI never receives 0-quote entries
  if (items.length === 0) {
    return undefined;
  }

  const frozenItems = Object.freeze(items);
  quotesByCode.set(codeKey, frozenItems);
  quotesByAlias.set(codeKey, frozenItems);
  if (!entry.file) {
    quotesByAlias.set(entry.folder.toLowerCase(), frozenItems);
  }
  if (entry.aliases) {
    for (const alias of entry.aliases) {
      quotesByAlias.set(alias.toLowerCase(), frozenItems);
    }
  }
  return frozenItems;
}

let allEntriesParsed = false;
function ensureAllEntriesParsed(): void {
  if (allEntriesParsed) return;
  for (const entry of manifestEntries) {
    ensureEntryParsed(entry);
  }
  allEntriesParsed = true;
}

function resolveOrParseEntry(codeOrAlias: string): readonly QuoteItem[] | undefined {
  const cached = quotesByAlias.get(codeOrAlias);
  if (cached) return cached;
  const entry = entryByLookupKey.get(codeOrAlias);
  if (entry) {
    return ensureEntryParsed(entry);
  }
  return undefined;
}

function createLazyArrayView<T>(loader: () => readonly T[]): readonly T[] {
  const backing: T[] = [];
  let hydrated = false;
  const hydrate = () => {
    if (!hydrated) {
      backing.push(...loader());
      hydrated = true;
    }
  };
  return new Proxy(backing, {
    get(target, prop) {
      hydrate();
      const val = Reflect.get(target, prop, target);
      return typeof val === 'function' ? val.bind(target) : val;
    },
    has(target, prop) {
      hydrate();
      return Reflect.has(target, prop);
    },
    ownKeys(target) {
      hydrate();
      return Reflect.ownKeys(target);
    },
    getOwnPropertyDescriptor(target, prop) {
      hydrate();
      return Object.getOwnPropertyDescriptor(target, prop);
    },
  });
}

let availableLanguagesCache: readonly QuoteLanguageEntry[] | null = null;
function buildAvailableQuoteLanguages(): readonly QuoteLanguageEntry[] {
  if (availableLanguagesCache) return availableLanguagesCache;
  ensureAllEntriesParsed();
  availableLanguagesCache = Object.freeze(
    manifestEntries
      .filter((entry) => (quotesByCode.get(entry.code.toLowerCase())?.length ?? 0) > 0)
      .map((entry) => {
        const count = quotesByCode.get(entry.code.toLowerCase())?.length ?? 0;
        return Object.freeze({
          code: entry.code,
          name: entry.name,
          nativeName: entry.nativeName,
          flag: entry.flag,
          count,
          folder: entry.folder,
          file: entry.file,
          aliases: Object.freeze(entry.aliases ?? []),
          category: resolveCategory(entry),
        });
      }),
  );
  return availableLanguagesCache;
}

/** Master list of available quote languages dynamically derived from _list.json (non-empty packs only, lazily parsed) */
export const AVAILABLE_QUOTE_LANGUAGES: readonly QuoteLanguageEntry[] =
  createLazyArrayView(buildAvailableQuoteLanguages);

/**
 * Returns all available quote languages with their normalized counts.
 */
export function getAvailableQuoteLanguages(): readonly QuoteLanguageEntry[] {
  return buildAvailableQuoteLanguages();
}

/**
 * Returns only literary/language quote languages (for Quote mode).
 */
export function getQuoteOnlyLanguages(): readonly QuoteLanguageEntry[] {
  return buildAvailableQuoteLanguages().filter((e) => e.category === 'quote');
}

/**
 * Returns only tech/code languages (for Tech mode).
 */
export function getTechLanguages(): readonly QuoteLanguageEntry[] {
  return buildAvailableQuoteLanguages().filter((e) => e.category === 'tech');
}

let allQuotesCache: readonly QuoteItem[] | null = null;
let allTechQuotesCache: readonly QuoteItem[] | null = null;

/**
 * Returns quotes from a literary/language pool across all quote packs for RANDOM mode.
 * Strictly isolates and excludes all tech and code entries.
 */
export function getRandomQuotes(): readonly QuoteItem[] {
  if (!allQuotesCache) {
    const list: QuoteItem[] = [];
    for (const entry of buildAvailableQuoteLanguages()) {
      if (entry.category === 'tech') continue;
      const packQuotes = quotesByCode.get(entry.code.toLowerCase());
      if (packQuotes) {
        list.push(...packQuotes);
      }
    }
    allQuotesCache = Object.freeze(
      list.length > 0 ? list : (resolveOrParseEntry('english') ?? []),
    );
  }
  return allQuotesCache;
}

/**
 * Returns tech quotes from a comprehensive pool across all tech/code packs for RANDOM tech mode.
 */
export function getRandomTechQuotes(): readonly QuoteItem[] {
  if (!allTechQuotesCache) {
    const list: QuoteItem[] = [];
    for (const entry of buildAvailableQuoteLanguages()) {
      if (entry.category !== 'tech') continue;
      // Skip umbrella aggregations to avoid duplicating quotes in random pool
      if (entry.code.toLowerCase() === 'tech' || entry.code.toLowerCase() === 'code') continue;
      const packQuotes = quotesByCode.get(entry.code.toLowerCase());
      if (packQuotes) {
        list.push(...packQuotes);
      }
    }
    allTechQuotesCache = Object.freeze(
      list.length > 0 ? list : (resolveOrParseEntry('tech') ?? []),
    );
  }
  return allTechQuotesCache;
}

/**
 * Resolves quotes for any given language code, folder name, or alias.
 */
export function getQuotesForLanguage(codeOrAlias?: string | null): readonly QuoteItem[] {
  if (!codeOrAlias) return resolveOrParseEntry('english') ?? [];
  const norm = codeOrAlias.trim().toLowerCase();
  if (norm === 'random') {
    return getRandomQuotes();
  }
  return resolveOrParseEntry(norm) ?? resolveOrParseEntry('english') ?? [];
}

/**
 * Resolves quotes for tech mode (default fallback is tech umbrella instead of english).
 */
export function getTechQuotesForLanguage(codeOrAlias?: string | null): readonly QuoteItem[] {
  if (!codeOrAlias) return resolveOrParseEntry('tech') ?? [];
  const norm = codeOrAlias.trim().toLowerCase();
  if (norm === 'random') {
    return getRandomTechQuotes();
  }
  return resolveOrParseEntry(norm) ?? resolveOrParseEntry('tech') ?? [];
}

/**
 * Resolves a language code or alias to its canonical quote language code.
 */
export function resolveQuoteLanguageCode(codeOrAlias?: string | null, fallbackCode: string = 'english'): string {
  if (!codeOrAlias) return fallbackCode;
  const norm = codeOrAlias.trim().toLowerCase();
  if (norm === 'random') return 'random';
  const direct = entryByLookupKey.get(norm);
  if (direct && ensureEntryParsed(direct)) {
    return direct.code;
  }
  return fallbackCode;
}

/**
 * Resolves a tech code or alias to its canonical tech language code.
 */
export function resolveTechLanguageCode(codeOrAlias?: string | null): string {
  return resolveQuoteLanguageCode(codeOrAlias, 'tech');
}

/**
 * Resolves a quote language entry by its code, folder name, or alias.
 */
export function getQuoteLanguageByCode(codeOrAlias?: string | null): QuoteLanguageEntry | undefined {
  if (!codeOrAlias) return undefined;
  const norm = codeOrAlias.trim().toLowerCase();
  if (norm === 'random') {
    return {
      code: 'random',
      name: 'RANDOM',
      nativeName: 'Random Quotes',
      flag: '🎲',
      count: 0,
      aliases: ['random'],
      category: 'quote',
    };
  }
  const direct = entryByLookupKey.get(norm);
  if (!direct) return undefined;
  const items = ensureEntryParsed(direct);
  if (!items || items.length === 0) return undefined;
  return Object.freeze({
    code: direct.code,
    name: direct.name,
    nativeName: direct.nativeName,
    flag: direct.flag,
    count: items.length,
    folder: direct.folder,
    file: direct.file,
    aliases: Object.freeze(direct.aliases ?? []),
    category: resolveCategory(direct),
  });
}

/**
 * Returns user-facing display name for a quote language code or alias.
 * Examples: "docker" -> "Docker", "gnu_linux" -> "GNU/Linux CLI", "tech" -> "Code & Tech (All)".
 */
export function getQuoteLanguageDisplayName(codeOrAlias?: string | null): string {
  if (!codeOrAlias) return 'English';
  const norm = codeOrAlias.trim().toLowerCase();
  if (norm === 'random') return 'RANDOM';
  const entry = getQuoteLanguageByCode(codeOrAlias);
  if (entry) return entry.name;
  return codeOrAlias;
}

/** Backwards-compatible lazy legacy exports */
export const enQuotes: readonly QuoteItem[] = createLazyArrayView(
  () => resolveOrParseEntry('english') ?? [],
);
export const idQuotes: readonly QuoteItem[] = createLazyArrayView(
  () => resolveOrParseEntry('indonesian') ?? [],
);
