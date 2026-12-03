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
 * Pure headless Sub-Level Intro Gate Finite State Machine (Typing.com Parity).
 * Zero Svelte, DOM, or TypingEngine dependencies (UNIX Rule of Separation).
 *
 * Implements the 2-step key discovery flow verified on typing.com/student/lessons:
 * 1. 'discover_key': Shows "Howdy! ... Type the [X] key" with zero practice tiles.
 * 2. 'found_confirm': Triggered when user presses [X]; turns key green, shows
 *    "You Found It! ... Press ENTER to continue", and shifts keyboard/hand target to Enter.
 * 3. 'stage_briefing': 1-step briefing card before exams/stages ("Press ENTER to start").
 * 4. 'none': Unmounts intro card completely for distraction-free active practice.
 */

import { resolveFingerBiomechanics } from './mascot-coach';
import {
  formatKeycapLabel,
  resolveFingerReachDirection,
  type FingerReachDirection,
} from './stage-instruction';
import type { LearningLevelDef, LessonArchetype } from './curriculum-schema';
import type { LearningSubLevelDef, SubLevelKind } from './sublevel-blueprint';
import type { FingerId } from '../hand-guide/finger-map';

export type IntroGatePhase =
  | 'none'
  | 'discover_key'
  | 'found_confirm'
  | 'stage_briefing';

export type IntroGatePolicy =
  | 'typing_com_standard'
  | 'every_sublevel'
  | 'off';

export interface IntroGateInitInput {
  readonly level: LearningLevelDef | null;
  readonly subLevel: LearningSubLevelDef | null;
  readonly policy?: IntroGatePolicy;
}

export interface IntroGateState {
  readonly phase: IntroGatePhase;
  readonly policy: IntroGatePolicy;
  readonly targetChar: string;
  readonly keyLabel: string;
  readonly isSpaceTarget: boolean;
  readonly isEnterTarget: boolean;
  readonly fingerId: FingerId | null;
  readonly fingerLabelKey: string | null;
  readonly homeAnchorKey: string | null;
  readonly reachDirection: FingerReachDirection;
  readonly requiresShift: boolean;
  readonly shiftLabelKey: string | null;
  readonly promptLeadKey: string;
  readonly promptLeadParams: Readonly<Record<string, string | number>>;
  readonly briefingSubtextKey: string;
  readonly briefingSubtextParams: Readonly<Record<string, string | number>>;
  readonly focusKeysLabel: string;
  readonly missCount: number;
  readonly lastMistypedKey: string | null;
  readonly archetype: LessonArchetype;
  readonly subKind: SubLevelKind | null;
  readonly stepNumber: number;
  readonly totalSteps: number;
  readonly targetWpm: number;
  readonly targetAccuracy: number;
}

export interface IntroGateAdvanceResult {
  readonly nextState: IntroGateState;
  readonly consumed: boolean;
  readonly matchedTargetKey: boolean;
  readonly dismissedGate: boolean;
  readonly shouldPlaySuccess: boolean;
  readonly shouldPlayError: boolean;
}

function normalizeFocusKeyToChar(rawKey: string | undefined): string {
  if (!rawKey) return 'f';
  if (rawKey === ' ') return ' ';
  const trimmed = rawKey.trim();
  if (!trimmed) return 'f';
  const lower = trimmed.toLowerCase();
  if (lower === 'space' || lower === 'spacebar') return ' ';
  if (lower === 'enter' || lower === 'return' || rawKey === '\n') return '\n';
  if (trimmed.length === 1) return trimmed;
  if (lower.startsWith('key') && trimmed.length === 4) {
    return trimmed.slice(3).toLowerCase();
  }
  if (lower.startsWith('digit') && trimmed.length === 6) {
    return trimmed.slice(5);
  }
  return trimmed[0]!.toLowerCase();
}

function selectPrimaryDiscoveryChar(
  level: LearningLevelDef | null,
  subLevel: LearningSubLevelDef | null,
): string {
  if (subLevel && subLevel.introducedKey !== null) {
    return normalizeFocusKeyToChar(subLevel.introducedKey);
  }

  const candidates = [
    ...(subLevel?.focusKeys ?? []),
    ...(level?.focusKeys ?? []),
  ].filter((k) => k !== 'ShiftLeft' && k !== 'ShiftRight');

  if (candidates.length === 0) return 'f';
  return normalizeFocusKeyToChar(candidates[0]);
}

