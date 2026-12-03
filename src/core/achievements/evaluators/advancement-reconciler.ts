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
 * Stage 6 — Pure Advancement Integrity Reconciler
 * Self-heals false-positive advancement unlock rows in SQLite against
 * canonical progressive achievements and tracking_state invariants.
 * Zero Svelte, zero DOM, zero store, zero async dependencies.
 */

import type { AdvancementUpdateDto } from '../../ipc/contracts';
import {
  ADV_COUNT_STATE_PREFIX,
  computeHighestAchievementTier,
  type AchievementTierLike,
  type AdvancementRecordLike,
  type TrackingStateLike,
} from './advancement-progress-resolver';

export interface AdvancementReconciliationResult {
  readonly advancementUpdates: AdvancementUpdateDto[];
  readonly revokedIds: string[];
  readonly restoredIds: string[];
}

interface DeterministicRule {
  readonly id: string;
  readonly isMet: (
    highestAchievementTier: number,
    achMap: ReadonlyMap<string, AchievementTierLike>,
    stateMap: ReadonlyMap<string, TrackingStateLike | number>,
  ) => boolean;
  readonly allowRevoke: boolean;
}

function readAch(achMap: ReadonlyMap<string, AchievementTierLike>, id: string): number {
  return achMap.get(id)?.current_value ?? 0;
}

function readState(
  stateMap: ReadonlyMap<string, TrackingStateLike | number>,
  key: string,
): number {
  const entry = stateMap.get(key);
  if (typeof entry === 'number') return entry;
  return entry?.value ?? 0;
}

const DETERMINISTIC_INVARIANT_RULES: readonly DeterministicRule[] = [
  // Ascension Advancements — strictly invariant to highest multi-tier Achievement tier
  {
    id: 'heroic_ascension',
    isMet: (highestTier) => highestTier >= 21,
    allowRevoke: true,
  },
  {
    id: 'elite_heroic_ascension',
    isMet: (highestTier) => highestTier >= 26,
    allowRevoke: true,
  },
  {
    id: 'master_ascension',
    isMet: (highestTier) => highestTier >= 31,
    allowRevoke: true,
  },
  {
    id: 'elite_master_ascension',
    isMet: (highestTier) => highestTier >= 36,
    allowRevoke: true,
  },
  {
    id: 'grandmaster_ascension',
    isMet: (highestTier) => highestTier >= 41,
    allowRevoke: true,
  },

  // Milestone Advancements strictly backed by monotonic Achievement counters
  {
    id: 'centurion',
    isMet: (_h, achMap) => readAch(achMap, 'tests_completed') >= 100,
    allowRevoke: true,
  },
  {
    id: 'veteran',
    isMet: (_h, achMap) => readAch(achMap, 'tests_completed') >= 500,
    allowRevoke: true,
  },
  {
    id: 'grandmaster',
    isMet: (_h, achMap) => readAch(achMap, 'tests_completed') >= 1000,
    allowRevoke: true,
  },

  // Natural Language Polyglot feats strictly backed by languages_explored
  {
    id: 'polyglot',
    isMet: (_h, achMap) => readAch(achMap, 'languages_explored') >= 3,
    allowRevoke: true,
  },
  {
    id: 'world_traveler',
    isMet: (_h, achMap) => readAch(achMap, 'languages_explored') >= 5,
    allowRevoke: true,
  },
  {
    id: 'grand_polyglot',
    isMet: (_h, achMap) => readAch(achMap, 'languages_explored') >= 15,
    allowRevoke: true,
  },

  // Daily Streak feats strictly backed by daily_streak_best
  {
    id: 'weekly_warrior',
    isMet: (_h, achMap) => readAch(achMap, 'daily_streak_best') >= 7,
    allowRevoke: true,
  },
  {
    id: 'diamond_hands',
    isMet: (_h, achMap) => readAch(achMap, 'daily_streak_best') >= 14,
    allowRevoke: true,
  },
  {
    id: 'monthly_master',
    isMet: (_h, achMap) => readAch(achMap, 'daily_streak_best') >= 30,
    allowRevoke: true,
  },

  // Speed Advancements strictly invariant to pure Net speed_tier peak
  {
    id: 'burst_speed',
    isMet: (_h, achMap) => readAch(achMap, 'speed_tier') >= 70,
    allowRevoke: true,
  },
  {
    id: 'double_digits',
    isMet: (_h, achMap) => readAch(achMap, 'speed_tier') >= 99,
    allowRevoke: true,
  },
  {
    id: 'speed_demon',
    isMet: (_h, achMap) => readAch(achMap, 'speed_tier') >= 120,
    allowRevoke: true,
  },
  {
    id: 'supersonic',
    isMet: (_h, achMap) => readAch(achMap, 'speed_tier') >= 150,
    allowRevoke: true,
  },
  {
    id: 'warp_speed',
    isMet: (_h, achMap) => readAch(achMap, 'speed_tier') >= 160,
    allowRevoke: true,
  },
  {
    id: 'hypersonic',
    isMet: (_h, achMap) => readAch(achMap, 'speed_tier') >= 175,
    allowRevoke: true,
  },
  {
    id: 'light_speed',
    isMet: (_h, achMap) => readAch(achMap, 'speed_tier') >= 200,
    allowRevoke: true,
  },
  {
    id: 'apex_predator',
    isMet: (_h, achMap) => readAch(achMap, 'speed_tier') >= 220,
    allowRevoke: true,
  },

  // Difficulty initiation feats strictly backed by expert_wins / master_wins
  {
    id: 'expert_initiate',
    isMet: (_h, achMap) => readAch(achMap, 'expert_wins') >= 1,
    allowRevoke: true,
  },
  {
    id: 'master_initiate',
    isMet: (_h, achMap) => readAch(achMap, 'master_wins') >= 1,
    allowRevoke: true,
  },

  // Forward-healing rules when multi-tier counters already exceeded Advancement targets
  {
    id: 'quote_connoisseur',
    isMet: (_h, achMap, stateMap) =>
      Math.max(
        readAch(achMap, 'quote_sessions'),
        readState(stateMap, `${ADV_COUNT_STATE_PREFIX}quote_connoisseur`),
      ) >= 10,
    allowRevoke: false,
  },
  {
    id: 'quote_collector',
    isMet: (_h, achMap, stateMap) =>
      Math.max(
        readAch(achMap, 'quote_sessions'),
        readState(stateMap, `${ADV_COUNT_STATE_PREFIX}quote_collector`),
      ) >= 25,
    allowRevoke: false,
  },
  {
    id: 'tech_guru',
    isMet: (_h, achMap, stateMap) =>
      Math.max(
        readAch(achMap, 'tech_sessions'),
        readState(stateMap, `${ADV_COUNT_STATE_PREFIX}tech_guru`),
      ) >= 10,
    allowRevoke: false,
  },
];

