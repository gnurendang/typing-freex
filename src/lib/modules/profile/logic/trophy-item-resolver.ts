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
 * Trophy Item Resolver (Stage 2 UNIX Pipeline)
 * Canonical pure-function resolution for active tier definitions, Grandmaster overflow
 * (currentTier > tiers.length), Advancement rank metadata, and occupant ViewModels.
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import {
  formatAdvancementDisplay,
  formatTierDisplay,
  getAdvancementRankMeta,
  getTierMeta,
  type TierDefinition,
} from '@/core/achievements';
import type {
  AchievementItem,
  ShowcaseSlotOccupantViewModel,
  TrophyTierDetails,
} from '../types/profile-ui.types';

export type Translator = (key: string, params?: Record<string, string | number>) => string;

const FALLBACK_TIER_DEF: TierDefinition = {
  tier: 1,
  target: 1,
  labelKey: '',
  descKey: '',
};

/**
 * Resolves the canonical tier definition for an Achievement or Advancement item.
 * Handles Grandmaster overflow (tier > tiers.length) by clamping display metadata
 * to the highest defined tier rather than falling back to Tier 1 (Bronze I).
 */
export function resolveActiveTierDef(item: AchievementItem): TierDefinition {
  const def = item.definition;
  const tiers = def.tiers;
  if (tiers.length === 0) return FALLBACK_TIER_DEF;

  if (def.category === 'advancement') {
    return tiers[0] ?? FALLBACK_TIER_DEF;
  }

  const exact = tiers.find((td) => td.tier === item.currentTier);
  if (exact) return exact;

  if (item.currentTier > tiers.length) {
    return tiers[tiers.length - 1] ?? FALLBACK_TIER_DEF;
  }

  return tiers[0] ?? FALLBACK_TIER_DEF;
}

/**
 * Resolves localized title, category label, tier/rank metadata, and display badge
 * for any AchievementItem through a single deterministic path.
 */
export function resolveTrophyTierDetails(
  item: AchievementItem,
  t: Translator,
): TrophyTierDetails {
  const def = item.definition;
  const isAdvancement = def.category === 'advancement';
  const tierDef = resolveActiveTierDef(item);
  const activeTier = isAdvancement
    ? (def.tiers[0]?.tier ?? 1)
    : item.currentTier;

  const tierMeta = getTierMeta(item.isUnlocked ? activeTier : 0);
  const rankMeta = isAdvancement ? getAdvancementRankMeta(activeTier) : null;
  const palette = isAdvancement && rankMeta ? rankMeta : tierMeta;

  const tierDisplay = isAdvancement
    ? formatAdvancementDisplay(activeTier, t)
    : formatTierDisplay(item.isUnlocked ? activeTier : 0, t);

  const rawTitle = tierDef.labelKey ? t(tierDef.labelKey) : '';
  const title = rawTitle || def.id;

  return {
    isAdvancement,
    activeTier,
    tierDef,
    title,
    descriptionKey: tierDef.descKey,
    categoryLabelKey: isAdvancement
      ? 'achievements.categoryAdvancement'
      : 'achievements.categoryAchievement',
    tierMeta,
    rankMeta,
    palette: {
      accentColor: palette.accentColor,
      fillColor: palette.fillColor,
      name: palette.name,
    },
    tierDisplay,
  };
}

/**
 * Projects an AchievementItem into a compact ShowcaseSlotOccupantViewModel
 * shared across TrophyShowcase, ShowcasePinSlotModal, and ShowcasePickerDialog.
 */
export function toShowcaseOccupantViewModel(
  item: AchievementItem,
  t: Translator,
): ShowcaseSlotOccupantViewModel {
  const details = resolveTrophyTierDetails(item, t);
  const def = item.definition;

  return {
    id: def.id,
    itemType: item.itemType,
    title: details.title,
    categoryLabel: t(details.categoryLabelKey),
    badgeText: details.tierDisplay.badge,
    accentColor: details.palette.accentColor,
    fillColor: details.palette.fillColor,
    activeTier: details.activeTier,
    icon: def.icon,
    trophyShape: def.trophyShape,
    advancementShape: def.advancementShape,
    category: def.category,
  };
}
