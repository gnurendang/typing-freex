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
 * Accuracy Domain Evaluator (Stage 4 UNIX Pipeline)
 * Pure headless evaluator for accuracy achievements and advancements.
 */

import { MODE_BITS, type EvaluatorRuntime } from './evaluator-runtime';

export function evaluateAccuracyDomain(rt: EvaluatorRuntime): void {
  if (!rt.isLegitimateCompetitiveTest) return;

  const { ctx } = rt;
  const wordsVariantInt = parseInt(ctx.modeVariant, 10);
  const effectiveWordsVariant = !Number.isNaN(wordsVariantInt)
    ? wordsVariantInt
    : (ctx.wordCount ?? 0);
  const isWords50Plus = ctx.mode === 'words' && effectiveWordsVariant >= 50;
  const isWords100Plus = ctx.mode === 'words' && effectiveWordsVariant >= 100;

  // Progressive Achievements
  if (ctx.accuracy >= 95) {
    const prevAccVol = rt.getRecord('accuracy_volume')?.current_value ?? 0;
    rt.processMultiTier('accuracy_volume', prevAccVol + 1);
  }

  if (ctx.accuracy === 100) {
    const prevFlawless = rt.getRecord('flawless_sessions')?.current_value ?? 0;
    rt.processMultiTier('flawless_sessions', prevFlawless + 1);
  }

  if (rt.isZeroBackspace) {
    const prevZeroBs = rt.getRecord('zero_backspace_volume')?.current_value ?? 0;
    rt.processMultiTier('zero_backspace_volume', prevZeroBs + 1);
  }

  if (rt.isExpert && ctx.accuracy >= 98) {
    const prevExpertPrec = rt.getRecord('expert_precision')?.current_value ?? 0;
    rt.processMultiTier('expert_precision', prevExpertPrec + 1);
  }

  if (rt.isMaster && rt.hasZeroMistakes) {
    const prevMasterWords = rt.getRecord('master_flawless_words')?.current_value ?? 0;
    rt.processMultiTier('master_flawless_words', prevMasterWords + rt.effectiveWordCount);
  }

  // Standard Accuracy Advancements
  rt.processAdvancement('perfect_test', ctx.accuracy === 100);
  rt.processAdvancement('zero_backspace', rt.isZeroBackspace);
  rt.processAdvancement('laser_focus', ctx.accuracy >= 99 && rt.netWpm >= 80);
  rt.processAdvancement('clean_sweep', ctx.accuracy === 100 && ctx.durationSeconds >= 60);
  rt.processAdvancement('normal_flawless_60', rt.isNormal && ctx.mode === 'time' && ctx.durationSeconds >= 60 && ctx.accuracy === 100);
  rt.processAdvancement('untouchable', ctx.accuracy === 100 && ctx.durationSeconds >= 30 && rt.netWpm >= 80);
  rt.processAdvancement('surgical_strike', ctx.mode === 'tech' && ctx.accuracy >= 99 && ctx.durationSeconds >= 5);
  rt.processAdvancement('quote_precision', ctx.mode === 'quote' && ctx.accuracy === 100 && ctx.durationSeconds >= 15);
  rt.processAdvancement('flawless_marathon', ctx.durationSeconds >= 60 && ctx.accuracy === 100 && rt.netWpm >= 80);
  rt.processAdvancement('flawless_50', ctx.accuracy === 100 && isWords50Plus);
  rt.processAdvancement('eagle_eye', isWords100Plus && ctx.accuracy >= 98);
  rt.processAdvancement('sniper', ctx.accuracy === 100 && rt.netWpm >= 80);

  const hadErrors = (ctx.incorrectChars ?? 0) >= 2 || (ctx.accuracy < 100 && ctx.accuracy >= 95);
  rt.processAdvancement('error_recovery', hadErrors && ctx.accuracy >= 95);

  // Expert Accuracy Advancements
  rt.processAdvancement('expert_zero_backspace', rt.isExpert && ctx.durationSeconds >= 30 && rt.isZeroBackspace);
  rt.processAdvancement('expert_clean_60', rt.isExpert && ctx.durationSeconds >= 60 && ctx.accuracy >= 99);
  rt.processAdvancement('expert_flawless', rt.isExpert && ctx.durationSeconds >= 30 && ctx.accuracy === 100 && rt.netWpm >= 90);

  // Master Accuracy Advancements
  rt.processAdvancement('master_words_50', rt.isMaster && isWords50Plus && rt.hasZeroMistakes);
  rt.processAdvancement('master_words_100', rt.isMaster && isWords100Plus && rt.hasZeroMistakes);

  // Perfectionist run: 5 consecutive tests with 100% accuracy across 2+ distinct modes
  const prevPerfStreak = rt.getRecord('_state_perf_run_streak')?.current_value ?? 0;
  const prevPerfModes = rt.getRecord('_state_perf_run_modes')?.current_value ?? 0;
  const modeBit = MODE_BITS[ctx.mode] ?? 0;
  let newPerfStreak = 0;
  let newPerfModes = 0;
  if (ctx.accuracy === 100) {
    newPerfStreak = prevPerfStreak + 1;
    newPerfModes = prevPerfModes | modeBit;
  }
  rt.setState('_state_perf_run_streak', newPerfStreak);
  rt.setState('_state_perf_run_modes', newPerfModes);
  const distinctModesCount = (newPerfModes.toString(2).match(/1/g) || []).length;
  rt.processAdvancement('perfectionist_run', newPerfStreak >= 5 && distinctModesCount >= 2, 1);

  // Perfect streak tracking
  const prevPerfectStreak = rt.getRecord('_state_perfect_streak')?.current_value ?? 0;
  const currentPerfectStreak = ctx.accuracy === 100 ? prevPerfectStreak + 1 : 0;
  rt.setState('_state_perfect_streak', currentPerfectStreak);

  const maxPerfectStreak = Math.max(
    rt.getRecord('perfect_streak')?.current_value ?? 0,
    currentPerfectStreak,
  );
  rt.processMultiTier('perfect_streak', maxPerfectStreak);
  rt.processAdvancement('bullseye', currentPerfectStreak >= 3);
}