function buildFocusKeysLabel(
  level: LearningLevelDef | null,
  subLevel: LearningSubLevelDef | null,
): string {
  const keys = (subLevel?.focusKeys ?? level?.focusKeys ?? [])
    .filter((k) => k !== 'ShiftLeft' && k !== 'ShiftRight')
    .slice(0, 5)
    .map((k) => formatKeycapLabel(normalizeFocusKeyToChar(k)));
  return keys.length > 0 ? keys.join(' · ') : 'F · J';
}

function resolveInitialPhase(
  level: LearningLevelDef | null,
  subLevel: LearningSubLevelDef | null,
  policy: IntroGatePolicy,
): IntroGatePhase {
  if (policy === 'off') return 'none';

  if (subLevel) {
    if (subLevel.introducedKey !== null) {
      return 'discover_key';
    }
    if (subLevel.kind === 'mastery_check') {
      return 'stage_briefing';
    }
    if (policy === 'every_sublevel') {
      return 'stage_briefing';
    }
    return 'none';
  }

  if (level?.archetype === 'key_intro') {
    return 'discover_key';
  }
  if (level?.archetype === 'chapter_exam') {
    return 'stage_briefing';
  }
  if (policy === 'every_sublevel') {
    return 'stage_briefing';
  }
  return 'none';
}

export function createInitialIntroGateState(
  input: IntroGateInitInput,
): IntroGateState {
  const {
    level,
    subLevel,
    policy = 'typing_com_standard',
  } = input;

  const phase = resolveInitialPhase(level, subLevel, policy);
  const targetChar = selectPrimaryDiscoveryChar(level, subLevel);
  const keyLabel = formatKeycapLabel(targetChar);
  const biomechanics = resolveFingerBiomechanics(targetChar);
  const reachDirection = resolveFingerReachDirection(targetChar);
  const fingerId = biomechanics?.fingerId ?? null;
  const fingerLabelKey = fingerId ? `learning.mascot.fingers.${fingerId}` : null;
  const shiftLabelKey =
    biomechanics?.requiresShift && biomechanics.shiftHand
      ? `learning.mascot.shift.${biomechanics.shiftHand}`
      : null;

  const targetWpm = subLevel?.criteria.minWpm ?? level?.criteria.minWpm ?? 15;
  const targetAccuracy = subLevel?.criteria.minAccuracy ?? level?.criteria.minAccuracy ?? 94;
  const stepNumber = subLevel?.order ?? 1;
  const totalSteps = subLevel?.totalSubLevels ?? 1;
  const subKind = subLevel?.kind ?? null;
  const archetype: LessonArchetype = level?.archetype ?? 'key_intro';
  const focusKeysLabel = buildFocusKeysLabel(level, subLevel);

  const promptLeadKey =
    biomechanics && fingerLabelKey
      ? `learning.stageInstruction.leads.${reachDirection}`
      : 'learning.stageInstruction.leads.default';

  const promptLeadParams: Record<string, string | number> = {
    keys: focusKeysLabel,
    key: keyLabel,
    anchor: biomechanics?.homeAnchorKey ?? 'F',
    wpm: targetWpm,
    acc: targetAccuracy,
  };

  const briefingSubtextKey = subKind
    ? `learning.stageInstruction.subtexts.kinds.${subKind}`
    : `learning.stageInstruction.subtexts.archetypes.${archetype}`;

  const briefingSubtextParams: Record<string, string | number> = {
    keys: focusKeysLabel,
    wpm: targetWpm,
    acc: targetAccuracy,
  };

  return {
    phase,
    policy,
    targetChar,
    keyLabel,
    isSpaceTarget: targetChar === ' ',
    isEnterTarget: targetChar === '\n',
    fingerId,
    fingerLabelKey,
    homeAnchorKey: biomechanics?.homeAnchorKey ?? null,
    reachDirection,
    requiresShift: Boolean(biomechanics?.requiresShift),
    shiftLabelKey,
    promptLeadKey,
    promptLeadParams,
    briefingSubtextKey,
    briefingSubtextParams,
    focusKeysLabel,
    missCount: 0,
    lastMistypedKey: null,
    archetype,
    subKind,
    stepNumber,
    totalSteps,
    targetWpm,
    targetAccuracy,
  };
}

