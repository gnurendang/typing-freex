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

import type {
  LearningCertificateDto,
  LearningKeyMasteryDto,
  LearningKeyMasteryUpdateDto,
  LearningProgressDto,
} from '../ipc/contracts';
import type { FinalResult } from '../typing-engine/types';
import {
  chapterSupportsLanguage,
  type CertificateTier,
  type KeyMasteryTier,
  type LearningChapterDef,
  type LearningLevelDef,
  type StarRating,
} from './curriculum-schema';
import type { LearningSubLevelDef } from './sublevel-blueprint';
import { UNIVERSAL_LEARNING_LANGUAGE } from './learning-language';
import {
  buildChapterLanguageProgressMap,
  buildLearningProgressIndex,
  buildLevelLanguageProgressMap,
  computeLanguageChapterSnapshot,
  computeLanguageLevelRollupStars,
  computeLanguageLevelSnapshot,
  ensureLearningProgressIndex,
  isLevelCompletedInAnyLanguage,
  listCompletedLanguagesForLevel,
  type LanguageChapterProgressSnapshot,
  type LanguageLevelProgressSnapshot,
  type LearningProgressIndex,
} from './language-progress-index';

import {
  CERTIFICATE_TIER_RANK,
  evaluateChapterCertificateEligibility,
  evaluateChapterCertificateTier,
  getCertificateTierRank,
  isCertificateTierUpgrade,
  resolveGoldStarThreshold,
  type ChapterCertificateEvaluation,
} from './certificate-evaluator';

export {
  buildChapterLanguageProgressMap,
  buildLearningProgressIndex,
  buildLevelLanguageProgressMap,
  CERTIFICATE_TIER_RANK,
  computeLanguageChapterSnapshot,
  computeLanguageLevelSnapshot,
  ensureLearningProgressIndex,
  evaluateChapterCertificateEligibility,
  evaluateChapterCertificateTier,
  getCertificateTierRank,
  isCertificateTierUpgrade,
  isLevelCompletedInAnyLanguage,
  listCompletedLanguagesForLevel,
  resolveGoldStarThreshold,
  type ChapterCertificateEvaluation,
  type LanguageChapterProgressSnapshot,
  type LanguageLevelProgressSnapshot,
  type LearningProgressIndex,
};

export interface FocusKeyPerformance {
  readonly key: string;
  readonly attempts: number;
  readonly correct: number;
  readonly errors: number;
  readonly accuracy: number;
  readonly avgLatencyMs: number;
}

export interface LessonEvaluationResult {
  readonly levelId: string;
  readonly subLevelId: string | null;
  readonly subLevelOrder: number | null;
  readonly totalSubLevels: number | null;
  readonly chapterId: string;
  readonly passed: boolean;
  readonly stars: StarRating;
  readonly wpm: number;
  readonly rawWpm: number;
  readonly accuracy: number;
  readonly consistency: number | null;
  readonly durationSeconds: number;
  readonly minWpmMet: boolean;
  readonly minAccuracyMet: boolean;
  readonly nextStarWpm: number | null;
  readonly nextStarAccuracy: number | null;
  readonly focusKeyBreakdown: readonly FocusKeyPerformance[];
  readonly keyMasteryUpdates: readonly LearningKeyMasteryUpdateDto[];
  readonly certificateTier: CertificateTier | null;
}

export interface LevelSubLevelSummary {
  readonly levelId: string;
  readonly completedSubLevels: number;
  readonly totalSubLevels: number;
  readonly earnedSubLevelStars: number;
  readonly maxSubLevelStars: number;
  readonly rollupStars: StarRating;
  readonly isUnlocked: boolean;
  readonly isCompleted: boolean;
  readonly nextRecommendedSubLevelId: string;
}

export interface ChapterProgressSummary {
  readonly chapterId: string;
  readonly completedLevels: number;
  readonly totalLevels: number;
  readonly completedSubLevels: number;
  readonly totalSubLevels: number;
  readonly earnedStars: number;
  readonly maxStars: number;
  readonly isUnlocked: boolean;
  readonly isCompleted: boolean;
  readonly hasCertificate: boolean;
}

