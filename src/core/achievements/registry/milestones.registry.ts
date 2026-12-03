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
 * Milestones Domain Registry — Pure Data Definitions
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import type { AchievementDefinition } from '../achievement-types';
import { buildAdvancementTier, buildProgressiveTiers } from './tier-builder';

const ALL_DIFF = ['normal', 'expert', 'master'] as const;
const NORMAL_ONLY = ['normal'] as const;
const EXPERT_ONLY = ['expert'] as const;
const MASTER_ONLY = ['master'] as const;
const STD_MODES = ['time', 'words', 'quote', 'tech'] as const;

const PB_BREAKER_TARGETS = [
  3, 5, 7, 10, 15, 20, 25, 30, 40, 50,
  60, 70, 80, 90, 100, 120, 140, 160, 180, 200,
  220, 240, 260, 280, 300, 320, 340, 360, 380, 400,
  420, 440, 460, 480, 500, 550, 600, 650, 700, 750,
  800, 850, 900, 950, 1000,
] as const;

const TOTAL_ACTIVE_DAYS_TARGETS = [
  3, 5, 7, 10, 14, 21, 30, 45, 60, 90,
  120, 150, 180, 220, 270, 320, 365, 420, 500, 600,
  700, 800, 900, 1000, 1200, 1400, 1600, 1800, 2000, 2200,
  2400, 2600, 2800, 3000, 3300, 3600, 3900, 4200, 4500, 5000,
  5500, 6000, 6500, 7000, 7500,
] as const;

const NORMAL_SESSIONS_TARGETS = [
  3, 5, 10, 20, 35, 50, 75, 100, 150, 200,
  300, 400, 550, 750, 1000, 1300, 1650, 2000, 2500, 3000,
  3600, 4300, 5000, 6000, 7000, 8200, 9500, 11000, 13000, 15000,
  17500, 20000, 23000, 26500, 30000, 35000, 40000, 46000, 52000, 60000,
  70000, 82000, 95000, 115000, 150000,
] as const;

const DAILY_STREAK_BEST_TARGETS = [
  2, 3, 5, 7, 10, 14, 21, 30, 45, 60,
  75, 90, 105, 120, 150, 180, 210, 240, 270, 300,
  330, 365, 400, 450, 500, 550, 600, 650, 730, 800,
  900, 1000, 1095, 1200, 1350, 1460, 1600, 1825, 2000, 2190,
  2500, 2920, 3285, 3650, 5000,
] as const;

