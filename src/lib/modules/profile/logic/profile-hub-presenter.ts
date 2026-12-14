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
 * Profile Hub Presenter (Stage 2 UNIX Pipeline)
 * Pure headless projection for active profile summary, rename validation,
 * and sub-route hub navigation metrics.
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import type { ProfileDto, TrophyShowcaseDto } from '@/core/ipc/contracts';
import type {
  AchievementItem,
  ProfileHubCardViewModel,
  ProfileIdentitySummary,
  ProfileRenameValidation,
} from '../types/profile-ui.types';
import { countFilledShowcaseSlots, SHOWCASE_SLOT_COUNT } from './showcase-slot.logic';

export const PROFILE_NAME_MAX_LENGTH = 32;

export function validateProfileRename(
  rawName: string,
  currentName?: string | null,
): ProfileRenameValidation {
  const trimmed = rawName.trim();
  const length = trimmed.length;
  const isValid =
    length > 0 &&
    length <= PROFILE_NAME_MAX_LENGTH &&
    trimmed !== (currentName ?? '');

  return { trimmed, length, isValid };
}

export function buildProfileIdentitySummary(profile: ProfileDto): ProfileIdentitySummary {
  const trimmedName = profile.name.trim();
  const initial = trimmedName.length > 0 ? trimmedName.charAt(0).toUpperCase() : '';

  return {
    uuid: profile.uuid,
    name: profile.name,
    slug: profile.slug,
    initial,
    createdAtIso: profile.created_at,
    lastActiveAtIso: profile.last_active_at,
  };
}

function clampRatio(current: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, current / total));
}

export function buildProfileHubCards(
  items: readonly AchievementItem[],
  showcaseSlots: readonly TrophyShowcaseDto[],
  unlockedTrophyCount: number,
  totalTrophyCount: number,
): ProfileHubCardViewModel[] {
  let achUnlockedTiers = 0;
  let achTotalTiers = 0;
  let advUnlocked = 0;
  let advTotal = 0;

  for (const item of items) {
    if (item.definition.category === 'achievement') {
      const tierCount = item.definition.tiers.length;
      achTotalTiers += tierCount;
      achUnlockedTiers += Math.min(item.currentTier, tierCount);
    } else {
      advTotal++;
      if (item.isUnlocked) {
        advUnlocked++;
      }
    }
  }

  const achRatio = clampRatio(achUnlockedTiers, achTotalTiers);
  const achPercent = Math.round(achRatio * 100);

  const advRatio = clampRatio(advUnlocked, advTotal);
  const advPercent = Math.round(advRatio * 100);

  const showcaseFilled = countFilledShowcaseSlots(
    showcaseSlots,
    items.length > 0 ? items : undefined,
  );
  const showcaseTotal = SHOWCASE_SLOT_COUNT;
  const galleryRatio = clampRatio(unlockedTrophyCount, totalTrophyCount);
  const galleryPercent = Math.round(galleryRatio * 100);

  return [
    {
      id: 'achievements',
      href: '/profiles/achievements',
      primaryCounter: `${achUnlockedTiers.toLocaleString()} / ${achTotalTiers.toLocaleString()}`,
      secondaryCounter: '',
      percent: achPercent,
      ratio: achRatio,
    },
    {
      id: 'advancements',
      href: '/profiles/advancements',
      primaryCounter: `${advUnlocked.toLocaleString()} / ${advTotal.toLocaleString()}`,
      secondaryCounter: '',
      percent: advPercent,
      ratio: advRatio,
    },
    {
      id: 'gallery',
      href: '/profiles/gallery',
      primaryCounter: `${showcaseFilled} / ${showcaseTotal}`,
      secondaryCounter: `${unlockedTrophyCount.toLocaleString()} / ${totalTrophyCount.toLocaleString()}`,
      percent: galleryPercent,
      ratio: galleryRatio,
    },
  ];
}