/**
 * Strict Level Star Rollup Invariant:
 * - 3 Stars: ONLY when every sub-level is completed AND earnedSubLevelStars === totalSubLevels * 3 (100% perfect).
 * - 2 Stars: ONLY when every sub-level is completed (>= 1 star) AND earnedSubLevelStars >= totalSubLevels * 2.
 * - 1 Star:  ONLY when every sub-level is completed (>= 1 star) and below 2-star threshold.
 * - 0 Stars: Whenever at least one sub-level has NOT yet been passed with >= 1 star.
 */
export function computeLevelRollupStars(
  completedSubLevels: number,
  totalSubLevels: number,
  earnedSubLevelStars: number,
): StarRating {
  return computeLanguageLevelRollupStars(
    completedSubLevels,
    totalSubLevels,
    earnedSubLevelStars,
  );
}

export function isLevelCompletedBySubLevels(
  level: LearningLevelDef,
  subLevelProgressById: Readonly<Record<string, LearningProgressDto>>,
): boolean {
  if (level.subLevels.length === 0) return false;
  for (const sub of level.subLevels) {
    const p = subLevelProgressById[sub.id];
    if (!p || p.stars < 1) {
      return false;
    }
  }
  return true;
}

export function computeStarRating(
  level: Pick<LearningLevelDef, 'criteria'>,
  wpm: number,
  accuracy: number,
  failedByDifficulty = false,
): StarRating {
  if (failedByDifficulty) return 0;
  const { minWpm, minAccuracy, starWpm, starAccuracy } = level.criteria;
  if (wpm < minWpm || accuracy < minAccuracy) {
    return 0;
  }
  if (wpm >= starWpm[2] && accuracy >= starAccuracy[2]) {
    return 3;
  }
  if (wpm >= starWpm[1] && accuracy >= starAccuracy[1]) {
    return 2;
  }
  return 1;
}

export function evaluateCertificateTier(
  stars: StarRating,
  accuracy: number,
): CertificateTier | null {
  if (stars === 0) return null;
  if (stars === 3 && accuracy >= 98) return 'distinction';
  if (stars >= 2) return 'gold';
  return 'silver';
}

export function extractKeyMasteryUpdates(result: FinalResult): LearningKeyMasteryUpdateDto[] {
  const updates: LearningKeyMasteryUpdateDto[] = [];
  for (const stat of Object.values(result.keyStats)) {
    if (!stat.key || stat.total <= 0) continue;
    updates.push({
      key_char: stat.key,
      attempts: stat.total,
      correct: stat.correct,
      latency_ms: Math.max(0, Math.round(stat.totalLatencyMs)),
    });
  }
  return updates;
}

export function evaluateLessonAttempt(
  level: LearningLevelDef,
  result: FinalResult,
  subLevel?: LearningSubLevelDef | null,
): LessonEvaluationResult {
  const activeCriteria = subLevel?.criteria ?? level.criteria;
  const wpm = Math.round(result.wpm * 10) / 10;
  const rawWpm = Math.round(result.rawWpm * 10) / 10;
  const accuracy = Math.round(result.accuracy * 10) / 10;
  const consistency =
    result.consistency !== null && result.consistency !== undefined
      ? Math.round(result.consistency * 10) / 10
      : null;

  const failed = Boolean(result.failedByDifficulty);
  const minWpmMet = !failed && wpm >= activeCriteria.minWpm;
  const minAccuracyMet = !failed && accuracy >= activeCriteria.minAccuracy;
  const stars = computeStarRating({ criteria: activeCriteria }, wpm, accuracy, failed);
  const passed = stars >= 1;

  let nextStarWpm: number | null = null;
  let nextStarAccuracy: number | null = null;
  if (stars < 3) {
    const targetIdx = stars as 0 | 1 | 2;
    nextStarWpm = activeCriteria.starWpm[targetIdx];
    nextStarAccuracy = activeCriteria.starAccuracy[targetIdx];
  }

  const focusKeys = subLevel?.focusKeys ?? level.focusKeys;
  const focusKeyBreakdown: FocusKeyPerformance[] = [];
  for (const key of focusKeys) {
    if (key === 'ShiftLeft' || key === 'ShiftRight') continue;
    const stat = result.keyStats[key] ?? result.keyStats[key.toLowerCase()];
    if (!stat || stat.total <= 0) continue;
    focusKeyBreakdown.push({
      key,
      attempts: stat.total,
      correct: stat.correct,
      errors: stat.errors,
      accuracy: Math.round((stat.correct / stat.total) * 1000) / 10,
      avgLatencyMs: Math.round(stat.totalLatencyMs / stat.total),
    });
  }

  const isFinalExamStage = !subLevel || subLevel.order >= subLevel.totalSubLevels;
  const certificateTier =
    level.archetype === 'chapter_exam' && passed && isFinalExamStage
      ? evaluateCertificateTier(stars, accuracy)
      : null;

  return {
    levelId: level.id,
    subLevelId: subLevel?.id ?? null,
    subLevelOrder: subLevel?.order ?? null,
    totalSubLevels: subLevel?.totalSubLevels ?? null,
    chapterId: level.chapterId,
    passed,
    stars,
    wpm,
    rawWpm,
    accuracy,
    consistency,
    durationSeconds: result.durationSeconds,
    minWpmMet,
    minAccuracyMet,
    nextStarWpm,
    nextStarAccuracy,
    focusKeyBreakdown,
    keyMasteryUpdates: extractKeyMasteryUpdates(result),
    certificateTier,
  };
}

