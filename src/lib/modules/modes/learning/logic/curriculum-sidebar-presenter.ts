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
 * Pure headless presenter for Learning Curriculum Sidebar (UNIX Stage 2).
 * Zero Svelte, DOM, or reactive store dependencies.
 */

import type { ChapterProgressSummary, LearningChapterDef } from '@/core/learning';
import type { ChapterSidebarItemViewModel } from '../types/learning-ui.types.js';

export interface ChapterSidebarPresenterInput {
  readonly chapters: readonly LearningChapterDef[];
  readonly summaries: readonly ChapterProgressSummary[];
  readonly selectedChapterId: string;
  readonly freeExploreEnabled: boolean;
}

function clampUnitScale(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Maps raw curriculum chapters and progress summaries into deterministic,
 * GPU-ready sidebar item view-models without inline Svelte template arithmetic.
 */
export function buildChapterSidebarItemViewModels(
  input: ChapterSidebarPresenterInput,
): readonly ChapterSidebarItemViewModel[] {
  const { chapters, summaries, selectedChapterId, freeExploreEnabled } = input;
  const summaryById = new Map<string, ChapterProgressSummary>();
  for (const s of summaries) {
    summaryById.set(s.chapterId, s);
  }

  return chapters.map((chapter) => {
    const summary = summaryById.get(chapter.id);
    let fallbackSubCount = 0;
    for (const lv of chapter.levels) {
      fallbackSubCount += lv.subLevels.length;
    }

    const totalLevels = summary?.totalLevels ?? chapter.levels.length;
    const completedLevels = summary?.completedLevels ?? 0;
    const totalStages = summary?.totalSubLevels ?? fallbackSubCount;
    const completedStages = summary?.completedSubLevels ?? 0;
    const maxStars =
      summary?.maxStars ??
      (fallbackSubCount > 0 ? fallbackSubCount * 3 : chapter.levels.length * 3);
    const earnedStars = summary?.earnedStars ?? 0;
    const progressScale = maxStars > 0 ? clampUnitScale(earnedStars / maxStars) : 0;

    return {
      chapter,
      orderLabel: String(chapter.order).padStart(2, '0'),
      isSelected: chapter.id === selectedChapterId,
      isUnlocked: freeExploreEnabled || (summary?.isUnlocked ?? true),
      isCompleted: !freeExploreEnabled && (summary?.isCompleted ?? false),
      hasCertificate: !freeExploreEnabled && (summary?.hasCertificate ?? false),
      completedLevels,
      totalLevels,
      completedStages,
      totalStages,
      earnedStars,
      maxStars,
      progressScale,
    };
  });
}
