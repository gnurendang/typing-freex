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

import { describe, expect, it } from 'vitest';
import type { LearningProgressDto } from '../../ipc/contracts';
import { getCurriculumChapters } from '../curriculum-loader';
import {
  evaluateChapterCertificateEligibility,
  evaluateChapterCertificateTier,
  isCertificateTierUpgrade,
  resolveGoldStarThreshold,
} from '../certificate-evaluator';
import { UNIVERSAL_LEARNING_LANGUAGE } from '../learning-language';

function makeProgressRow(
  language: string,
  chapterId: string,
  levelId: string,
  stars: number,
  wpm = 45,
  accuracy = 97,
): LearningProgressDto {
  return {
    language,
    chapter_id: chapterId,
    level_id: levelId,
    stars,
    best_wpm: wpm,
    best_accuracy: accuracy,
    best_consistency: 91,
    attempts_count: 1,
    completed_count: stars >= 1 ? 1 : 0,
    total_time_seconds: 25,
    first_completed_at: stars >= 1 ? '2026-11-24T00:00:00Z' : null,
    last_played_at: '2026-11-24T00:00:00Z',
  };
}

describe('certificate-evaluator (3-tier chapter star mastery)', () => {
  it('returns null unless 100% of sub-levels in the chapter are completed', () => {
    expect(evaluateChapterCertificateTier(0, 10, 0, 30)).toBeNull();
    expect(evaluateChapterCertificateTier(9, 10, 27, 30)).toBeNull();
    expect(evaluateChapterCertificateTier(10, 10, 9, 30)).toBeNull();
  });

  it('distinguishes Silver (all 1★), Gold (>=50% / all 2★), and Distinction (all 3★)', () => {
    // 60 sub-levels => maxStars = 180, gold threshold = 90 (50%)
    expect(resolveGoldStarThreshold(180)).toBe(90);

    // All 1★ (60/180 = 33.3%) -> silver
    expect(evaluateChapterCertificateTier(60, 60, 60, 180)).toBe('silver');
    // Just below 50% (89/180) -> silver
    expect(evaluateChapterCertificateTier(60, 60, 89, 180)).toBe('silver');
    // Exact 50% (90/180) -> gold
    expect(evaluateChapterCertificateTier(60, 60, 90, 180)).toBe('gold');
    // All 2★ (120/180 = 66.7%) -> gold
    expect(evaluateChapterCertificateTier(60, 60, 120, 180)).toBe('gold');
    // One star short of perfect (179/180) -> still gold
    expect(evaluateChapterCertificateTier(60, 60, 179, 180)).toBe('gold');
    // All 3★ (180/180 = 100%) -> distinction
    expect(evaluateChapterCertificateTier(60, 60, 180, 180)).toBe('distinction');
  });

  it('evaluates full chapter eligibility and upgrade path across universal + language sub-levels', () => {
    const ch01 = getCurriculumChapters().find((c) => c.id === 'ch01_home_row');
    expect(ch01).toBeDefined();
    if (!ch01) return;

    const allSubs = ch01.levels.flatMap((lv) =>
      lv.subLevels.map((sub) => ({ lv, sub })),
    );

    // 1) All sub-levels with 1★ => Tier I Silver
    const rowsAllOne: LearningProgressDto[] = allSubs.map(({ lv, sub }) =>
      makeProgressRow(
        lv.supportsLanguage && sub.supportsLanguage ? 'en' : UNIVERSAL_LEARNING_LANGUAGE,
        ch01.id,
        sub.id,
        1,
        32,
        95,
      ),
    );
    const evalSilver = evaluateChapterCertificateEligibility(ch01, 'en', rowsAllOne);
    expect(evalSilver.eligible).toBe(true);
    expect(evalSilver.tier).toBe('silver');
    expect(evalSilver.nextTier).toBe('gold');
    expect(evalSilver.starsNeededForNextTier).toBe(
      evalSilver.goldStarThreshold - evalSilver.earnedStars,
    );

    // Switching to 'id' where language sub-levels are NOT done => NOT eligible!
    const evalIdIncomplete = evaluateChapterCertificateEligibility(ch01, 'id', rowsAllOne);
    expect(evalIdIncomplete.eligible).toBe(false);
    expect(evalIdIncomplete.tier).toBeNull();

    // 2) All sub-levels with 2★ => Tier II Gold
    const rowsAllTwo: LearningProgressDto[] = allSubs.map(({ lv, sub }) =>
      makeProgressRow(
        lv.supportsLanguage && sub.supportsLanguage ? 'en' : UNIVERSAL_LEARNING_LANGUAGE,
        ch01.id,
        sub.id,
        2,
        46,
        97,
      ),
    );
    const evalGold = evaluateChapterCertificateEligibility(ch01, 'en', rowsAllTwo);
    expect(evalGold.eligible).toBe(true);
    expect(evalGold.tier).toBe('gold');
    expect(evalGold.nextTier).toBe('distinction');
    expect(evalGold.starsNeededForNextTier).toBe(evalGold.maxStars - evalGold.earnedStars);
    expect(isCertificateTierUpgrade(evalSilver.tier, 'gold')).toBe(true);

    // 3) All sub-levels with 3★ => Tier III Distinction
    const rowsAllThree: LearningProgressDto[] = allSubs.map(({ lv, sub }) =>
      makeProgressRow(
        lv.supportsLanguage && sub.supportsLanguage ? 'en' : UNIVERSAL_LEARNING_LANGUAGE,
        ch01.id,
        sub.id,
        3,
        62,
        99,
      ),
    );
    const evalDistinction = evaluateChapterCertificateEligibility(ch01, 'en', rowsAllThree);
    expect(evalDistinction.eligible).toBe(true);
    expect(evalDistinction.tier).toBe('distinction');
    expect(evalDistinction.nextTier).toBeNull();
    expect(evalDistinction.starsNeededForNextTier).toBe(0);
    expect(isCertificateTierUpgrade(evalGold.tier, 'distinction')).toBe(true);
    expect(isCertificateTierUpgrade('distinction', 'gold')).toBe(false);
  });
});