export function classifyKeyMasteryTier(
  entry: LearningKeyMasteryDto | undefined,
): KeyMasteryTier {
  if (!entry || entry.total_attempts <= 0) return 'untested';
  if (entry.mastery_score >= 82) return 'mastered';
  if (entry.mastery_score >= 58) return 'learning';
  return 'weak';
}

export function selectWeakestKeys(
  masteryEntries: readonly LearningKeyMasteryDto[],
  limit = 5,
): string[] {
  return [...masteryEntries]
    .filter((e) => e.total_attempts >= 3 && e.key_char.length === 1 && e.key_char !== ' ')
    .sort((a, b) => a.mastery_score - b.mastery_score)
    .slice(0, limit)
    .map((e) => e.key_char);
}

export function resolveLevelUnlockMap(
  chapters: readonly LearningChapterDef[],
  progressByLevelId: Readonly<Record<string, LearningProgressDto>>,
  freeExploreEnabled: boolean,
  subLevelProgressById?: Readonly<Record<string, LearningProgressDto>>,
  allProgressOrIndex?: readonly LearningProgressDto[] | LearningProgressIndex,
): Record<string, boolean> {
  const unlocked: Record<string, boolean> = {};
  const levelById = new Map<string, LearningLevelDef>();
  for (const ch of chapters) {
    for (const lv of ch.levels) {
      levelById.set(lv.id, lv);
    }
  }

  const progressIndex = allProgressOrIndex
    ? ensureLearningProgressIndex(allProgressOrIndex)
    : null;

  for (const ch of chapters) {
    for (let i = 0; i < ch.levels.length; i++) {
      const lv = ch.levels[i]!;
      if (freeExploreEnabled) {
        unlocked[lv.id] = true;
        continue;
      }
      if (!lv.prerequisiteLevelId) {
        unlocked[lv.id] = true;
        continue;
      }
      const prereq = progressByLevelId[lv.prerequisiteLevelId];
      const prereqLevel = levelById.get(lv.prerequisiteLevelId);
      const prereqIsUnlocked = unlocked[lv.prerequisiteLevelId] ?? true;

      let prereqCompleted = false;
      if (subLevelProgressById && prereqLevel && prereqLevel.subLevels.length > 0) {
        prereqCompleted = isLevelCompletedBySubLevels(prereqLevel, subLevelProgressById);
      } else {
        prereqCompleted = Boolean(prereq && prereq.stars >= 1);
      }

      if (!prereqCompleted && progressIndex && prereqLevel) {
        prereqCompleted = isLevelCompletedInAnyLanguage(prereqLevel, progressIndex);
      }

      unlocked[lv.id] = prereqIsUnlocked && prereqCompleted;
    }
  }

  return unlocked;
}

