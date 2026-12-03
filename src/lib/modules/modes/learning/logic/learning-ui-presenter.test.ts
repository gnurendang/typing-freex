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
import type { LearningProgressDto } from '@/core/ipc/contracts';
import type { LearningChapterDef, LearningLevelDef, LevelSubLevelSummary } from '@/core/learning';
import {
  buildChapterLanguageSelectOptions,
  buildLevelCardViewModel,
  buildLevelLanguageSelectOptions,
  buildSubLevelStepViewModels,
  countCompletedSubLevels,
  resolveArchetypeBadgeVariant,
  resolveCertificateBadgeVariant,
  resolveMoodAccentClass,
  resolveMoodBadgeVariant,
  resolveNextChapterActionLevel,
  shouldDimLearningHeader,
} from './learning-ui-presenter.js';

function makeSampleLevel(overrides: Partial<LearningLevelDef> = {}): LearningLevelDef {
  return {
    id: 'ch01_lv01',
    chapterId: 'ch01_home_row',
    order: 1,
    archetype: 'key_intro',
    supportsLanguage: false,
    titleKey: 'learning.chapters.ch01.levels.lv01.title',
    objectiveKey: 'learning.chapters.ch01.levels.lv01.objective',
    tipKey: 'learning.chapters.ch01.levels.lv01.tip',
    focusKeys: ['f', 'j'],
    unlockedKeys: ['f', 'j'],
    prerequisiteLevelId: null,
    criteria: {
      minAccuracy: 94,
      minWpm: 15,
      starWpm: [15, 25, 35],
      starAccuracy: [94, 97, 99],
      targetWordCount: 20,
    },
    drills: {
      pattern: 'anchor_pairs',
      en: ['fj'],
      id: ['fj'],
    },
    subLevels: [
      {
        id: 'ch01_lv01__sub01',
        levelId: 'ch01_lv01',
        chapterId: 'ch01_home_row',
        order: 1,
        totalSubLevels: 3,
        kind: 'key_discovery',
        screenCategory: 'intro',
        introducedKey: 'f',
        requiresSpace: false,
        isolateIntroducedKeyOnly: true,
        targetCharCountOverride: 8,
        supportsLanguage: false,
        titleKey: 'learning.sublevels.kinds.key_discovery.title',
        objectiveKey: 'learning.sublevels.kinds.key_discovery.objective',
        focusKeys: ['f'],
        unlockedKeys: ['f'],
        prerequisiteSubLevelId: null,
        criteria: {
          minAccuracy: 90,
          minWpm: 12,
          starWpm: [12, 20, 30],
          starAccuracy: [90, 95, 98],
          targetWordCount: 8,
        },
      },
      {
        id: 'ch01_lv01__sub02',
        levelId: 'ch01_lv01',
        chapterId: 'ch01_home_row',
        order: 2,
        totalSubLevels: 3,
        kind: 'alternation_cadence',
        screenCategory: 'standard',
        introducedKey: null,
        requiresSpace: true,
        isolateIntroducedKeyOnly: false,
        targetCharCountOverride: null,
        supportsLanguage: false,
        titleKey: 'learning.sublevels.kinds.alternation_cadence.title',
        objectiveKey: 'learning.sublevels.kinds.alternation_cadence.objective',
        focusKeys: ['f', 'j'],
        unlockedKeys: ['f', 'j'],
        prerequisiteSubLevelId: 'ch01_lv01__sub01',
        criteria: {
          minAccuracy: 92,
          minWpm: 14,
          starWpm: [14, 22, 32],
          starAccuracy: [92, 96, 98],
          targetWordCount: 18,
        },
      },
      {
        id: 'ch01_lv01__sub03',
        levelId: 'ch01_lv01',
        chapterId: 'ch01_home_row',
        order: 3,
        totalSubLevels: 3,
        kind: 'mastery_check',
        screenCategory: 'exam',
        introducedKey: null,
        requiresSpace: true,
        isolateIntroducedKeyOnly: false,
        targetCharCountOverride: null,
        supportsLanguage: false,
        titleKey: 'learning.sublevels.kinds.mastery_check.title',
        objectiveKey: 'learning.sublevels.kinds.mastery_check.objective',
        focusKeys: ['f', 'j'],
        unlockedKeys: ['f', 'j'],
        prerequisiteSubLevelId: 'ch01_lv01__sub02',
        criteria: {
          minAccuracy: 94,
          minWpm: 15,
          starWpm: [15, 25, 35],
          starAccuracy: [94, 97, 99],
          targetWordCount: 20,
        },
      },
    ],
    ...overrides,
  };
}

