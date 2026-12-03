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
 * Speed Domain Evaluator (Stage 4 UNIX Pipeline)
 * Pure headless evaluator for speed multi-tier achievements and advancements.
 */

import type { EvaluatorRuntime } from './evaluator-runtime';

export function evaluateSpeedDomain(rt: EvaluatorRuntime): void {
  if (!rt.isLegitimateCompetitiveTest) return;

  const { ctx, netWpm } = rt;
  const variantNum = parseInt(ctx.modeVariant, 10);
  const effectiveWordsVariant = !Number.isNaN(variantNum)
    ? variantNum
    : (ctx.wordCount ?? 0);
  const isTime15 = ctx.mode === 'time' && (ctx.modeVariant === '15' || variantNum === 15);
  const isTime60Plus =
    ctx.mode === 'time' &&
    (ctx.durationSeconds >= 58 || ctx.modeVariant === '60' || (!Number.isNaN(variantNum) && variantNum >= 60));
  const isWords10 = ctx.mode === 'words' && (ctx.modeVariant === '10' || effectiveWordsVariant === 10);
  const isWords100Plus = ctx.mode === 'words' && effectiveWordsVariant >= 100;

  // Progressive Achievements (strictly pure Net WPM — never Raw WPM/CPM)
  rt.processMultiTier('speed_tier', Math.round(netWpm));

  const prevSpeedPts = rt.getRecord('speed_endurance')?.current_value ?? 0;
  rt.processMultiTier('speed_endurance', prevSpeedPts + Math.round(netWpm));

  if (isTime15 && netWpm >= 80) {
    const prevSprints = rt.getRecord('sprint_sessions')?.current_value ?? 0;
    rt.processMultiTier('sprint_sessions', prevSprints + 1);
  }

  if (rt.isExpert && netWpm >= 80) {
    const prevExpertSpeed = rt.getRecord('expert_speed')?.current_value ?? 0;
    rt.processMultiTier('expert_speed', prevExpertSpeed + 1);
  }

  if (rt.isExpert && netWpm >= 100) {
    const prevExpertHighSpeed = rt.getRecord('expert_high_speed')?.current_value ?? 0;
    rt.processMultiTier('expert_high_speed', prevExpertHighSpeed + 1);
  }

  if (rt.isMaster && netWpm >= 60 && rt.hasZeroMistakes) {
    const prevMasterSpeed = rt.getRecord('master_speed')?.current_value ?? 0;
    rt.processMultiTier('master_speed', prevMasterSpeed + 1);
  }

  if (rt.isMaster && netWpm >= 90 && rt.hasZeroMistakes) {
    const prevMasterHighSpeed = rt.getRecord('master_high_speed')?.current_value ?? 0;
    rt.processMultiTier('master_high_speed', prevMasterHighSpeed + 1);
  }

  // Standard & Mode-Specific Speed Advancements (pure Net speed only)
  rt.processAdvancement('burst_speed', netWpm >= 70);
  rt.processAdvancement('double_digits', netWpm >= 99);
  rt.processAdvancement('normal_century', rt.isNormal && netWpm >= 100);
  rt.processAdvancement('speed_demon', netWpm >= 120);
  rt.processAdvancement('supersonic', netWpm >= 150);
  rt.processAdvancement('warp_speed', netWpm >= 160);
  rt.processAdvancement('hypersonic', netWpm >= 175);
  rt.processAdvancement('light_speed', netWpm >= 200);
  rt.processAdvancement('apex_predator', netWpm >= 220);

  rt.processAdvancement('sprint_master', isTime15 && netWpm >= 80);
  rt.processAdvancement('burst_legend', isTime15 && netWpm >= 160);
  rt.processAdvancement('words_sprint_10', isWords10 && netWpm >= 110);
  rt.processAdvancement('words_century_100', isWords100Plus && netWpm >= 100);
  rt.processAdvancement('velocity_king', isTime60Plus && netWpm >= 140);
  rt.processAdvancement('endurance_speed', ctx.mode === 'time' && ctx.durationSeconds >= 120 && netWpm >= 100);
  rt.processAdvancement('code_speed', ctx.mode === 'tech' && netWpm >= 80);

  // Expert Speed Advancements
  rt.processAdvancement('expert_sprint_90', rt.isExpert && isTime15 && netWpm >= 90);
  rt.processAdvancement('expert_century', rt.isExpert && netWpm >= 100);
  rt.processAdvancement('expert_supersonic', rt.isExpert && netWpm >= 130);
  rt.processAdvancement('expert_overdrive', rt.isExpert && netWpm >= 155);

  // Master Speed Advancements
  rt.processAdvancement('master_sprint_80', rt.isMaster && isTime15 && netWpm >= 80 && rt.hasZeroMistakes);
  rt.processAdvancement('master_century', rt.isMaster && netWpm >= 100 && rt.hasZeroMistakes);
  rt.processAdvancement('master_velocity_120', rt.isMaster && netWpm >= 120 && rt.hasZeroMistakes);
  rt.processAdvancement('master_apex_140', rt.isMaster && netWpm >= 140 && rt.hasZeroMistakes);

  // Speed Climber: improve Net WPM by 5+ from previous competitive test
  const roundedWpm = Math.round(netWpm);
  const prevLastWpm = rt.getRecord('_state_last_wpm')?.current_value ?? 0;
  if (prevLastWpm > 0) {
    rt.processAdvancement('speed_climber', roundedWpm >= prevLastWpm + 5);
  }
  if (roundedWpm > 0) {
    rt.setState('_state_last_wpm', roundedWpm);
  }
}