export function summarizeChapterProgress(
  chapters: readonly LearningChapterDef[],
  progressByLevelId: Readonly<Record<string, LearningProgressDto>>,
  certificatesByChapterId: Readonly<Record<string, LearningCertificateDto>>,
  freeExploreEnabled: boolean,
  subLevelProgressById?: Readonly<Record<string, LearningProgressDto>>,
  precomputedLevelUnlockMap?: Readonly<Record<string, boolean>>,
): ChapterProgressSummary[] {
  const unlockMap =
    precomputedLevelUnlockMap ??
    resolveLevelUnlockMap(
      chapters,
      progressByLevelId,
      freeExploreEnabled,
      subLevelProgressById,
    );
  return chapters.map((ch) => {
    let completedLevels = 0;
    let completedSubLevels = 0;
    let totalSubLevels = 0;
    let earnedStars = 0;
    let anyUnlocked = false;

    for (const lv of ch.levels) {
      if (unlockMap[lv.id]) anyUnlocked = true;
      const p = progressByLevelId[lv.id];
      const subs = lv.subLevels;
      totalSubLevels += subs.length;

      let lvCompletedSubs = 0;
      let lvSubStars = 0;
      let hasExplicitSubProgress = false;

      if (subLevelProgressById && subs.length > 0) {
        for (const sub of subs) {
          const sp = subLevelProgressById[sub.id];
          if (sp && sp.stars >= 1) {
            hasExplicitSubProgress = true;
            lvCompletedSubs++;
            lvSubStars += sp.stars;
          }
        }
      }

      if (hasExplicitSubProgress) {
        completedSubLevels += lvCompletedSubs;
        earnedStars += lvSubStars;
        if (subs.length > 0 ? lvCompletedSubs === subs.length : Boolean(p && p.stars >= 1)) {
          completedLevels++;
        }
      } else if (p && p.stars >= 1) {
        completedLevels++;
        const fallbackMultiplier = subs.length > 0 ? subs.length : 1;
        completedSubLevels += subs.length;
        earnedStars += p.stars * fallbackMultiplier;
      }
    }

    const maxStars = totalSubLevels > 0 ? totalSubLevels * 3 : ch.levels.length * 3;

    return {
      chapterId: ch.id,
      completedLevels,
      totalLevels: ch.levels.length,
      completedSubLevels,
      totalSubLevels,
      earnedStars,
      maxStars,
      isUnlocked: freeExploreEnabled || anyUnlocked,
      isCompleted: completedLevels === ch.levels.length && ch.levels.length > 0,
      hasCertificate: Boolean(certificatesByChapterId[ch.id]),
    };
  });
}

export function getRecommendedNextLevelId(
  chapters: readonly LearningChapterDef[],
  progressByLevelId: Readonly<Record<string, LearningProgressDto>>,
  freeExploreEnabled: boolean,
  subLevelProgressById?: Readonly<Record<string, LearningProgressDto>>,
  precomputedLevelUnlockMap?: Readonly<Record<string, boolean>>,
): string | null {
  const unlockMap =
    precomputedLevelUnlockMap ??
    resolveLevelUnlockMap(
      chapters,
      progressByLevelId,
      freeExploreEnabled,
      subLevelProgressById,
    );

  for (const ch of chapters) {
    for (const lv of ch.levels) {
      const p = progressByLevelId[lv.id];
      const completed =
        subLevelProgressById && lv.subLevels.length > 0
          ? isLevelCompletedBySubLevels(lv, subLevelProgressById)
          : Boolean(p && p.stars >= 1);
      if (unlockMap[lv.id] && !completed) {
        return lv.id;
      }
    }
  }

  // If all levels have >=1 star, recommend the lowest-star level or first level
  for (const ch of chapters) {
    for (const lv of ch.levels) {
      const p = progressByLevelId[lv.id];
      if (p && p.stars < 3) {
        return lv.id;
      }
    }
  }

  return chapters[0]?.levels[0]?.id ?? null;
}

/**
 * Resolves the effective progress record per level ID across universal (`supportsLanguage === false`)
 * and language-isolated (`supportsLanguage === true`) levels so completing a vocabulary level in
 * one language never leaks completion or star progress into another language.
 */
