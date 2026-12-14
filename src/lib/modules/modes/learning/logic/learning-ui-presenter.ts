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
 * Pure headless UI presenter for Learning Mode (UNIX Rule of Separation).
 * Computes deterministic view-models, badge variants, CTA states, and sub-level
 * progression states with zero Svelte, DOM, or reactive store dependencies.
 */
import type { LearningProgressDto } from '@/core/ipc/contracts';
import {
  getLevelLanguageScopeSummary,
  type CertificateTier,
  type LanguageChapterProgressSnapshot,
  type LanguageLevelProgressSnapshot,
  type LearningChapterDef,
  type LearningLevelDef,
  type LessonArchetype,
  type LevelLanguageScopeMode,
  type LevelSubLevelSummary,
  type StarRating,
} from '@/core/learning';
import {
  resolveCertificateTierTheme,
  type CertificateBadgeVariant,
} from './certificate-presenter.js';
import type { MascotMood } from '@/core/learning/mascot-coach';
import { formatKeycapLabel } from '@/core/learning/stage-instruction';
import type { LearningSubLevelDef } from '@/core/learning/sublevel-blueprint';
import type { SubLevelScreenCategory } from '@/core/learning/sublevel-key-sequencer';
import type { SubLevelSegmentRole } from '../types/learning-ui.types.js';

export interface LanguageSelectOption {
  value: string | number;
  label: string;
  description?: string;
  badgeText?: string;
  badgeTone?: 'muted' | 'primary' | 'success' | 'warning';
  progressPct?: number;
}

export type BadgeVariant = 'primary' | 'success' | 'warning' | 'muted';

export interface ArenaHeaderDistractionStateInput {
  readonly isInArena: boolean;
  readonly engineState: string;
  readonly introGatePhase?: string;
  readonly isFocused: boolean;
  readonly isHeaderInteracting?: boolean;
}

/**
 * Pure distraction-free header visibility predicate matching Classic Mode behavior.
 * Dims & softens `<LearningHeader>` once active typing focus begins in the Learning Arena,
 * and immediately restores clarity whenever focus leaves, the stage finishes, or the user
 * interacts with the header controls.
 */
export function shouldDimLearningHeader(
  input: ArenaHeaderDistractionStateInput,
): boolean {
  if (!input.isInArena) return false;
  if (input.isHeaderInteracting) return false;
  if (!input.isFocused) return false;
  return (
    input.engineState === 'Running' ||
    input.introGatePhase === 'found_confirm'
  );
}

/**
 * Enriches base language `<AppSelect>` options with minimalist, clean per-language
 * progress badges strictly scoped to language-dependent sub-levels (never mixing
 * universal mechanical key-drill sub-levels into language progress counts).
 */
export function buildLevelLanguageSelectOptions(
  baseOptions: readonly LanguageSelectOption[],
  level: LearningLevelDef,
  resolveSnapshot: (level: LearningLevelDef, language: string) => LanguageLevelProgressSnapshot,
  freeExploreEnabled: boolean,
): LanguageSelectOption[] {
  if (freeExploreEnabled || !level.supportsLanguage) {
    return baseOptions.map((opt) => ({ value: opt.value, label: opt.label }));
  }

  return baseOptions.map((opt) => {
    const langCode = String(opt.value);
    const snap = resolveSnapshot(level, langCode);
    const total = snap.languageTotalSubLevels > 0 ? snap.languageTotalSubLevels : snap.totalSubLevels;
    const completed =
      snap.languageTotalSubLevels > 0 ? snap.languageCompletedSubLevels : snap.completedSubLevels;
    const earnedStars =
      snap.languageTotalSubLevels > 0
        ? snap.languageEarnedSubLevelStars
        : snap.earnedSubLevelStars;
    const maxStars =
      snap.languageTotalSubLevels > 0 ? snap.languageMaxSubLevelStars : snap.maxSubLevelStars;
    const isLangDone =
      snap.languageTotalSubLevels > 0 ? snap.isLanguageCompleted : snap.isCompleted;
    const hasLangProg =
      snap.languageTotalSubLevels > 0 ? snap.hasLanguageProgress : snap.hasProgress;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    if (isLangDone) {
      return {
        value: opt.value,
        label: opt.label,
        badgeText:
          maxStars > 0 && earnedStars >= maxStars
            ? `★ ${completed}/${total}`
            : `✓ ${completed}/${total}`,
        badgeTone: 'success',
        progressPct: 100,
      };
    }

    if (hasLangProg) {
      return {
        value: opt.value,
        label: opt.label,
        badgeText: `${completed}/${total}`,
        badgeTone: 'primary',
        progressPct: pct,
      };
    }

    return {
      value: opt.value,
      label: opt.label,
      badgeText: `0/${total}`,
      badgeTone: 'muted',
      progressPct: 0,
    };
  });
}

