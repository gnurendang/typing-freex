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
import type { FinalResult } from '../../typing-engine/types';
import type { LearningProgressDto } from '../../ipc/contracts';
import { getCurriculumChapters, getLevelById } from '../curriculum-loader';
import {
  buildLearningProgressIndex,
  classifyKeyMasteryTier,
  computeLanguageChapterSnapshot,
  computeLanguageLevelSnapshot,
  computeLevelRollupStars,
  computeStarRating,
  evaluateLessonAttempt,
  getRecommendedNextLevelId,
  isLevelCompletedInAnyLanguage,
  listCompletedLanguagesForLevel,
  resolveEffectiveProgressMap,
  resolveEffectiveSubLevelProgressMap,
  resolveLevelUnlockMap,
  resolveSubLevelUnlockMap,
  selectWeakestKeys,
  summarizeChapterProgress,
  summarizeLevelSubLevels,
} from '../learning-evaluator';
import {
  buildLearningHeatmapKeyCells,
  buildLearningHeatmapMap,
} from '../learning-heatmap-adapter';

function makeFinalResult(overrides: Partial<FinalResult> = {}): FinalResult {
  return {
    uuid: 'test-uuid',
    config: { mode: 'words', wordLimit: 24 },
    wpm: 30,
    rawWpm: 32,
    accuracy: 98,
    consistency: 90,
    durationSeconds: 18,
    completedAt: '2026-11-16T10:00:00.000Z',
    liveMetrics: {
      wpm: 30,
      rawWpm: 32,
      accuracy: 98,
      consistency: 90,
      correctChars: 120,
      incorrectChars: 2,
      extraChars: 0,
      missedChars: 0,
      characterProducingKeystrokes: 122,
      totalKeystrokes: 122,
    },
    timeline: [],
    keyStats: {
      f: { key: 'f', total: 20, correct: 20, errors: 0, totalLatencyMs: 2400 },
      j: { key: 'j', total: 20, correct: 18, errors: 2, totalLatencyMs: 3600 },
    },
    latencyStats: { meanMs: 150, medianMs: 140, p95Ms: 250, pausesCount: 0 },
    rawEvents: [],
    ...overrides,
  };
}

