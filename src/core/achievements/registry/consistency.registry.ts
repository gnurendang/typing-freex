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

import type { AchievementDefinition } from '../achievement-types';
import { buildAdvancementTier, buildProgressiveTiers } from './tier-builder';

const COMPETITIVE_MODES = ['time', 'words', 'quote', 'tech'];

export const CONSISTENCY_DEFINITIONS: readonly AchievementDefinition[] = [
  // ==========================================
  // Progressive Multi-Tier Achievements (5)
  // ==========================================
  {
    id: 'consistent_accuracy',
    category: 'achievement',
    group: 'consistency',
    icon: 'ShieldCheck',
    trophyShape: 'shield',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    constraints: { minAccuracy: 95 },
    tiers: buildProgressiveTiers('consistent_accuracy', [
      3, 4, 5, 6, 7, 8, 10, 12, 15, 20,
      25, 30, 35, 40, 45, 50, 55, 60, 65, 70,
      75, 80, 85, 90, 95, 100, 110, 120, 130, 140,
      150, 160, 170, 180, 190, 200, 220, 240, 260, 280,
      300, 350, 400, 450, 500,
    ]),
  },
  {
    id: 'consistency_volume',
    category: 'achievement',
    group: 'consistency',
    icon: 'WaveSine',
    trophyShape: 'metronome',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    constraints: { minConsistency: 85 },
    tiers: buildProgressiveTiers('consistency_volume', [
      1, 3, 5, 10, 20, 35, 50, 75, 100, 150,
      200, 300, 450, 600, 800, 1000, 1300, 1600, 2000, 2500,
      3000, 3600, 4300, 5000, 6000, 7000, 8500, 10000, 12000, 15000,
      18000, 21000, 25000, 30000, 35000, 40000, 45000, 50000, 55000, 60000,
      70000, 80000, 90000, 100000, 120000,
    ]),
  },
  {
    id: 'metronome_volume',
    category: 'achievement',
    group: 'consistency',
    icon: 'Timer',
    trophyShape: 'metronome',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    constraints: { minConsistency: 92 },
    tiers: buildProgressiveTiers('metronome_volume', [
      1, 2, 4, 8, 15, 25, 40, 60, 85, 120,
      165, 220, 290, 380, 500, 650, 820, 1050, 1300, 1600,
      1950, 2400, 2900, 3500, 4200, 5000, 6000, 7200, 8600, 10200,
      12000, 14200, 16800, 19800, 23500, 28000, 33000, 39000, 46000, 54000,
      63000, 74000, 86000, 100000, 120000,
    ]),
  },
  {
    id: 'expert_consistency',
    category: 'achievement',
    group: 'consistency',
    icon: 'WaveSine',
    trophyShape: 'metronome',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['expert'],
    constraints: { minConsistency: 88 },
    tiers: buildProgressiveTiers('expert_consistency', [
      1, 2, 3, 5, 8, 12, 18, 25, 35, 50,
      70, 95, 130, 175, 230, 300, 390, 500, 640, 820,
      1050, 1350, 1700, 2150, 2700, 3400, 4200, 5200, 6400, 7800,
      9500, 11500, 13800, 16500, 19800, 23500, 28000, 33000, 39000, 46000,
      54000, 63000, 74000, 86000, 100000,
    ]),
  },
  {
    id: 'master_consistency',
    category: 'achievement',
    group: 'consistency',
    icon: 'Timer',
    trophyShape: 'metronome',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['master'],
    constraints: { minConsistency: 90, requirePerfectAccuracy: true },
    tiers: buildProgressiveTiers('master_consistency', [
      1, 2, 3, 5, 7, 10, 15, 22, 32, 45,
      65, 90, 125, 170, 230, 310, 410, 540, 700, 900,
      1150, 1450, 1850, 2350, 2950, 3700, 4600, 5700, 7000, 8500,
      10300, 12400, 14800, 17600, 21000, 25000, 29500, 35000, 41500, 49000,
      58000, 68000, 80000, 94000, 110000,
    ]),
  },

  // ==========================================
  // One-Shot & Multi-Count Advancements (10)
  // ==========================================
  {
    id: 'steady_hands',
    category: 'advancement',
    group: 'consistency',
    icon: 'Scales',
    trophyShape: 'metronome',
    advancementShape: 'waveform',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    constraints: { minConsistency: 90 },
    tiers: buildAdvancementTier('steady_hands', 5),
  },
  {
    id: 'rhythm_keeper',
    category: 'advancement',
    group: 'consistency',
    icon: 'WaveSine',
    trophyShape: 'metronome',
    advancementShape: 'waveform',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    constraints: { minConsistency: 92, minWpm: 80 },
    tiers: buildAdvancementTier('rhythm_keeper', 8),
  },
  {
    id: 'steady_climb',
    category: 'advancement',
    group: 'consistency',
    icon: 'WaveSine',
    trophyShape: 'wreath',
    advancementShape: 'waveform',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    constraints: { minConsistency: 85 },
    tiers: buildAdvancementTier('steady_climb', 10),
  },
  {
    id: 'metronome',
    category: 'advancement',
    group: 'consistency',
    icon: 'Timer',
    trophyShape: 'metronome',
    advancementShape: 'gear',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    constraints: { minConsistency: 95, minAccuracy: 98 },
    tiers: buildAdvancementTier('metronome', 11),
  },
  {
    id: 'clockwork',
    category: 'advancement',
    group: 'consistency',
    icon: 'Scales',
    trophyShape: 'star',
    advancementShape: 'gear',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    tiers: buildAdvancementTier('clockwork', 12),
  },
  {
    id: 'machine_precision',
    category: 'advancement',
    group: 'consistency',
    icon: 'Timer',
    trophyShape: 'crown',
    advancementShape: 'atom',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    constraints: { minConsistency: 95, minWpm: 90 },
    tiers: buildAdvancementTier('machine_precision', 15),
  },
  {
    id: 'no_hesitation',
    category: 'advancement',
    group: 'consistency',
    icon: 'Timer',
    trophyShape: 'metronome',
    advancementShape: 'chronometer',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['normal', 'expert', 'master'],
    minDuration: 60,
    constraints: { minWpm: 85 },
    tiers: buildAdvancementTier('no_hesitation', 13),
  },
  {
    id: 'expert_rhythm',
    category: 'advancement',
    group: 'consistency',
    icon: 'WaveSine',
    trophyShape: 'metronome',
    advancementShape: 'waveform',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['expert'],
    constraints: { minConsistency: 92 },
    tiers: buildAdvancementTier('expert_rhythm', 9),
  },
  {
    id: 'expert_streak_5',
    category: 'advancement',
    group: 'consistency',
    icon: 'Flame',
    trophyShape: 'obelisk',
    advancementShape: 'phoenix_crest',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['expert'],
    tiers: buildAdvancementTier('expert_streak_5', 11),
  },
  {
    id: 'master_metronome',
    category: 'advancement',
    group: 'consistency',
    icon: 'Timer',
    trophyShape: 'metronome',
    advancementShape: 'waveform',
    eligibleModes: COMPETITIVE_MODES,
    eligibleDifficulties: ['master'],
    minDuration: 30,
    constraints: { minConsistency: 94, requirePerfectAccuracy: true },
    tiers: buildAdvancementTier('master_metronome', 16),
  },
];
