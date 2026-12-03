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
 * Ascension Domain Evaluator (Stage 4 UNIX Pipeline)
 * Evaluates Heroic → Grandmaster rank ascensions based on the highest tier reached
 * across all achievements and advancements.
 */

import { computeHighestAchievementTier } from './advancement-progress-resolver';
import type { EvaluatorRuntime } from './evaluator-runtime';

export function evaluateAscensionDomain(rt: EvaluatorRuntime): void {
  const highestAchievementTier = computeHighestAchievementTier(
    rt.achMap,
    rt.achievementUpdates,
  );

  rt.processAdvancement('heroic_ascension', highestAchievementTier >= 21);
  rt.processAdvancement('elite_heroic_ascension', highestAchievementTier >= 26);
  rt.processAdvancement('master_ascension', highestAchievementTier >= 31);
  rt.processAdvancement('elite_master_ascension', highestAchievementTier >= 36);
  rt.processAdvancement('grandmaster_ascension', highestAchievementTier >= 41);
}
