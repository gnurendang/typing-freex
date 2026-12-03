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
 * Shared pure presentational helpers for TypingMeter sub-components.
 * Isolates tier-to-visual mappings into a single source of truth.
 */

import type { KeyMasteryTier } from '@/core/learning';

/** Resolves GPU-bar color class from mastery tier. */
export function resolveBarColorClass(tier: KeyMasteryTier): string {
  switch (tier) {
    case 'mastered':
      return 'bg-status-green';
    case 'learning':
      return 'bg-status-orange';
    case 'weak':
      return 'bg-status-red';
    case 'untested':
    default:
      return 'bg-tt-surface-3';
  }
}

/** Resolves AppBadge variant from mastery tier. */
export function resolveTierBadgeVariant(
  tier: KeyMasteryTier | undefined,
): 'success' | 'warning' | 'muted' {
  if (tier === 'mastered') return 'success';
  if (tier === 'learning' || tier === 'weak') return 'warning';
  return 'muted';
}
