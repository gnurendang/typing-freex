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
 * Pure Headless Per-Language Progress Index & Any-Language Unlock Evaluator (UNIX Rule of Separation).
 * Zero Svelte, DOM, or reactive store dependencies.
 *
 * Indexes `LearningProgressDto[]` in a single O(N) pass so curriculum UI dropdowns,
 * cards, and prerequisite unlock logic can query per-language sub-level progress in O(1)
 * without redundant traversals or leaking partial progress across languages.
 */
import type { LearningProgressDto } from '../ipc/contracts';
import type {
  LearningChapterDef,
  LearningLevelDef,
  StarRating,
} from './curriculum-schema';
import { UNIVERSAL_LEARNING_LANGUAGE } from './learning-language';

export interface LanguageLevelProgressSnapshot {
  readonly levelId: string;
  readonly language: string;
  readonly completedSubLevels: number;
  readonly totalSubLevels: number;
  readonly earnedSubLevelStars: number;
  readonly maxSubLevelStars: number;
  readonly languageCompletedSubLevels: number;
  readonly languageTotalSubLevels: number;
  readonly languageEarnedSubLevelStars: number;
  readonly languageMaxSubLevelStars: number;
  readonly universalCompletedSubLevels: number;
  readonly universalTotalSubLevels: number;
  readonly rollupStars: StarRating;
  readonly isCompleted: boolean;
  readonly isLanguageCompleted: boolean;
  readonly hasProgress: boolean;
  readonly hasLanguageProgress: boolean;
  readonly bestWpm: number;
  readonly bestAccuracy: number;
  readonly bestConsistency: number | null;
}

export interface LanguageChapterProgressSnapshot {
  readonly chapterId: string;
  readonly language: string;
  readonly completedLevels: number;
  readonly totalLevels: number;
  readonly completedSubLevels: number;
  readonly totalSubLevels: number;
  readonly languageCompletedLevels: number;
  readonly languageTotalLevels: number;
  readonly languageCompletedSubLevels: number;
  readonly languageTotalSubLevels: number;
  readonly languageEarnedStars: number;
  readonly languageMaxStars: number;
  readonly universalCompletedLevels: number;
  readonly universalTotalLevels: number;
  readonly earnedStars: number;
  readonly maxStars: number;
  readonly isCompleted: boolean;
  readonly isLanguageCompleted: boolean;
  readonly hasProgress: boolean;
  readonly hasLanguageProgress: boolean;
  readonly avgWpm: number;
  readonly avgAccuracy: number;
  readonly avgConsistency: number | null;
}

export interface LearningProgressIndex {
  readonly byLangAndId: ReadonlyMap<string, LearningProgressDto>;
  readonly bestLegacyById: ReadonlyMap<string, LearningProgressDto>;
  readonly languagesWithRecords: readonly string[];
}

export function isLearningProgressIndex(
  value: readonly LearningProgressDto[] | LearningProgressIndex | undefined,
): value is LearningProgressIndex {
  return Boolean(
    value &&
      !Array.isArray(value) &&
      typeof value === 'object' &&
      'byLangAndId' in value &&
      'bestLegacyById' in value &&
      'languagesWithRecords' in value,
  );
}

/**
 * Strict Level Star Rollup Invariant:
 * - 3 Stars: ONLY when every sub-level is completed AND earnedSubLevelStars === totalSubLevels * 3 (100% perfect).
 * - 2 Stars: ONLY when every sub-level is completed (>= 1 star) AND earnedSubLevelStars >= totalSubLevels * 2.
 * - 1 Star:  ONLY when every sub-level is completed (>= 1 star) and below 2-star threshold.
 * - 0 Stars: Whenever at least one sub-level has NOT yet been passed with >= 1 star.
 */
export function computeLanguageLevelRollupStars(
  completedSubLevels: number,
  totalSubLevels: number,
  earnedSubLevelStars: number,
): StarRating {
  if (
    totalSubLevels <= 0 ||
    completedSubLevels < totalSubLevels ||
    earnedSubLevelStars < totalSubLevels
  ) {
    return 0;
  }
  const maxSubLevelStars = totalSubLevels * 3;
  if (earnedSubLevelStars >= maxSubLevelStars) {
    return 3;
  }
  if (earnedSubLevelStars >= totalSubLevels * 2) {
    return 2;
  }
  return 1;
}

/**
 * Builds an O(1) lookup index from raw SQLite progress rows in a single linear pass.
 */