function isTargetKeyMatch(
  targetChar: string,
  pressedKey: string,
  pressedCode: string,
): boolean {
  if (targetChar === ' ') {
    return pressedKey === ' ' || pressedCode === 'Space';
  }
  if (targetChar === '\n') {
    return (
      pressedKey === 'Enter' ||
      pressedCode === 'Enter' ||
      pressedCode === 'NumpadEnter'
    );
  }
  if (pressedKey.length === 1) {
    if (
      targetChar >= 'a' &&
      targetChar <= 'z' &&
      pressedKey.toLowerCase() === targetChar
    ) {
      return true;
    }
    return pressedKey === targetChar;
  }
  return false;
}

function isEnterKeyPress(pressedKey: string, pressedCode: string): boolean {
  return (
    pressedKey === 'Enter' ||
    pressedCode === 'Enter' ||
    pressedCode === 'NumpadEnter'
  );
}

function isIgnoredModifierKey(pressedKey: string): boolean {
  return (
    pressedKey === 'Shift' ||
    pressedKey === 'Control' ||
    pressedKey === 'Alt' ||
    pressedKey === 'Meta' ||
    pressedKey === 'CapsLock' ||
    pressedKey === 'AltGraph'
  );
}

/**
 * Pure transition function for keyboard events while IntroGate is active.
 */
export function advanceIntroGateOnKey(
  state: IntroGateState,
  pressedKey: string,
  pressedCode: string,
): IntroGateAdvanceResult {
  if (state.phase === 'none') {
    return {
      nextState: state,
      consumed: false,
      matchedTargetKey: false,
      dismissedGate: false,
      shouldPlaySuccess: false,
      shouldPlayError: false,
    };
  }

  if (isIgnoredModifierKey(pressedKey)) {
    return {
      nextState: state,
      consumed: true,
      matchedTargetKey: false,
      dismissedGate: false,
      shouldPlaySuccess: false,
      shouldPlayError: false,
    };
  }

  if (state.phase === 'discover_key') {
    if (isTargetKeyMatch(state.targetChar, pressedKey, pressedCode)) {
      return {
        nextState: {
          ...state,
          phase: 'found_confirm',
          lastMistypedKey: null,
        },
        consumed: true,
        matchedTargetKey: true,
        dismissedGate: false,
        shouldPlaySuccess: true,
        shouldPlayError: false,
      };
    }

    const displayMistyped =
      pressedKey === ' '
        ? 'Space'
        : pressedKey.length === 1
          ? pressedKey.toUpperCase()
          : pressedKey;

    return {
      nextState: {
        ...state,
        missCount: state.missCount + 1,
        lastMistypedKey: displayMistyped,
      },
      consumed: true,
      matchedTargetKey: false,
      dismissedGate: false,
      shouldPlaySuccess: false,
      shouldPlayError: true,
    };
  }

  // phase === 'found_confirm' || phase === 'stage_briefing'
  if (isEnterKeyPress(pressedKey, pressedCode)) {
    return {
      nextState: {
        ...state,
        phase: 'none',
        lastMistypedKey: null,
      },
      consumed: true,
      matchedTargetKey: false,
      dismissedGate: true,
      shouldPlaySuccess: true,
      shouldPlayError: false,
    };
  }

  return {
    nextState: state,
    consumed: true,
    matchedTargetKey: false,
    dismissedGate: false,
    shouldPlaySuccess: false,
    shouldPlayError: false,
  };
}

/**
 * Dismisses the intro gate directly (e.g. clicking the "Press ENTER to continue" button).
 */
export function dismissIntroGate(state: IntroGateState): IntroGateState {
  if (state.phase === 'none') return state;
  return {
    ...state,
    phase: 'none',
    lastMistypedKey: null,
  };
}

/**
 * Returns the character that `<Keymap>` and `<LearningHandOverlay>` should highlight
 * while the IntroGate is active (`targetChar` during discovery, `'\n'`/Enter during confirm).
 */
export function getIntroGateEffectiveTargetChar(
  state: IntroGateState,
): string | null {
  switch (state.phase) {
    case 'discover_key':
      return state.targetChar;
    case 'found_confirm':
    case 'stage_briefing':
      return '\n';
    case 'none':
    default:
      return null;
  }
}
