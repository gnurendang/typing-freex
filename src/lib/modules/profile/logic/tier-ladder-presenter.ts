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
 * Tier Ladder Presenter (Stage 4 UNIX Pipeline)
 * Pure headless projection mapping achievement tier definitions into render-ready rows.
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import {
  formatMissionDescription,
  formatTierDisplay,
  getTierMeta,
  type SpeedUnit,
  type TierMeta,
} from '@/core/achievements';
import type { AchievementItem } from '../types/profile-ui.types';
import type { Translator } from './trophy-item-resolver';

export type TierLadderStatusKind = 'completed' | 'current' | 'locked';

export interface TierLadderRowViewModel {
  readonly tier: number;
  readonly isUnlocked: boolean;
  readonly isNextTarget: boolean;
  readonly statusKind: TierLadderStatusKind;
  readonly statusLabel: string;
  readonly tierMeta: TierMeta;
  readonly badgeText: string;
  readonly label: string;
  readonly description: string;
  readonly targetFormatted: string;
  readonly currentFormatted: string;
  readonly ratio: number;
  readonly percent: number;
}

/**
 * Builds deterministic rows for `TierLadderDialog.svelte`.
 */
export function buildTierLadderRows(
  item: AchievementItem,
  speedUnit: SpeedUnit,
  t: Translator,
): TierLadderRowViewModel[] {
  const currentTier = item.currentTier;
  const currentValue = item.progress.current_value;
  const isSpeed = Boolean(item.definition.isSpeedMetric);
  const tiers = item.definition.tiers;
  const nextTierDef = tiers.find((td) => td.tier > currentTier) ?? null;

  const displayCurrentValue =
    isSpeed && speedUnit === 'cpm' ? Math.round(currentValue * 5) : currentValue;
  const unitSuffix = isSpeed ? ` ${speedUnit.toUpperCase()}` : '';

  return tiers.map((tierDef) => {
    const isUnlocked = tierDef.tier <= currentTier;
    const isNextTarget =
      !isUnlocked && nextTierDef !== null && tierDef.tier === nextTierDef.tier;
    const statusKind: TierLadderStatusKind = isUnlocked
      ? 'completed'
      : isNextTarget
        ? 'current'
        : 'locked';
    const statusLabel =
      statusKind === 'completed'
        ? t('achievements.tierStatusCompleted')
        : statusKind === 'current'
          ? t('achievements.tierStatusCurrent')
          : t('achievements.tierStatusLocked');

    const tierMeta = getTierMeta(tierDef.tier);
    const tierDisplay = formatTierDisplay(tierDef.tier, t);
    const tierTarget = isSpeed && speedUnit === 'cpm' ? tierDef.target * 5 : tierDef.target;
    const ratio =
      tierDef.target > 0
        ? Math.min(1, Math.max(0, currentValue / tierDef.target))
        : 0;

    return {
      tier: tierDef.tier,
      isUnlocked,
      isNextTarget,
      statusKind,
      statusLabel,
      tierMeta,
      badgeText: tierDisplay.badge,
      label: t(tierDef.labelKey),
      description: formatMissionDescription(t(tierDef.descKey), speedUnit),
      targetFormatted: `${tierTarget.toLocaleString()}${unitSuffix}`,
      currentFormatted: `${displayCurrentValue.toLocaleString()}${unitSuffix}`,
      ratio,
      percent: Math.round(ratio * 100),
    };
  });
}