/**
 * Enriches chapter language `<AppSelect>` options with minimalist per-language chapter
 * lesson progress badges strictly scoped to language-dependent lessons in the chapter
 * (never counting universal mechanical lessons as progress for unplayed languages).
 */
export function buildChapterLanguageSelectOptions(
  baseOptions: readonly LanguageSelectOption[],
  chapter: LearningChapterDef,
  resolveSnapshot: (
    chapter: LearningChapterDef,
    language: string,
  ) => LanguageChapterProgressSnapshot,
  freeExploreEnabled: boolean,
): LanguageSelectOption[] {
  if (freeExploreEnabled) {
    return baseOptions.map((opt) => ({ value: opt.value, label: opt.label }));
  }

  return baseOptions.map((opt) => {
    const langCode = String(opt.value);
    const snap = resolveSnapshot(chapter, langCode);
    const totalLevels =
      snap.languageTotalLevels > 0 ? snap.languageTotalLevels : snap.totalLevels;
    const completedLevels =
      snap.languageTotalLevels > 0 ? snap.languageCompletedLevels : snap.completedLevels;
    const totalSubs =
      snap.languageTotalSubLevels > 0 ? snap.languageTotalSubLevels : snap.totalSubLevels;
    const completedSubs =
      snap.languageTotalSubLevels > 0 ? snap.languageCompletedSubLevels : snap.completedSubLevels;
    const earnedStars =
      snap.languageTotalSubLevels > 0 ? snap.languageEarnedStars : snap.earnedStars;
    const maxStars = snap.languageTotalSubLevels > 0 ? snap.languageMaxStars : snap.maxStars;
    const isLangDone =
      snap.languageTotalLevels > 0 ? snap.isLanguageCompleted : snap.isCompleted;
    const hasLangProg =
      snap.languageTotalLevels > 0 ? snap.hasLanguageProgress : snap.hasProgress;
    const pct = totalSubs > 0 ? Math.round((completedSubs / totalSubs) * 100) : 0;

    if (isLangDone) {
      return {
        value: opt.value,
        label: opt.label,
        badgeText:
          maxStars > 0 && earnedStars >= maxStars
            ? `★ ${completedLevels}/${totalLevels}`
            : `✓ ${completedLevels}/${totalLevels}`,
        badgeTone: 'success',
        progressPct: 100,
      };
    }

    if (hasLangProg) {
      return {
        value: opt.value,
        label: opt.label,
        badgeText: `${completedLevels}/${totalLevels}`,
        badgeTone: 'primary',
        progressPct: pct,
      };
    }

    return {
      value: opt.value,
      label: opt.label,
      badgeText: `0/${totalLevels}`,
      badgeTone: 'muted',
      progressPct: 0,
    };
  });
}

export interface ChapterTransitionContext {
  readonly currentChapter: LearningChapterDef | null;
  readonly nextChapter: LearningChapterDef | null;
  readonly isLastLevelInChapter: boolean;
}

/**
 * Pure UNIX helper resolving the active level's chapter, the next chapter in sequence,
 * and whether the active level is the final graduation sub-chapter of its chapter.
 */
