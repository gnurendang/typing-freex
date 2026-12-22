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
 * Trophy Rank Frame Presenter (Stage 4 UNIX Pipeline)
 * Pure headless geometry parameters for restrained architectural crest frames.
 * Zero esports wings, supernova rays, floating motes, or hardcoded hex palettes.
 */

import type { TierName } from '@/core/achievements/tier-system';

export interface TrophyFrameSpec {
  readonly shape: 'none' | 'brackets' | 'ring' | 'double_ring' | 'octagon' | 'crest';
  readonly strokeWidth: number;
  readonly dashed: boolean;
  readonly cornerTicks: boolean;
  readonly showPlaque: boolean;
  readonly plaqueTextKind: 'roman' | 'stars' | 'overflow' | 'none';
}

export function resolveTrophyFrameSpec(
  rank: TierName,
  isUnlocked: boolean,
  isStarRank: boolean,
  starCount: number,
  overflowCount: number,
  romanLevel: string,
): TrophyFrameSpec {
  if (!isUnlocked || rank === 'locked') {
    return {
      shape: 'none',
      strokeWidth: 1,
      dashed: true,
      cornerTicks: false,
      showPlaque: false,
      plaqueTextKind: 'none',
    };
  }

  let shape: TrophyFrameSpec['shape'] = 'brackets';
  let strokeWidth = 1.1;
  let dashed = false;
  let cornerTicks = false;

  switch (rank) {
    case 'bronze':
      shape = 'brackets';
      strokeWidth = 1.1;
      break;
    case 'silver':
      shape = 'ring';
      strokeWidth = 1.1;
      dashed = true;
      break;
    case 'gold':
      shape = 'ring';
      strokeWidth = 1.25;
      cornerTicks = true;
      break;
    case 'platinum':
    case 'diamond':
      shape = 'octagon';
      strokeWidth = 1.25;
      cornerTicks = true;
      break;
    case 'heroic':
    case 'eliteHeroic':
      shape = 'double_ring';
      strokeWidth = 1.25;
      cornerTicks = true;
      break;
    case 'master':
    case 'eliteMaster':
    case 'grandmaster':
      shape = 'crest';
      strokeWidth = 1.35;
      cornerTicks = true;
      break;
  }

  const plaqueTextKind: TrophyFrameSpec['plaqueTextKind'] =
    overflowCount > 0
      ? 'overflow'
      : isStarRank && starCount > 0
        ? 'stars'
        : romanLevel.length > 0
          ? 'roman'
          : 'none';

  return {
    shape,
    strokeWidth,
    dashed,
    cornerTicks,
    showPlaque: plaqueTextKind !== 'none',
    plaqueTextKind,
  };
}