export function buildLearningProgressIndex(
  allProgress: readonly LearningProgressDto[],
): LearningProgressIndex {
  const byLangAndId = new Map<string, LearningProgressDto>();
  const bestLegacyById = new Map<string, LearningProgressDto>();
  const langSet = new Set<string>();

  for (const item of allProgress) {
    byLangAndId.set(`${item.language}::${item.level_id}`, item);
    langSet.add(item.language);

    const existing = bestLegacyById.get(item.level_id);
    if (
      !existing ||
      item.stars > existing.stars ||
      (item.stars === existing.stars && item.best_wpm > existing.best_wpm)
    ) {
      bestLegacyById.set(item.level_id, item);
    }
  }

  return {
    byLangAndId,
    bestLegacyById,
    languagesWithRecords: Array.from(langSet),
  };
}

export function ensureLearningProgressIndex(
  allProgressOrIndex: readonly LearningProgressDto[] | LearningProgressIndex,
): LearningProgressIndex {
  return isLearningProgressIndex(allProgressOrIndex)
    ? allProgressOrIndex
    : buildLearningProgressIndex(allProgressOrIndex);
}

/**
 * Computes exact sub-level and star progress for a single `(level, language)` pair.
 * Mechanical universal sub-levels (`sub.supportsLanguage === false`) always read from
 * `'universal'` (with legacy fallback) so they never reset across language switches,
 * while natural-language sub-levels (`sub.supportsLanguage === true`) remain strictly
 * isolated per language.
 */
export function computeLanguageLevelSnapshot(
  level: LearningLevelDef,
  language: string,
  index: LearningProgressIndex,
): LanguageLevelProgressSnapshot {
  const effectiveLang = !level.supportsLanguage ? UNIVERSAL_LEARNING_LANGUAGE : language;
  const totalSubLevels = level.subLevels.length;
  const maxSubLevelStars = totalSubLevels > 0 ? totalSubLevels * 3 : 3;

  let hasExplicitSub = false;
  let completedSubLevels = 0;
  let earnedSubLevelStars = 0;
  let languageTotalSubLevels = 0;
  let languageCompletedSubLevels = 0;
  let languageEarnedSubLevelStars = 0;
  let universalTotalSubLevels = 0;
  let universalCompletedSubLevels = 0;
  let bestWpm = 0;
  let bestAccuracy = 0;
  let bestConsistency: number | null = null;

  for (const sub of level.subLevels) {
    const isLangSub = level.supportsLanguage && sub.supportsLanguage;
    if (isLangSub) {
      languageTotalSubLevels++;
    } else {
      universalTotalSubLevels++;
    }

    const subMatch = !isLangSub
      ? (index.byLangAndId.get(`${UNIVERSAL_LEARNING_LANGUAGE}::${sub.id}`) ??
        index.bestLegacyById.get(sub.id))
      : index.byLangAndId.get(`${effectiveLang}::${sub.id}`);

    if (subMatch) {
      hasExplicitSub = true;
      if (subMatch.best_wpm > bestWpm) bestWpm = subMatch.best_wpm;
      if (subMatch.best_accuracy > bestAccuracy) bestAccuracy = subMatch.best_accuracy;
      if (
        subMatch.best_consistency !== null &&
        (bestConsistency === null || subMatch.best_consistency > bestConsistency)
      ) {
        bestConsistency = subMatch.best_consistency;
      }
      if (subMatch.stars >= 1) {
        completedSubLevels++;
        earnedSubLevelStars += subMatch.stars;
        if (isLangSub) {
          languageCompletedSubLevels++;
          languageEarnedSubLevelStars += subMatch.stars;
        } else {
          universalCompletedSubLevels++;
        }
      }
    }
  }

  const languageMaxSubLevelStars = languageTotalSubLevels * 3;

  if (hasExplicitSub && totalSubLevels > 0) {
    const rollupStars = computeLanguageLevelRollupStars(
      completedSubLevels,
      totalSubLevels,
      earnedSubLevelStars,
    );
    return {
      levelId: level.id,
      language: effectiveLang,
      completedSubLevels,
      totalSubLevels,
      earnedSubLevelStars,
      maxSubLevelStars,
      languageCompletedSubLevels,
      languageTotalSubLevels,
      languageEarnedSubLevelStars,
      languageMaxSubLevelStars,
      universalCompletedSubLevels,
      universalTotalSubLevels,
      rollupStars,
      isCompleted: completedSubLevels === totalSubLevels,
      isLanguageCompleted:
        languageTotalSubLevels > 0 && languageCompletedSubLevels === languageTotalSubLevels,
      hasProgress: completedSubLevels > 0,
      hasLanguageProgress: languageCompletedSubLevels > 0,
      bestWpm,
      bestAccuracy,
      bestConsistency,
    };
  }

  // Backward-compatibility fallback for legacy parent-only rows created before sub-levels existed
  const parentMatch = !level.supportsLanguage
    ? (index.byLangAndId.get(`${UNIVERSAL_LEARNING_LANGUAGE}::${level.id}`) ??
      index.bestLegacyById.get(level.id))
    : index.byLangAndId.get(`${effectiveLang}::${level.id}`);

  if (parentMatch && parentMatch.stars >= 1) {
    const clampedStars = (
      parentMatch.stars >= 3 ? 3 : parentMatch.stars >= 2 ? 2 : 1
    ) as StarRating;
    const subCount = totalSubLevels > 0 ? totalSubLevels : 1;
    return {
      levelId: level.id,
      language: effectiveLang,
      completedSubLevels: totalSubLevels,
      totalSubLevels,
      earnedSubLevelStars: clampedStars * subCount,
      maxSubLevelStars,
      languageCompletedSubLevels: languageTotalSubLevels,
      languageTotalSubLevels,
      languageEarnedSubLevelStars: clampedStars * languageTotalSubLevels,
      languageMaxSubLevelStars,
      universalCompletedSubLevels: universalTotalSubLevels,
      universalTotalSubLevels,
      rollupStars: clampedStars,
      isCompleted: true,
      isLanguageCompleted: languageTotalSubLevels > 0,
      hasProgress: true,
      hasLanguageProgress: languageTotalSubLevels > 0,
      bestWpm: parentMatch.best_wpm,
      bestAccuracy: parentMatch.best_accuracy,
      bestConsistency: parentMatch.best_consistency,
    };
  }

  return {
    levelId: level.id,
    language: effectiveLang,
    completedSubLevels: 0,
    totalSubLevels,
    earnedSubLevelStars: 0,
    maxSubLevelStars,
    languageCompletedSubLevels: 0,
    languageTotalSubLevels,
    languageEarnedSubLevelStars: 0,
    languageMaxSubLevelStars,
    universalCompletedSubLevels: 0,
    universalTotalSubLevels,
    rollupStars: 0,
    isCompleted: false,
    isLanguageCompleted: false,
    hasProgress: false,
    hasLanguageProgress: false,
    bestWpm: parentMatch?.best_wpm ?? 0,
    bestAccuracy: parentMatch?.best_accuracy ?? 0,
    bestConsistency: parentMatch?.best_consistency ?? null,
  };
}