export function resolveChapterTransitionContext(
  chapters: readonly LearningChapterDef[],
  activeLevel: LearningLevelDef | null,
): ChapterTransitionContext {
  if (!activeLevel) {
    return { currentChapter: null, nextChapter: null, isLastLevelInChapter: false };
  }
  const idx = chapters.findIndex((ch) => ch.id === activeLevel.chapterId);
  if (idx < 0) {
    return { currentChapter: null, nextChapter: null, isLastLevelInChapter: false };
  }
  const currentChapter = chapters[idx] ?? null;
  const nextChapter = chapters[idx + 1] ?? null;
  const isLastLevelInChapter = Boolean(
    currentChapter &&
      currentChapter.levels.length > 0 &&
      currentChapter.levels[currentChapter.levels.length - 1]?.id === activeLevel.id,
  );
  return { currentChapter, nextChapter, isLastLevelInChapter };
}

export interface LevelCardPresenterInput {
  readonly level: LearningLevelDef;
  readonly progress: LearningProgressDto | undefined;
  readonly subSummary: LevelSubLevelSummary | undefined;
  readonly isUnlocked: boolean;
  readonly isRecommended: boolean;
  readonly freeExploreEnabled: boolean;
  readonly activeLanguage?: string;
  readonly completedLanguages?: readonly string[];
  readonly isChapterFinalLevel?: boolean;
  readonly nextChapterOrder?: number | null;
  readonly nextChapterTitleKey?: string | null;
}

export interface LevelCardViewModel {
  readonly orderLabel: string;
  readonly unlocked: boolean;
  readonly stars: StarRating;
  readonly isPerfectStars: boolean;
  readonly earnedSubLevelStars: number;
  readonly maxSubLevelStars: number;
  readonly completedSubLevels: number;
  readonly totalSubLevels: number;
  readonly stageCompletionPct: number;
  readonly isCompleted: boolean;
  readonly isRecommended: boolean;
  readonly activeSubLevelId: string | null;
  readonly hasAttempts: boolean;
  readonly bestWpm: number;
  readonly bestAccuracy: number;
  readonly archetypeVariant: BadgeVariant;
  readonly ctaVariant: 'primary' | 'tonal';
  readonly ctaMode: 'locked' | 'free' | 'practice' | 'start';
  readonly completedLanguageCount: number;
  readonly unlockedViaOtherLanguage: boolean;
  readonly languageScopeMode: LevelLanguageScopeMode;
  readonly languageSubLevelCount: number;
  readonly universalSubLevelCount: number;
  readonly isChapterFinalLevel: boolean;
  readonly nextChapterOrder: number | null;
  readonly nextChapterTitleKey: string | null;
}

export type SubLevelStepStatusKind = 'locked' | 'completed' | 'active' | 'ready';

export type SubLevelSegmentTone =
  | 'active-gold'
  | 'completed-blue'
  | 'completed-partial'
  | 'ready-neutral'
  | 'locked-muted';

export interface SubLevelStepperPresenterInput {
  readonly subLevels: readonly LearningSubLevelDef[];
  readonly activeSubLevelId: string | null;
  readonly subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
  readonly subLevelUnlockMap: Readonly<Record<string, boolean>>;
  readonly freeExploreEnabled: boolean;
}

export interface SubLevelStepViewModel {
  readonly subLevel: LearningSubLevelDef;
  readonly screenNumberLabel: string;
  readonly screenCategory: SubLevelScreenCategory;
  readonly segmentRole: SubLevelSegmentRole;
  readonly isFinalExam: boolean;
  readonly supportsLanguage: boolean;
  readonly introducedKeyLabel: string | null;
  readonly unlocked: boolean;
  readonly stars: number;
  readonly isCompleted: boolean;
  readonly isActive: boolean;
  readonly statusKind: SubLevelStepStatusKind;
  readonly segmentTone: SubLevelSegmentTone;
}

export function resolveArchetypeBadgeVariant(archetype: LessonArchetype): BadgeVariant {
  switch (archetype) {
    case 'chapter_exam':
      return 'warning';
    case 'weak_spot_clinic':
      return 'success';
    case 'sentence_flow':
      return 'primary';
    default:
      return 'muted';
  }
}

