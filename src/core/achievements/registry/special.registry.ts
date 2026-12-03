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
 * Special Domain Registry — Pure Data Definitions
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import type { AchievementDefinition } from '../achievement-types';
import { buildAdvancementTier, buildProgressiveTiers } from './tier-builder';

const ALL_DIFF = ['normal', 'expert', 'master'] as const;
const EXPERT_ONLY = ['expert'] as const;
const MASTER_ONLY = ['master'] as const;
const HARDCORE = ['expert', 'master'] as const;
const STD_MODES = ['time', 'words', 'quote', 'tech'] as const;

const EXPERT_WINS_TARGETS = [
  1, 2, 3, 5, 10, 15, 25, 40, 60, 90,
  130, 180, 250, 350, 500, 700, 1000, 1400, 1900, 2500,
  3200, 4000, 5000, 6200, 7500, 9000, 11000, 13500, 16500, 20000,
  24000, 28500, 33500, 39000, 45000, 52000, 60000, 70000, 80000, 92000,
  105000, 120000, 140000, 165000, 200000,
] as const;

const MASTER_WINS_TARGETS = [
  1, 2, 3, 5, 7, 10, 15, 25, 40, 60,
  90, 130, 180, 250, 350, 500, 700, 950, 1250, 1600,
  2050, 2550, 3150, 3850, 4700, 5700, 6900, 8300, 10000, 12000,
  14500, 17500, 21000, 25000, 30000, 36000, 43000, 51000, 60000, 70000,
  82000, 95000, 110000, 130000, 160000,
] as const;

const HARDCORE_STREAK_TARGETS = [
  2, 3, 4, 5, 6, 8, 10, 12, 15, 18,
  21, 25, 30, 35, 40, 46, 52, 60, 68, 76,
  85, 95, 105, 118, 130, 145, 160, 178, 196, 215,
  235, 260, 285, 315, 345, 380, 415, 455, 500, 550,
  600, 660, 725, 800, 900,
] as const;