/**
 * Returns true if and only if ALL sub-levels (100%, each >= 1 star) of `level`
 * have been completed within at least ONE single language option (or `universal`
 * when `supportsLanguage === false`).
 *
 * Strict anti-leakage invariant: partial progress split across two different languages
 * (e.g., 5/11 in English + 6/11 in Indonesian) NEVER returns true.
 */
export function isLevelCompletedInAnyLanguage(
  level: LearningLevelDef,
  index: LearningProgressIndex,
): boolean {
  if (!level.supportsLanguage) {
    return computeLanguageLevelSnapshot(level, UNIVERSAL_LEARNING_LANGUAGE, index).isCompleted;
  }

  for (const lang of index.languagesWithRecords) {
    if (lang === UNIVERSAL_LEARNING_LANGUAGE) continue;
    if (computeLanguageLevelSnapshot(level, lang, index).isCompleted) {
      return true;
    }
  }
  return false;
}

/**
 * Lists all distinct language codes in which `level` has reached 100% sub-level completion (>= 1 star each).
 */
export function listCompletedLanguagesForLevel(
  level: LearningLevelDef,
  index: LearningProgressIndex,
): readonly string[] {
  if (!level.supportsLanguage) {
    return isLevelCompletedInAnyLanguage(level, index) ? [UNIVERSAL_LEARNING_LANGUAGE] : [];
  }

  const completed: string[] = [];
  for (const lang of index.languagesWithRecords) {
    if (lang === UNIVERSAL_LEARNING_LANGUAGE) continue;
    if (computeLanguageLevelSnapshot(level, lang, index).isCompleted) {
      completed.push(lang);
    }
  }
  return completed;
}

/**
 * Computes chapter-level progress snapshot for a specific language option.
 * Universal levels (`supportsLanguage === false`) contribute their universal progress
 * while language-scoped levels contribute strictly from `language`.
 */
