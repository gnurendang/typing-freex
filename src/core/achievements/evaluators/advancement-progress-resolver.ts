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
 * Stage 5 — Pure Advancement Progress Resolver
 * Single Source of Truth computing accurate { currentValue, targetValue } progress
 * for all Advancements (ascension, streak, bitmask, cumulative, and multi-count)
 * from canonical achievement records and tracking_state entries.
 * Zero Svelte, zero DOM, zero store, zero async dependencies.
 */

import { getAchievementDefinition } from '../achievement-registry';
import type { AchievementDefinition } from '../achievement-types';

export const ADV_COUNT_STATE_PREFIX = '_state_adv_count_';
const STD_MODES_MASK = (1 << 0) | (1 << 1) | (1 << 2) | (1 << 3);
const ALL_DIFFS_MASK = (1 << 0) | (1 << 1) | (1 << 2);

export interface AchievementTierLike {
  tier: number;
  unlocked?: boolean;
  current_value?: number;
}

export interface AchievementUpdateLike {
  achievement_id: string;
  tier: number;
  unlocked?: boolean;
}

export interface AdvancementRecordLike {
  unlocked: boolean;
  rank?: number;
}

export interface TrackingStateLike {
  value: number;
}

export interface AdvancementProgressResolution {
  readonly currentValue: number;
  readonly targetValue: number;
}

/**
 * Counts the number of active bits in an integer bitmask.
 */
export function countSetBits(mask: number): number {
  let n = mask >>> 0;
  let count = 0;
  while (n !== 0) {
    n &= n - 1;
    count++;
  }
  return count;
}

/**
 * Computes local YYYYMMDD integer for date-scoped progress comparisons.
 */
