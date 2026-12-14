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
 * Pure headless presenter for the Learning Mode Post-Lesson Result Panel.
 * Zero Svelte, DOM, or reactive store dependencies (UNIX Rule of Separation).
 */
import type { SpeedUnit } from '@/core/typing-engine';
import type { LearningCertificateDto, LearningProgressDto } from '@/core/ipc/contracts';
import type {
  LearningChapterDef,
  LearningLevelDef,
  LearningSubLevelDef,
  LessonEvaluationResult,
} from '@/core/learning';
import type {
  ChapterSummaryRef,
  LessonResultCertificateCallout,
  LessonResultFocusKeyItem,
  LessonResultKpiItem,
  LessonResultStatusKind,
  LessonResultViewModel,
} from '../types/learning-ui.types.js';
import { resolveCertificateTierTheme } from './certificate-presenter.js';
import {
  convertLearningSpeed,
  resolveSpeedUnitLabelKey,
} from './learning-speed-format.js';
import { countCompletedSubLevels } from './learning-ui-presenter.js';

export interface LessonResultPresenterInput {
  readonly evaluation: LessonEvaluationResult;
  readonly chapter?: LearningChapterDef | null;
  readonly nextChapter?: LearningChapterDef | null;
  readonly isLastLevelInChapter?: boolean;
  readonly level: LearningLevelDef | null;
  readonly subLevel: LearningSubLevelDef | null;
  readonly hasNextSubLevelInSameLevel: boolean;
  readonly hasNextLevel: boolean;
  readonly isFreeExplore: boolean;
  readonly issuedCertificate: LearningCertificateDto | null;
  readonly subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
  readonly speedUnit: SpeedUnit;
}