export function resolveEffectiveProgressMap(
  chapters: readonly LearningChapterDef[],
  allProgress: readonly LearningProgressDto[],
  resolveLanguageForLevel: (level: LearningLevelDef) => string,
): Record<string, LearningProgressDto> {
  const byLangAndLevel = new Map<string, LearningProgressDto>();
  const bestLegacyByLevel = new Map<string, LearningProgressDto>();

  for (const item of allProgress) {
    byLangAndLevel.set(`${item.language}::${item.level_id}`, item);
    const existing = bestLegacyByLevel.get(item.level_id);
    if (
      !existing ||
      item.stars > existing.stars ||
      (item.stars === existing.stars && item.best_wpm > existing.best_wpm)
    ) {
      bestLegacyByLevel.set(item.level_id, item);
    }
  }

  const resolved: Record<string, LearningProgressDto> = {};
  for (const ch of chapters) {
    for (const lv of ch.levels) {
      const targetLang = !lv.supportsLanguage
        ? UNIVERSAL_LEARNING_LANGUAGE
        : resolveLanguageForLevel(lv);

      const parentMatch = !lv.supportsLanguage
        ? (byLangAndLevel.get(`${UNIVERSAL_LEARNING_LANGUAGE}::${lv.id}`) ?? bestLegacyByLevel.get(lv.id))
        : byLangAndLevel.get(`${targetLang}::${lv.id}`);

      if (lv.subLevels.length > 0) {
        let hasExplicitSub = false;
        let completedSubs = 0;
        let earnedSubStars = 0;
        let bestWpm = 0;
        let bestAcc = 0;
        let bestCons: number | null = null;
        let attemptsCount = 0;
        let completedCount = 0;
        let totalTime = 0;
        let firstCompletedAt: string | null = null;
        let lastPlayedAt = '';
        for (const sub of lv.subLevels) {
          const isLangSub = lv.supportsLanguage && sub.supportsLanguage;
          const subMatch = !isLangSub
            ? (byLangAndLevel.get(`${UNIVERSAL_LEARNING_LANGUAGE}::${sub.id}`) ?? bestLegacyByLevel.get(sub.id))
            : byLangAndLevel.get(`${targetLang}::${sub.id}`);
          if (subMatch) {
            hasExplicitSub = true;
            if (subMatch.best_wpm > bestWpm) bestWpm = subMatch.best_wpm;
            if (subMatch.best_accuracy > bestAcc) bestAcc = subMatch.best_accuracy;
            if (
              subMatch.best_consistency !== null &&
              (bestCons === null || subMatch.best_consistency > bestCons)
            ) {
              bestCons = subMatch.best_consistency;
            }
            attemptsCount += subMatch.attempts_count;
            completedCount += subMatch.completed_count;
            totalTime += subMatch.total_time_seconds;
            if (subMatch.first_completed_at && (!firstCompletedAt || subMatch.first_completed_at < firstCompletedAt)) {
              firstCompletedAt = subMatch.first_completed_at;
            }
            if (subMatch.last_played_at > lastPlayedAt) lastPlayedAt = subMatch.last_played_at;
            if (subMatch.stars >= 1) {
              completedSubs++;
              earnedSubStars += subMatch.stars;
            }
          }
        }
        if (hasExplicitSub) {
          const rollupStars = computeLevelRollupStars(
            completedSubs,
            lv.subLevels.length,
            earnedSubStars,
          );
          if (parentMatch) {
            resolved[lv.id] = {
              ...parentMatch,
              stars: rollupStars,
            };
          } else {
            resolved[lv.id] = {
              language: targetLang,
              chapter_id: ch.id,
              level_id: lv.id,
              stars: rollupStars,
              best_wpm: bestWpm,
              best_accuracy: bestAcc,
              best_consistency: bestCons,
              attempts_count: attemptsCount,
              completed_count: completedCount,
              total_time_seconds: totalTime,
              first_completed_at: rollupStars >= 1 ? firstCompletedAt : null,
              last_played_at: lastPlayedAt,
            };
          }
          continue;
        }
      }

      if (parentMatch) {
        resolved[lv.id] = parentMatch;
      }
    }
  }

  return resolved;
}

function isHigherPriorityCertificate(
  candidate: LearningCertificateDto,
  existing: LearningCertificateDto | undefined,
): boolean {
  if (!existing) return true;
  const candRank = getCertificateTierRank(candidate.tier);
  const existRank = getCertificateTierRank(existing.tier);
  if (candRank !== existRank) return candRank > existRank;
  if (candidate.wpm !== existing.wpm) return candidate.wpm > existing.wpm;
  return candidate.issued_at > existing.issued_at;
}

