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
 * Exploration Domain Registry — Pure Data Definitions
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import type { AchievementDefinition } from '../achievement-types';
import { buildAdvancementTier, buildProgressiveTiers } from './tier-builder';

const ALL_DIFF = ['normal', 'expert', 'master'] as const;
const NORMAL_ONLY = ['normal'] as const;
const EXPERT_ONLY = ['expert'] as const;
const MASTER_ONLY = ['master'] as const;

const LANGUAGES_EXPLORED_TARGETS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
] as const;

const CODE_POLYGLOT_TARGETS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  21, 22, 23, 24, 25, 26, 27, 28, 29, 30,
  31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
  41, 42, 43, 44, 45,
] as const;

const WORDLIST_EXPLORER_TARGETS = [
  3, 5, 7, 10, 15, 20, 25, 30, 40, 50,
  60, 70, 80, 90, 100, 120, 140, 160, 180, 200,
  230, 260, 290, 320, 350, 380, 410, 440, 470, 500,
  550, 600, 650, 700, 750, 800, 850, 900, 950, 1000,
  1100, 1200, 1300, 1400, 1500,
] as const;

const MODE_SESSIONS_TARGETS = [
  3, 5, 10, 20, 35, 50, 75, 100, 150, 200,
  300, 450, 600, 800, 1000, 1300, 1600, 2000, 2500, 3000,
  3600, 4300, 5000, 6000, 7000, 8500, 10000, 12000, 14000, 17000,
  20000, 23000, 27000, 31000, 36000, 42000, 48000, 55000, 63000, 72000,
  80000, 90000, 100000, 120000, 150000,
] as const;

const MODIFIER_SESSIONS_TARGETS = [
  1, 3, 5, 10, 15, 25, 35, 50, 75, 100,
  130, 170, 220, 280, 350, 430, 520, 620, 740, 880,
  1040, 1220, 1420, 1650, 1900, 2200, 2550, 2950, 3400, 3900,
  4500, 5200, 6000, 6900, 7900, 9000, 10200, 11600, 13200, 15000,
  17000, 19500, 22500, 26000, 30000,
] as const;

