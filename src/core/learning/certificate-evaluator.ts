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
 * Pure Headless Chapter Certificate Tier Evaluator (UNIX Rule of Separation).
 * Zero Svelte, DOM, or IPC dependencies.
 *
 * Evaluates chapter-wide 3-tier certificate eligibility & auto-upgrade criteria
 * strictly from 100% sub-level completion and total chapter star mastery:
 * - Tier I   (`silver`):      100% sub-levels completed (>= 1 star each), earnedStars < 50% of maxStars
 * - Tier II  (`gold`):        100% sub-levels completed (>= 1 star each), earnedStars >= 50% and < 100% of maxStars
 * - Tier III (`distinction`): 100% sub-levels completed with 3 stars on EVERY sub-level (100% of maxStars)
 */

import type { CertificateTier, LearningChapterDef } from './curriculum-schema';
import {
  computeLanguageChapterSnapshot,
  ensureLearningProgressIndex,
  type LearningProgressIndex,
} from './language-progress-index';
import type { LearningProgressDto } from '../ipc/contracts';

export const CERTIFICATE_TIER_RANK: Readonly<Record<CertificateTier, 1 | 2 | 3>> = Object.freeze({
  silver: 1,
  gold: 2,
  distinction: 3,
});

export interface ChapterCertificateEvaluation {
  readonly chapterId: string;
  readonly language: string;
  readonly eligible: boolean;
  readonly tier: CertificateTier | null;
  readonly completedLevels: number;
  readonly totalLevels: number;
  readonly completedSubLevels: number;
  readonly totalSubLevels: number;
  readonly earnedStars: number;
  readonly maxStars: number;
  readonly starPct: number;
  readonly goldStarThreshold: number;
  readonly avgWpm: number;
  readonly avgAccuracy: number;
  readonly avgConsistency: number | null;
  readonly nextTier: CertificateTier | null;
  readonly starsNeededForNextTier: number;
}

export function getCertificateTierRank(tier: CertificateTier | null | undefined): number {
  if (!tier) return 0;
  return CERTIFICATE_TIER_RANK[tier] ?? 0;
}

export function isCertificateTierUpgrade(
  previousTier: CertificateTier | null | undefined,
  nextTier: CertificateTier,
): boolean {
  return getCertificateTierRank(nextTier) > getCertificateTierRank(previousTier);
}

/**
 * Computes the star threshold required to earn Tier II (`gold`) for a chapter.
 * Equal to 50% of maximum chapter stars (rounded up), covering both half-star
 * mastery and 2-star-everywhere mastery (66.7%).
 */
export function resolveGoldStarThreshold(maxStars: number): number {
  if (maxStars <= 0) return 0;
  return Math.ceil(maxStars / 2);
}

/**
 * Pure 3-tier chapter certificate evaluator based on full chapter sub-level completion
 * and total chapter star ratio.
 */
export function evaluateChapterCertificateTier(
  completedSubLevels: number,
  totalSubLevels: number,
  earnedStars: number,
  maxStars: number,
): CertificateTier | null {
  if (totalSubLevels <= 0 || maxStars <= 0) return null;
  if (completedSubLevels < totalSubLevels) return null;
  if (earnedStars < totalSubLevels) return null;

  if (earnedStars >= maxStars) {
    return 'distinction';
  }
  if (earnedStars >= resolveGoldStarThreshold(maxStars)) {
    return 'gold';
  }
  return 'silver';
}

/**
 * Evaluates full chapter certificate eligibility, verified aggregate metrics,
 * and next-tier star upgrade targets for a specific `(chapter, language)` pair.
 */
export function evaluateChapterCertificateEligibility(
  chapter: LearningChapterDef,
  language: string,
  allProgressOrIndex: readonly LearningProgressDto[] | LearningProgressIndex,
): ChapterCertificateEvaluation {
  const index = ensureLearningProgressIndex(allProgressOrIndex);
  const snap = computeLanguageChapterSnapshot(chapter, language, index);
  const goldStarThreshold = resolveGoldStarThreshold(snap.maxStars);
  const tier = evaluateChapterCertificateTier(
    snap.completedSubLevels,
    snap.totalSubLevels,
    snap.earnedStars,
    snap.maxStars,
  );
  const eligible = tier !== null;
  const starPct = snap.maxStars > 0 ? Math.round((snap.earnedStars / snap.maxStars) * 100) : 0;

  let nextTier: CertificateTier | null = null;
  let starsNeededForNextTier = 0;

  if (tier === 'silver') {
    nextTier = 'gold';
    starsNeededForNextTier = Math.max(0, goldStarThreshold - snap.earnedStars);
  } else if (tier === 'gold') {
    nextTier = 'distinction';
    starsNeededForNextTier = Math.max(0, snap.maxStars - snap.earnedStars);
  }

  return Object.freeze({
    chapterId: chapter.id,
    language,
    eligible,
    tier,
    completedLevels: snap.completedLevels,
    totalLevels: snap.totalLevels,
    completedSubLevels: snap.completedSubLevels,
    totalSubLevels: snap.totalSubLevels,
    earnedStars: snap.earnedStars,
    maxStars: snap.maxStars,
    starPct,
    goldStarThreshold,
    avgWpm: snap.avgWpm,
    avgAccuracy: snap.avgAccuracy,
    avgConsistency: snap.avgConsistency,
    nextTier,
    starsNeededForNextTier,
  });
}