describe('learning-evaluator', () => {
  it('computes 0..3 stars accurately against level criteria', () => {
    const level = getLevelById('ch01_lv01_fj_anchor')!;
    expect(computeStarRating(level, 8, 99)).toBe(0);
    expect(computeStarRating(level, 30, 90)).toBe(0);
    expect(computeStarRating(level, 12, 95)).toBe(1);
    expect(computeStarRating(level, 20, 97)).toBe(2);
    expect(computeStarRating(level, 28, 99)).toBe(3);
  });

  it('evaluates chapter exam and issues certificate tier', () => {
    const exam = getLevelById('ch01_lv07_home_row_exam')!;
    const eval3 = evaluateLessonAttempt(exam, makeFinalResult({ wpm: 46, accuracy: 99 }));
    expect(eval3.passed).toBe(true);
    expect(eval3.stars).toBe(3);
    expect(eval3.certificateTier).toBe('distinction');

    const evalFail = evaluateLessonAttempt(exam, makeFinalResult({ wpm: 18, accuracy: 90 }));
    expect(evalFail.passed).toBe(false);
    expect(evalFail.stars).toBe(0);
    expect(evalFail.certificateTier).toBeNull();
  });

  it('unlocks levels sequentially or via Free Explore toggle', () => {
    const chapters = getCurriculumChapters();
    const emptyUnlock = resolveLevelUnlockMap(chapters, {}, false);
    expect(emptyUnlock['ch01_lv01_fj_anchor']).toBe(true);
    expect(emptyUnlock['ch01_lv02_dk_middle']).toBe(false);

    const progress: Record<string, LearningProgressDto> = {
      ch01_lv01_fj_anchor: {
        language: 'en',
        chapter_id: 'ch01_home_row',
        level_id: 'ch01_lv01_fj_anchor',
        stars: 2,
        best_wpm: 22,
        best_accuracy: 97,
        best_consistency: 90,
        attempts_count: 1,
        completed_count: 1,
        total_time_seconds: 18,
        first_completed_at: '2026-11-16T10:00:00Z',
        last_played_at: '2026-11-16T10:00:00Z',
      },
    };
    const nextUnlock = resolveLevelUnlockMap(chapters, progress, false);
    expect(nextUnlock['ch01_lv02_dk_middle']).toBe(true);

    const freeExploreUnlock = resolveLevelUnlockMap(chapters, {}, true);
    expect(freeExploreUnlock['ch10_lv06_grandmaster_final_exam']).toBe(true);
  });

  it('classifies key mastery tiers and selects weakest keys', () => {
    expect(classifyKeyMasteryTier(undefined)).toBe('untested');
    const weakest = selectWeakestKeys([
      {
        language: 'en',
        key_char: 'a',
        total_attempts: 20,
        correct_attempts: 19,
        total_latency_ms: 2400,
        mastery_score: 91,
        updated_at: '2026-11-16T10:00:00Z',
      },
      {
        language: 'en',
        key_char: 'q',
        total_attempts: 15,
        correct_attempts: 9,
        total_latency_ms: 5200,
        mastery_score: 45,
        updated_at: '2026-11-16T10:00:00Z',
      },
      {
        language: 'en',
        key_char: 'z',
        total_attempts: 10,
        correct_attempts: 7,
        total_latency_ms: 3400,
        mastery_score: 52,
        updated_at: '2026-11-16T10:00:00Z',
      },
    ]);
    expect(weakest).toEqual(['q', 'z', 'a']);
  });

  it('isolates per-language progress on word levels while sharing universal key-intro levels', () => {
    const chapters = getCurriculumChapters();
    const allProgress: LearningProgressDto[] = [
      {
        language: 'universal',
        chapter_id: 'ch01_home_row',
        level_id: 'ch01_lv01_fj_anchor',
        stars: 3,
        best_wpm: 28,
        best_accuracy: 99,
        best_consistency: 92,
        attempts_count: 1,
        completed_count: 1,
        total_time_seconds: 15,
        first_completed_at: '2026-11-16T10:00:00Z',
        last_played_at: '2026-11-16T10:00:00Z',
      },
      {
        language: 'id',
        chapter_id: 'ch01_home_row',
        level_id: 'ch01_lv06_home_row_words',
        stars: 3,
        best_wpm: 42,
        best_accuracy: 99,
        best_consistency: 95,
        attempts_count: 1,
        completed_count: 1,
        total_time_seconds: 22,
        first_completed_at: '2026-11-16T10:05:00Z',
        last_played_at: '2026-11-16T10:05:00Z',
      },
    ];

    const idResolved = resolveEffectiveProgressMap(chapters, allProgress, () => 'id');
    expect(idResolved['ch01_lv01_fj_anchor']?.stars).toBe(3);
    expect(idResolved['ch01_lv06_home_row_words']?.stars).toBe(3);

    const enResolved = resolveEffectiveProgressMap(chapters, allProgress, () => 'en');
    expect(enResolved['ch01_lv01_fj_anchor']?.stars).toBe(3);
    expect(enResolved['ch01_lv06_home_row_words']).toBeUndefined();
  });

  it('adapts learning key mastery records into mechanical heatmap entries cleanly', () => {
    const heatmap = buildLearningHeatmapMap({
      f: {
        language: 'en',
        key_char: 'f',
        total_attempts: 50,
        correct_attempts: 48,
        total_latency_ms: 8500,
        mastery_score: 90,
        updated_at: '2026-11-16T10:00:00Z',
      },
    });
    const entry = heatmap.get('f');
    expect(entry?.total_presses).toBe(50);
    expect(entry?.errors).toBe(2);
    expect(entry?.error_rate).toBe(4);
    expect(entry?.avg_latency_ms).toBe(170);

    const rows = buildLearningHeatmapKeyCells(heatmap);
    expect(rows).toHaveLength(5);
    const fCell = rows[2]?.find((c) => c.id === 'f');
    expect(fCell?.rate).toBe('4%');
    expect(fCell?.totalPresses).toBe(50);
  });

  it('tracks granular sub-level progression, sequential unlocking, and legacy fallback', () => {
    const chapters = getCurriculumChapters();
    const lv1 = getLevelById('ch01_lv01_fj_anchor')!;
    const sub1 = lv1.subLevels[0]!;
    const sub2 = lv1.subLevels[1]!;

    const allProgress: LearningProgressDto[] = [
      {
        language: 'universal',
        chapter_id: 'ch01_home_row',
        level_id: sub1.id,
        stars: 3,
        best_wpm: 20,
        best_accuracy: 99,
        best_consistency: 92,
        attempts_count: 1,
        completed_count: 1,
        total_time_seconds: 12,
        first_completed_at: '2026-11-16T10:00:00Z',
        last_played_at: '2026-11-16T10:00:00Z',
      },
    ];

    const levelUnlock = resolveLevelUnlockMap(chapters, {}, false);
    const subProg = resolveEffectiveSubLevelProgressMap(chapters, allProgress, () => 'en');
    const subUnlock = resolveSubLevelUnlockMap(chapters, subProg, levelUnlock, false);
    const summaries = summarizeLevelSubLevels(chapters, subProg, levelUnlock, false);
    const chapterSummaries = summarizeChapterProgress(chapters, {}, {}, false, subProg);

    expect(subProg[sub1.id]?.stars).toBe(3);
    expect(subUnlock[sub1.id]).toBe(true);
    expect(subUnlock[sub2.id]).toBe(true);
    expect(subUnlock[lv1.subLevels[2]!.id]).toBe(false);
    expect(summaries[lv1.id]?.completedSubLevels).toBe(1);
    expect(summaries[lv1.id]?.earnedSubLevelStars).toBe(3);
    expect(summaries[lv1.id]?.rollupStars).toBe(0);
    expect(summaries[lv1.id]?.nextRecommendedSubLevelId).toBe(sub2.id);
    expect(summaries[lv1.id]?.isCompleted).toBe(false);
    expect(levelUnlock['ch01_lv02_dk_middle']).toBe(false);

    // Chapter star counter synchronizes immediately with completed sub-level stars
    const ch01Summary = chapterSummaries.find((c) => c.chapterId === 'ch01_home_row')!;
    expect(ch01Summary.earnedStars).toBe(3);
    expect(ch01Summary.completedSubLevels).toBe(1);
    expect(ch01Summary.completedLevels).toBe(0);
    expect(ch01Summary.maxStars).toBe(ch01Summary.totalSubLevels * 3);
  });

  it('requires 100% 3-star completion across all sub-levels before awarding 3 stars on the parent level', () => {
    expect(computeLevelRollupStars(0, 11, 0)).toBe(0);
    expect(computeLevelRollupStars(1, 11, 3)).toBe(0);
    expect(computeLevelRollupStars(5, 11, 12)).toBe(0);
    expect(computeLevelRollupStars(10, 11, 30)).toBe(0);
    expect(computeLevelRollupStars(11, 11, 11)).toBe(1);
    expect(computeLevelRollupStars(11, 11, 29)).toBe(2);
    expect(computeLevelRollupStars(11, 11, 32)).toBe(2);
    expect(computeLevelRollupStars(11, 11, 33)).toBe(3);

    const chapters = getCurriculumChapters();
    const lv1 = getLevelById('ch01_lv01_fj_anchor')!;
    expect(lv1.subLevels).toHaveLength(11);

    const subRows29of33: LearningProgressDto[] = lv1.subLevels.map((sub, idx) => ({
      language: 'universal',
      chapter_id: 'ch01_home_row',
      level_id: sub.id,
      stars: idx === 3 || idx === 4 ? 1 : 3,
      best_wpm: 41,
      best_accuracy: 100,
      best_consistency: 95,
      attempts_count: 1,
      completed_count: 1,
      total_time_seconds: 10,
      first_completed_at: '2026-11-16T10:00:00Z',
      last_played_at: '2026-11-16T10:00:00Z',
    }));

    // Simulate a stale parent row that previously stored stars = 3 in SQLite
    const withStaleParent: LearningProgressDto[] = [
      ...subRows29of33,
      {
        language: 'universal',
        chapter_id: 'ch01_home_row',
        level_id: lv1.id,
        stars: 3,
        best_wpm: 41,
        best_accuracy: 100,
        best_consistency: 95,
        attempts_count: 11,
        completed_count: 11,
        total_time_seconds: 110,
        first_completed_at: '2026-11-16T10:00:00Z',
        last_played_at: '2026-11-16T10:00:00Z',
      },
    ];

    const effectiveProgress = resolveEffectiveProgressMap(chapters, withStaleParent, () => 'en');
    expect(effectiveProgress[lv1.id]?.stars).toBe(2);

    const subProg = resolveEffectiveSubLevelProgressMap(chapters, withStaleParent, () => 'en');
    const levelUnlock = resolveLevelUnlockMap(chapters, effectiveProgress, false, subProg);
    const summaries = summarizeLevelSubLevels(chapters, subProg, levelUnlock, false);
    expect(summaries[lv1.id]?.earnedSubLevelStars).toBe(29);
    expect(summaries[lv1.id]?.maxSubLevelStars).toBe(33);
    expect(summaries[lv1.id]?.rollupStars).toBe(2);
    expect(summaries[lv1.id]?.nextRecommendedSubLevelId).toBe(lv1.subLevels[3]!.id);
    expect(levelUnlock['ch01_lv02_dk_middle']).toBe(true);
  });

  it('keeps the next level strictly locked until all sub-levels of the prerequisite level earn at least 1 star', () => {
    const chapters = getCurriculumChapters();
    const lv1 = getLevelById('ch01_lv01_fj_anchor')!;
    const lv2 = getLevelById('ch01_lv02_dk_middle')!;
    const lv3 = getLevelById('ch01_lv03_sl_ring')!;

    const makeRow = (id: string, stars: 0 | 1 | 2 | 3): LearningProgressDto => ({
      language: 'universal',
      chapter_id: 'ch01_home_row',
      level_id: id,
      stars,
      best_wpm: 35,
      best_accuracy: 98,
      best_consistency: 92,
      attempts_count: 1,
      completed_count: stars >= 1 ? 1 : 0,
      total_time_seconds: 12,
      first_completed_at: stars >= 1 ? '2026-11-17T08:00:00Z' : null,
      last_played_at: '2026-11-17T08:00:00Z',
    });

    // Level 1 fully completed (11/11, 33/33)
    const lv1Subs = lv1.subLevels.map((s) => makeRow(s.id, 3));
    // Level 2 partially completed (only 5/11 screens, 12/33 stars) + stale parent row
    const lv2PartialSubs = lv2.subLevels.slice(0, 5).map((s, i) => makeRow(s.id, i < 2 ? 3 : 2));
    const partialRecords: LearningProgressDto[] = [
      ...lv1Subs,
      makeRow(lv1.id, 3),
      ...lv2PartialSubs,
      makeRow(lv2.id, 1),
    ];

    const partialEff = resolveEffectiveProgressMap(chapters, partialRecords, () => 'en');
    const partialSub = resolveEffectiveSubLevelProgressMap(chapters, partialRecords, () => 'en');
    const partialUnlock = resolveLevelUnlockMap(chapters, partialEff, false, partialSub);
    const partialSummaries = summarizeLevelSubLevels(chapters, partialSub, partialUnlock, false);
    const partialChapters = summarizeChapterProgress(chapters, partialEff, {}, false, partialSub);
    const partialRec = getRecommendedNextLevelId(chapters, partialEff, false, partialSub);

    expect(partialEff[lv2.id]?.stars).toBe(0);
    expect(partialUnlock[lv1.id]).toBe(true);
    expect(partialUnlock[lv2.id]).toBe(true);
    expect(partialUnlock[lv3.id]).toBe(false);
    expect(partialSummaries[lv2.id]?.rollupStars).toBe(0);
    expect(partialSummaries[lv2.id]?.isCompleted).toBe(false);
    expect(partialChapters[0]?.completedLevels).toBe(1);
    expect(partialRec).toBe(lv2.id);

    // Complete all remaining sub-levels of Level 2 with >= 1 star (without parent row) -> Level 3 unlocks
    const lv2FullSubs = lv2.subLevels.map((s) => makeRow(s.id, 1));
    const fullRecords: LearningProgressDto[] = [...lv1Subs, ...lv2FullSubs];

    const fullEff = resolveEffectiveProgressMap(chapters, fullRecords, () => 'en');
    const fullSub = resolveEffectiveSubLevelProgressMap(chapters, fullRecords, () => 'en');
    const fullUnlock = resolveLevelUnlockMap(chapters, fullEff, false, fullSub);
    const fullChapters = summarizeChapterProgress(chapters, fullEff, {}, false, fullSub);
    const fullRec = getRecommendedNextLevelId(chapters, fullEff, false, fullSub);

    expect(fullEff[lv2.id]?.stars).toBe(1);
    expect(fullUnlock[lv3.id]).toBe(true);
    expect(fullChapters[0]?.completedLevels).toBe(2);
    expect(fullRec).toBe(lv3.id);
  });

  it('tracks per-language progress snapshots and keeps downstream levels unlocked once 100% sub-levels pass (>= 1 star) in any single language', () => {
    const chapters = getCurriculumChapters();
    const ch01 = chapters[0]!;
    const lv6 = getLevelById('ch01_lv06_home_row_words')!;
    const lv7 = getLevelById('ch01_lv07_home_row_exam')!;
    expect(lv6.supportsLanguage).toBe(true);
    expect(lv7.prerequisiteLevelId).toBe(lv6.id);

    const makeRow = (
      id: string,
      language: string,
      stars: 0 | 1 | 2 | 3,
    ): LearningProgressDto => ({
      language,
      chapter_id: ch01.id,
      level_id: id,
      stars,
      best_wpm: 36,
      best_accuracy: 98,
      best_consistency: 92,
      attempts_count: 1,
      completed_count: stars >= 1 ? 1 : 0,
      total_time_seconds: 12,
      first_completed_at: stars >= 1 ? '2026-11-23T10:00:00Z' : null,
      last_played_at: '2026-11-23T10:00:00Z',
    });

    // Complete prerequisites lv01..lv05 (using each level's actual language scope)
    const prereqRows: LearningProgressDto[] = ch01.levels
      .slice(0, 5)
      .flatMap((lv) =>
        lv.subLevels.map((s) => makeRow(s.id, lv.supportsLanguage ? 'en' : 'universal', 2)),
      );

    // Split partial completion across EN (first half) and ID (second half) MUST keep lv7 LOCKED
    const splitHalf = Math.floor(lv6.subLevels.length / 2);
    const partialSplitRecords: LearningProgressDto[] = [
      ...prereqRows,
      ...lv6.subLevels.slice(0, splitHalf).map((s) => makeRow(s.id, 'en', 3)),
      ...lv6.subLevels.slice(splitHalf).map((s) => makeRow(s.id, 'id', 3)),
    ];

    const splitIndex = buildLearningProgressIndex(partialSplitRecords);
    expect(isLevelCompletedInAnyLanguage(lv6, splitIndex)).toBe(false);
    expect(listCompletedLanguagesForLevel(lv6, splitIndex)).toEqual([]);

    const splitEffId = resolveEffectiveProgressMap(chapters, partialSplitRecords, () => 'id');
    const splitSubId = resolveEffectiveSubLevelProgressMap(chapters, partialSplitRecords, () => 'id');
    const splitUnlock = resolveLevelUnlockMap(chapters, splitEffId, false, splitSubId, splitIndex);
    expect(splitUnlock[lv6.id]).toBe(true);
    expect(splitUnlock[lv7.id]).toBe(false);

    // Complete 100% of lv6 sub-levels in EN (>= 1 star each), while ID remains 0/N
    const enCompleteRecords: LearningProgressDto[] = [
      ...prereqRows,
      ...lv6.subLevels.map((s) => makeRow(s.id, 'en', 1)),
    ];

    const enCompleteIndex = buildLearningProgressIndex(enCompleteRecords);
    const enSnap = computeLanguageLevelSnapshot(lv6, 'en', enCompleteIndex);
    const idSnap = computeLanguageLevelSnapshot(lv6, 'id', enCompleteIndex);
    const chEnSnap = computeLanguageChapterSnapshot(ch01, 'en', enCompleteIndex);
    const chIdSnap = computeLanguageChapterSnapshot(ch01, 'id', enCompleteIndex);

    expect(enSnap.isCompleted).toBe(true);
    expect(enSnap.completedSubLevels).toBe(lv6.subLevels.length);
    expect(enSnap.rollupStars).toBe(1);
    expect(idSnap.isCompleted).toBe(false);
    // Universal mechanical sub-levels in lv6 persist across languages, while language sub-levels stay strictly 0 for unplayed 'id'
    expect(idSnap.languageCompletedSubLevels).toBe(0);
    expect(idSnap.universalCompletedSubLevels).toBe(idSnap.universalTotalSubLevels);
    expect(idSnap.completedSubLevels).toBe(idSnap.universalTotalSubLevels);
    const universalPrereqCount = ch01.levels
      .slice(0, 5)
      .filter((lv) => !lv.supportsLanguage).length;
    expect(chEnSnap.completedLevels).toBe(6);
    expect(chIdSnap.completedLevels).toBe(universalPrereqCount);
    expect(chIdSnap.languageCompletedLevels).toBe(0);
    expect(chIdSnap.hasLanguageProgress).toBe(false);

    expect(isLevelCompletedInAnyLanguage(lv6, enCompleteIndex)).toBe(true);
    expect(listCompletedLanguagesForLevel(lv6, enCompleteIndex)).toEqual(['en']);

    // Switching lv6 active dropdown language to 'id' (0/N) MUST keep lv7 UNLOCKED
    const idEff = resolveEffectiveProgressMap(chapters, enCompleteRecords, () => 'id');
    const idSub = resolveEffectiveSubLevelProgressMap(chapters, enCompleteRecords, () => 'id');
    const idUnlock = resolveLevelUnlockMap(chapters, idEff, false, idSub, enCompleteIndex);

    expect(idUnlock[lv6.id]).toBe(true);
    expect(idUnlock[lv7.id]).toBe(true);
  });
});

