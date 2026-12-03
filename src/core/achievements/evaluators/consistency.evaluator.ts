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
 * Consistency Domain Evaluator (Stage 4 UNIX Pipeline)
 * Pure headless evaluator for consistency, rhythm, and steady-accuracy streaks.
 */

import type { EvaluatorRuntime } from './evaluator-runtime';

export function evaluateConsistencyDomain(rt: EvaluatorRuntime): void {
  if (!rt.isLegitimateCompetitiveTest) return;

  const { ctx } = rt;

  if (ctx.consistency !== null && ctx.consistency !== undefined) {
    // Progressive Achievements
    if (ctx.consistency >= 85) {
      const prevConsVol = rt.getRecord('consistency_volume')?.current_value ?? 0;
      rt.processMultiTier('consistency_volume', prevConsVol + 1);
    }

    if (ctx.consistency >= 92) {
      const prevMetroVol = rt.getRecord('metronome_volume')?.current_value ?? 0;
      rt.processMultiTier('metronome_volume', prevMetroVol + 1);
    }

    if (rt.isExpert && ctx.consistency >= 88) {
      const prevExpertCons = rt.getRecord('expert_consistency')?.current_value ?? 0;
      rt.processMultiTier('expert_consistency', prevExpertCons + 1);
    }

    if (rt.isMaster && ctx.consistency >= 90 && rt.hasZeroMistakes) {
      const prevMasterCons = rt.getRecord('master_consistency')?.current_value ?? 0;
      rt.processMultiTier('master_consistency', prevMasterCons + 1);
    }

    // Consistency Advancements
    rt.processAdvancement('steady_hands', ctx.consistency >= 90);
    rt.processAdvancement('metronome', ctx.consistency >= 95 && ctx.accuracy >= 98);
    rt.processAdvancement('rhythm_keeper', ctx.consistency >= 92 && rt.netWpm >= 80);
    rt.processAdvancement('machine_precision', ctx.consistency >= 95 && rt.netWpm >= 90);
    rt.processAdvancement('expert_rhythm', rt.isExpert && ctx.consistency >= 92);
    rt.processAdvancement(
      'master_metronome',
      rt.isMaster && ctx.durationSeconds >= 30 && ctx.consistency >= 94 && rt.hasZeroMistakes,
    );

    // Consistency streak (5x >= 85%)
    const prevConsistencyStreak = rt.getRecord('_state_consistency_streak')?.current_value ?? 0;
    const currentConsistencyStreak = ctx.consistency >= 85 ? prevConsistencyStreak + 1 : 0;
    rt.setState('_state_consistency_streak', currentConsistencyStreak);
    rt.processAdvancement('steady_climb', currentConsistencyStreak >= 5);

    // Clockwork mind (5x with Net WPM variance <= 5)
    const roundedWpm = Math.round(rt.netWpm);
    const prevClockworkStreak = rt.getRecord('_state_clockwork_streak')?.current_value ?? 0;
    const lastClockworkWpm = rt.getRecord('_state_last_clockwork_wpm')?.current_value ?? 0;
    const currentClockworkStreak =
      lastClockworkWpm > 0 && Math.abs(roundedWpm - lastClockworkWpm) <= 5
        ? prevClockworkStreak + 1
        : 1;
    rt.setState('_state_clockwork_streak', currentClockworkStreak);
    rt.setState('_state_last_clockwork_wpm', roundedWpm);
    rt.processAdvancement('clockwork', currentClockworkStreak >= 5);
  }

  // No Hesitation: >= 60s competitive session at >= 85 Net WPM with 0 pauses
  const zeroPauses = (ctx.pausesCount ?? 0) === 0;
  rt.processAdvancement(
    'no_hesitation',
    ctx.durationSeconds >= 60 && rt.netWpm >= 85 && zeroPauses && (ctx.consistency === null || ctx.consistency >= 85),
  );

  // Consistent accuracy streak (>= 95%)
  const prevHighAccStreak = rt.getRecord('_state_high_acc_streak')?.current_value ?? 0;
  const currentHighAccStreak = ctx.accuracy >= 95 ? prevHighAccStreak + 1 : 0;
  rt.setState('_state_high_acc_streak', currentHighAccStreak);

  const maxHighAccStreak = Math.max(
    rt.getRecord('consistent_accuracy')?.current_value ?? 0,
    currentHighAccStreak,
  );
  rt.processMultiTier('consistent_accuracy', maxHighAccStreak);
}