export function resolveMoodBadgeVariant(mood: MascotMood): BadgeVariant {
  switch (mood) {
    case 'streak':
    case 'celebrating':
      return 'success';
    case 'milestone':
      return 'warning';
    case 'recovery':
      return 'muted';
    default:
      return 'primary';
  }
}

export function resolveMoodAccentClass(mood: MascotMood): string {
  switch (mood) {
    case 'streak':
    case 'celebrating':
      return 'text-status-green';
    case 'recovery':
      return 'text-status-red';
    case 'milestone':
      return 'text-status-yellow';
    default:
      return 'text-tt-primary';
  }
}

export function resolveCertificateBadgeVariant(tier: CertificateTier): CertificateBadgeVariant {
  return resolveCertificateTierTheme(tier).badgeVariant;
}

export function resolveNextChapterActionLevel(
  chapter: LearningChapterDef,
  levelUnlockMap: Readonly<Record<string, boolean>>,
  recommendedLevelId: string | null,
  freeExploreEnabled: boolean,
): LearningLevelDef | null {
  if (freeExploreEnabled) {
    return chapter.levels[0] ?? null;
  }
  if (recommendedLevelId) {
    const match = chapter.levels.find((lv) => lv.id === recommendedLevelId);
    if (match && levelUnlockMap[match.id]) {
      return match;
    }
  }
  return chapter.levels.find((lv) => levelUnlockMap[lv.id]) ?? chapter.levels[0] ?? null;
}

export function clampStarRating(rawStars: number): StarRating {
  if (rawStars >= 3) return 3;
  if (rawStars >= 2) return 2;
  if (rawStars >= 1) return 1;
  return 0;
}

export function buildLevelCardViewModel(input: LevelCardPresenterInput): LevelCardViewModel {
  const {
    level,
    progress,
    subSummary,
    isUnlocked,
    isRecommended,
    freeExploreEnabled,
    activeLanguage,
    completedLanguages = [],
    isChapterFinalLevel,
    nextChapterOrder = null,
    nextChapterTitleKey = null,
  } = input;
  const unlocked = freeExploreEnabled || isUnlocked;
  const totalSubLevels = level.subLevels.length;
  const completedSubLevels = subSummary?.completedSubLevels ?? 0;
  const maxSubLevelStars = subSummary?.maxSubLevelStars ?? totalSubLevels * 3;
  const earnedSubLevelStars =
    subSummary?.earnedSubLevelStars ?? (progress ? progress.stars * totalSubLevels : 0);
  const stars = clampStarRating(
    subSummary !== undefined
      ? subSummary.rollupStars
      : (progress?.stars ?? 0),
  );
  const isPerfectStars =
    !freeExploreEnabled &&
    maxSubLevelStars > 0 &&
    earnedSubLevelStars >= maxSubLevelStars &&
    stars === 3;
  const stageCompletionPct =
    totalSubLevels > 0 ? Math.round((completedSubLevels / totalSubLevels) * 100) : 0;
  const recommendedActive = !freeExploreEnabled && isRecommended && unlocked;
  const isCompleted =
    !freeExploreEnabled &&
    Boolean(subSummary !== undefined ? subSummary.isCompleted : progress && progress.stars >= 1);
  const hasAttempts = !freeExploreEnabled && Boolean(progress && progress.attempts_count > 0);
  const bestWpm = progress ? Math.round(progress.best_wpm) : 0;
  const bestAccuracy = progress ? Math.round(progress.best_accuracy) : 0;
  const completedLanguageCount =
    !freeExploreEnabled && level.supportsLanguage ? completedLanguages.length : 0;
  const unlockedViaOtherLanguage =
    !freeExploreEnabled &&
    level.supportsLanguage &&
    !isCompleted &&
    completedLanguages.some((lang) => lang !== activeLanguage);

  let ctaMode: LevelCardViewModel['ctaMode'];
  if (!unlocked) {
    ctaMode = 'locked';
  } else if (freeExploreEnabled) {
    ctaMode = 'free';
  } else if (isCompleted || completedSubLevels > 0) {
    ctaMode = 'practice';
  } else {
    ctaMode = 'start';
  }

  const languageScope = getLevelLanguageScopeSummary(level);

  return {
    orderLabel: String(level.order).padStart(2, '0'),
    unlocked,
    stars,
    isPerfectStars,
    earnedSubLevelStars,
    maxSubLevelStars,
    completedSubLevels,
    totalSubLevels,
    stageCompletionPct,
    isCompleted,
    isRecommended: recommendedActive,
    activeSubLevelId: recommendedActive ? (subSummary?.nextRecommendedSubLevelId ?? null) : null,
    hasAttempts,
    bestWpm,
    bestAccuracy,
    archetypeVariant: resolveArchetypeBadgeVariant(level.archetype),
    ctaVariant: freeExploreEnabled || !isCompleted ? 'primary' : 'tonal',
    ctaMode,
    completedLanguageCount,
    unlockedViaOtherLanguage,
    languageScopeMode: languageScope.mode,
    languageSubLevelCount: languageScope.languageSubLevelCount,
    universalSubLevelCount: languageScope.universalSubLevelCount,
    isChapterFinalLevel: Boolean(isChapterFinalLevel ?? level.archetype === 'chapter_exam'),
    nextChapterOrder: nextChapterOrder ?? null,
    nextChapterTitleKey: nextChapterTitleKey ?? null,
  };
}