/**
 * Audits seeded/persisted Advancements against deterministic Achievement invariants.
 * Returns only the rows that need to be revoked (`unlocked: false`) or restored (`unlocked: true`).
 */
export function reconcileAdvancementIntegrity(
  achMap: ReadonlyMap<string, AchievementTierLike>,
  advMap: ReadonlyMap<string, AdvancementRecordLike>,
  stateMap: ReadonlyMap<string, TrackingStateLike | number>,
  nowIso: string,
): AdvancementReconciliationResult {
  const advancementUpdates: AdvancementUpdateDto[] = [];
  const revokedIds: string[] = [];
  const restoredIds: string[] = [];

  if (advMap.size === 0) {
    return { advancementUpdates, revokedIds, restoredIds };
  }

  const highestAchievementTier = computeHighestAchievementTier(achMap);

  for (const rule of DETERMINISTIC_INVARIANT_RULES) {
    const existing = advMap.get(rule.id);
    if (!existing) continue;

    const met = rule.isMet(highestAchievementTier, achMap, stateMap);

    if (existing.unlocked && !met && rule.allowRevoke) {
      advancementUpdates.push({
        advancement_id: rule.id,
        unlocked: false,
        unlocked_at: null,
      });
      revokedIds.push(rule.id);
    } else if (!existing.unlocked && met) {
      advancementUpdates.push({
        advancement_id: rule.id,
        unlocked: true,
        unlocked_at: nowIso,
      });
      restoredIds.push(rule.id);
    }
  }

  return {
    advancementUpdates,
    revokedIds,
    restoredIds,
  };
}
