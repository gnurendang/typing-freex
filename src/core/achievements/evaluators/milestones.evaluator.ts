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
 * Milestones Domain Evaluator (Stage 4 UNIX Pipeline)
 * Pure headless evaluator for first-time milestones, personal bests, daily streaks,
 * active days, and cross-difficulty mastery clears.
 */

import { hasRealTypingActivity } from '../policies/net-speed-policy';
import {
  DIFFICULTY_BITS,
  MODE_BITS,
  daysDiff,
  type EvaluatorRuntime,
} from './evaluator-runtime';

const ALL_STD_MODES_MASK =
  (MODE_BITS.time ?? 1) |
  (MODE_BITS.words ?? 2) |
  (MODE_BITS.quote ?? 4) |
  (MODE_BITS.tech ?? 8);

const ALL_DIFFS_MASK =
  DIFFICULTY_BITS.normal | DIFFICULTY_BITS.expert | DIFFICULTY_BITS.master;

export function evaluateMilestonesDomain(rt: EvaluatorRuntime): void {
  const { ctx, todayYmd } = rt;

  if ((rt.isStandardCompetitive || rt.isCustomMode) && hasRealTypingActivity(rt.netWpm, ctx.accuracy)) {
    rt.processAdvancement('first_test', true);
  }

  // Normal Sessions progressive counter
  if (rt.isNormal && rt.isLegitimateCompetitiveTest) {
    const prevNormal = rt.getRecord('normal_sessions')?.current_value ?? 0;
    rt.processMultiTier('normal_sessions', prevNormal + 1);
  }

  // Personal Best tracking (standard legitimate competitive modes, pure Net WPM only)
  let isSessionPersonalBest = false;
  if (rt.isLegitimateCompetitiveTest) {
    const pbKey = `_state_pb_${ctx.mode}_${ctx.modeVariant}`;
    const prevBestWpm = rt.getRecord(pbKey)?.current_value ?? 0;
    const roundedWpm = Math.round(rt.netWpm);
    isSessionPersonalBest = ctx.isPersonalBest || (roundedWpm > prevBestWpm && roundedWpm > 0);

    if (isSessionPersonalBest && roundedWpm > prevBestWpm) {
      rt.setState(pbKey, roundedWpm);
    }

    rt.processAdvancement('first_pb', isSessionPersonalBest);

    if (isSessionPersonalBest) {
      const prevPbs = rt.getRecord('pb_breaker')?.current_value ?? 0;
      rt.processMultiTier('pb_breaker', prevPbs + 1);

      const pbModeKey = `_state_pb_mode_${ctx.mode}`;
      if (!rt.getRecord(pbModeKey)?.unlocked) {
        rt.setState(pbModeKey, 1, true);
      }
    }

    const pbModesCount =
      (rt.getRecord('_state_pb_mode_time')?.unlocked || (isSessionPersonalBest && ctx.mode === 'time') ? 1 : 0) +
      (rt.getRecord('_state_pb_mode_words')?.unlocked || (isSessionPersonalBest && ctx.mode === 'words') ? 1 : 0) +
      (rt.getRecord('_state_pb_mode_quote')?.unlocked || (isSessionPersonalBest && ctx.mode === 'quote') ? 1 : 0) +
      (rt.getRecord('_state_pb_mode_tech')?.unlocked || (isSessionPersonalBest && ctx.mode === 'tech') ? 1 : 0);
    rt.processAdvancement('pb_hunter', pbModesCount >= 3);
  }
  rt.isSessionPersonalBest = isSessionPersonalBest;

  // Daily streak & active days (legitimate competitive tests only)
  const lastStreakYmd = rt.getRecord('_state_streak_last_date')?.current_value ?? 0;
  const prevDailyStreak = rt.getRecord('_state_current_streak')?.current_value ?? 0;
  let newDailyStreak = prevDailyStreak;

  if (rt.isLegitimateCompetitiveTest) {
    if (lastStreakYmd === 0) {
      newDailyStreak = 1;
    } else {
      const diff = daysDiff(lastStreakYmd, todayYmd);
      if (diff === 1) {
        newDailyStreak = prevDailyStreak + 1;
      } else if (diff > 1) {
        newDailyStreak = 1;
      }
    }

    if (lastStreakYmd !== todayYmd || newDailyStreak !== prevDailyStreak) {
      rt.setState('_state_streak_last_date', todayYmd);
      rt.setState('_state_current_streak', newDailyStreak);
    }

    const bestDailyStreak = Math.max(
      rt.getRecord('daily_streak_best')?.current_value ?? 0,
      newDailyStreak,
    );
    rt.processMultiTier('daily_streak_best', bestDailyStreak);

    // Total active days (cumulative non-consecutive days)
    const lastActiveDayYmd = rt.getRecord('_state_active_day_last_date')?.current_value ?? 0;
    let currentTotalActiveDays = rt.getRecord('total_active_days')?.current_value ?? 0;
    if (lastActiveDayYmd !== todayYmd) {
      currentTotalActiveDays += 1;
      rt.setState('_state_active_day_last_date', todayYmd);
      rt.processMultiTier('total_active_days', currentTotalActiveDays);
    }

    // Difficulty Spectrum & Cross-Mode Mastery Clears
    rt.processAdvancement('expert_initiate', rt.isExpert);
    rt.processAdvancement('master_initiate', rt.isMaster && rt.hasZeroMistakes);

    const prevDiffMask = rt.getRecord('_state_diff_mask')?.current_value ?? 0;
    const newDiffMask = prevDiffMask | DIFFICULTY_BITS[rt.difficulty];
    if (newDiffMask !== prevDiffMask) {
      rt.setState('_state_diff_mask', newDiffMask);
    }
    rt.processAdvancement('triad_spectrum', (newDiffMask & ALL_DIFFS_MASK) === ALL_DIFFS_MASK);

    const modeBit = MODE_BITS[ctx.mode] ?? 0;
    if (rt.isExpert && modeBit > 0) {
      const prevExpertModes = rt.getRecord('_state_expert_modes_mask')?.current_value ?? 0;
      const newExpertModes = prevExpertModes | modeBit;
      if (newExpertModes !== prevExpertModes) {
        rt.setState('_state_expert_modes_mask', newExpertModes);
      }
      rt.processAdvancement(
        'expert_omni_clear',
        (newExpertModes & ALL_STD_MODES_MASK) === ALL_STD_MODES_MASK,
      );
    }

    if (rt.isMaster && rt.hasZeroMistakes && modeBit > 0) {
      const prevMasterModes = rt.getRecord('_state_master_modes_mask')?.current_value ?? 0;
      const newMasterModes = prevMasterModes | modeBit;
      if (newMasterModes !== prevMasterModes) {
        rt.setState('_state_master_modes_mask', newMasterModes);
      }
      rt.processAdvancement(
        'master_omni_sovereign',
        (newMasterModes & ALL_STD_MODES_MASK) === ALL_STD_MODES_MASK,
      );
    }
  }

  // Comeback streak: return after 3+ days hiatus and hit PB
  const streakDaysDiff = lastStreakYmd > 0 ? daysDiff(lastStreakYmd, todayYmd) : 0;
  if (rt.isLegitimateCompetitiveTest && isSessionPersonalBest && streakDaysDiff >= 3) {
    rt.processAdvancement('comeback_streak', true);
  }

  rt.processAdvancement('weekly_warrior', newDailyStreak >= 7);
  rt.processAdvancement('diamond_hands', newDailyStreak >= 14);
  rt.processAdvancement('monthly_master', newDailyStreak >= 30);
  rt.processAdvancement('centurion', rt.newTestsCompleted >= 100);
  rt.processAdvancement('veteran', rt.newTestsCompleted >= 500);
  rt.processAdvancement('grandmaster', rt.newTestsCompleted >= 1000);
}