function makeProgress(levelId: string, stars: 0 | 1 | 2 | 3, wpm = 38.6): LearningProgressDto {
  return {
    language: 'universal',
    chapter_id: 'ch01_home_row',
    level_id: levelId,
    stars,
    best_wpm: wpm,
    best_accuracy: 97.4,
    best_consistency: 90,
    attempts_count: 2,
    completed_count: stars >= 1 ? 1 : 0,
    total_time_seconds: 30,
    first_completed_at: stars >= 1 ? '2026-11-16T00:00:00Z' : null,
    last_played_at: '2026-11-16T00:00:00Z',
  };
}

describe('learning-ui-presenter', () => {
  it('maps archetype, mood, and certificate variants deterministically', () => {
    expect(resolveArchetypeBadgeVariant('chapter_exam')).toBe('warning');
    expect(resolveArchetypeBadgeVariant('weak_spot_clinic')).toBe('success');
    expect(resolveArchetypeBadgeVariant('sentence_flow')).toBe('primary');
    expect(resolveArchetypeBadgeVariant('word_drill')).toBe('muted');

    expect(resolveMoodBadgeVariant('streak')).toBe('success');
    expect(resolveMoodBadgeVariant('milestone')).toBe('warning');
    expect(resolveMoodBadgeVariant('recovery')).toBe('muted');
    expect(resolveMoodBadgeVariant('briefing')).toBe('primary');

    expect(resolveMoodAccentClass('celebrating')).toBe('text-status-green');
    expect(resolveMoodAccentClass('recovery')).toBe('text-status-red');
    expect(resolveMoodAccentClass('milestone')).toBe('text-status-yellow');
    expect(resolveMoodAccentClass('focused')).toBe('text-tt-primary');

    expect(resolveCertificateBadgeVariant('distinction')).toBe('success');
    expect(resolveCertificateBadgeVariant('gold')).toBe('warning');
    expect(resolveCertificateBadgeVariant('silver')).toBe('muted');
  });

  it('builds 1-column level card view-models cleanly for recommended, completed, locked, and free-explore states', () => {
    const level = makeSampleLevel();
    const summary: LevelSubLevelSummary = {
      levelId: 'ch01_lv01',
      completedSubLevels: 2,
      totalSubLevels: 3,
      earnedSubLevelStars: 5,
      maxSubLevelStars: 9,
      rollupStars: 0,
      isUnlocked: true,
      isCompleted: false,
      nextRecommendedSubLevelId: 'ch01_lv01__sub03',
    };

    const recVm = buildLevelCardViewModel({
      level,
      progress: makeProgress('ch01_lv01', 0, 31.4),
      subSummary: summary,
      isUnlocked: true,
      isRecommended: true,
      freeExploreEnabled: false,
    });
    expect(recVm.orderLabel).toBe('01');
    expect(recVm.stageCompletionPct).toBe(67);
    expect(recVm.earnedSubLevelStars).toBe(5);
    expect(recVm.maxSubLevelStars).toBe(9);
    expect(recVm.isRecommended).toBe(true);
    expect(recVm.activeSubLevelId).toBe('ch01_lv01__sub03');
    expect(recVm.ctaVariant).toBe('primary');
    expect(recVm.ctaMode).toBe('practice');
    expect(recVm.hasAttempts).toBe(true);
    expect(recVm.bestWpm).toBe(31);
    expect(recVm.bestAccuracy).toBe(97);

    const lockedVm = buildLevelCardViewModel({
      level: makeSampleLevel({ order: 5 }),
      progress: undefined,
      subSummary: undefined,
      isUnlocked: false,
      isRecommended: false,
      freeExploreEnabled: false,
    });
    expect(lockedVm.orderLabel).toBe('05');
    expect(lockedVm.unlocked).toBe(false);
    expect(lockedVm.ctaMode).toBe('locked');

    const freeVm = buildLevelCardViewModel({
      level,
      progress: makeProgress('ch01_lv01', 3),
      subSummary: summary,
      isUnlocked: false,
      isRecommended: true,
      freeExploreEnabled: true,
    });
    expect(freeVm.unlocked).toBe(true);
    expect(freeVm.isRecommended).toBe(false);
    expect(freeVm.hasAttempts).toBe(false);
    expect(freeVm.ctaMode).toBe('free');
    expect(freeVm.ctaVariant).toBe('primary');

    const imperfectVm = buildLevelCardViewModel({
      level,
      progress: makeProgress('ch01_lv01', 3),
      subSummary: {
        ...summary,
        completedSubLevels: 3,
        earnedSubLevelStars: 8,
        rollupStars: 2,
        isCompleted: true,
      },
      isUnlocked: true,
      isRecommended: false,
      freeExploreEnabled: false,
    });
    expect(imperfectVm.stars).toBe(2);
    expect(imperfectVm.isPerfectStars).toBe(false);

    const perfectVm = buildLevelCardViewModel({
      level,
      progress: makeProgress('ch01_lv01', 3),
      subSummary: {
        ...summary,
        completedSubLevels: 3,
        earnedSubLevelStars: 9,
        rollupStars: 3,
        isCompleted: true,
      },
      isUnlocked: true,
      isRecommended: false,
      freeExploreEnabled: false,
    });
    expect(perfectVm.stars).toBe(3);
    expect(perfectVm.isPerfectStars).toBe(true);
  });

  it('builds sub-level step view-models with locked, completed, active, and ready states', () => {
    const level = makeSampleLevel();
    const steps = buildSubLevelStepViewModels({
      subLevels: level.subLevels,
      activeSubLevelId: 'ch01_lv01__sub02',
      subLevelProgressById: {
        ch01_lv01__sub01: makeProgress('ch01_lv01__sub01', 2),
      },
      subLevelUnlockMap: {
        ch01_lv01__sub01: true,
        ch01_lv01__sub02: true,
        ch01_lv01__sub03: false,
      },
      freeExploreEnabled: false,
    });

    expect(steps.map((s) => s.statusKind)).toEqual(['completed', 'active', 'locked']);
    expect(steps.map((s) => s.segmentTone)).toEqual(['completed-partial', 'active-gold', 'locked-muted']);

    const fullStarSteps = buildSubLevelStepViewModels({
      subLevels: level.subLevels,
      activeSubLevelId: 'ch01_lv01__sub02',
      subLevelProgressById: {
        ch01_lv01__sub01: makeProgress('ch01_lv01__sub01', 3),
      },
      subLevelUnlockMap: {
        ch01_lv01__sub01: true,
        ch01_lv01__sub02: true,
        ch01_lv01__sub03: false,
      },
      freeExploreEnabled: false,
    });
    expect(fullStarSteps[0]?.segmentTone).toBe('completed-blue');
    expect(steps.map((s) => s.screenCategory)).toEqual(['intro', 'standard', 'exam']);
    expect(steps[0]?.introducedKeyLabel).toBe('F');
    expect(steps[0]?.screenNumberLabel).toBe('1');
    expect(steps[0]?.stars).toBe(2);
    expect(steps[2]?.unlocked).toBe(false);
    expect(
      countCompletedSubLevels(
        level.subLevels,
        { ch01_lv01__sub01: makeProgress('ch01_lv01__sub01', 2) },
        false,
      ),
    ).toBe(1);
    expect(
      countCompletedSubLevels(
        level.subLevels,
        { ch01_lv01__sub01: makeProgress('ch01_lv01__sub01', 2) },
        true,
      ),
    ).toBe(0);

    const freeSteps = buildSubLevelStepViewModels({
      subLevels: level.subLevels,
      activeSubLevelId: 'ch01_lv01__sub02',
      subLevelProgressById: {
        ch01_lv01__sub01: makeProgress('ch01_lv01__sub01', 2),
      },
      subLevelUnlockMap: {},
      freeExploreEnabled: true,
    });
    expect(freeSteps.map((s) => s.statusKind)).toEqual(['ready', 'active', 'ready']);
  });

  it('resolves next chapter action level honoring recommended and free explore modes', () => {
    const lv1 = makeSampleLevel({ id: 'ch01_lv01', order: 1 });
    const lv2 = makeSampleLevel({ id: 'ch01_lv02', order: 2 });
    const chapter: LearningChapterDef = {
      id: 'ch01_home_row',
      order: 1,
      titleKey: 'learning.chapters.ch01.title',
      descriptionKey: 'learning.chapters.ch01.description',
      postureTipKey: 'learning.chapters.ch01.postureTip',
      focusKeys: ['f', 'j'],
      prerequisiteChapterId: null,
      levels: [lv1, lv2],
    };

    expect(
      resolveNextChapterActionLevel(chapter, { ch01_lv01: true, ch01_lv02: true }, 'ch01_lv02', false)?.id,
    ).toBe('ch01_lv02');

    expect(
      resolveNextChapterActionLevel(chapter, { ch01_lv01: true, ch01_lv02: false }, 'ch01_lv02', false)?.id,
    ).toBe('ch01_lv01');

    expect(
      resolveNextChapterActionLevel(chapter, { ch01_lv01: false, ch01_lv02: false }, 'ch01_lv02', true)?.id,
    ).toBe('ch01_lv01');
  });

  it('enriches level and chapter language select options with minimalist progress indicators and evaluates header dimming', () => {
    const langLevel = makeSampleLevel({ id: 'ch01_lv06', supportsLanguage: true });
    const baseOptions = [
      { value: 'en', label: 'English' },
      { value: 'id', label: 'Indonesian' },
      { value: 'spanish', label: 'Spanish' },
    ];

    const levelOptions = buildLevelLanguageSelectOptions(
      baseOptions,
      langLevel,
      (_lv, lang) => {
        if (lang === 'en') {
          return {
            levelId: langLevel.id,
            language: 'en',
            completedSubLevels: 3,
            totalSubLevels: 3,
            earnedSubLevelStars: 9,
            maxSubLevelStars: 9,
            languageCompletedSubLevels: 2,
            languageTotalSubLevels: 2,
            languageEarnedSubLevelStars: 6,
            languageMaxSubLevelStars: 6,
            universalCompletedSubLevels: 1,
            universalTotalSubLevels: 1,
            rollupStars: 3,
            isCompleted: true,
            isLanguageCompleted: true,
            hasProgress: true,
            hasLanguageProgress: true,
            bestWpm: 45,
            bestAccuracy: 99,
            bestConsistency: 94,
          };
        }
        if (lang === 'id') {
          return {
            levelId: langLevel.id,
            language: 'id',
            completedSubLevels: 2,
            totalSubLevels: 3,
            earnedSubLevelStars: 5,
            maxSubLevelStars: 9,
            languageCompletedSubLevels: 1,
            languageTotalSubLevels: 2,
            languageEarnedSubLevelStars: 2,
            languageMaxSubLevelStars: 6,
            universalCompletedSubLevels: 1,
            universalTotalSubLevels: 1,
            rollupStars: 0,
            isCompleted: false,
            isLanguageCompleted: false,
            hasProgress: true,
            hasLanguageProgress: true,
            bestWpm: 30,
            bestAccuracy: 96,
            bestConsistency: 90,
          };
        }
        return {
          levelId: langLevel.id,
          language: lang,
          completedSubLevels: 1,
          totalSubLevels: 3,
          earnedSubLevelStars: 3,
          maxSubLevelStars: 9,
          languageCompletedSubLevels: 0,
          languageTotalSubLevels: 2,
          languageEarnedSubLevelStars: 0,
          languageMaxSubLevelStars: 6,
          universalCompletedSubLevels: 1,
          universalTotalSubLevels: 1,
          rollupStars: 0,
          isCompleted: false,
          isLanguageCompleted: false,
          hasProgress: true,
          hasLanguageProgress: false,
          bestWpm: 0,
          bestAccuracy: 0,
          bestConsistency: null,
        };
      },
      false,
    );

    // Hybrid level dropdown counts ONLY language-scoped sub-levels (2), never leaking universal sub-levels
    expect(levelOptions[0]).toMatchObject({ badgeText: '★ 2/2', badgeTone: 'success', progressPct: 100 });
    expect(levelOptions[1]).toMatchObject({ badgeText: '1/2', badgeTone: 'primary', progressPct: 50 });
    expect(levelOptions[2]).toMatchObject({ badgeText: '0/2', badgeTone: 'muted', progressPct: 0 });

    const vmOtherLang = buildLevelCardViewModel({
      level: langLevel,
      progress: undefined,
      subSummary: undefined,
      isUnlocked: true,
      isRecommended: false,
      freeExploreEnabled: false,
      activeLanguage: 'id',
      completedLanguages: ['en'],
    });
    expect(vmOtherLang.unlockedViaOtherLanguage).toBe(true);
    expect(vmOtherLang.completedLanguageCount).toBe(1);

    const chapter: LearningChapterDef = {
      id: 'ch01_home_row',
      order: 1,
      titleKey: 'learning.chapters.ch01.title',
      descriptionKey: 'learning.chapters.ch01.description',
      postureTipKey: 'learning.chapters.ch01.postureTip',
      focusKeys: ['f', 'j'],
      prerequisiteChapterId: null,
      levels: [langLevel],
    };
    const chapterOpts = buildChapterLanguageSelectOptions(
      baseOptions,
      chapter,
      (_ch, lang) => ({
        chapterId: chapter.id,
        language: lang,
        completedLevels: lang === 'en' ? 4 : 3,
        totalLevels: 7,
        completedSubLevels: lang === 'en' ? 20 : 12,
        totalSubLevels: 20,
        languageCompletedLevels: lang === 'en' ? 4 : lang === 'id' ? 4 : 0,
        languageTotalLevels: 4,
        languageCompletedSubLevels: lang === 'en' ? 8 : lang === 'id' ? 8 : 0,
        languageTotalSubLevels: 8,
        languageEarnedStars: lang === 'en' ? 24 : lang === 'id' ? 16 : 0,
        languageMaxStars: 24,
        universalCompletedLevels: 3,
        universalTotalLevels: 3,
        earnedStars: lang === 'en' ? 60 : 36,
        maxStars: 60,
        isCompleted: lang === 'en',
        isLanguageCompleted: lang === 'en' || lang === 'id',
        hasProgress: true,
        hasLanguageProgress: lang === 'en' || lang === 'id',
        avgWpm: 45,
        avgAccuracy: 98,
        avgConsistency: 92,
      }),
      false,
    );
    // Chapter dropdown counts ONLY language-scoped lessons (4) and distinguishes perfect ★ vs completed ✓ vs unplayed 0/4
    expect(chapterOpts[0]).toMatchObject({ badgeText: '★ 4/4', badgeTone: 'success', progressPct: 100 });
    expect(chapterOpts[1]).toMatchObject({ badgeText: '✓ 4/4', badgeTone: 'success', progressPct: 100 });
    expect(chapterOpts[2]).toMatchObject({ badgeText: '0/4', badgeTone: 'muted', progressPct: 0 });

    // Distraction-free Learning Header dimming
    expect(shouldDimLearningHeader({ isInArena: false, engineState: 'Running', isFocused: true })).toBe(false);
    expect(shouldDimLearningHeader({ isInArena: true, engineState: 'Ready', isFocused: true })).toBe(false);
    expect(shouldDimLearningHeader({ isInArena: true, engineState: 'Running', isFocused: true })).toBe(true);
    expect(shouldDimLearningHeader({ isInArena: true, engineState: 'Running', isFocused: false })).toBe(false);
    expect(shouldDimLearningHeader({ isInArena: true, engineState: 'Suspended', isFocused: false })).toBe(false);
    expect(shouldDimLearningHeader({ isInArena: true, engineState: 'Finished', isFocused: true })).toBe(false);
    expect(
      shouldDimLearningHeader({
        isInArena: true,
        engineState: 'Ready',
        introGatePhase: 'found_confirm',
        isFocused: true,
      }),
    ).toBe(true);
  });
});
