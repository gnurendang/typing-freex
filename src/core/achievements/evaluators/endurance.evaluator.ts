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
 * Endurance Domain Evaluator (Stage 4 UNIX Pipeline)
 * Pure headless evaluator for volume, duration, daily sessions, and Zen endurance.
 */

import type { EvaluatorRuntime } from './evaluator-runtime';

export function evaluateEnduranceDomain(rt: EvaluatorRuntime): void {
  const { ctx, todayYmd } = rt;

  // Tests completed (standard competitive modes with legitimate duration)
  const prevTests = rt.getRecord('tests_completed')?.current_value ?? 0;
  let newTests = prevTests;
  if (rt.isLegitimateCompetitiveTest) {
    newTests = prevTests + 1;
    rt.processMultiTier('tests_completed', newTests);
  }
  rt.newTestsCompleted = newTests;

  // Competitive volume metrics
  if (rt.isLegitimateCompetitiveTest) {
    const estimatedWords = Math.max(1, Math.round((rt.netWpm * ctx.durationSeconds) / 60));
    const prevWords = rt.getRecord('words_typed')?.current_value ?? 0;
    rt.processMultiTier('words_typed', prevWords + estimatedWords);

    const estimatedChars = ctx.characterProducingKeystrokes ?? ctx.correctChars ?? estimatedWords * 5;
    const prevChars = rt.getRecord('chars_typed')?.current_value ?? 0;
    rt.processMultiTier('chars_typed', prevChars + estimatedChars);

    const prevTime = rt.getRecord('time_spent')?.current_value ?? 0;
    rt.processMultiTier('time_spent', prevTime + Math.round(ctx.durationSeconds));

    // Marathon sessions (>= 60s competitive)
    if (ctx.durationSeconds >= 60) {
      const prevMarathons = rt.getRecord('marathon_sessions')?.current_value ?? 0;
      rt.processMultiTier('marathon_sessions', prevMarathons + 1);
    }

    // Expert Endurance (>= 60s in Expert)
    if (rt.isExpert && ctx.durationSeconds >= 60) {
      const prevExpertEnd = rt.getRecord('expert_endurance')?.current_value ?? 0;
      rt.processMultiTier('expert_endurance', prevExpertEnd + 1);
    }

    // Master Endurance (>= 30s in Master)
    if (rt.isMaster && ctx.durationSeconds >= 30 && rt.hasZeroMistakes) {
      const prevMasterEnd = rt.getRecord('master_endurance')?.current_value ?? 0;
      rt.processMultiTier('master_endurance', prevMasterEnd + 1);
    }

    // Cumulative words today
    const prevTodayWordsDate = rt.getRecord('_state_today_words_date')?.current_value ?? 0;
    const prevTodayWords = rt.getRecord('_state_today_words_count')?.current_value ?? 0;
    const currentTodayWords =
      prevTodayWordsDate === todayYmd ? prevTodayWords + estimatedWords : estimatedWords;
    rt.setState('_state_today_words_date', todayYmd);
    rt.setState('_state_today_words_count', currentTodayWords);
    rt.processAdvancement('thousand_words', currentTodayWords >= 1000);

    // Sessions per day
    const lastSessionYmd = rt.getRecord('_state_today_sessions_date')?.current_value ?? 0;
    const prevTodaySessions = rt.getRecord('_state_today_sessions_count')?.current_value ?? 0;
    const currentTodaySessions =
      lastSessionYmd === todayYmd ? prevTodaySessions + 1 : 1;
    rt.setState('_state_today_sessions_date', todayYmd);
    rt.setState('_state_today_sessions_count', currentTodaySessions);

    rt.processMultiTier('sessions_per_day', currentTodaySessions);
    rt.processAdvancement('night_shift', currentTodaySessions >= 10);
    rt.processAdvancement('relentless', currentTodaySessions >= 25);
    rt.processAdvancement('iron_will', ctx.durationSeconds >= 120);

    // Hardcore Centurion (100 completed Expert/Master sessions)
    if (rt.isExpert || rt.isMaster) {
      rt.processAdvancement('hardcore_centurion', true, 100);
    }

    // Keyboard warrior: 10,000 keystrokes today across legitimate competitive tests
    const prevTodayKeysDate = rt.getRecord('_state_today_keys_date')?.current_value ?? 0;
    const prevTodayKeys = rt.getRecord('_state_today_keys_count')?.current_value ?? 0;
    const sessionKeys = ctx.totalKeystrokes ?? ctx.characterProducingKeystrokes ?? ctx.durationSeconds * 5;
    const currentTodayKeys =
      prevTodayKeysDate === todayYmd ? prevTodayKeys + sessionKeys : sessionKeys;
    rt.setState('_state_today_keys_date', todayYmd);
    rt.setState('_state_today_keys_count', currentTodayKeys);
    rt.processAdvancement('keyboard_warrior', currentTodayKeys >= 10000);
  }

  // Mode & Difficulty Endurance Advancements
  const wordsVariantInt = parseInt(ctx.modeVariant, 10);
  const effectiveWordsVariant = !Number.isNaN(wordsVariantInt)
    ? wordsVariantInt
    : (ctx.wordCount ?? 0);
  const isWords100Plus = ctx.mode === 'words' && effectiveWordsVariant >= 100;
  rt.processAdvancement('marathon_runner', isWords100Plus);
  rt.processAdvancement('iron_fingers', rt.isLegitimateCompetitiveTest && ctx.durationSeconds >= 300);
  rt.processAdvancement('session_marathon', rt.isLegitimateCompetitiveTest && ctx.durationSeconds >= 600);

  rt.processAdvancement('expert_words_100', rt.isExpert && isWords100Plus);
  rt.processAdvancement('expert_marathon_120', rt.isExpert && rt.isLegitimateCompetitiveTest && ctx.durationSeconds >= 120);
  rt.processAdvancement('master_iron_60', rt.isMaster && ctx.mode === 'time' && ctx.durationSeconds >= 60 && rt.hasZeroMistakes);
  rt.processAdvancement('master_marathon_120', rt.isMaster && ctx.mode === 'time' && ctx.durationSeconds >= 120 && rt.hasZeroMistakes);

  // Zen Endurance
  if (rt.isZenMode && ctx.durationSeconds >= 5) {
    const prevZenTime = rt.getRecord('zen_time_spent')?.current_value ?? 0;
    rt.processMultiTier('zen_time_spent', prevZenTime + Math.round(ctx.durationSeconds));
  }
  rt.processAdvancement('zen_master', rt.isZenMode && ctx.durationSeconds >= 180);
  rt.processAdvancement('zen_flow', rt.isZenMode && ctx.durationSeconds >= 60 && rt.netWpm >= 30);
  rt.processAdvancement('zen_warrior', rt.isZenMode && ctx.durationSeconds >= 180, 5);
  rt.processAdvancement('zen_enlightenment', rt.isZenMode && ctx.durationSeconds >= 600);
}
