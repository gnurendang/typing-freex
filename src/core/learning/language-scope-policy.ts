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
 * Pure Headless Sub-Level, Level & Chapter Language Scope Policy (UNIX Rule of Separation).
 * Zero Svelte, DOM, or IPC dependencies.
 *
 * Single Source of Truth distinguishing universal mechanical key-drill sub-levels
 * (`tile_boxes`: key_discovery, alternation_cadence, bigram_trigram, clinic_isolation)
 * from natural-language vocabulary/sentence/exam sub-levels (`word_strip` & `sentence_stage`).
 */

import type { LearningChapterDef, LearningLevelDef } from './curriculum-schema';
import { UNIVERSAL_LEARNING_LANGUAGE } from './learning-language';
import type { LearningSubLevelDef, SubLevelKind } from './sublevel-blueprint';

export type LevelLanguageScopeMode = 'universal_only' | 'hybrid' | 'language_only';

export interface LevelLanguageScopeSummary {
  readonly mode: LevelLanguageScopeMode;
  readonly supportsLanguage: boolean;
  readonly universalSubLevelCount: number;
  readonly languageSubLevelCount: number;
  readonly totalSubLevelCount: number;
}

export interface ChapterLanguageScopeSummary {
  readonly supportsLanguage: boolean;
  readonly languageLevelCount: number;
  readonly universalLevelCount: number;
  readonly totalLevelCount: number;
  readonly languageSubLevelCount: number;
  readonly universalSubLevelCount: number;
  readonly totalSubLevelCount: number;
}

/**
 * Only word, phrase, sentence, stamina, and mastery exam stages synthesize
 * natural-language vocabulary. Key discovery, hand alternation, mechanical bigrams,
 * and weak-key isolation drills are strictly universal across languages.
 */
export const LANGUAGE_SCOPED_SUBLEVEL_KINDS: ReadonlySet<SubLevelKind> = new Set<SubLevelKind>([
  'word_foundation',
  'word_fluency',
  'phrase_rhythm',
  'sentence_precision',
  'speed_stamina',
  'mastery_check',
]);

export function doesSubLevelKindUseLanguage(kind: SubLevelKind): boolean {
  return LANGUAGE_SCOPED_SUBLEVEL_KINDS.has(kind);
}

/**
 * Deterministically resolves whether an individual sub-level supports human-language switching.
 */
export function resolveSubLevelSupportsLanguage(
  levelSupportsLanguage: boolean,
  kind: SubLevelKind,
  requiresSpace: boolean,
): boolean {
  return levelSupportsLanguage && requiresSpace && doesSubLevelKindUseLanguage(kind);
}

/**
 * Resolves the canonical SQLite storage language for a sub-level or parent level record.
 * Mechanical/universal stages always persist under `'universal'` so progress never resets
 * when the user switches the lesson's vocabulary language.
 */
export function resolveEffectiveSubLevelStorageLanguage(
  level: Pick<LearningLevelDef, 'supportsLanguage'>,
  subLevel: Pick<LearningSubLevelDef, 'supportsLanguage'> | null | undefined,
  selectedLevelLanguage: string,
): string {
  if (!level.supportsLanguage) {
    return UNIVERSAL_LEARNING_LANGUAGE;
  }
  if (subLevel && !subLevel.supportsLanguage) {
    return UNIVERSAL_LEARNING_LANGUAGE;
  }
  return selectedLevelLanguage;
}

/**
 * Summarizes the universal vs language-scoped sub-level composition of a level.
 */
export function getLevelLanguageScopeSummary(
  level: Pick<LearningLevelDef, 'supportsLanguage' | 'subLevels'>,
): LevelLanguageScopeSummary {
  const totalSubLevelCount = level.subLevels.length;
  if (!level.supportsLanguage) {
    return Object.freeze({
      mode: 'universal_only',
      supportsLanguage: false,
      universalSubLevelCount: totalSubLevelCount,
      languageSubLevelCount: 0,
      totalSubLevelCount,
    });
  }

  if (totalSubLevelCount === 0) {
    return Object.freeze({
      mode: 'language_only',
      supportsLanguage: true,
      universalSubLevelCount: 0,
      languageSubLevelCount: 0,
      totalSubLevelCount: 0,
    });
  }

  let languageSubLevelCount = 0;
  let universalSubLevelCount = 0;
  for (const sub of level.subLevels) {
    if (sub.supportsLanguage) {
      languageSubLevelCount++;
    } else {
      universalSubLevelCount++;
    }
  }

  let mode: LevelLanguageScopeMode;
  if (languageSubLevelCount === 0) {
    mode = 'universal_only';
  } else if (universalSubLevelCount === 0) {
    mode = 'language_only';
  } else {
    mode = 'hybrid';
  }

  return Object.freeze({
    mode,
    supportsLanguage: languageSubLevelCount > 0,
    universalSubLevelCount,
    languageSubLevelCount,
    totalSubLevelCount,
  });
}

/**
 * Summarizes the universal vs language-scoped level and sub-level composition of a chapter.
 */
export function getChapterLanguageScopeSummary(
  chapter: Pick<LearningChapterDef, 'levels'>,
): ChapterLanguageScopeSummary {
  let languageLevelCount = 0;
  let universalLevelCount = 0;
  let languageSubLevelCount = 0;
  let universalSubLevelCount = 0;

  for (const lv of chapter.levels) {
    const lvSummary = getLevelLanguageScopeSummary(lv);
    if (lvSummary.supportsLanguage) {
      languageLevelCount++;
    } else {
      universalLevelCount++;
    }
    languageSubLevelCount += lvSummary.languageSubLevelCount;
    universalSubLevelCount += lvSummary.universalSubLevelCount;
  }

  return Object.freeze({
    supportsLanguage: languageLevelCount > 0,
    languageLevelCount,
    universalLevelCount,
    totalLevelCount: chapter.levels.length,
    languageSubLevelCount,
    universalSubLevelCount,
    totalSubLevelCount: languageSubLevelCount + universalSubLevelCount,
  });
}
