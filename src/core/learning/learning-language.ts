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
 * Pure headless language normalization, wordlist pack mapping, and deduplicated option builder
 * for Learning Mode. Zero Svelte, DOM, or IPC dependencies (UNIX Rule of Separation).
 */

export const UNIVERSAL_LEARNING_LANGUAGE = 'universal' as const;

export interface LearningLanguageOption {
  readonly value: string;
  readonly label: string;
}

export interface ContentLanguageMeta {
  readonly code: string;
  readonly name: string;
  readonly wordlist_available: boolean;
}

const EXCLUDED_LEARNING_PACK_PREFIXES = ['code_'] as const;
const EXCLUDED_LEARNING_PACK_CODES: ReadonlySet<string> = new Set([
  'russian',
  'random',
  UNIVERSAL_LEARNING_LANGUAGE,
]);

/**
 * Returns true if a content-pack code represents a programming language or non-Latin script
 * that must not appear in Learning Mode's human-language selector.
 */
export function isExcludedLearningLanguageCode(code: string): boolean {
  const norm = code.trim().toLowerCase();
  if (!norm) return true;
  if (EXCLUDED_LEARNING_PACK_CODES.has(norm)) return true;
  return EXCLUDED_LEARNING_PACK_PREFIXES.some((prefix) => norm.startsWith(prefix));
}

const CURATED_LANGUAGE_CODES: Readonly<Record<string, 'en' | 'id'>> = {
  en: 'en',
  english: 'en',
  english_1k: 'en',
  english_5k: 'en',
  english_10k: 'en',
  id: 'id',
  indonesian: 'id',
  indonesia: 'id',
  bahasa_indonesia: 'id',
};

const WORDLIST_PACK_CODES: Readonly<Record<string, string>> = {
  en: 'english',
  id: 'indonesian',
};

/**
 * Normalizes any language code or pack identifier into canonical Learning curriculum code.
 * Maps `"english"` -> `"en"` and `"indonesian"` -> `"id"` while keeping other pack codes intact.
 */
export function normalizeCurriculumLanguageCode(raw: string | null | undefined): string {
  const norm = (raw ?? '').trim().toLowerCase();
  if (!norm) return 'en';
  const curated = CURATED_LANGUAGE_CODES[norm];
  if (curated) return curated;
  if (norm.startsWith('english')) return 'en';
  if (norm.startsWith('indonesian') || norm.startsWith('indonesia')) return 'id';
  return norm;
}

/**
 * Maps a canonical curriculum language code to the corresponding offline wordlist pack code
 * expected by `contentApi.getWordlist(...)`.
 */
export function resolveWordlistPackCode(curriculumLang: string): string {
  const norm = normalizeCurriculumLanguageCode(curriculumLang);
  return WORDLIST_PACK_CODES[norm] ?? norm;
}

/**
 * Resolves the UI locale (`'en' | 'id'`) that corresponds to a curriculum language,
 * or `null` for non-UI languages (e.g., `'spanish'`, `'french'`) so the active UI locale stays intact.
 */
export function resolveUiLocaleForCurriculumLanguage(
  curriculumLang: string,
): 'en' | 'id' | null {
  const norm = normalizeCurriculumLanguageCode(curriculumLang);
  if (norm === 'en' || norm === 'id') return norm;
  return null;
}

/**
 * Resolves the effective storage/drill language for a specific learning level.
 * Levels without natural language vocabulary (`supportsLanguage === false`) always use
 * `'universal'` so progress is shared across all language selections.
 */
export function resolveEffectiveLevelLanguage(
  level: { readonly supportsLanguage: boolean },
  requestedLanguage: string,
): string {
  if (!level.supportsLanguage) {
    return UNIVERSAL_LEARNING_LANGUAGE;
  }
  return normalizeCurriculumLanguageCode(requestedLanguage);
}

/**
 * Builds a clean, deduplicated list of natural human language options combining the curated
 * `en` / `id` entries with offline content-pack wordlists, strictly excluding programming packs
 * (`code_*`) and duplicate English/Indonesian rows.
 */
export function buildDeduplicatedLanguageOptions(
  contentLanguages: readonly ContentLanguageMeta[],
): LearningLanguageOption[] {
  const options: LearningLanguageOption[] = [
    { value: 'en', label: 'English' },
    { value: 'id', label: 'Bahasa Indonesia' },
  ];
  const seen = new Set<string>(['en', 'id']);

  for (const lang of contentLanguages) {
    if (!lang.wordlist_available) continue;
    if (isExcludedLearningLanguageCode(lang.code)) continue;
    const normalized = normalizeCurriculumLanguageCode(lang.code);
    if (!normalized || isExcludedLearningLanguageCode(normalized) || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    options.push({
      value: normalized,
      label: lang.name.trim() || normalized,
    });
  }

  return options;
}