export function buildLessonResultViewModel(
  input: LessonResultPresenterInput,
): LessonResultViewModel {
  const {
    evaluation,
    chapter = null,
    nextChapter = null,
    isLastLevelInChapter,
    level,
    subLevel,
    hasNextSubLevelInSameLevel,
    hasNextLevel,
    isFreeExplore,
    issuedCertificate,
    subLevelProgressById,
    speedUnit,
  } = input;

  const activeCriteria = subLevel?.criteria ?? level?.criteria ?? null;
  const speedUnitKey = resolveSpeedUnitLabelKey(speedUnit);
  const stageOrder = subLevel?.order ?? evaluation.subLevelOrder ?? 1;
  const totalStages =
    subLevel?.totalSubLevels ?? evaluation.totalSubLevels ?? level?.subLevels.length ?? 1;
  const isFinalExamStage = Boolean(
    subLevel
      ? subLevel.screenCategory === 'exam' || subLevel.order >= subLevel.totalSubLevels
      : totalStages > 0 && stageOrder >= totalStages,
  );

  const isChapterFinalLevel = Boolean(
    isLastLevelInChapter ??
      (chapter && level
        ? chapter.levels.length > 0 &&
          chapter.levels[chapter.levels.length - 1]?.id === level.id
        : level?.archetype === 'chapter_exam'),
  );
  const isChapterFinalStage = isChapterFinalLevel && isFinalExamStage;
  const currentChapterOrder = chapter?.order ?? null;
  const currentChapterTitleKey = chapter?.titleKey ?? null;
  const nextChapterRef: ChapterSummaryRef | null = nextChapter
    ? {
        id: nextChapter.id,
        order: nextChapter.order,
        titleKey: nextChapter.titleKey,
      }
    : null;
  const isCurriculumGrandFinale = isChapterFinalStage && nextChapterRef === null;

  let statusKind: LessonResultStatusKind;
  let titleKey: string;
  let titleParams: Readonly<Record<string, string | number>> | undefined;
  if (isFreeExplore) {
    statusKind = 'free_explore';
    titleKey = 'learning.result.freeExploreTitle';
  } else if (evaluation.passed) {
    statusKind = 'passed';
    if (isChapterFinalStage && currentChapterOrder !== null) {
      titleKey = 'learning.result.chapterFinalePassedTitle';
      titleParams = { order: currentChapterOrder };
    } else {
      titleKey = 'learning.result.passedTitle';
    }
  } else {
    statusKind = 'retry';
    titleKey = 'learning.result.retryTitle';
  }

  const canAdvance =
    (isFreeExplore || evaluation.passed) && (hasNextSubLevelInSameLevel || hasNextLevel);

  const advanceButtonKey = hasNextSubLevelInSameLevel
    ? 'learning.sublevels.nextSubLevelButton'
    : isChapterFinalStage && nextChapterRef !== null
      ? 'learning.result.nextChapterButton'
      : 'learning.result.nextLevelButton';
  const advanceButtonParams =
    !hasNextSubLevelInSameLevel && isChapterFinalStage && nextChapterRef !== null
      ? { order: nextChapterRef.order }
      : undefined;

  const hasNextStarHint =
    !isFreeExplore &&
    evaluation.nextStarWpm !== null &&
    evaluation.nextStarAccuracy !== null;

  const nextStarWpmConverted =
    hasNextStarHint && evaluation.nextStarWpm !== null
      ? convertLearningSpeed(evaluation.nextStarWpm, speedUnit)
      : null;

  let certificateCallout: LessonResultCertificateCallout | null = null;
  if (!isFreeExplore && issuedCertificate) {
    const theme = resolveCertificateTierTheme(issuedCertificate.tier);
    certificateCallout = {
      titleKey: theme.titleKey,
      filledStars: theme.filledStars,
    };
  }

  const speedKpi: LessonResultKpiItem = {
    id: 'speed',
    labelKey: speedUnitKey,
    valueText: String(convertLearningSpeed(evaluation.wpm, speedUnit)),
    targetValueText:
      !isFreeExplore && activeCriteria
        ? String(convertLearningSpeed(activeCriteria.minWpm, speedUnit))
        : null,
    targetMet: !isFreeExplore && activeCriteria ? evaluation.minWpmMet : null,
    isPrimaryHighlight: !isFreeExplore && evaluation.minWpmMet,
  };

  const accuracyKpi: LessonResultKpiItem = {
    id: 'accuracy',
    labelKey: 'learning.arena.accuracyLabel',
    valueText: `${evaluation.accuracy}%`,
    targetValueText:
      !isFreeExplore && activeCriteria ? `${activeCriteria.minAccuracy}%` : null,
    targetMet: !isFreeExplore && activeCriteria ? evaluation.minAccuracyMet : null,
    isPrimaryHighlight: !isFreeExplore && evaluation.minAccuracyMet,
  };

  const consistencyKpi: LessonResultKpiItem = {
    id: 'consistency',
    labelKey: 'learning.result.consistencyLabel',
    valueText: evaluation.consistency !== null ? `${evaluation.consistency}%` : '—',
    targetValueText: null,
    targetMet: null,
    isPrimaryHighlight: false,
  };

  const durationKpi: LessonResultKpiItem = {
    id: 'duration',
    labelKey: 'learning.result.durationLabel',
    valueText: `${evaluation.durationSeconds}s`,
    targetValueText: null,
    targetMet: null,
    isPrimaryHighlight: false,
  };

  const accuracyPassThreshold = activeCriteria?.minAccuracy ?? 94;
  const focusKeys: LessonResultFocusKeyItem[] = evaluation.focusKeyBreakdown.map((fk) => ({
    key: fk.key,
    keyLabel: fk.key === ' ' ? 'Space' : fk.key.toUpperCase(),
    accuracyValue: fk.accuracy,
    accuracyText: `${fk.accuracy}%`,
    latencyText: `${fk.avgLatencyMs}ms`,
    isPassed: fk.accuracy >= accuracyPassThreshold,
  }));

  const completedScreensCount = level
    ? countCompletedSubLevels(level.subLevels, subLevelProgressById, isFreeExplore)
    : 0;
  const totalScreensCount = level?.subLevels.length ?? 0;
  const finalSubLevel =
    level && level.subLevels.length > 0
      ? level.subLevels[level.subLevels.length - 1]
      : null;
  const isFinalExamCompleted = Boolean(
    !isFreeExplore &&
      finalSubLevel &&
      (subLevelProgressById[finalSubLevel.id]?.stars ?? 0) >= 1,
  );

  const starAnimationKey = `${evaluation.levelId}:${evaluation.subLevelId ?? 'root'}:${evaluation.wpm}:${evaluation.accuracy}:${evaluation.durationSeconds}`;

  return {
    header: {
      statusKind,
      titleKey,
      titleParams,
      levelTitleKey: level?.titleKey ?? null,
      chapterOrder: currentChapterOrder,
      chapterTitleKey: currentChapterTitleKey,
      stageOrder,
      totalStages,
      showStageCounter: Boolean(subLevel && totalStages > 1),
      isFinalExamStage,
      isChapterFinalStage,
      isFreeExplore,
    },
    chapterFinale: {
      isChapterFinalLevel,
      isChapterFinalStage,
      isCurriculumGrandFinale,
      currentChapterOrder,
      currentChapterTitleKey,
      nextChapter: nextChapterRef,
    },
    starAnimationKey,
    hasNextStarHint,
    nextStarWpmConverted,
    nextStarSpeedUnitKey: speedUnitKey,
    nextStarAccuracy: evaluation.nextStarAccuracy,
    isPerfectStars: !isFreeExplore && evaluation.passed && !hasNextStarHint,
    certificateCallout,
    kpis: [speedKpi, accuracyKpi, consistencyKpi, durationKpi],
    focusKeys,
    actions: {
      canAdvance,
      advanceButtonKey,
      advanceButtonParams,
      retryVariant: canAdvance ? 'tonal' : 'primary',
    },
    completedScreensCount,
    totalScreensCount,
    isFinalExamCompleted,
  };
}
