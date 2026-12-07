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
 * Pure headless presenter for ChapterHeroCard (UNIX Stage 2).
 * Zero Svelte, DOM, or reactive store dependencies.
 */

import {
  getChapterLanguageScopeSummary,
  type ChapterProgressSummary,
  type LearningChapterDef,
} from '@/core/learning';
import type { ChapterHeroViewModel } from '../types/learning-ui.types.js';

export interface ChapterHeroPresenterInput {
  readonly chapter: LearningChapterDef;
  readonly chapterSummary: ChapterProgressSummary | null;
}

/**
 * Computes deterministic chapter progress, star totals, language scope summary,
 * and clamped GPU progress scale for `ChapterHeroCard.svelte`.
 */
export function buildChapterHeroViewModel(
  input: ChapterHeroPresenterInput,
): ChapterHeroViewModel {
  const { chapter, chapterSummary } = input;
  const scope = getChapterLanguageScopeSummary(chapter);

  let fallbackSubLevels = 0;
  for (const lv of chapter.levels) {
    fallbackSubLevels += lv.subLevels.length;
  }

  const completedLevels = chapterSummary?.completedLevels ?? 0;
  const totalLevels = chapterSummary?.totalLevels ?? chapter.levels.length;
  const completedStages = chapterSummary?.completedSubLevels ?? 0;
  const totalStages = chapterSummary?.totalSubLevels ?? fallbackSubLevels;
  const earnedStars = chapterSummary?.earnedStars ?? 0;
  const maxStars = chapterSummary?.maxStars ?? Math.max(1, totalStages) * 3;
  const ratio = maxStars > 0 ? Math.max(0, Math.min(1, earnedStars / maxStars)) : 0;

  const languageScopeMode = !scope.supportsLanguage
    ? 'universal_only'
    : scope.universalLevelCount > 0
      ? 'hybrid'
      : 'language_only';

  return {
    supportsLanguage: scope.supportsLanguage,
    languageScopeMode,
    languageLevelCount: scope.languageLevelCount,
    universalLevelCount: scope.universalLevelCount,
    completedLevels,
    totalLevels,
    completedStages,
    totalStages,
    earnedStars,
    maxStars,
    starCompletionPct: Math.round(ratio * 100),
    starCompletionScale: ratio,
  };
}
