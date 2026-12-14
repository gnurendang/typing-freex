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

import { cleanup, fireEvent, render } from '@testing-library/svelte';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { LearningCertificateDto, LearningProgressDto } from '@/core/ipc/contracts';
import { getCurriculumChapters, type LessonEvaluationResult } from '@/core/learning';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
import { ensureLearningLocalesRegistered } from '#lib/modules/modes/learning/logic/learning-locales.js';
import {
  buildSubLevelStepViewModels,
  resolveChapterTransitionContext,
} from '#lib/modules/modes/learning/logic/learning-ui-presenter.js';
import { classifyLessonResultKey } from '#lib/modules/modes/learning/logic/lesson-result-keyboard.js';
import { buildLessonResultViewModel } from '#lib/modules/modes/learning/logic/lesson-result-presenter.js';
import LessonResultPanel from '#lib/modules/modes/learning/components/LessonResultPanel.svelte';
import LessonStarShowcase from '#lib/modules/modes/learning/components/LessonStarShowcase.svelte';
import LevelLessonCard from '#lib/modules/modes/learning/components/LevelLessonCard.svelte';
import SubLevelStepper from '#lib/modules/modes/learning/components/SubLevelStepper.svelte';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function assertAntiSlopSource(source: string, filePath: string) {
  expect(source, `${filePath} must not contain text-3xs`).not.toContain('text-3xs');
  expect(source, `${filePath} must not contain text-2xs`).not.toContain('text-2xs');
  expect(source, `${filePath} must not contain text-[10px]`).not.toContain('text-[10px]');
  expect(source, `${filePath} must not contain text-[11px]`).not.toContain('text-[11px]');
  expect(source, `${filePath} must not contain uppercase tracking-wider`).not.toContain(
    'uppercase tracking-wider',
  );
  expect(source, `${filePath} must not contain uppercase tracking-widest`).not.toContain(
    'uppercase tracking-widest',
  );
  expect(source, `${filePath} must not contain transition-all`).not.toContain('transition-all');
  expect(source, `${filePath} must not contain transition-[width]`).not.toContain(
    'transition-[width]',
  );
  expect(source, `${filePath} must not contain backdrop-blur-`).not.toContain('backdrop-blur-');
  expect(source, `${filePath} must not contain bg-gradient-to-`).not.toContain('bg-gradient-to-');
  expect(source, `${filePath} must not contain hardcoded hex colors`).not.toMatch(
    /#[0-9a-fA-F]{6}\b/,
  );
  expect(source, `${filePath} must not contain bg-ios- or text-ios-`).not.toMatch(
    /(bg|text|border)-ios-/,
  );

  const templatePart = source.includes('</script>')
    ? source.slice(source.indexOf('</script>'))
    : source;
  expect(templatePart, `${filePath} template must not contain em-dash`).not.toContain('—');
}

const SAMPLE_CERT: LearningCertificateDto = {
  certificate_id: 'cert-abcd-1234',
  chapter_id: 'ch01_home_row',
  language: 'universal',
  tier: 'gold',
  wpm: 48,
  accuracy: 97.4,
  consistency: 91.2,
  issued_at: '2026-12-07T10:00:00Z',
};