export const SPECIAL_DEFINITIONS: readonly AchievementDefinition[] = [
  // ==========================================
  // Multi-Tier Achievements (3)
  // ==========================================
  {
    id: 'expert_wins',
    category: 'achievement',
    group: 'special',
    icon: 'Star',
    trophyShape: 'star',
    eligibleModes: STD_MODES,
    eligibleDifficulties: EXPERT_ONLY,
    tiers: buildProgressiveTiers('expert_wins', EXPERT_WINS_TARGETS),
  },
  {
    id: 'master_wins',
    category: 'achievement',
    group: 'special',
    icon: 'Crown',
    trophyShape: 'crown',
    eligibleModes: STD_MODES,
    eligibleDifficulties: MASTER_ONLY,
    constraints: { minAccuracy: 100 },
    tiers: buildProgressiveTiers('master_wins', MASTER_WINS_TARGETS),
  },
  {
    id: 'hardcore_streak',
    category: 'achievement',
    group: 'special',
    icon: 'Flame',
    trophyShape: 'flame',
    eligibleModes: STD_MODES,
    eligibleDifficulties: HARDCORE,
    tiers: buildProgressiveTiers('hardcore_streak', HARDCORE_STREAK_TARGETS),
  },

  // ==========================================
  // Advancements (20: 14 existing + 6 new)
  // ==========================================
  {
    id: 'night_owl',
    category: 'advancement',
    group: 'special',
    icon: 'Moon',
    trophyShape: 'star',
    advancementShape: 'sigil',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('night_owl', 4, 1),
  },
  {
    id: 'early_bird',
    category: 'advancement',
    group: 'special',
    icon: 'Sun',
    trophyShape: 'star',
    advancementShape: 'prism',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('early_bird', 4, 1),
  },
  {
    id: 'lunch_break',
    category: 'advancement',
    group: 'special',
    icon: 'Coffee',
    trophyShape: 'star',
    advancementShape: 'gear',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('lunch_break', 2, 1),
  },
  {
    id: 'weekend_warrior',
    category: 'advancement',
    group: 'special',
    icon: 'CalendarStar',
    trophyShape: 'medal',
    advancementShape: 'crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('weekend_warrior', 3, 1),
  },
  {
    id: 'flow_state',
    category: 'advancement',
    group: 'special',
    icon: 'FlowerLotus',
    trophyShape: 'gem',
    advancementShape: 'prism',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    constraints: { minAccuracy: 98 },
    tiers: buildAdvancementTier('flow_state', 7, 1),
  },
  {
    id: 'comeback_kid',
    category: 'advancement',
    group: 'special',
    icon: 'ArrowFatLinesUp',
    trophyShape: 'medal',
    advancementShape: 'phoenix_crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('comeback_kid', 7, 1),
  },
  {
    id: 'improvement_arc',
    category: 'advancement',
    group: 'special',
    icon: 'ChartLineUp',
    trophyShape: 'crown',
    advancementShape: 'atom',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    isSpeedMetric: true,
    tiers: buildAdvancementTier('improvement_arc', 8, 1),
  },
  {
    id: 'speed_accuracy_combo',
    category: 'advancement',
    group: 'special',
    icon: 'DiamondsFour',
    trophyShape: 'gem',
    advancementShape: 'prism',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    isSpeedMetric: true,
    constraints: { minAccuracy: 100 },
    tiers: buildAdvancementTier('speed_accuracy_combo', 16, 1),
  },
  {
    id: 'the_perfectionist',
    category: 'advancement',
    group: 'special',
    icon: 'Infinity',
    trophyShape: 'crown',
    advancementShape: 'sigil',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    isSpeedMetric: true,
    constraints: { minAccuracy: 100 },
    tiers: buildAdvancementTier('the_perfectionist', 21, 1),
  },
  {
    id: 'midnight_grind',
    category: 'advancement',
    group: 'special',
    icon: 'Moon',
    trophyShape: 'star',
    advancementShape: 'sigil',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('midnight_grind', 7, 5),
  },
  {
    id: 'golden_hour',
    category: 'advancement',
    group: 'special',
    icon: 'Sun',
    trophyShape: 'star',
    advancementShape: 'prism',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    isSpeedMetric: true,
    tiers: buildAdvancementTier('golden_hour', 8, 1),
  },
  {
    id: 'triple_threat',
    category: 'advancement',
    group: 'special',
    icon: 'DiamondsFour',
    trophyShape: 'gem',
    advancementShape: 'rune',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    isSpeedMetric: true,
    constraints: { minAccuracy: 95 },
    tiers: buildAdvancementTier('triple_threat', 14, 1),
  },
  {
    id: 'zen_warrior',
    category: 'advancement',
    group: 'special',
    icon: 'FlowerLotus',
    trophyShape: 'gem',
    advancementShape: 'prism',
    eligibleModes: ['zen'],
    eligibleDifficulties: ALL_DIFF,
    minDuration: 180,
    tiers: buildAdvancementTier('zen_warrior', 21, 5),
  },
  {
    id: 'comeback_streak',
    category: 'advancement',
    group: 'special',
    icon: 'ArrowClockwise',
    trophyShape: 'flame',
    advancementShape: 'phoenix_crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('comeback_streak', 21, 1),
  },

  // --- New Hardcore Special Advancements ---
  {
    id: 'expert_streak_15',
    category: 'advancement',
    group: 'special',
    icon: 'Flame',
    trophyShape: 'flame',
    advancementShape: 'phoenix_crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: EXPERT_ONLY,
    tiers: buildAdvancementTier('expert_streak_15', 21, 1),
  },
  {
    id: 'expert_full_kit',
    category: 'advancement',
    group: 'special',
    icon: 'Keyboard',
    trophyShape: 'keycap',
    advancementShape: 'keyswitch',
    eligibleModes: ['time', 'words'],
    eligibleDifficulties: EXPERT_ONLY,
    isSpeedMetric: true,
    constraints: { requirePunctuation: true, requireNumbers: true, minAccuracy: 98 },
    tiers: buildAdvancementTier('expert_full_kit', 26, 1),
  },
  {
    id: 'master_streak_3',
    category: 'advancement',
    group: 'special',
    icon: 'Flame',
    trophyShape: 'flame',
    advancementShape: 'phoenix_crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: MASTER_ONLY,
    constraints: { minAccuracy: 100 },
    tiers: buildAdvancementTier('master_streak_3', 26, 1),
  },
  {
    id: 'master_streak_10',
    category: 'advancement',
    group: 'special',
    icon: 'Crown',
    trophyShape: 'crown',
    advancementShape: 'stellar_core',
    eligibleModes: STD_MODES,
    eligibleDifficulties: MASTER_ONLY,
    constraints: { minAccuracy: 100 },
    tiers: buildAdvancementTier('master_streak_10', 41, 1),
  },
  {
    id: 'master_punctuation',
    category: 'advancement',
    group: 'special',
    icon: 'Quotes',
    trophyShape: 'keycap',
    advancementShape: 'keyswitch',
    eligibleModes: ['time', 'words'],
    eligibleDifficulties: MASTER_ONLY,
    constraints: { requirePunctuation: true, minAccuracy: 100 },
    tiers: buildAdvancementTier('master_punctuation', 31, 1),
  },
  {
    id: 'master_full_arsenal',
    category: 'advancement',
    group: 'special',
    icon: 'Crown',
    trophyShape: 'keycap',
    advancementShape: 'stellar_core',
    eligibleModes: ['time', 'words'],
    eligibleDifficulties: MASTER_ONLY,
    constraints: { requirePunctuation: true, requireNumbers: true, minAccuracy: 100 },
    tiers: buildAdvancementTier('master_full_arsenal', 41, 1),
  },
] as const;
