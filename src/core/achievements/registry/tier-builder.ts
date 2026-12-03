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
 * Pure declarative helper for generating progressive TierDefinition[] arrays
 * without repeating thousands of boilerplate lines across domain registries.
 */

import type { TierDefinition } from '../achievement-types';

/**
 * Builds canonical progressive tier definitions (`tier 1..N`) bound to
 * `achievements.<id>_<tier>_title` and `achievements.<id>_<tier>_desc`.
 */
export function buildProgressiveTiers(
  id: string,
  targets: readonly number[],
): TierDefinition[] {
  return targets.map((target, idx) => {
    const tier = idx + 1;
    return {
      tier,
      target,
      labelKey: `achievements.${id}_${tier}_title`,
      descKey: `achievements.${id}_${tier}_desc`,
    };
  });
}

/**
 * Builds a single-tier Advancement definition bound to
 * `achievements.<id>_title` and `achievements.<id>_desc`.
 */
export function buildAdvancementTier(
  id: string,
  rankTier: number,
  target = 1,
): TierDefinition[] {
  return [
    {
      tier: rankTier,
      target,
      labelKey: `achievements.${id}_title`,
      descKey: `achievements.${id}_desc`,
    },
  ];
}
