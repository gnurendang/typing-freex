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
 * Achievement Evaluation Engine Orchestrator (Stage 4 UNIX Pipeline)
 * Pure TypeScript pipeline composing isolated domain evaluators in strict order.
 * Zero side effects, zero async, zero Svelte/DOM/store dependencies.
 */

import type {
  EvaluationContext,
  EvaluationResult,
  UnlockedAchievement,
} from './achievement-types';
import type {
  AchievementDto,
  AchievementProgressDto,
  AdvancementDto,
  TrackingStateEntry,
} from '../ipc/contracts';
import {
  createEvaluatorRuntime,
  evaluateHardcoreFailureReset,
} from './evaluators/evaluator-runtime';
import { evaluateSpeedDomain } from './evaluators/speed.evaluator';
import { evaluateAccuracyDomain } from './evaluators/accuracy.evaluator';
import { evaluateEnduranceDomain } from './evaluators/endurance.evaluator';
import { evaluateConsistencyDomain } from './evaluators/consistency.evaluator';
import { evaluateExplorationDomain } from './evaluators/exploration.evaluator';
import { evaluateMilestonesDomain } from './evaluators/milestones.evaluator';
import { evaluateSpecialDomain } from './evaluators/special.evaluator';
import { evaluateAscensionDomain } from './evaluators/ascension.evaluator';

export type { EvaluationContext, EvaluationResult, UnlockedAchievement };

export function evaluateAchievements(
  ctx: EvaluationContext,
  currentAchievements: Map<string, AchievementDto | AchievementProgressDto>,
  currentAdvancements?: Map<string, AdvancementDto>,
  currentState?: Map<string, TrackingStateEntry>,
): EvaluationResult {
  // Incomplete or failed-by-difficulty tests must NEVER award achievements or increment progress.
  // However, if a failed Expert/Master session occurs while an active hardcore streak (> 0)
  // exists, we cleanly reset that streak in tracking_state without awarding anything.
  if (ctx.failedByDifficulty || ctx.isCompleted === false) {
    if (ctx.failedByDifficulty) {
      const failureRuntime = createEvaluatorRuntime(
        ctx,
        currentAchievements,
        currentAdvancements,
        currentState,
      );
      evaluateHardcoreFailureReset(failureRuntime);
      return failureRuntime.buildResult();
    }
    return {
      achievementUpdates: [],
      advancementUpdates: [],
      stateUpdates: [],
      newUnlocks: [],
      updates: [],
    };
  }

  const runtime = createEvaluatorRuntime(
    ctx,
    currentAchievements,
    currentAdvancements,
    currentState,
  );

  // Unidirectional domain evaluation pipeline
  evaluateSpeedDomain(runtime);
  evaluateAccuracyDomain(runtime);
  evaluateEnduranceDomain(runtime);
  evaluateConsistencyDomain(runtime);
  evaluateExplorationDomain(runtime);
  evaluateMilestonesDomain(runtime);
  evaluateSpecialDomain(runtime);
  evaluateAscensionDomain(runtime);

  return runtime.buildResult();
}
