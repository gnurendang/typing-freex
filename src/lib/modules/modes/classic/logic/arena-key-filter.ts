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
 * Pure headless keystroke classification helper for the Classic Typing Arena.
 * Zero DOM, Svelte, or reactive store dependencies.
 */

export interface ArenaKeyEventSnapshot {
  key: string;
  code: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  isComposing: boolean;
  isAltGraph: boolean;
}

export interface ArenaKeyFilterContext {
  mode: string;
  expectedChar: string | null;
  nowMs: number;
  lastTabTimestampMs: number;
}

export interface ArenaKeyClassification {
  kind: 'ignore_composing' | 'tab' | 'process';
  nextLastTabTimestampMs: number;
  isEnterKey: boolean;
  isTabEnterRestart: boolean;
  isZenShiftEnter: boolean;
  hasBlockingModifier: boolean;
  isTypingCharOrControl: boolean;
  isCharOrSpaceOrEnter: boolean;
  shouldHideCursor: boolean;
  shouldPreventDefault: boolean;
  shouldTriggerSecondaryEffects: boolean;
  isCorrectSound: boolean;
  handGuideKeyChar: string;
  isHandGuideError: boolean;
}

export function classifyArenaKeyInput(
  event: ArenaKeyEventSnapshot,
  context: ArenaKeyFilterContext,
): ArenaKeyClassification {
  if (event.isComposing || event.key === 'Dead' || event.key === 'Process') {
    return {
      kind: 'ignore_composing',
      nextLastTabTimestampMs: context.lastTabTimestampMs,
      isEnterKey: false,
      isTabEnterRestart: false,
      isZenShiftEnter: false,
      hasBlockingModifier: false,
      isTypingCharOrControl: false,
      isCharOrSpaceOrEnter: false,
      shouldHideCursor: false,
      shouldPreventDefault: false,
      shouldTriggerSecondaryEffects: false,
      isCorrectSound: false,
      handGuideKeyChar: event.key,
      isHandGuideError: false,
    };
  }

  if (event.key === 'Tab') {
    return {
      kind: 'tab',
      nextLastTabTimestampMs: context.nowMs,
      isEnterKey: false,
      isTabEnterRestart: false,
      isZenShiftEnter: false,
      hasBlockingModifier: false,
      isTypingCharOrControl: false,
      isCharOrSpaceOrEnter: false,
      shouldHideCursor: false,
      shouldPreventDefault: false,
      shouldTriggerSecondaryEffects: false,
      isCorrectSound: false,
      handGuideKeyChar: event.key,
      isHandGuideError: false,
    };
  }

  const isEnterKey =
    event.key === 'Enter' || event.code === 'Enter' || event.code === 'NumpadEnter';
  const isTabEnterRestart =
    isEnterKey &&
    !event.shiftKey &&
    context.lastTabTimestampMs > 0 &&
    context.nowMs - context.lastTabTimestampMs < 1500;
  const isZenShiftEnter = context.mode === 'zen' && isEnterKey && event.shiftKey;

  const isShiftModifier =
    event.key === 'Shift' || event.code === 'ShiftLeft' || event.code === 'ShiftRight';
  const nextLastTabTimestampMs = isShiftModifier ? context.lastTabTimestampMs : 0;

  const isAltGr =
    event.isAltGraph || (event.ctrlKey && event.altKey && !event.metaKey);
  const hasBlockingModifier =
    event.metaKey ||
    ((event.ctrlKey || event.altKey) && !(isAltGr && event.key.length === 1));

  const isCharOrSpaceOrEnter =
    event.key.length === 1 || event.code === 'Space' || isEnterKey;
  const isTypingCharOrControl = isCharOrSpaceOrEnter || event.key === 'Backspace';
  const shouldHideCursor = !hasBlockingModifier && isTypingCharOrControl;

  const shouldTriggerSecondaryEffects =
    !hasBlockingModifier &&
    !isTabEnterRestart &&
    !isZenShiftEnter &&
    event.key !== 'Escape';

  const isBackspace = event.key === 'Backspace';
  const isCorrectSound =
    isBackspace ||
    context.mode === 'zen' ||
    context.expectedChar === null ||
    (isEnterKey ? context.expectedChar === '\n' : event.key === context.expectedChar);

  const handGuideKeyChar = isEnterKey ? '\n' : event.key;
  const isHandGuideError =
    context.mode !== 'zen' &&
    context.expectedChar !== null &&
    (isEnterKey ? context.expectedChar !== '\n' : event.key !== context.expectedChar);

  return {
    kind: 'process',
    nextLastTabTimestampMs,
    isEnterKey,
    isTabEnterRestart,
    isZenShiftEnter,
    hasBlockingModifier,
    isTypingCharOrControl,
    isCharOrSpaceOrEnter,
    shouldHideCursor,
    shouldPreventDefault: shouldTriggerSecondaryEffects && isCharOrSpaceOrEnter && !event.isComposing,
    shouldTriggerSecondaryEffects,
    isCorrectSound,
    handGuideKeyChar,
    isHandGuideError,
  };
}