export function buildSubLevelStepViewModels(
  input: SubLevelStepperPresenterInput,
): readonly SubLevelStepViewModel[] {
  const { subLevels, activeSubLevelId, subLevelProgressById, subLevelUnlockMap, freeExploreEnabled } =
    input;

  return subLevels.map((subLevel) => {
    const unlocked = freeExploreEnabled || Boolean(subLevelUnlockMap[subLevel.id]);
    const progress = subLevelProgressById[subLevel.id];
    const stars = progress?.stars ?? 0;
    const isCompleted = !freeExploreEnabled && stars >= 1;
    const isActive = activeSubLevelId === subLevel.id;

    let statusKind: SubLevelStepStatusKind;
    if (!unlocked) {
      statusKind = 'locked';
    } else if (isCompleted) {
      statusKind = 'completed';
    } else if (isActive) {
      statusKind = 'active';
    } else {
      statusKind = 'ready';
    }

    let segmentTone: SubLevelSegmentTone;
    if (isActive) {
      segmentTone = 'active-gold';
    } else if (isCompleted) {
      segmentTone = stars >= 3 ? 'completed-blue' : 'completed-partial';
    } else if (unlocked) {
      segmentTone = 'ready-neutral';
    } else {
      segmentTone = 'locked-muted';
    }

    const isFinalExam =
      subLevel.screenCategory === 'exam' || subLevel.order === subLevel.totalSubLevels;
    const segmentRole: SubLevelSegmentRole = isFinalExam
      ? 'final_exam'
      : subLevel.screenCategory === 'intro'
        ? 'intro'
        : 'practice';

    return {
      subLevel,
      screenNumberLabel: String(subLevel.order),
      screenCategory: subLevel.screenCategory,
      segmentRole,
      isFinalExam,
      supportsLanguage: subLevel.supportsLanguage,
      introducedKeyLabel: subLevel.introducedKey ? formatKeycapLabel(subLevel.introducedKey) : null,
      unlocked,
      stars,
      isCompleted,
      isActive,
      statusKind,
      segmentTone,
    };
  });
}

export function countCompletedSubLevels(
  subLevels: readonly LearningSubLevelDef[],
  subLevelProgressById: Readonly<Record<string, LearningProgressDto>>,
  freeExploreEnabled: boolean,
): number {
  if (freeExploreEnabled) return 0;
  let completed = 0;
  for (const sub of subLevels) {
    const p = subLevelProgressById[sub.id];
    if (p && p.stars >= 1) {
      completed++;
    }
  }
  return completed;
}