export function toLocalYmdInt(dateInput?: string | Date): number {
  const d =
    dateInput instanceof Date
      ? dateInput
      : dateInput
        ? new Date(dateInput)
        : new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function daysBetweenYmd(ymd1: number, ymd2: number): number {
  const y1 = Math.floor(ymd1 / 10000);
  const m1 = Math.floor((ymd1 % 10000) / 100) - 1;
  const d1 = ymd1 % 100;

  const y2 = Math.floor(ymd2 / 10000);
  const m2 = Math.floor((ymd2 % 10000) / 100) - 1;
  const d2 = ymd2 % 100;

  const utc1 = Date.UTC(y1, m1, d1);
  const utc2 = Date.UTC(y2, m2, d2);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

function readState(
  stateMap: ReadonlyMap<string, TrackingStateLike | number>,
  key: string,
): number {
  const entry = stateMap.get(key);
  if (typeof entry === 'number') return entry;
  return entry?.value ?? 0;
}

function readAchValue(
  achMap: ReadonlyMap<string, AchievementTierLike>,
  id: string,
): number {
  return achMap.get(id)?.current_value ?? 0;
}

/**
 * Computes the highest unlocked tier exclusively across progressive multi-tier
 * Achievements (`category === 'achievement'`).
 * Never inspects Advancement rarity ranks (`advMap.rank`), preventing false
 * Ascension unlocks caused by seeded Mythic rarity metadata.
 */
export function computeHighestAchievementTier(
  achMap: ReadonlyMap<string, AchievementTierLike>,
  updates?: readonly AchievementUpdateLike[],
): number {
  let highest = 0;

  for (const [id, record] of achMap.entries()) {
    const def = getAchievementDefinition(id);
    if (!def || def.category !== 'achievement') continue;
    if (!record.unlocked && record.tier <= 0) continue;
    if (record.tier > highest) {
      highest = record.tier;
    }
  }

  if (updates) {
    for (const upd of updates) {
      const def = getAchievementDefinition(upd.achievement_id);
      if (!def || def.category !== 'achievement') continue;
      if (!upd.unlocked && upd.tier <= 0) continue;
      if (upd.tier > highest) {
        highest = upd.tier;
      }
    }
  }

  return highest;
}

const ASCENSION_TARGETS: Readonly<Record<string, number>> = {
  heroic_ascension: 21,
  elite_heroic_ascension: 26,
  master_ascension: 31,
  elite_master_ascension: 36,
  grandmaster_ascension: 41,
};

function resolveActiveDailyStreak(
  stateMap: ReadonlyMap<string, TrackingStateLike | number>,
  todayYmd?: number,
): number {
  const streak = readState(stateMap, '_state_current_streak');
  if (streak <= 0) return 0;
  if (todayYmd === undefined) return streak;
  const lastYmd = readState(stateMap, '_state_streak_last_date');
  if (lastYmd <= 0) return 0;
  return daysBetweenYmd(lastYmd, todayYmd) > 1 ? 0 : streak;
}

function resolveRawProgress(
  def: AchievementDefinition,
  achMap: ReadonlyMap<string, AchievementTierLike>,
  stateMap: ReadonlyMap<string, TrackingStateLike | number>,
  todayYmd: number,
): AdvancementProgressResolution {
  const id = def.id;

  const ascensionTarget = ASCENSION_TARGETS[id];
  if (ascensionTarget !== undefined) {
    return {
      currentValue: computeHighestAchievementTier(achMap),
      targetValue: ascensionTarget,
    };
  }

  switch (id) {
    // Milestone cumulative counters
    case 'centurion':
      return { currentValue: readAchValue(achMap, 'tests_completed'), targetValue: 100 };
    case 'veteran':
      return { currentValue: readAchValue(achMap, 'tests_completed'), targetValue: 500 };
    case 'grandmaster':
      return { currentValue: readAchValue(achMap, 'tests_completed'), targetValue: 1000 };

    // Daily consecutive streaks
    case 'weekly_warrior':
      return { currentValue: resolveActiveDailyStreak(stateMap, todayYmd), targetValue: 7 };
    case 'diamond_hands':
      return { currentValue: resolveActiveDailyStreak(stateMap, todayYmd), targetValue: 14 };
    case 'monthly_master':
      return { currentValue: resolveActiveDailyStreak(stateMap, todayYmd), targetValue: 30 };

    // Personal best across modes
    case 'pb_hunter': {
      const count =
        (readState(stateMap, '_state_pb_mode_time') > 0 ? 1 : 0) +
        (readState(stateMap, '_state_pb_mode_words') > 0 ? 1 : 0) +
        (readState(stateMap, '_state_pb_mode_quote') > 0 ? 1 : 0) +
        (readState(stateMap, '_state_pb_mode_tech') > 0 ? 1 : 0);
      return { currentValue: count, targetValue: 3 };
    }

    // Difficulty & mode bitmasks
    case 'triad_spectrum':
      return {
        currentValue: countSetBits(readState(stateMap, '_state_diff_mask') & ALL_DIFFS_MASK),
        targetValue: 3,
      };
    case 'normal_all_modes':
      return {
        currentValue: countSetBits(readState(stateMap, '_state_normal_modes_mask') & STD_MODES_MASK),
        targetValue: 4,
      };
    case 'expert_omni_clear':
      return {
        currentValue: countSetBits(readState(stateMap, '_state_expert_modes_mask') & STD_MODES_MASK),
        targetValue: 4,
      };
    case 'master_omni_sovereign':
      return {
        currentValue: countSetBits(readState(stateMap, '_state_master_modes_mask') & STD_MODES_MASK),
        targetValue: 4,
      };

    // Language & content exploration
    case 'polyglot':
      return { currentValue: readAchValue(achMap, 'languages_explored'), targetValue: 3 };
    case 'world_traveler':
      return { currentValue: readAchValue(achMap, 'languages_explored'), targetValue: 5 };
    case 'grand_polyglot':
      return { currentValue: readAchValue(achMap, 'languages_explored'), targetValue: 15 };
    case 'quote_connoisseur':
      return {
        currentValue: Math.max(
          readAchValue(achMap, 'quote_sessions'),
          readState(stateMap, `${ADV_COUNT_STATE_PREFIX}quote_connoisseur`),
        ),
        targetValue: 10,
      };
    case 'quote_collector':
      return {
        currentValue: Math.max(
          readAchValue(achMap, 'quote_sessions'),
          readState(stateMap, `${ADV_COUNT_STATE_PREFIX}quote_collector`),
        ),
        targetValue: 25,
      };
    case 'tech_guru':
      return {
        currentValue: Math.max(
          readAchValue(achMap, 'tech_sessions'),
          readState(stateMap, `${ADV_COUNT_STATE_PREFIX}tech_guru`),
        ),
        targetValue: 10,
      };
    case 'tech_completionist': {
      const done =
        (readState(stateMap, '_state_tech_infra_done') > 0 ? 1 : 0) +
        (readState(stateMap, '_state_tech_code_done') > 0 ? 1 : 0);
      return { currentValue: done, targetValue: 2 };
    }
    case 'tier_explorer': {
      const done =
        (readState(stateMap, '_state_words_tier_200') > 0 ? 1 : 0) +
        (readState(stateMap, '_state_words_tier_1k') > 0 ? 1 : 0) +
        (readState(stateMap, '_state_words_tier_5k') > 0 ? 1 : 0);
      return { currentValue: done, targetValue: 3 };
    }
    case 'mode_master': {
      const total =
        Math.min(10, readState(stateMap, '_state_mode_time_count')) +
        Math.min(10, readState(stateMap, '_state_mode_words_count')) +
        Math.min(10, readState(stateMap, '_state_mode_quote_count')) +
        Math.min(10, readState(stateMap, '_state_mode_tech_count'));
      return { currentValue: total, targetValue: 40 };
    }

    // Accuracy & consistency consecutive streaks
    case 'bullseye':
      return { currentValue: readState(stateMap, '_state_perfect_streak'), targetValue: 3 };
    case 'perfectionist_run': {
      const streak = readState(stateMap, '_state_perf_run_streak');
      const modes = countSetBits(readState(stateMap, '_state_perf_run_modes') & STD_MODES_MASK);
      const effective =
        streak <= 0 ? 0 : modes >= 2 ? Math.min(5, streak) : Math.min(4, streak);
      return { currentValue: effective, targetValue: 5 };
    }
    case 'steady_climb':
      return { currentValue: readState(stateMap, '_state_consistency_streak'), targetValue: 5 };
    case 'clockwork':
      return { currentValue: readState(stateMap, '_state_clockwork_streak'), targetValue: 5 };
    case 'expert_streak_5':
      return { currentValue: readState(stateMap, '_state_expert_streak'), targetValue: 5 };
    case 'expert_streak_15':
      return { currentValue: readState(stateMap, '_state_expert_streak'), targetValue: 15 };
    case 'master_streak_3':
      return { currentValue: readState(stateMap, '_state_master_streak'), targetValue: 3 };
    case 'master_streak_10':
      return { currentValue: readState(stateMap, '_state_master_streak'), targetValue: 10 };

    // Single-calendar-day cumulative counters
    case 'night_shift': {
      const sameDay = readState(stateMap, '_state_today_sessions_date') === todayYmd;
      return {
        currentValue: sameDay ? readState(stateMap, '_state_today_sessions_count') : 0,
        targetValue: 10,
      };
    }
    case 'relentless': {
      const sameDay = readState(stateMap, '_state_today_sessions_date') === todayYmd;
      return {
        currentValue: sameDay ? readState(stateMap, '_state_today_sessions_count') : 0,
        targetValue: 25,
      };
    }
    case 'thousand_words': {
      const sameDay = readState(stateMap, '_state_today_words_date') === todayYmd;
      return {
        currentValue: sameDay ? readState(stateMap, '_state_today_words_count') : 0,
        targetValue: 1000,
      };
    }
    case 'keyboard_warrior': {
      const sameDay = readState(stateMap, '_state_today_keys_date') === todayYmd;
      return {
        currentValue: sameDay ? readState(stateMap, '_state_today_keys_count') : 0,
        targetValue: 10000,
      };
    }

    default: {
      const targetValue = Math.max(1, def.tiers[0]?.target ?? 1);
      const storedCount = readState(stateMap, `${ADV_COUNT_STATE_PREFIX}${id}`);
      return { currentValue: storedCount, targetValue };
    }
  }
}

/**
 * Resolves clamped `{ currentValue, targetValue }` for an Advancement card.
 * When locked, `currentValue` is strictly capped below `targetValue` unless
 * `raw >= targetValue` (in which case it stays within `[0, targetValue]`).
 */
export function resolveAdvancementProgress(
  def: AchievementDefinition,
  achMap: ReadonlyMap<string, AchievementTierLike>,
  advMap: ReadonlyMap<string, AdvancementRecordLike>,
  stateMap: ReadonlyMap<string, TrackingStateLike | number>,
  todayYmd: number = toLocalYmdInt(),
): AdvancementProgressResolution {
  const raw = resolveRawProgress(def, achMap, stateMap, todayYmd);
  const targetValue = Math.max(1, raw.targetValue);
  const isUnlocked = advMap.get(def.id)?.unlocked ?? false;

  if (isUnlocked) {
    return {
      currentValue: targetValue,
      targetValue,
    };
  }

  return {
    currentValue: Math.min(targetValue, Math.max(0, raw.currentValue)),
    targetValue,
  };
}