/**
 * Resolves the highest-rank chapter certificate per chapter ID, honoring universal vs language-scoped chapters.
 */
export function resolveEffectiveCertificateMap(
  chapters: readonly LearningChapterDef[],
  allCertificates: readonly LearningCertificateDto[],
  resolveChapterLanguage: (chapterId: string) => string,
): Record<string, LearningCertificateDto> {
  const byLangAndChapter = new Map<string, LearningCertificateDto>();
  const fallbackByChapter = new Map<string, LearningCertificateDto>();

  for (const cert of allCertificates) {
    const langKey = `${cert.language}::${cert.chapter_id}`;
    if (isHigherPriorityCertificate(cert, byLangAndChapter.get(langKey))) {
      byLangAndChapter.set(langKey, cert);
    }
    if (isHigherPriorityCertificate(cert, fallbackByChapter.get(cert.chapter_id))) {
      fallbackByChapter.set(cert.chapter_id, cert);
    }
  }

  const resolved: Record<string, LearningCertificateDto> = {};
  for (const ch of chapters) {
    if (!chapterSupportsLanguage(ch)) {
      const universal = byLangAndChapter.get(`${UNIVERSAL_LEARNING_LANGUAGE}::${ch.id}`);
      const match = universal ?? fallbackByChapter.get(ch.id);
      if (match) {
        resolved[ch.id] = match;
      }
      continue;
    }

    const targetLang = resolveChapterLanguage(ch.id);
    const exact = byLangAndChapter.get(`${targetLang}::${ch.id}`);
    if (exact) {
      resolved[ch.id] = exact;
    }
  }

  return resolved;
}

/**
 * Resolves effective progress per sub-level ID (`<level_id>__sub01..N`), preserving
 * backward compatibility with legacy parent-level records when no sub-level records exist yet.
 */
export function resolveEffectiveSubLevelProgressMap(
  chapters: readonly LearningChapterDef[],
  allProgress: readonly LearningProgressDto[],
  resolveLanguageForLevel: (level: LearningLevelDef) => string,
): Record<string, LearningProgressDto> {
  const byLangAndId = new Map<string, LearningProgressDto>();
  const bestLegacyById = new Map<string, LearningProgressDto>();

  for (const item of allProgress) {
    byLangAndId.set(`${item.language}::${item.level_id}`, item);
    const existing = bestLegacyById.get(item.level_id);
    if (
      !existing ||
      item.stars > existing.stars ||
      (item.stars === existing.stars && item.best_wpm > existing.best_wpm)
    ) {
      bestLegacyById.set(item.level_id, item);
    }
  }

  const resolved: Record<string, LearningProgressDto> = {};
  for (const ch of chapters) {
    for (const lv of ch.levels) {
      const targetLang = !lv.supportsLanguage
        ? UNIVERSAL_LEARNING_LANGUAGE
        : resolveLanguageForLevel(lv);

      let hasAnyExplicitSub = false;
      for (const sub of lv.subLevels) {
        const isLangSub = lv.supportsLanguage && sub.supportsLanguage;
        const match = !isLangSub
          ? (byLangAndId.get(`${UNIVERSAL_LEARNING_LANGUAGE}::${sub.id}`) ?? bestLegacyById.get(sub.id))
          : byLangAndId.get(`${targetLang}::${sub.id}`);
        if (match) {
          resolved[sub.id] = match;
          hasAnyExplicitSub = true;
        }
      }

      // If user already passed this level prior to the Sub-Level update, honor their legacy completion
      if (!hasAnyExplicitSub) {
        const parentMatch = !lv.supportsLanguage
          ? (byLangAndId.get(`${UNIVERSAL_LEARNING_LANGUAGE}::${lv.id}`) ?? bestLegacyById.get(lv.id))
          : byLangAndId.get(`${targetLang}::${lv.id}`);
        if (parentMatch && parentMatch.stars >= 1) {
          for (const sub of lv.subLevels) {
            resolved[sub.id] = { ...parentMatch, level_id: sub.id };
          }
        }
      }
    }
  }

  return resolved;
}

