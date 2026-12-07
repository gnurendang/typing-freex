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
 * Profile & Trophy UI Domain Types (Stage 1 UNIX Pipeline)
 * Pure TypeScript contract shared between logic presenters, stores, and UI components.
 * Zero Svelte, zero DOM, zero store runtime dependencies.
 */

import type { AchievementDefinition } from '@/core/achievements';

export interface AchievementItemProgress {
  achievement_id: string;
  category: string;
  current_value: number;
  target_value: number;
  tier: number;
  unlocked: boolean;
  unlocked_at: string | null;
  updated_at: string;
}

export interface AchievementItem {
  definition: AchievementDefinition;
  progress: AchievementItemProgress;
  isUnlocked: boolean;
  currentTier: number;
  itemType: 'achievement' | 'advancement';
}

export type TrophySubRoute = 'achievements' | 'advancements' | 'gallery';

export type TrophyGalleryCategory = 'all' | 'achievement' | 'advancement';

export interface ProfileIdentitySummary {
  uuid: string;
  name: string;
  slug: string;
  initial: string;
  createdAtIso: string;
  lastActiveAtIso: string;
}

export interface ProfileRenameValidation {
  trimmed: string;
  length: number;
  isValid: boolean;
}

export type ProfileHubCardId = 'achievements' | 'advancements' | 'gallery';

export interface ProfileHubCardViewModel {
  id: ProfileHubCardId;
  href: string;
  primaryCounter: string;
  secondaryCounter: string;
  percent: number;
  ratio: number;
}

export interface TrophyProgressSummaryViewModel {
  unlockedCount: number;
  totalCount: number;
  percent: number;
  ratio: number;
  masteredCount: number;
  scopeItemCount: number;
}

export interface GalleryCardViewModel {
  item: AchievementItem;
  isPinned: boolean;
  tierMeta: {
    accentColor: string;
    fillColor: string;
    name: string;
  };
  tierDisplay: {
    title: string;
    badge: string;
  };
  title: string;
}
