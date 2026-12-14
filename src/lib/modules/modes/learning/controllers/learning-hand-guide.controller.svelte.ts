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
 * Isolated Learning Mode Hand Guide Controller (Svelte 5 Runes).
 * Zero cross-import from `modes/classic/**` (UNIX Rule of Separation).
 */

import {
  ANIMATION_TOKENS,
  computeHandVisualState,
  fingerForCode,
  resolvePressedKeyGlyph,
  type FingerPressAnimation,
  type HandGuideMode,
  type KeyboardLayoutDef,
} from '@/core/hand-guide';
import { DEFAULT_KEYBOARD_LAYOUT } from '@/core/keymap';

export function useLearningHandGuideController(
  layout: KeyboardLayoutDef = DEFAULT_KEYBOARD_LAYOUT,
) {
  let activePresses = $state.raw<Record<string, FingerPressAnimation>>({});
  const releaseTimers: Partial<Record<string, ReturnType<typeof setTimeout>>> = {};

  function clearAllTimers() {
    for (const [k, timer] of Object.entries(releaseTimers)) {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      delete releaseTimers[k];
    }
  }

  function registerKeyPress(
    code: string,
    isError: boolean,
    timestamp: number = performance.now(),
    pressedKey?: string,
  ) {
    const finger = fingerForCode(layout, code);
    if (!finger) return;

    const prevTimer = releaseTimers[finger];
    if (prevTimer !== undefined) {
      clearTimeout(prevTimer);
    }

    const nextPresses: Record<string, FingerPressAnimation> = {};
    const maxAge = ANIMATION_TOKENS.errorColorHoldMs + 100;
    for (const [f, p] of Object.entries(activePresses)) {
      if (timestamp - p.startTime < maxAge) {
        nextPresses[f] = p;
      }
    }
    const keyLabel = resolvePressedKeyGlyph(code, pressedKey, layout);
    nextPresses[finger] = {
      startTime: timestamp,
      isError,
      ...(keyLabel ? { keyLabel } : {}),
    };
    activePresses = nextPresses;

    const durationMs =
      (isError
        ? ANIMATION_TOKENS.errorColorHoldMs
        : ANIMATION_TOKENS.pressDownMs + ANIMATION_TOKENS.releaseMs) + 10;

    const timer = setTimeout(() => {
      delete releaseTimers[finger];
      if (activePresses[finger]?.startTime === timestamp) {
        const updated: Record<string, FingerPressAnimation> = {};
        for (const [f, p] of Object.entries(activePresses)) {
          if (f !== finger) {
            updated[f] = p;
          }
        }
        activePresses = updated;
      }
    }, durationMs);
    releaseTimers[finger] = timer;
  }

  function reset() {
    clearAllTimers();
    activePresses = {};
  }

  function destroy() {
    clearAllTimers();
    activePresses = {};
  }

  function getVisualState(
    nextExpectedChar: string | null,
    engineState: string,
    mode: HandGuideMode = 'next',
    nowMs: number = performance.now(),
  ) {
    return computeHandVisualState(
      nextExpectedChar,
      engineState,
      layout,
      activePresses,
      nowMs,
      mode,
    );
  }

  return {
    registerKeyPress,
    getVisualState,
    reset,
    destroy,
  };
}
