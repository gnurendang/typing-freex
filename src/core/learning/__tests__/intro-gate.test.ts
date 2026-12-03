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
  advanceIntroGateOnKey,
  createInitialIntroGateState,
  dismissIntroGate,
  getIntroGateEffectiveTargetChar,
} from '../intro-gate';

describe('intro-gate (Typing.com 2-step key discovery & exam briefing FSM)', () => {
  it('starts in discover_key on key_discovery sub-levels and transitions to found_confirm -> none on Enter', () => {
    const level = getLevelById('ch01_lv01_fj_anchor')!;
    const sub0 = level.subLevels[0]!;
    expect(sub0.kind).toBe('key_discovery');

    const initial = createInitialIntroGateState({
      level,
      subLevel: sub0,
      policy: 'typing_com_standard',
    });

    expect(initial.phase).toBe('discover_key');
    expect(initial.targetChar).toBe('f');
    expect(initial.keyLabel).toBe('F');
    expect(getIntroGateEffectiveTargetChar(initial)).toBe('f');

    // Wrong key press stays in discover_key and records mistyped key
    const wrongStep = advanceIntroGateOnKey(initial, 'k', 'KeyK');
    expect(wrongStep.consumed).toBe(true);
    expect(wrongStep.matchedTargetKey).toBe(false);
    expect(wrongStep.shouldPlayError).toBe(true);
    expect(wrongStep.nextState.phase).toBe('discover_key');
    expect(wrongStep.nextState.missCount).toBe(1);
    expect(wrongStep.nextState.lastMistypedKey).toBe('K');

    // Correct key press ('f') transitions to found_confirm and points keyboard/hands to Enter ('\n')
    const foundStep = advanceIntroGateOnKey(wrongStep.nextState, 'f', 'KeyF');
    expect(foundStep.consumed).toBe(true);
    expect(foundStep.matchedTargetKey).toBe(true);
    expect(foundStep.shouldPlaySuccess).toBe(true);
    expect(foundStep.nextState.phase).toBe('found_confirm');
    expect(getIntroGateEffectiveTargetChar(foundStep.nextState)).toBe('\n');

    // Pressing non-Enter during found_confirm stays in found_confirm
    const nonEnterStep = advanceIntroGateOnKey(foundStep.nextState, 'f', 'KeyF');
    expect(nonEnterStep.consumed).toBe(true);
    expect(nonEnterStep.dismissedGate).toBe(false);
    expect(nonEnterStep.nextState.phase).toBe('found_confirm');

    // Pressing Enter dismisses the gate completely to 'none'
    const enterStep = advanceIntroGateOnKey(foundStep.nextState, 'Enter', 'Enter');
    expect(enterStep.consumed).toBe(true);
    expect(enterStep.dismissedGate).toBe(true);
    expect(enterStep.nextState.phase).toBe('none');
    expect(getIntroGateEffectiveTargetChar(enterStep.nextState)).toBeNull();
  });

  it('enforces sequential per-key discovery (F -> J -> none -> Space -> exam) on Level 1', () => {
    const level = getLevelById('ch01_lv01_fj_anchor')!;
    expect(level.subLevels).toHaveLength(11);

    const sub1 = level.subLevels[0]!; // Intro F
    const sub2 = level.subLevels[1]!; // Intro J
    const sub3 = level.subLevels[2]!; // Alternation (no space)
    const sub5 = level.subLevels[4]!; // Intro Space
    const subMastery = level.subLevels[level.subLevels.length - 1]!; // Screen 11

    expect(sub1.introducedKey).toBe('f');
    expect(sub1.requiresSpace).toBe(false);
    expect(sub2.introducedKey).toBe('j');
    expect(sub2.requiresSpace).toBe(false);
    expect(sub3.introducedKey).toBeNull();
    expect(sub5.introducedKey).toBe(' ');
    expect(sub5.requiresSpace).toBe(true);

    const gateF = createInitialIntroGateState({
      level,
      subLevel: sub1,
      policy: 'typing_com_standard',
    });
    expect(gateF.phase).toBe('discover_key');
    expect(gateF.targetChar).toBe('f');

    const gateJ = createInitialIntroGateState({
      level,
      subLevel: sub2,
      policy: 'typing_com_standard',
    });
    expect(gateJ.phase).toBe('discover_key');
    expect(gateJ.targetChar).toBe('j');
    expect(gateJ.keyLabel).toBe('J');

    const altGate = createInitialIntroGateState({
      level,
      subLevel: sub3,
      policy: 'typing_com_standard',
    });
    expect(altGate.phase).toBe('none');

    const gateSpace = createInitialIntroGateState({
      level,
      subLevel: sub5,
      policy: 'typing_com_standard',
    });
    expect(gateSpace.phase).toBe('discover_key');
    expect(gateSpace.targetChar).toBe(' ');
    expect(gateSpace.isSpaceTarget).toBe(true);
    const spaceHit = advanceIntroGateOnKey(gateSpace, ' ', 'Space');
    expect(spaceHit.matchedTargetKey).toBe(true);
    expect(spaceHit.nextState.phase).toBe('found_confirm');

    const examGate = createInitialIntroGateState({
      level,
      subLevel: subMastery,
      policy: 'typing_com_standard',
    });
    expect(examGate.phase).toBe('stage_briefing');
    expect(getIntroGateEffectiveTargetChar(examGate)).toBe('\n');

    const dismissed = dismissIntroGate(examGate);
    expect(dismissed.phase).toBe('none');
  });
});

