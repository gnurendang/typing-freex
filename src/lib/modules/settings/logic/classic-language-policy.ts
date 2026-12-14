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
 * Pure headless policy for Classic Mode per-account language persistence.
 * Zero Svelte, DOM, store, or IPC dependencies (UNIX Rule of Separation).
 */

export const CLASSIC_LANGUAGE_KEYS = {
  time: "test.time_language",
  words: "test.words_language",
  quote: "test.quote_language",
  tech: "test.tech_language",
  legacyTarget: "test.target_language",
  rememberToggle: "test.remember_language",
} as const;

export type ClassicLanguageSettingKey =
  | typeof CLASSIC_LANGUAGE_KEYS.time
  | typeof CLASSIC_LANGUAGE_KEYS.words
  | typeof CLASSIC_LANGUAGE_KEYS.quote
  | typeof CLASSIC_LANGUAGE_KEYS.tech
  | typeof CLASSIC_LANGUAGE_KEYS.legacyTarget;

export interface ClassicLanguageSnapshot {
  readonly timeLanguage: string;
  readonly wordsLanguage: string;
  readonly quoteLanguage: string;
  readonly techLanguage: string;
}

export interface HydratedClassicLanguages extends ClassicLanguageSnapshot {
  readonly rememberLanguage: boolean;
  readonly targetLanguage: string;
}

export interface ClassicLanguagePersistencePlan {
  readonly normalizedValue: string;
  readonly shouldPersist: boolean;
  readonly dbEntries: Record<string, string>;
  readonly storageEntries: Record<string, string>;
}

const VALID_CLASSIC_LANGUAGE_PATTERN = /^[a-z0-9_-]{1,64}$/;

/**
 * Normalizes and validates a Classic mode language/pack identifier.
 * Allows 1-64 lowercase ASCII chars (`a-z`, `0-9`, `_`, `-`), supporting 1-char tech codes like `c` and `r`.
 */
export function sanitizeClassicLanguageValue(
  raw: string | undefined | null,
  fallback = "random",
): string {
  if (typeof raw !== "string") return fallback;
  const normalized = raw.trim().toLowerCase();
  if (!VALID_CLASSIC_LANGUAGE_PATTERN.test(normalized)) {
    return fallback;
  }
  return normalized;
}

/**
 * Parses the persisted `test.remember_language` boolean flag with explicit fallback.
 */
export function resolveRememberLanguageFlag(
  raw: string | undefined | null,
  defaultValue: boolean,
): boolean {
  if (raw === "true") return true;
  if (raw === "false") return false;
  return defaultValue;
}

/**
 * Resolves the initial/hydrated Classic language state for the active profile.
 * Always resets all modes to `'random'` when `rememberLanguage` is false,
 * and falls back cleanly per-mode to `'random'` when a profile has no saved key
 * so switching profiles never leaks another profile's selection.
 */
export function resolveHydratedClassicLanguages(
  data: Record<string, string>,
  defaultRemember: boolean,
): HydratedClassicLanguages {
  const rememberLanguage = resolveRememberLanguageFlag(
    data[CLASSIC_LANGUAGE_KEYS.rememberToggle],
    defaultRemember,
  );

  if (!rememberLanguage) {
    return {
      rememberLanguage: false,
      timeLanguage: "random",
      wordsLanguage: "random",
      quoteLanguage: "random",
      techLanguage: "random",
      targetLanguage: "random",
    };
  }

  const timeLanguage = sanitizeClassicLanguageValue(
    data[CLASSIC_LANGUAGE_KEYS.time] ?? data[CLASSIC_LANGUAGE_KEYS.legacyTarget],
    "random",
  );
  const wordsLanguage = sanitizeClassicLanguageValue(
    data[CLASSIC_LANGUAGE_KEYS.words],
    "random",
  );
  const quoteLanguage = sanitizeClassicLanguageValue(
    data[CLASSIC_LANGUAGE_KEYS.quote],
    "random",
  );
  const techLanguage = sanitizeClassicLanguageValue(
    data[CLASSIC_LANGUAGE_KEYS.tech],
    "random",
  );

  return {
    rememberLanguage: true,
    timeLanguage,
    wordsLanguage,
    quoteLanguage,
    techLanguage,
    targetLanguage: timeLanguage,
  };
}

/**
 * Computes whether a Classic mode language update should be persisted to profile storage/DB.
 * When `rememberLanguage` is false, updates remain active for the current session only.
 */
export function resolveLanguagePersistencePlan(
  key: ClassicLanguageSettingKey,
  rawValue: string,
  rememberLanguage: boolean,
): ClassicLanguagePersistencePlan {
  const normalizedValue = sanitizeClassicLanguageValue(rawValue, "random");

  if (!rememberLanguage) {
    return {
      normalizedValue,
      shouldPersist: false,
      dbEntries: {},
      storageEntries: {},
    };
  }

  const dbEntries: Record<string, string> = { [key]: normalizedValue };
  const storageEntries: Record<string, string> = { [key]: normalizedValue };

  if (key === CLASSIC_LANGUAGE_KEYS.time) {
    dbEntries[CLASSIC_LANGUAGE_KEYS.legacyTarget] = normalizedValue;
    storageEntries[CLASSIC_LANGUAGE_KEYS.legacyTarget] = normalizedValue;
  } else if (key === CLASSIC_LANGUAGE_KEYS.legacyTarget) {
    dbEntries[CLASSIC_LANGUAGE_KEYS.time] = normalizedValue;
    storageEntries[CLASSIC_LANGUAGE_KEYS.time] = normalizedValue;
  }

  return {
    normalizedValue,
    shouldPersist: true,
    dbEntries,
    storageEntries,
  };
}

/**
 * Builds the atomic DB/storage payload when toggling `test.remember_language`.
 * Turning ON persists current active session languages; turning OFF resets saved keys
 * to `'random'` so stale selections never resurrect if toggled back ON later.
 */
export function buildRememberTogglePersistenceEntries(
  enabled: boolean,
  current: ClassicLanguageSnapshot,
): Record<string, string> {
  if (!enabled) {
    return {
      [CLASSIC_LANGUAGE_KEYS.rememberToggle]: "false",
      [CLASSIC_LANGUAGE_KEYS.time]: "random",
      [CLASSIC_LANGUAGE_KEYS.legacyTarget]: "random",
      [CLASSIC_LANGUAGE_KEYS.words]: "random",
      [CLASSIC_LANGUAGE_KEYS.quote]: "random",
      [CLASSIC_LANGUAGE_KEYS.tech]: "random",
    };
  }

  const timeLang = sanitizeClassicLanguageValue(current.timeLanguage, "random");
  const wordsLang = sanitizeClassicLanguageValue(current.wordsLanguage, "random");
  const quoteLang = sanitizeClassicLanguageValue(current.quoteLanguage, "random");
  const techLang = sanitizeClassicLanguageValue(current.techLanguage, "random");

  return {
    [CLASSIC_LANGUAGE_KEYS.rememberToggle]: "true",
    [CLASSIC_LANGUAGE_KEYS.time]: timeLang,
    [CLASSIC_LANGUAGE_KEYS.legacyTarget]: timeLang,
    [CLASSIC_LANGUAGE_KEYS.words]: wordsLang,
    [CLASSIC_LANGUAGE_KEYS.quote]: quoteLang,
    [CLASSIC_LANGUAGE_KEYS.tech]: techLang,
  };
}
