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
 * Stage 1 — Canonical Gamification Type Contracts
 * Pure TypeScript definitions with zero DOM, Svelte, or runtime side effects.
 */

import type {
  AchievementUpdateDto,
  AdvancementUpdateDto,
  TrackingStateUpdateDto,
} from '../ipc/contracts';

export type AchievementCategory = 'achievement' | 'advancement';
export type AchievementTier = number;
export type DifficultyScope = 'normal' | 'expert' | 'master';
export type DifficultyScopeKind =
  | 'all'
  | 'normal_only'
  | 'expert_only'
  | 'master_only'
  | 'hardcore';

export type TrophyShape =
  | 'cup'
  | 'star'
  | 'medal'
  | 'shield'
  | 'crown'
  | 'bolt'
  | 'flame'
  | 'gem'
  | 'scroll'
  | 'wreath'
  | 'hourglass'
  | 'reticle'
  | 'keycap'
  | 'metronome'
  | 'globe'
  | 'terminal'
  | 'wing'
  | 'obelisk';

export type AdvancementShape =
  | 'hex_badge'
  | 'pentagon'
  | 'compass'
  | 'sigil'
  | 'chevron'
  | 'crest'
  | 'prism'
  | 'gear'
  | 'atom'
  | 'rune'
  | 'chronometer'
  | 'crosshair'
  | 'aegis'
  | 'keyswitch'
  | 'codex'
  | 'waveform'
  | 'stellar_core'
  | 'phoenix_crest';

export type AchievementGroup =
  | 'speed'
  | 'accuracy'
  | 'endurance'
  | 'consistency'
  | 'exploration'
  | 'milestones'
  | 'special';

export interface MissionConstraintFlags {
  readonly requirePunctuation?: boolean;
  readonly requireNumbers?: boolean;
  readonly requireZeroBackspace?: boolean;
  readonly requirePerfectAccuracy?: boolean;
  readonly minAccuracy?: number;
  readonly minConsistency?: number;
  readonly minWpm?: number;
  readonly modeVariantLabel?: string;
}

export interface TierDefinition {
  tier: AchievementTier;
  target: number;
  labelKey: string;
  descKey: string;
}

export interface AchievementDefinition {
  id: string;
  category: AchievementCategory;
  group: AchievementGroup;
  icon: string;
  trophyShape: TrophyShape;
  advancementShape?: AdvancementShape;
  tiers: TierDefinition[];
  eligibleModes?: readonly string[];
  eligibleDifficulties?: readonly DifficultyScope[];
  minDuration?: number;
  minWordCount?: number;
  isSpeedMetric?: boolean;
  constraints?: MissionConstraintFlags;
}

export interface EvaluationContext {
  wpm: number;
  accuracy: number;
  consistency: number | null;
  durationSeconds: number;
  mode: string;
  modeVariant: string;
  language: string;
  isPersonalBest: boolean;
  completedAt: string; // ISO string
  correctChars?: number;
  incorrectChars?: number;
  extraChars?: number;
  totalKeystrokes?: number;
  characterProducingKeystrokes?: number;
  wordCount?: number;
  punctuation?: boolean;
  numbers?: boolean;
  pausesCount?: number;
  failedByDifficulty?: boolean;
  isCompleted?: boolean;
  difficulty?: DifficultyScope;
}

export interface UnlockedAchievement {
  achievementId: string;
  tier: AchievementTier;
  category: AchievementCategory;
  labelKey: string;
  descKey: string;
  icon: string;
  trophyShape: TrophyShape;
  advancementShape?: AdvancementShape;
}

export interface EvaluationResult {
  achievementUpdates: AchievementUpdateDto[];
  advancementUpdates: AdvancementUpdateDto[];
  stateUpdates: TrackingStateUpdateDto[];
  newUnlocks: UnlockedAchievement[];
  /** Legacy flattened updates array for test suite and backward compatibility */
  updates: Array<{
    achievement_id: string;
    current_value: number;
    unlocked: boolean;
    unlocked_at: string | null;
    tier: number;
  }>;
}
