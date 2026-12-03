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
 * Trophy Filter Engine (Stage 5 UNIX Pipeline)
 * Pure headless filtering and facet counting across difficulty, status, group, and search text.
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import {
  formatMissionDescription,
  matchesDifficultyFilter,
  type AchievementGroup,
  type SpeedUnit,
} from '@/core/achievements';
import type { AchievementItem } from '../stores/achievement.store.svelte';

export type TrophyDifficultyFilter = 'all' | 'normal' | 'expert' | 'master' | 'hardcore';
export type TrophyStatusFilter = 'all' | 'unlocked' | 'in_progress' | 'locked';
export type TrophyGroupFilter = 'all' | AchievementGroup;

export interface TrophyFilterCriteria {
  query: string;
  difficulty: TrophyDifficultyFilter;
  status: TrophyStatusFilter;
  group: TrophyGroupFilter;
}

export interface TrophyFilterResult {
  items: AchievementItem[];
  totalCount: number;
  filteredCount: number;
  difficultyCounts: Record<TrophyDifficultyFilter, number>;
  statusCounts: Record<TrophyStatusFilter, number>;
}

type Translator = (key: string, params?: Record<string, string | number>) => string;

function matchesStatus(item: AchievementItem, status: TrophyStatusFilter): boolean {
  if (status === 'all') return true;
  if (status === 'unlocked') return item.isUnlocked;
  if (status === 'in_progress') {
    return !item.isUnlocked && item.progress.current_value > 0;
  }
  return !item.isUnlocked && item.progress.current_value <= 0;
}

function matchesSearchQuery(
  item: AchievementItem,
  normalizedQuery: string,
  speedUnit: SpeedUnit,
  t: Translator,
): boolean {
  if (!normalizedQuery) return true;
  const def = item.definition;
  const displayTier =
    def.category === 'advancement'
      ? def.tiers[0]
      : (def.tiers.find((td) => td.tier === item.currentTier) ?? def.tiers[0]);

  const title = displayTier ? t(displayTier.labelKey).toLowerCase() : def.id.toLowerCase();
  const desc = displayTier
    ? formatMissionDescription(t(displayTier.descKey), speedUnit).toLowerCase()
    : '';
  const idMatch = def.id.toLowerCase().includes(normalizedQuery);
  const groupMatch = def.group.toLowerCase().includes(normalizedQuery);
  const modeMatch = (def.eligibleModes ?? []).some((m) =>
    m.toLowerCase().includes(normalizedQuery),
  );
  const diffMatch = (def.eligibleDifficulties ?? ['normal', 'expert', 'master']).some((d) =>
    d.toLowerCase().includes(normalizedQuery),
  );

  return (
    title.includes(normalizedQuery) ||
    desc.includes(normalizedQuery) ||
    idMatch ||
    groupMatch ||
    modeMatch ||
    diffMatch
  );
}

export function filterTrophyItems(
  sourceItems: readonly AchievementItem[],
  criteria: TrophyFilterCriteria,
  speedUnit: SpeedUnit,
  t: Translator,
): TrophyFilterResult {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  // Compute group + query scoped base for accurate difficulty & status badge counts
  const baseItems = sourceItems.filter((item) => {
    if (criteria.group !== 'all' && item.definition.group !== criteria.group) {
      return false;
    }
    return matchesSearchQuery(item, normalizedQuery, speedUnit, t);
  });

  const difficultyCounts: Record<TrophyDifficultyFilter, number> = {
    all: baseItems.length,
    normal: 0,
    expert: 0,
    master: 0,
    hardcore: 0,
  };

  for (const item of baseItems) {
    if (matchesDifficultyFilter(item.definition, 'normal')) difficultyCounts.normal++;
    if (matchesDifficultyFilter(item.definition, 'expert')) difficultyCounts.expert++;
    if (matchesDifficultyFilter(item.definition, 'master')) difficultyCounts.master++;
    if (matchesDifficultyFilter(item.definition, 'hardcore')) difficultyCounts.hardcore++;
  }

  const diffScopedItems = baseItems.filter((item) =>
    matchesDifficultyFilter(item.definition, criteria.difficulty),
  );

  const statusCounts: Record<TrophyStatusFilter, number> = {
    all: diffScopedItems.length,
    unlocked: 0,
    in_progress: 0,
    locked: 0,
  };

  for (const item of diffScopedItems) {
    if (item.isUnlocked) {
      statusCounts.unlocked++;
    } else if (item.progress.current_value > 0) {
      statusCounts.in_progress++;
    } else {
      statusCounts.locked++;
    }
  }

  const items = diffScopedItems.filter((item) => matchesStatus(item, criteria.status));

  return {
    items,
    totalCount: sourceItems.length,
    filteredCount: items.length,
    difficultyCounts,
    statusCounts,
  };
}
