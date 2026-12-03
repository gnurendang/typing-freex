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
 * Special Domain Evaluator (Stage 4 UNIX Pipeline)
 * Pure headless evaluator for Expert/Master win progressions, hardcore streaks,
 * time-of-day feats, combo feats, and comeback arcs.
 */

import type { EvaluatorRuntime } from './evaluator-runtime';

export function evaluateSpecialDomain(rt: EvaluatorRuntime): void {
  const { ctx } = rt;

  // Expert & Master wins + Hardcore streaks (legitimate competitive tests only)
  if (rt.isLegitimateCompetitiveTest) {
    if (rt.isExpert) {
      const prevExpertWins = rt.getRecord('expert_wins')?.current_value ?? 0;
      rt.processMultiTier('expert_wins', prevExpertWins + 1);

      const newExpertStreak = (rt.getRecord('_state_expert_streak')?.current_value ?? 0) + 1;
      rt.setState('_state_expert_streak', newExpertStreak);
      rt.processAdvancement('expert_streak_5', newExpertStreak >= 5);
      rt.processAdvancement('expert_streak_15', newExpertStreak >= 15);
    } else if (rt.isMaster && rt.hasZeroMistakes) {
      const prevMasterWins = rt.getRecord('master_wins')?.current_value ?? 0;
      rt.processMultiTier('master_wins', prevMasterWins + 1);

      const newMasterStreak = (rt.getRecord('_state_master_streak')?.current_value ?? 0) + 1;
      rt.setState('_state_master_streak', newMasterStreak);
      rt.processAdvancement('master_streak_3', newMasterStreak >= 3);
      rt.processAdvancement('master_streak_10', newMasterStreak >= 10);
    } else if (rt.isMaster && !rt.hasZeroMistakes) {
      if ((rt.getRecord('_state_master_streak')?.current_value ?? 0) > 0) {
        rt.setState('_state_master_streak', 0);
      }
      if ((rt.getRecord('_state_hardcore_streak')?.current_value ?? 0) > 0) {
        rt.setState('_state_hardcore_streak', 0);
      }
    }

    if (rt.isExpert || (rt.isMaster && rt.hasZeroMistakes)) {
      const newHardcoreStreak = (rt.getRecord('_state_hardcore_streak')?.current_value ?? 0) + 1;
      rt.setState('_state_hardcore_streak', newHardcoreStreak);
      const bestHardcoreStreak = Math.max(
        rt.getRecord('hardcore_streak')?.current_value ?? 0,
        newHardcoreStreak,
      );
      rt.processMultiTier('hardcore_streak', bestHardcoreStreak);
    }

    // Hardcore modifier challenges (Time or Words)
    const isTimeOrWords = ctx.mode === 'time' || ctx.mode === 'words';
    const hasPunct = Boolean(ctx.punctuation);
    const hasNum = Boolean(ctx.numbers);

    rt.processAdvancement(
      'expert_full_kit',
      rt.isExpert && isTimeOrWords && hasPunct && hasNum && rt.netWpm >= 70 && ctx.accuracy >= 98,
    );
    rt.processAdvancement(
      'master_punctuation',
      rt.isMaster && isTimeOrWords && hasPunct && rt.hasZeroMistakes,
    );
    rt.processAdvancement(
      'master_full_arsenal',
      rt.isMaster && isTimeOrWords && hasPunct && hasNum && rt.hasZeroMistakes,
    );

    // Time-of-day & cadence feats (legitimate competitive tests only)
    const dateObj = new Date(ctx.completedAt);
    const hour = dateObj.getHours();
    const dayOfWeek = dateObj.getDay();

    rt.processAdvancement('night_owl', hour >= 0 && hour < 4);
    rt.processAdvancement('midnight_grind', hour >= 0 && hour < 3, 5);
    rt.processAdvancement('early_bird', hour >= 5 && hour < 7);
    rt.processAdvancement('golden_hour', hour >= 5 && hour < 6 && rt.netWpm >= 60);
    rt.processAdvancement('lunch_break', hour >= 12 && hour < 13);
    rt.processAdvancement('weekend_warrior', dayOfWeek === 0 || dayOfWeek === 6);
    rt.processAdvancement('flow_state', ctx.accuracy >= 98 && (ctx.consistency ?? 0) >= 90);
    rt.processAdvancement(
      'triple_threat',
      rt.netWpm >= 80 && ctx.accuracy >= 95 && ctx.consistency !== null && ctx.consistency >= 90,
    );

    // Competitive combo & comeback feats
    rt.processAdvancement('speed_accuracy_combo', rt.netWpm >= 100 && ctx.accuracy === 100);
    rt.processAdvancement(
      'the_perfectionist',
      rt.netWpm >= 120 && ctx.accuracy === 100 && (ctx.consistency ?? 0) >= 90,
    );

    // Comeback kid: PB after 20+ tests without PB
    const prevSincePb = rt.getRecord('_state_tests_since_pb')?.current_value ?? 0;
    if (rt.isSessionPersonalBest) {
      rt.processAdvancement('comeback_kid', prevSincePb >= 20);
      rt.setState('_state_tests_since_pb', 0);
    } else {
      rt.setState('_state_tests_since_pb', prevSincePb + 1);
    }

    // Improvement arc: Net WPM is 10+ higher than baseline after at least 10 additional tests (min 20 total)
    const prevBaseline = rt.getRecord('_state_baseline_wpm')?.current_value ?? 0;
    const baselineTestCount = rt.getRecord('_state_baseline_test_count')?.current_value ?? 0;
    const roundedWpm = Math.round(rt.netWpm);
    if (rt.newTestsCompleted >= 10 && prevBaseline === 0 && roundedWpm > 0) {
      rt.setState('_state_baseline_wpm', roundedWpm);
      rt.setState('_state_baseline_test_count', rt.newTestsCompleted);
    } else if (
      rt.newTestsCompleted >= Math.max(20, baselineTestCount + 10) &&
      prevBaseline > 0
    ) {
      rt.processAdvancement('improvement_arc', roundedWpm >= prevBaseline + 10);
    }
  }
}
