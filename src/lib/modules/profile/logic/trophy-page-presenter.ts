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
 * Trophy Page Presenter (Stage 2 UNIX Pipeline)
 * Pure headless summaries, gallery batch projections, and empty-filter resolution
 * shared across Achievements, Advancements, and Trophy Gallery pages.
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import type { TrophyShowcaseDto } from '@/core/ipc/contracts';
import {
  formatAdvancementDisplay,
  formatTierDisplay,
  getAdvancementRankMeta,
  getTierMeta,
} from '@/core/achievements';
import type {
  AchievementItem,
  GalleryCardViewModel,
  TrophyProgressSummaryViewModel,
} from '../types/profile-ui.types';
import { getPinnedItemsLookup } from './showcase-slot.logic';
import type { TrophyFilterCriteria } from './trophy-filter';

type Translator = (key: string, params?: Record<string, string | number>) => string;

function toSummary(
  unlockedCount: number,
  totalCount: number,
  masteredCount: number,
  scopeItemCount: number,
): TrophyProgressSummaryViewModel {
  const ratio = totalCount > 0 ? Math.min(1, Math.max(0, unlockedCount / totalCount)) : 0;
  return {
    unlockedCount,
    totalCount,
    percent: Math.round(ratio * 100),
    ratio,
    masteredCount,
    scopeItemCount,
  };
}

export function buildAchievementsSummary(
  items: readonly AchievementItem[],
): TrophyProgressSummaryViewModel {
  let unlockedTiers = 0;
  let totalTiers = 0;
  let masteredCount = 0;

  for (const item of items) {
    const tierCount = item.definition.tiers.length;
    totalTiers += tierCount;
    unlockedTiers += Math.min(item.currentTier, tierCount);
    const maxTier = item.definition.tiers[tierCount - 1]?.tier ?? 1;
    if (item.currentTier >= maxTier) {
      masteredCount++;
    }
  }

  return toSummary(unlockedTiers, totalTiers, masteredCount, items.length);
}

export function buildAdvancementsSummary(
  items: readonly AchievementItem[],
): TrophyProgressSummaryViewModel {
  let unlockedCount = 0;
  for (const item of items) {
    if (item.isUnlocked) unlockedCount++;
  }
  return toSummary(unlockedCount, items.length, unlockedCount, items.length);
}

export function buildGallerySummary(
  unlockedCount: number,
  totalCount: number,
): TrophyProgressSummaryViewModel {
  return toSummary(unlockedCount, totalCount, unlockedCount, totalCount);
}

export function buildGalleryCardViewModels(
  visibleItems: readonly AchievementItem[],
  showcaseSlots: readonly TrophyShowcaseDto[],
  t: Translator,
): GalleryCardViewModel[] {
  const pinnedLookup = getPinnedItemsLookup(showcaseSlots);

  return visibleItems.map((item) => {
    const isAdv = item.definition.category === 'advancement';
    const firstTier = item.definition.tiers[0] ?? {
      tier: 1,
      target: 1,
      labelKey: '',
      descKey: '',
    };
    const activeTierDef = isAdv
      ? firstTier
      : (item.definition.tiers.find((td) => td.tier === item.currentTier) ?? firstTier);

    const tierMeta = isAdv
      ? getAdvancementRankMeta(firstTier.tier)
      : getTierMeta(item.currentTier);
    const tierDisplay = isAdv
      ? formatAdvancementDisplay(firstTier.tier, t)
      : formatTierDisplay(item.currentTier, t);

    return {
      item,
      isPinned: Boolean(pinnedLookup[item.definition.id]),
      tierMeta,
      tierDisplay,
      title: activeTierDef?.labelKey ? t(activeTierDef.labelKey) : item.definition.id,
    };
  });
}

export function resolveEmptyFilterQuery(
  criteria: TrophyFilterCriteria,
  t: Translator,
): string {
  const trimmed = criteria.query.trim();
  if (trimmed.length > 0) return trimmed;

  const activeTokens: string[] = [];
  if (criteria.status !== 'all') {
    const statusKey =
      criteria.status === 'unlocked'
        ? 'achievements.unlocked'
        : criteria.status === 'in_progress'
          ? 'achievements.filterStatusInProgress'
          : 'achievements.locked';
    activeTokens.push(t(statusKey));
  }
  if (criteria.difficulty !== 'all') {
    const diffKey =
      criteria.difficulty === 'normal'
        ? 'arena.diffNormal'
        : criteria.difficulty === 'expert'
          ? 'arena.diffExpert'
          : criteria.difficulty === 'master'
            ? 'arena.diffMaster'
            : 'achievements.filterDifficultyHardcore';
    activeTokens.push(t(diffKey));
  }
  if (criteria.group !== 'all') {
    activeTokens.push(t(`achievements.group.${criteria.group}`));
  }

  return activeTokens.length > 0 ? activeTokens.join(' · ') : t('achievements.filterAll');
}