export function computeLanguageChapterSnapshot(
  chapter: LearningChapterDef,
  language: string,
  index: LearningProgressIndex,
): LanguageChapterProgressSnapshot {
  let completedLevels = 0;
  let completedSubLevels = 0;
  let totalSubLevels = 0;
  let languageCompletedLevels = 0;
  let languageTotalLevels = 0;
  let languageCompletedSubLevels = 0;
  let languageTotalSubLevels = 0;
  let languageEarnedStars = 0;
  let languageMaxStars = 0;
  let universalCompletedLevels = 0;
  let universalTotalLevels = 0;
  let earnedStars = 0;
  let maxStars = 0;
  let wpmSum = 0;
  let wpmCount = 0;
  let accSum = 0;
  let accCount = 0;
  let consSum = 0;
  let consCount = 0;

  for (const lv of chapter.levels) {
    const snap = computeLanguageLevelSnapshot(lv, language, index);
    if (snap.isCompleted) completedLevels++;
    completedSubLevels += snap.completedSubLevels;
    totalSubLevels += snap.totalSubLevels;
    earnedStars += snap.earnedSubLevelStars;
    maxStars += snap.maxSubLevelStars;

    if (snap.languageTotalSubLevels > 0) {
      languageTotalLevels++;
      if (snap.isLanguageCompleted) languageCompletedLevels++;
      languageCompletedSubLevels += snap.languageCompletedSubLevels;
      languageTotalSubLevels += snap.languageTotalSubLevels;
      languageEarnedStars += snap.languageEarnedSubLevelStars;
      languageMaxStars += snap.languageMaxSubLevelStars;
    } else {
      universalTotalLevels++;
      if (snap.isCompleted) universalCompletedLevels++;
    }

    if (snap.bestWpm > 0) {
      wpmSum += snap.bestWpm;
      wpmCount++;
    }
    if (snap.bestAccuracy > 0) {
      accSum += snap.bestAccuracy;
      accCount++;
    }
    if (snap.bestConsistency !== null && snap.bestConsistency > 0) {
      consSum += snap.bestConsistency;
      consCount++;
    }
  }

  return {
    chapterId: chapter.id,
    language,
    completedLevels,
    totalLevels: chapter.levels.length,
    completedSubLevels,
    totalSubLevels,
    languageCompletedLevels,
    languageTotalLevels,
    languageCompletedSubLevels,
    languageTotalSubLevels,
    languageEarnedStars,
    languageMaxStars,
    universalCompletedLevels,
    universalTotalLevels,
    earnedStars,
    maxStars,
    isCompleted: chapter.levels.length > 0 && completedLevels === chapter.levels.length,
    isLanguageCompleted:
      languageTotalLevels > 0 && languageCompletedLevels === languageTotalLevels,
    hasProgress: completedSubLevels > 0 || earnedStars > 0,
    hasLanguageProgress: languageCompletedSubLevels > 0 || languageEarnedStars > 0,
    avgWpm: wpmCount > 0 ? Math.round((wpmSum / wpmCount) * 10) / 10 : 0,
    avgAccuracy: accCount > 0 ? Math.round((accSum / accCount) * 10) / 10 : 0,
    avgConsistency: consCount > 0 ? Math.round((consSum / consCount) * 10) / 10 : null,
  };
}

/**
 * Builds a lookup table `levelId -> language -> LanguageLevelProgressSnapshot`
 * for all `supportsLanguage: true` levels across the provided language list.
 */
export function buildLevelLanguageProgressMap(
  levels: readonly LearningLevelDef[],
  languages: readonly string[],
  allProgressOrIndex: readonly LearningProgressDto[] | LearningProgressIndex,
): Readonly<Record<string, Readonly<Record<string, LanguageLevelProgressSnapshot>>>> {
  const index = ensureLearningProgressIndex(allProgressOrIndex);
  const result: Record<string, Record<string, LanguageLevelProgressSnapshot>> = {};

  for (const lv of levels) {
    if (!lv.supportsLanguage) continue;
    const perLang: Record<string, LanguageLevelProgressSnapshot> = {};
    for (const lang of languages) {
      perLang[lang] = computeLanguageLevelSnapshot(lv, lang, index);
    }
    result[lv.id] = perLang;
  }

  return result;
}

/**
 * Builds a lookup table `chapterId -> language -> LanguageChapterProgressSnapshot`
 * for the provided chapters and language list.
 */
export function buildChapterLanguageProgressMap(
  chapters: readonly LearningChapterDef[],
  languages: readonly string[],
  allProgressOrIndex: readonly LearningProgressDto[] | LearningProgressIndex,
): Readonly<Record<string, Readonly<Record<string, LanguageChapterProgressSnapshot>>>> {
  const index = ensureLearningProgressIndex(allProgressOrIndex);
  const result: Record<string, Record<string, LanguageChapterProgressSnapshot>> = {};

  for (const ch of chapters) {
    const perLang: Record<string, LanguageChapterProgressSnapshot> = {};
    for (const lang of languages) {
      perLang[lang] = computeLanguageChapterSnapshot(ch, lang, index);
    }
    result[ch.id] = perLang;
  }

  return result;
}