describe('Learning Result Panel & Capstone Sub-Level Stepper UNIX Pipeline', () => {
  const i18n = useI18n();
  const chapters = getCurriculumChapters();
  const firstChapter = chapters[0]!;
  const secondChapter = chapters[1]!;
  const lastChapter = chapters[chapters.length - 1]!;
  const firstLevel = firstChapter.levels[0]!;
  const chapterExamLevel = firstChapter.levels[firstChapter.levels.length - 1]!;
  const grandFinaleLevel = lastChapter.levels[lastChapter.levels.length - 1]!;
  const firstSub = firstLevel.subLevels[0]!;
  const finalSub = firstLevel.subLevels[firstLevel.subLevels.length - 1]!;
  const chapterExamFinalSub =
    chapterExamLevel.subLevels[chapterExamLevel.subLevels.length - 1]!;
  const grandFinaleSub = grandFinaleLevel.subLevels[grandFinaleLevel.subLevels.length - 1]!;

  const passedEval: LessonEvaluationResult = {
    levelId: firstLevel.id,
    subLevelId: firstSub.id,
    subLevelOrder: firstSub.order,
    totalSubLevels: firstSub.totalSubLevels,
    chapterId: firstChapter.id,
    passed: true,
    stars: 3,
    wpm: 72,
    rawWpm: 72,
    accuracy: 100,
    consistency: 88.5,
    durationSeconds: 12.4,
    minWpmMet: true,
    minAccuracyMet: true,
    nextStarWpm: null,
    nextStarAccuracy: null,
    focusKeyBreakdown: [
      {
        key: 'f',
        attempts: 24,
        correct: 24,
        errors: 0,
        accuracy: 100,
        avgLatencyMs: 145,
      },
      {
        key: 'j',
        attempts: 20,
        correct: 17,
        errors: 3,
        accuracy: 85,
        avgLatencyMs: 210,
      },
    ],
    keyMasteryUpdates: [],
    certificateTier: null,
  };

  beforeAll(async () => {
    await ensureLearningLocalesRegistered();
  });

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
  });

  it('projects LessonResultViewModel, keyboard intents, and final-exam stepper flags purely', () => {
    const subProgress: Record<string, LearningProgressDto> = {
      [firstSub.id]: {
        language: 'universal',
        chapter_id: firstChapter.id,
        level_id: firstSub.id,
        stars: 3,
        best_wpm: 72,
        best_accuracy: 100,
        best_consistency: 88.5,
        attempts_count: 1,
        completed_count: 1,
        total_time_seconds: 12.4,
        first_completed_at: '2026-12-07T08:00:00Z',
        last_played_at: '2026-12-07T08:00:00Z',
      },
    };

    const vmCpm = buildLessonResultViewModel({
      evaluation: passedEval,
      level: firstLevel,
      subLevel: firstSub,
      hasNextSubLevelInSameLevel: true,
      hasNextLevel: true,
      isFreeExplore: false,
      issuedCertificate: SAMPLE_CERT,
      subLevelProgressById: subProgress,
      speedUnit: 'cpm',
    });

    expect(vmCpm.header.statusKind).toBe('passed');
    expect(vmCpm.header.isFinalExamStage).toBe(false);
    expect(vmCpm.kpis[0]?.valueText).toBe('360');
    expect(vmCpm.kpis[0]?.labelKey).toBe('unit.cpm');
    expect(vmCpm.focusKeys).toHaveLength(2);
    expect(vmCpm.focusKeys[0]?.isPassed).toBe(true);
    expect(vmCpm.focusKeys[1]?.isPassed).toBe(false);
    expect(vmCpm.isPerfectStars).toBe(true);
    expect(vmCpm.certificateCallout?.titleKey).toBe('learning.certificates.tiers.gold');
    expect(vmCpm.actions.canAdvance).toBe(true);
    expect(vmCpm.actions.advanceButtonKey).toBe('learning.sublevels.nextSubLevelButton');

    const finalVm = buildLessonResultViewModel({
      evaluation: {
        ...passedEval,
        subLevelId: finalSub.id,
        subLevelOrder: finalSub.order,
        stars: 2,
        nextStarWpm: finalSub.criteria.starWpm[2],
        nextStarAccuracy: finalSub.criteria.starAccuracy[2],
      },
      level: firstLevel,
      subLevel: finalSub,
      hasNextSubLevelInSameLevel: false,
      hasNextLevel: true,
      isFreeExplore: true,
      issuedCertificate: null,
      subLevelProgressById: subProgress,
      speedUnit: 'wpm',
    });

    expect(finalVm.header.statusKind).toBe('free_explore');
    expect(finalVm.header.isFinalExamStage).toBe(true);
    expect(finalVm.actions.advanceButtonKey).toBe('learning.result.nextLevelButton');
    expect(finalVm.completedScreensCount).toBe(0);

    expect(
      classifyLessonResultKey({
        key: 'Tab',
        defaultPrevented: false,
        canAdvance: true,
      }),
    ).toBe('retry');
    expect(
      classifyLessonResultKey({
        key: 'Enter',
        defaultPrevented: false,
        canAdvance: true,
        targetTagName: 'BODY',
      }),
    ).toBe('advance');
    expect(
      classifyLessonResultKey({
        key: 'Enter',
        defaultPrevented: false,
        canAdvance: true,
        targetTagName: 'BUTTON',
      }),
    ).toBe('none');
    expect(
      classifyLessonResultKey({
        key: 'Escape',
        defaultPrevented: false,
        canAdvance: true,
        isDialogOpen: true,
      }),
    ).toBe('none');

    const steps = buildSubLevelStepViewModels({
      subLevels: firstLevel.subLevels,
      activeSubLevelId: finalSub.id,
      subLevelProgressById: subProgress,
      subLevelUnlockMap: { [firstSub.id]: true, [finalSub.id]: true },
      freeExploreEnabled: false,
    });

    const examSteps = steps.filter((s) => s.isFinalExam);
    expect(examSteps).toHaveLength(1);
    expect(examSteps[0]?.subLevel.id).toBe(finalSub.id);
    expect(examSteps[0]?.segmentRole).toBe('final_exam');
    expect(steps[0]?.isFinalExam).toBe(false);
    expect(steps[0]?.segmentRole).toBe('intro');
  });

  it('renders flat LessonResultPanel without nested cards or badge clutter and highlights final exam step', async () => {
    const onRetry = vi.fn();
    const onNextLevel = vi.fn();
    const onBackToMap = vi.fn();

    const { container } = render(LessonResultPanel, {
      props: {
        evaluation: passedEval,
        level: firstLevel,
        subLevel: firstSub,
        hasNextSubLevelInSameLevel: true,
        hasNextLevel: true,
        isFreeExplore: false,
        issuedCertificate: null,
        subLevelProgressById: {
          [firstSub.id]: {
            language: 'universal',
            chapter_id: firstChapter.id,
            level_id: firstSub.id,
            stars: 3,
            best_wpm: 72,
            best_accuracy: 100,
            best_consistency: 88.5,
            attempts_count: 1,
            completed_count: 1,
            total_time_seconds: 12.4,
            first_completed_at: '2026-12-07T08:00:00Z',
            last_played_at: '2026-12-07T08:00:00Z',
          },
        },
        subLevelUnlockMap: { [firstSub.id]: true },
        speedUnit: 'cpm',
        soundEnabled: false,
        onretry: onRetry,
        onnextlevel: onNextLevel,
        onselectsublevel: vi.fn(),
        onbacktomap: onBackToMap,
        onviewcertificate: vi.fn(),
      },
    });

    expect(container.querySelector('h1')?.textContent).toContain('Lesson Passed');
    expect(container.querySelectorAll('.badge').length).toBe(0);
    // Exactly 2 top-level cards (Main Result Card + Lesson Progress Card), zero nested .card cages inside
    expect(container.querySelectorAll('.card').length).toBe(2);
    expect(container.textContent).toContain('360');
    expect(container.textContent).toContain('Final Mastery Check');

    const finalExamBtns = container.querySelectorAll('button[data-final-exam-step="true"]');
    expect(finalExamBtns).toHaveLength(1);
    expect(finalExamBtns[0]?.textContent?.trim()).toBe(String(finalSub.order));

    await fireEvent.keyDown(window, { key: 'Tab' });
    expect(onRetry).toHaveBeenCalledTimes(1);
    await fireEvent.keyDown(window, { key: 'Enter' });
    expect(onNextLevel).toHaveBeenCalledTimes(1);
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(onBackToMap).toHaveBeenCalledTimes(1);
  });

  it('renders distinct final exam capstone in SubLevelStepper card variant and pure LessonStarShowcase', async () => {
    const { container: cardStepper } = render(SubLevelStepper, {
      props: {
        subLevels: firstLevel.subLevels,
        levelTitle: 'Index Anchors: F & J',
        subLevelProgressById: {},
        subLevelUnlockMap: { [firstSub.id]: true, [finalSub.id]: true },
        freeExploreEnabled: false,
        variant: 'card',
      },
    });

    const examBtn = cardStepper.querySelector('button[data-final-exam-step="true"]');
    expect(examBtn).not.toBeNull();
    expect(cardStepper.querySelectorAll('button[data-final-exam-step="true"]')).toHaveLength(1);
    await fireEvent.focus(examBtn!);
    expect(cardStepper.querySelector('[role="tooltip"]')?.textContent).toContain(
      'Final Mastery Check',
    );

    const { container: starContainer } = render(LessonStarShowcase, {
      props: {
        stars: 3,
        criteria: firstSub.criteria,
        level: firstLevel,
        subLevel: firstSub,
        subLevelProgressById: {},
        speedUnit: 'wpm',
        animationKey: 'test-star-anim',
        soundEnabled: false,
        soundVolume: 0.5,
      },
    });
    expect(starContainer.textContent).toContain('3-Star Mastery Achieved');
    expect(starContainer.querySelectorAll('svg').length).toBeGreaterThanOrEqual(3);
  });

  it('distinguishes Chapter Finale & Next-Chapter transition gate in presenter, Result Panel, and LevelLessonCard', () => {
    const midCtx = resolveChapterTransitionContext(chapters, firstLevel);
    expect(midCtx.currentChapter?.id).toBe(firstChapter.id);
    expect(midCtx.nextChapter?.id).toBe(secondChapter.id);
    expect(midCtx.isLastLevelInChapter).toBe(false);

    const examCtx = resolveChapterTransitionContext(chapters, chapterExamLevel);
    expect(examCtx.isLastLevelInChapter).toBe(true);
    expect(examCtx.nextChapter?.order).toBe(2);

    const grandCtx = resolveChapterTransitionContext(chapters, grandFinaleLevel);
    expect(grandCtx.isLastLevelInChapter).toBe(true);
    expect(grandCtx.nextChapter).toBeNull();

    const finaleVm = buildLessonResultViewModel({
      evaluation: {
        ...passedEval,
        levelId: chapterExamLevel.id,
        subLevelId: chapterExamFinalSub.id,
        subLevelOrder: chapterExamFinalSub.order,
        totalSubLevels: chapterExamFinalSub.totalSubLevels,
      },
      chapter: firstChapter,
      nextChapter: secondChapter,
      isLastLevelInChapter: true,
      level: chapterExamLevel,
      subLevel: chapterExamFinalSub,
      hasNextSubLevelInSameLevel: false,
      hasNextLevel: true,
      isFreeExplore: true,
      issuedCertificate: null,
      subLevelProgressById: {},
      speedUnit: 'cpm',
    });

    expect(finaleVm.chapterFinale.isChapterFinalLevel).toBe(true);
    expect(finaleVm.chapterFinale.isChapterFinalStage).toBe(true);
    expect(finaleVm.chapterFinale.isCurriculumGrandFinale).toBe(false);
    expect(finaleVm.chapterFinale.nextChapter?.order).toBe(2);
    expect(finaleVm.actions.advanceButtonKey).toBe('learning.result.nextChapterButton');
    expect(finaleVm.actions.advanceButtonParams).toEqual({ order: 2 });

    const grandVm = buildLessonResultViewModel({
      evaluation: {
        ...passedEval,
        levelId: grandFinaleLevel.id,
        subLevelId: grandFinaleSub.id,
        subLevelOrder: grandFinaleSub.order,
        totalSubLevels: grandFinaleSub.totalSubLevels,
        chapterId: lastChapter.id,
      },
      chapter: lastChapter,
      nextChapter: null,
      isLastLevelInChapter: true,
      level: grandFinaleLevel,
      subLevel: grandFinaleSub,
      hasNextSubLevelInSameLevel: false,
      hasNextLevel: false,
      isFreeExplore: false,
      issuedCertificate: null,
      subLevelProgressById: {},
      speedUnit: 'wpm',
    });

    expect(grandVm.chapterFinale.isChapterFinalStage).toBe(true);
    expect(grandVm.chapterFinale.isCurriculumGrandFinale).toBe(true);
    expect(grandVm.actions.canAdvance).toBe(false);

    const { container: resultContainer } = render(LessonResultPanel, {
      props: {
        evaluation: {
          ...passedEval,
          levelId: chapterExamLevel.id,
          subLevelId: chapterExamFinalSub.id,
          subLevelOrder: chapterExamFinalSub.order,
          totalSubLevels: chapterExamFinalSub.totalSubLevels,
        },
        chapter: firstChapter,
        nextChapter: secondChapter,
        isLastLevelInChapter: true,
        level: chapterExamLevel,
        subLevel: chapterExamFinalSub,
        hasNextSubLevelInSameLevel: false,
        hasNextLevel: true,
        isFreeExplore: true,
        issuedCertificate: null,
        subLevelProgressById: {},
        subLevelUnlockMap: { [chapterExamFinalSub.id]: true },
        speedUnit: 'cpm',
        onretry: vi.fn(),
        onnextlevel: vi.fn(),
        onselectsublevel: vi.fn(),
        onbacktomap: vi.fn(),
        onviewcertificate: vi.fn(),
      },
    });

    expect(resultContainer.querySelectorAll('.badge').length).toBe(0);
    expect(resultContainer.querySelectorAll('.card').length).toBe(2);
    expect(
      resultContainer.querySelector('[data-chapter-transition-banner="true"]')?.textContent,
    ).toContain('Up Next: Chapter 2');
    expect(resultContainer.textContent).toContain('Next Chapter: Ch. 2 (Enter)');
    expect(resultContainer.querySelectorAll('button[data-chapter-finale-step="true"]')).toHaveLength(
      1,
    );

    const { container: cardFinale } = render(LevelLessonCard, {
      props: {
        level: chapterExamLevel,
        progress: undefined,
        subSummary: undefined,
        isUnlocked: true,
        isRecommended: false,
        freeExploreEnabled: false,
        levelLanguage: 'en',
        languageOptions: [{ value: 'en', label: 'English' }],
        subLevelProgressById: {},
        subLevelUnlockMap: {},
        chapterOrder: firstChapter.order,
        isChapterFinalLevel: true,
        nextChapterOrder: secondChapter.order,
        nextChapterTitleKey: secondChapter.titleKey,
        onlevellanguagechange: vi.fn(),
        onstartlevel: vi.fn(),
        onstartsublevel: vi.fn(),
      },
    });

    expect(cardFinale.querySelector('[data-chapter-final-level="true"]')).not.toBeNull();
    expect(cardFinale.textContent).toContain('Completes Chapter 1 and unlocks Chapter 2:');
    expect(cardFinale.querySelectorAll('button[data-chapter-finale-step="true"]')).toHaveLength(1);
    expect(cardFinale.querySelectorAll('.badge').length).toBe(0);
  });

  it('enforces anti-AI-slop, token-only colors, and pure $props() isolation on result & stepper files', () => {
    const guardedFiles = [
      'src/lib/modules/modes/learning/components/LessonResultPanel.svelte',
      'src/lib/modules/modes/learning/components/LessonStarShowcase.svelte',
      'src/lib/modules/modes/learning/components/SubLevelStepper.svelte',
      'src/lib/modules/modes/learning/components/result/LessonResultHeader.svelte',
      'src/lib/modules/modes/learning/components/result/LessonResultKpiStrip.svelte',
      'src/lib/modules/modes/learning/components/result/LessonResultFocusKeys.svelte',
      'src/lib/modules/modes/learning/components/result/LessonProgressCard.svelte',
      'src/lib/modules/modes/learning/components/result/LessonChapterNextBanner.svelte',
    ];

    for (const filePath of guardedFiles) {
      const src = readRepoFile(filePath);
      assertAntiSlopSource(src, filePath);
      expect(src, `${filePath} must not import learning.store`).not.toContain('learning.store');
      expect(src, `${filePath} must not import learning-settings.store`).not.toContain(
        'learning-settings.store',
      );
    }

    const freeExploreEn = readRepoFile('src/locales/en/modes/learning.json');
    const freeExploreId = readRepoFile('src/locales/id/modes/learning.json');
    expect(freeExploreEn).not.toContain('no star or certificate progress was recorded.');
    expect(freeExploreId).not.toContain('progres bintang dan sertifikat tidak disimpan.');
  });
});