export const EXPLORATION_DEFINITIONS: readonly AchievementDefinition[] = [
  // ==========================================
  // Multi-Tier Achievements (7)
  // ==========================================
  {
    id: 'languages_explored',
    category: 'achievement',
    group: 'exploration',
    icon: 'Translate',
    trophyShape: 'globe',
    eligibleModes: ['time', 'words', 'quote'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildProgressiveTiers('languages_explored', LANGUAGES_EXPLORED_TARGETS),
  },
  {
    id: 'code_polyglot',
    category: 'achievement',
    group: 'exploration',
    icon: 'Terminal',
    trophyShape: 'terminal',
    eligibleModes: ['tech'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildProgressiveTiers('code_polyglot', CODE_POLYGLOT_TARGETS),
  },
  {
    id: 'wordlist_explorer',
    category: 'achievement',
    group: 'exploration',
    icon: 'Compass',
    trophyShape: 'medal',
    eligibleModes: ['quote', 'tech', 'custom'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildProgressiveTiers('wordlist_explorer', WORDLIST_EXPLORER_TARGETS),
  },
  {
    id: 'tech_sessions',
    category: 'achievement',
    group: 'exploration',
    icon: 'Terminal',
    trophyShape: 'terminal',
    eligibleModes: ['tech'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildProgressiveTiers('tech_sessions', MODE_SESSIONS_TARGETS),
  },
  {
    id: 'quote_sessions',
    category: 'achievement',
    group: 'exploration',
    icon: 'Quotes',
    trophyShape: 'scroll',
    eligibleModes: ['quote'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildProgressiveTiers('quote_sessions', MODE_SESSIONS_TARGETS),
  },
  {
    id: 'punctuation_sessions',
    category: 'achievement',
    group: 'exploration',
    icon: 'Quotes',
    trophyShape: 'keycap',
    eligibleModes: ['time', 'words'],
    eligibleDifficulties: ALL_DIFF,
    constraints: { requirePunctuation: true },
    tiers: buildProgressiveTiers('punctuation_sessions', MODIFIER_SESSIONS_TARGETS),
  },
  {
    id: 'numbers_sessions',
    category: 'achievement',
    group: 'exploration',
    icon: 'Keyboard',
    trophyShape: 'keycap',
    eligibleModes: ['time', 'words'],
    eligibleDifficulties: ALL_DIFF,
    constraints: { requireNumbers: true },
    tiers: buildProgressiveTiers('numbers_sessions', MODIFIER_SESSIONS_TARGETS),
  },

  // ==========================================
  // Advancements (22: 13 existing + 9 new)
  // ==========================================
  {
    id: 'quote_connoisseur',
    category: 'advancement',
    group: 'exploration',
    icon: 'Quotes',
    trophyShape: 'scroll',
    advancementShape: 'codex',
    eligibleModes: ['quote'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('quote_connoisseur', 5, 10),
  },
  {
    id: 'quote_collector',
    category: 'advancement',
    group: 'exploration',
    icon: 'Quotes',
    trophyShape: 'scroll',
    advancementShape: 'codex',
    eligibleModes: ['quote'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('quote_collector', 7, 25),
  },
  {
    id: 'tech_guru',
    category: 'advancement',
    group: 'exploration',
    icon: 'Terminal',
    trophyShape: 'terminal',
    advancementShape: 'gear',
    eligibleModes: ['tech'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('tech_guru', 5, 10),
  },
  {
    id: 'custom_crafter',
    category: 'advancement',
    group: 'exploration',
    icon: 'FileText',
    trophyShape: 'scroll',
    advancementShape: 'compass',
    eligibleModes: ['custom'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('custom_crafter', 2, 1),
  },
  {
    id: 'polyglot',
    category: 'advancement',
    group: 'exploration',
    icon: 'GlobeHemisphereWest',
    trophyShape: 'globe',
    advancementShape: 'compass',
    eligibleModes: ['time', 'words', 'quote'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('polyglot', 7, 1),
  },
  {
    id: 'infra_explorer',
    category: 'advancement',
    group: 'exploration',
    icon: 'Terminal',
    trophyShape: 'terminal',
    advancementShape: 'gear',
    eligibleModes: ['tech'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('infra_explorer', 6, 5),
  },
  {
    id: 'code_warrior',
    category: 'advancement',
    group: 'exploration',
    icon: 'Terminal',
    trophyShape: 'terminal',
    advancementShape: 'atom',
    eligibleModes: ['tech'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('code_warrior', 9, 10),
  },
  {
    id: 'world_traveler',
    category: 'advancement',
    group: 'exploration',
    icon: 'GlobeHemisphereWest',
    trophyShape: 'globe',
    advancementShape: 'compass',
    eligibleModes: ['time', 'words', 'quote'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('world_traveler', 11, 1),
  },
  {
    id: 'mode_master',
    category: 'advancement',
    group: 'exploration',
    icon: 'Compass',
    trophyShape: 'medal',
    advancementShape: 'crest',
    eligibleModes: ['time', 'words', 'quote', 'tech'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('mode_master', 16, 1),
  },
  {
    id: 'custom_artisan',
    category: 'advancement',
    group: 'exploration',
    icon: 'FileText',
    trophyShape: 'scroll',
    advancementShape: 'codex',
    eligibleModes: ['custom'],
    eligibleDifficulties: ALL_DIFF,
    minDuration: 20,
    isSpeedMetric: true,
    tiers: buildAdvancementTier('custom_artisan', 8, 1),
  },
  {
    id: 'tech_completionist',
    category: 'advancement',
    group: 'exploration',
    icon: 'Terminal',
    trophyShape: 'terminal',
    advancementShape: 'gear',
    eligibleModes: ['tech'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('tech_completionist', 21, 1),
  },
  {
    id: 'tier_explorer',
    category: 'advancement',
    group: 'exploration',
    icon: 'ListChecks',
    trophyShape: 'scroll',
    advancementShape: 'codex',
    eligibleModes: ['words'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('tier_explorer', 16, 1),
  },
  {
    id: 'grand_polyglot',
    category: 'advancement',
    group: 'exploration',
    icon: 'GlobeHemisphereWest',
    trophyShape: 'globe',
    advancementShape: 'compass',
    eligibleModes: ['time', 'words', 'quote'],
    eligibleDifficulties: ALL_DIFF,
    tiers: buildAdvancementTier('grand_polyglot', 36, 1),
  },

  // --- New Exploration Advancements ---
  {
    id: 'punctuation_pro',
    category: 'advancement',
    group: 'exploration',
    icon: 'Quotes',
    trophyShape: 'keycap',
    advancementShape: 'keyswitch',
    eligibleModes: ['time', 'words'],
    eligibleDifficulties: ALL_DIFF,
    isSpeedMetric: true,
    constraints: { requirePunctuation: true, minAccuracy: 98 },
    tiers: buildAdvancementTier('punctuation_pro', 9, 1),
  },
  {
    id: 'numbers_cruncher',
    category: 'advancement',
    group: 'exploration',
    icon: 'Keyboard',
    trophyShape: 'keycap',
    advancementShape: 'keyswitch',
    eligibleModes: ['time', 'words'],
    eligibleDifficulties: ALL_DIFF,
    isSpeedMetric: true,
    constraints: { requireNumbers: true, minAccuracy: 98 },
    tiers: buildAdvancementTier('numbers_cruncher', 9, 1),
  },
  {
    id: 'full_arsenal',
    category: 'advancement',
    group: 'exploration',
    icon: 'Keyboard',
    trophyShape: 'keycap',
    advancementShape: 'keyswitch',
    eligibleModes: ['time', 'words'],
    eligibleDifficulties: ALL_DIFF,
    isSpeedMetric: true,
    constraints: { requirePunctuation: true, requireNumbers: true, minAccuracy: 97 },
    tiers: buildAdvancementTier('full_arsenal', 14, 1),
  },
  {
    id: 'thicc_conqueror',
    category: 'advancement',
    group: 'exploration',
    icon: 'Quotes',
    trophyShape: 'scroll',
    advancementShape: 'codex',
    eligibleModes: ['quote'],
    eligibleDifficulties: ALL_DIFF,
    constraints: { minAccuracy: 98 },
    tiers: buildAdvancementTier('thicc_conqueror', 16, 1),
  },
  {
    id: 'normal_all_modes',
    category: 'advancement',
    group: 'exploration',
    icon: 'Compass',
    trophyShape: 'globe',
    advancementShape: 'compass',
    eligibleModes: ['time', 'words', 'quote', 'tech'],
    eligibleDifficulties: NORMAL_ONLY,
    tiers: buildAdvancementTier('normal_all_modes', 6, 1),
  },
  {
    id: 'expert_quote_sage',
    category: 'advancement',
    group: 'exploration',
    icon: 'Quotes',
    trophyShape: 'scroll',
    advancementShape: 'codex',
    eligibleModes: ['quote'],
    eligibleDifficulties: EXPERT_ONLY,
    tiers: buildAdvancementTier('expert_quote_sage', 16, 5),
  },
  {
    id: 'expert_tech_ops',
    category: 'advancement',
    group: 'exploration',
    icon: 'Terminal',
    trophyShape: 'terminal',
    advancementShape: 'gear',
    eligibleModes: ['tech'],
    eligibleDifficulties: EXPERT_ONLY,
    tiers: buildAdvancementTier('expert_tech_ops', 18, 5),
  },
  {
    id: 'master_quote_virtuoso',
    category: 'advancement',
    group: 'exploration',
    icon: 'Quotes',
    trophyShape: 'scroll',
    advancementShape: 'codex',
    eligibleModes: ['quote'],
    eligibleDifficulties: MASTER_ONLY,
    minDuration: 15,
    constraints: { minAccuracy: 100 },
    tiers: buildAdvancementTier('master_quote_virtuoso', 31, 1),
  },
  {
    id: 'master_tech_architect',
    category: 'advancement',
    group: 'exploration',
    icon: 'Terminal',
    trophyShape: 'terminal',
    advancementShape: 'stellar_core',
    eligibleModes: ['tech'],
    eligibleDifficulties: MASTER_ONLY,
    minDuration: 15,
    constraints: { minAccuracy: 100 },
    tiers: buildAdvancementTier('master_tech_architect', 36, 1),
  },
] as const;