export const MILESTONES_DEFINITIONS: readonly AchievementDefinition[] = [
  // ==========================================
  // Multi-Tier Achievements (4)
  // ==========================================
  {
    id: 'pb_breaker',
    category: 'achievement',
    group: 'milestones',
    icon: 'TrendUp',
    trophyShape: 'cup',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildProgressiveTiers('pb_breaker', PB_BREAKER_TARGETS),
  },
  {
    id: 'total_active_days',
    category: 'achievement',
    group: 'milestones',
    icon: 'CalendarStar',
    trophyShape: 'obelisk',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildProgressiveTiers('total_active_days', TOTAL_ACTIVE_DAYS_TARGETS),
  },
  {
    id: 'normal_sessions',
    category: 'achievement',
    group: 'milestones',
    icon: 'Keyboard',
    trophyShape: 'keycap',
    eligibleModes: STD_MODES,
    eligibleDifficulties: NORMAL_ONLY,
    tiers: buildProgressiveTiers('normal_sessions', NORMAL_SESSIONS_TARGETS),
  },
  {
    id: 'daily_streak_best',
    category: 'achievement',
    group: 'milestones',
    icon: 'Flame',
    trophyShape: 'flame',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildProgressiveTiers('daily_streak_best', DAILY_STREAK_BEST_TARGETS),
  },

  // ==========================================
  // Advancements (19: 14 existing + 5 new)
  // ==========================================
  {
    id: 'first_test',
    category: 'advancement',
    group: 'milestones',
    icon: 'Sparkle',
    trophyShape: 'star',
    advancementShape: 'hex_badge',
    eligibleModes: ['time', 'words', 'quote', 'tech', 'custom'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('first_test', 1, 1),
  },
  {
    id: 'first_pb',
    category: 'advancement',
    group: 'milestones',
    icon: 'Trophy',
    trophyShape: 'cup',
    advancementShape: 'crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('first_pb', 4, 1),
  },
  {
    id: 'weekly_warrior',
    category: 'advancement',
    group: 'milestones',
    icon: 'CalendarCheck',
    trophyShape: 'medal',
    advancementShape: 'chevron',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('weekly_warrior', 5, 1),
  },
  {
    id: 'monthly_master',
    category: 'advancement',
    group: 'milestones',
    icon: 'Crown',
    trophyShape: 'crown',
    advancementShape: 'crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('monthly_master', 11, 1),
  },
  {
    id: 'centurion',
    category: 'advancement',
    group: 'milestones',
    icon: 'ShieldStar',
    trophyShape: 'shield',
    advancementShape: 'hex_badge',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('centurion', 7, 1),
  },
  {
    id: 'grandmaster',
    category: 'advancement',
    group: 'milestones',
    icon: 'Crown',
    trophyShape: 'crown',
    advancementShape: 'crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('grandmaster', 26, 1),
  },
  {
    id: 'diamond_hands',
    category: 'advancement',
    group: 'milestones',
    icon: 'CalendarStar',
    trophyShape: 'medal',
    advancementShape: 'prism',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('diamond_hands', 13, 1),
  },
  {
    id: 'veteran',
    category: 'advancement',
    group: 'milestones',
    icon: 'Trophy',
    trophyShape: 'cup',
    advancementShape: 'hex_badge',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('veteran', 15, 1),
  },
  {
    id: 'pb_hunter',
    category: 'advancement',
    group: 'milestones',
    icon: 'TrendUp',
    trophyShape: 'cup',
    advancementShape: 'chevron',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('pb_hunter', 11, 1),
  },
  {
    id: 'heroic_ascension',
    category: 'advancement',
    group: 'milestones',
    icon: 'Sparkle',
    trophyShape: 'star',
    advancementShape: 'crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('heroic_ascension', 21, 1),
  },
  {
    id: 'elite_heroic_ascension',
    category: 'advancement',
    group: 'milestones',
    icon: 'StarFour',
    trophyShape: 'star',
    advancementShape: 'atom',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('elite_heroic_ascension', 26, 1),
  },
  {
    id: 'master_ascension',
    category: 'advancement',
    group: 'milestones',
    icon: 'Crown',
    trophyShape: 'crown',
    advancementShape: 'crest',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('master_ascension', 31, 1),
  },
  {
    id: 'elite_master_ascension',
    category: 'advancement',
    group: 'milestones',
    icon: 'CrownSimple',
    trophyShape: 'crown',
    advancementShape: 'sigil',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('elite_master_ascension', 36, 1),
  },
  {
    id: 'grandmaster_ascension',
    category: 'advancement',
    group: 'milestones',
    icon: 'Crown',
    trophyShape: 'crown',
    advancementShape: 'stellar_core',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('grandmaster_ascension', 41, 1),
  },

  // --- New Milestone Advancements ---
  {
    id: 'expert_initiate',
    category: 'advancement',
    group: 'milestones',
    icon: 'Star',
    trophyShape: 'star',
    advancementShape: 'aegis',
    eligibleModes: STD_MODES,
    eligibleDifficulties: EXPERT_ONLY,
    tiers: buildAdvancementTier('expert_initiate', 4, 1),
  },
  {
    id: 'master_initiate',
    category: 'advancement',
    group: 'milestones',
    icon: 'Crown',
    trophyShape: 'crown',
    advancementShape: 'stellar_core',
    eligibleModes: STD_MODES,
    eligibleDifficulties: MASTER_ONLY,
    constraints: { minAccuracy: 100 },
    tiers: buildAdvancementTier('master_initiate', 11, 1),
  },
  {
    id: 'triad_spectrum',
    category: 'advancement',
    group: 'milestones',
    icon: 'DiamondsFour',
    trophyShape: 'gem',
    advancementShape: 'prism',
    eligibleModes: STD_MODES,
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('triad_spectrum', 14, 1),
  },
  {
    id: 'expert_omni_clear',
    category: 'advancement',
    group: 'milestones',
    icon: 'Compass',
    trophyShape: 'obelisk',
    advancementShape: 'aegis',
    eligibleModes: STD_MODES,
    eligibleDifficulties: EXPERT_ONLY,
    tiers: buildAdvancementTier('expert_omni_clear', 21, 1),
  },
  {
    id: 'master_omni_sovereign',
    category: 'advancement',
    group: 'milestones',
    icon: 'Crown',
    trophyShape: 'obelisk',
    advancementShape: 'stellar_core',
    eligibleModes: STD_MODES,
    eligibleDifficulties: MASTER_ONLY,
    constraints: { minAccuracy: 100 },
    tiers: buildAdvancementTier('master_omni_sovereign', 36, 1),
  },
] as const;
