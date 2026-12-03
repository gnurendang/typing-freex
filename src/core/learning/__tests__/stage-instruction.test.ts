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

import { describe, expect, it } from 'vitest';
import { getLevelById } from '../curriculum-loader';
import {
  buildTileBoxWindow,
  resolveArenaDisplayMode,
  resolveFingerReachDirection,
  resolveStageInstruction,
} from '../stage-instruction';
import type { WordState } from '../../typing-engine/types';

function makeWords(tokens: readonly string[]): WordState[] {
  return tokens.map((target) => ({
    target,
    chars: target.split('').map((ch) => ({ char: ch, status: 'untyped' as const })),
    extraChars: [],
    isCompleted: false,
    hasError: false,
  }));
}

describe('stage-instruction', () => {
  it('maps each sub-level kind to the expected Typing.com-style display mode', () => {
    const level = getLevelById('ch01_lv01_fj_anchor')!;
    expect(level.subLevels.length).toBe(11);

    expect(resolveArenaDisplayMode(level, level.subLevels[0]!)).toBe('tile_boxes');
    expect(resolveArenaDisplayMode(level, level.subLevels[1]!)).toBe('tile_boxes');
    expect(resolveArenaDisplayMode(level, level.subLevels[4]!)).toBe('tile_boxes');
    expect(resolveArenaDisplayMode(level, level.subLevels[7]!)).toBe('word_strip');
    expect(resolveArenaDisplayMode(level, level.subLevels[8]!)).toBe('sentence_stage');
    expect(resolveArenaDisplayMode(level, level.subLevels[9]!)).toBe('sentence_stage');
    expect(resolveArenaDisplayMode(level, level.subLevels[10]!)).toBe('sentence_stage');
    const clinicLevel = getLevelById('ch09_lv02_weak_finger_clinic')!;
    expect(resolveArenaDisplayMode(clinicLevel, null)).toBe('tile_boxes');
  });

  it('resolves anatomical reach directions accurately across all keyboard rows', () => {
    expect(resolveFingerReachDirection('f')).toBe('home_anchor');
    expect(resolveFingerReachDirection('j')).toBe('home_anchor');
    expect(resolveFingerReachDirection('e')).toBe('top_reach');
    expect(resolveFingerReachDirection('v')).toBe('bottom_curl');
    expect(resolveFingerReachDirection('g')).toBe('center_reach');
    expect(resolveFingerReachDirection('4')).toBe('number_reach');
    expect(resolveFingerReachDirection('$')).toBe('symbol_reach');
    expect(resolveFingerReachDirection(' ')).toBe('thumb_space');
  });

  it('produces beginner-friendly finger, anchor, and Shift guidance per level & sub-level', () => {
    const homeLv = getLevelById('ch01_lv01_fj_anchor')!;
    const callout = resolveStageInstruction({
      level: homeLv,
      subLevel: homeLv.subLevels[0]!,
      engineState: 'Ready',
      nextExpectedChar: 'f',
      currentWordIndex: 0,
      totalWords: 12,
      wpm: 0,
      accuracy: 100,
      targetWpm: 6,
      targetAccuracy: 93,
    });

    expect(callout.displayMode).toBe('tile_boxes');
    expect(callout.showStartTypingCallout).toBe(true);
    expect(callout.fingerId).toBe('l_index');
    expect(callout.homeAnchorKey).toBe('F');
    expect(callout.targetKeyLabel).toBe('F');
    expect(callout.requiresShift).toBe(false);
    expect(callout.promptLeadKey).toBe('learning.stageInstruction.leads.home_anchor');

    const shiftLv = getLevelById('ch05_lv01_right_shift_left_hand')!;
    const shiftState = resolveStageInstruction({
      level: shiftLv,
      subLevel: shiftLv.subLevels[0]!,
      engineState: 'Running',
      nextExpectedChar: 'A',
      currentWordIndex: 1,
      totalWords: 20,
      wpm: 28,
      accuracy: 98,
      targetWpm: 20,
      targetAccuracy: 94,
    });

    expect(shiftState.showStartTypingCallout).toBe(false);
    expect(shiftState.requiresShift).toBe(true);
    expect(shiftState.shiftLabelKey).toBe('learning.mascot.shift.right');
    expect(shiftState.fingerId).toBe('l_pinky');
  });

  it('paginates tile boxes cleanly across words and spaces without shifting mid-page', () => {
    const words = makeWords(['fff', 'jjj', 'fjf']);
    const page0 = buildTileBoxWindow(words, 0, 0, 8);
    expect(page0.pageIndex).toBe(0);
    expect(page0.items.length).toBe(8);
    expect(page0.activeIndexInWindow).toBe(0);
    expect(page0.items[0]?.status).toBe('active');
    expect(page0.items[3]?.isSpace).toBe(true);

    // Space after word 0 is linear index 3
    const onSpace = buildTileBoxWindow(words, 0, 3, 8);
    expect(onSpace.pageIndex).toBe(0);
    expect(onSpace.activeIndexInWindow).toBe(3);
    expect(onSpace.items[3]?.isSpace).toBe(true);
    expect(onSpace.items[3]?.status).toBe('active');

    // Word 2 starts at linear index 8 -> page 1
    const page1 = buildTileBoxWindow(words, 2, 0, 8);
    expect(page1.pageIndex).toBe(1);
    expect(page1.activeIndexInWindow).toBe(0);
    expect(page1.items[0]?.char).toBe('f');
  });

  it('resolves specialized domain subtexts for coding and numeric chapters', () => {
    const codeLv = getLevelById('ch15_lv01_html_tags_attributes')!;
    const codeSub = codeLv.subLevels[0]!;
    const codeState = resolveStageInstruction({
      level: codeLv,
      subLevel: codeSub,
      engineState: 'Ready',
      nextExpectedChar: '<',
      currentWordIndex: 0,
      totalWords: 16,
      wpm: 0,
      accuracy: 100,
      targetWpm: codeSub.criteria.minWpm,
      targetAccuracy: codeSub.criteria.minAccuracy,
    });
    expect(codeState.subtextKey).toBe('learning.stageInstruction.subtexts.domains.coding.word_foundation');

    const numLv = getLevelById('ch12_lv04_arithmetic_operators')!;
    const numSub = numLv.subLevels[numLv.subLevels.length - 1]!;
    const numState = resolveStageInstruction({
      level: numLv,
      subLevel: numSub,
      engineState: 'Running',
      nextExpectedChar: '=',
      currentWordIndex: 2,
      totalWords: 20,
      wpm: 35,
      accuracy: 98,
      targetWpm: numSub.criteria.minWpm,
      targetAccuracy: numSub.criteria.minAccuracy,
    });
    expect(numState.subtextKey).toBe('learning.stageInstruction.subtexts.domains.numeric.mastery_check');
  });
});