export function resolveSubLevelUnlockMap(
  chapters: readonly LearningChapterDef[],
  subLevelProgressById: Readonly<Record<string, LearningProgressDto>>,
  levelUnlockMap: Readonly<Record<string, boolean>>,
  freeExploreEnabled: boolean,
): Record<string, boolean> {
  const unlocked: Record<string, boolean> = {};

  for (const ch of chapters) {
    for (const lv of ch.levels) {
      const levelOpen = freeExploreEnabled || Boolean(levelUnlockMap[lv.id]);
      for (const sub of lv.subLevels) {
        if (freeExploreEnabled) {
          unlocked[sub.id] = true;
          continue;
        }
        if (!levelOpen) {
          unlocked[sub.id] = false;
          continue;
        }
        if (!sub.prerequisiteSubLevelId) {
          unlocked[sub.id] = true;
          continue;
        }
        const prev = subLevelProgressById[sub.prerequisiteSubLevelId];
        unlocked[sub.id] = Boolean(prev && prev.stars >= 1);
      }
    }
  }

  return unlocked;
}

export function summarizeLevelSubLevels(
  chapters: readonly LearningChapterDef[],
  subLevelProgressById: Readonly<Record<string, LearningProgressDto>>,
  levelUnlockMap: Readonly<Record<string, boolean>>,
  freeExploreEnabled: boolean,
  precomputedSubLevelUnlockMap?: Readonly<Record<string, boolean>>,
): Record<string, LevelSubLevelSummary> {
  const summaries: Record<string, LevelSubLevelSummary> = {};
  const subUnlock =
    precomputedSubLevelUnlockMap ??
    resolveSubLevelUnlockMap(
      chapters,
      subLevelProgressById,
      levelUnlockMap,
      freeExploreEnabled,
    );

  for (const ch of chapters) {
    for (const lv of ch.levels) {
      const totalSubLevels = lv.subLevels.length;
      let completedSubLevels = 0;
      let earnedSubLevelStars = 0;
      let firstIncompleteId: string | null = null;
      let firstImperfectId: string | null = null;

      for (const sub of lv.subLevels) {
        const p = subLevelProgressById[sub.id];
        if (p && p.stars >= 1) {
          completedSubLevels++;
          earnedSubLevelStars += p.stars;
          if (p.stars < 3 && !firstImperfectId && subUnlock[sub.id]) {
            firstImperfectId = sub.id;
          }
        } else if (!firstIncompleteId && subUnlock[sub.id]) {
          firstIncompleteId = sub.id;
        }
      }

      const isCompleted = completedSubLevels === totalSubLevels && totalSubLevels > 0;
      const maxSubLevelStars = totalSubLevels * 3;
      const rollupStars = computeLevelRollupStars(
        completedSubLevels,
        totalSubLevels,
        earnedSubLevelStars,
      );

      summaries[lv.id] = {
        levelId: lv.id,
        completedSubLevels,
        totalSubLevels,
        earnedSubLevelStars,
        maxSubLevelStars,
        rollupStars,
        isUnlocked: freeExploreEnabled || Boolean(levelUnlockMap[lv.id]),
        isCompleted,
        nextRecommendedSubLevelId:
          firstIncompleteId ?? firstImperfectId ?? lv.subLevels[0]?.id ?? lv.id,
      };
    }
  }

  return summaries;
}

export function getRecommendedNextSubLevelId(
  chapters: readonly LearningChapterDef[],
  subLevelProgressById: Readonly<Record<string, LearningProgressDto>>,
  subLevelUnlockMap: Readonly<Record<string, boolean>>,
): string | null {
  for (const ch of chapters) {
    for (const lv of ch.levels) {
      for (const sub of lv.subLevels) {
        const p = subLevelProgressById[sub.id];
        if (subLevelUnlockMap[sub.id] && (!p || p.stars === 0)) {
          return sub.id;
        }
      }
    }
  }
  for (const ch of chapters) {
    for (const lv of ch.levels) {
      for (const sub of lv.subLevels) {
        const p = subLevelProgressById[sub.id];
        if (p && p.stars < 3) {
          return sub.id;
        }
      }
    }
  }
  return chapters[0]?.levels[0]?.subLevels[0]?.id ?? null;
}

