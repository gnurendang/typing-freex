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
 * Achievement & Advancement Registry Facade (Stage 2 UNIX Pipeline)
 * Composes isolated domain registries into a single canonical lookup map.
 * Pure TypeScript, zero Svelte, zero DOM, zero store dependencies.
 */

import type { AchievementDefinition } from './achievement-types';
import { SPEED_DEFINITIONS } from './registry/speed.registry';
import { ACCURACY_DEFINITIONS } from './registry/accuracy.registry';
import { ENDURANCE_DEFINITIONS } from './registry/endurance.registry';
import { CONSISTENCY_DEFINITIONS } from './registry/consistency.registry';
import { EXPLORATION_DEFINITIONS } from './registry/exploration.registry';
import { MILESTONES_DEFINITIONS } from './registry/milestones.registry';
import { SPECIAL_DEFINITIONS } from './registry/special.registry';

export type {
  AchievementCategory,
  AchievementDefinition,
  AchievementGroup,
  AchievementTier,
  AdvancementShape,
  DifficultyScope,
  DifficultyScopeKind,
  EvaluationContext,
  EvaluationResult,
  MissionConstraintFlags,
  TierDefinition,
  TrophyShape,
  UnlockedAchievement,
} from './achievement-types';

export const ACHIEVEMENT_DEFINITIONS: readonly AchievementDefinition[] = [
  ...SPEED_DEFINITIONS,
  ...ACCURACY_DEFINITIONS,
  ...ENDURANCE_DEFINITIONS,
  ...CONSISTENCY_DEFINITIONS,
  ...EXPLORATION_DEFINITIONS,
  ...MILESTONES_DEFINITIONS,
  ...SPECIAL_DEFINITIONS,
];

export const ACHIEVEMENT_MAP: ReadonlyMap<string, AchievementDefinition> = new Map<
  string,
  AchievementDefinition
>(ACHIEVEMENT_DEFINITIONS.map((def) => [def.id, def]));

export function getAchievementDefinition(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENT_MAP.get(id);
}
