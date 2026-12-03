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
 * Pure Headless Dynamic Shift Preview State Reducer (UNIX Rule of Separation).
 * Zero DOM, Canvas, or Svelte dependencies.
 */

export type ShiftKeyCode = 'ShiftLeft' | 'ShiftRight';

export interface PreviewShiftState {
  readonly heldShiftCodes: readonly ShiftKeyCode[];
  readonly pointerHeld: boolean;
  readonly locked: boolean;
}

const INITIAL_PREVIEW_SHIFT_STATE: PreviewShiftState = {
  heldShiftCodes: [],
  pointerHeld: false,
  locked: false,
};

/**
 * Returns true if `code` identifies a left or right Shift keycap.
 */
export function isShiftKeyCode(code: string): code is ShiftKeyCode {
  return code === 'ShiftLeft' || code === 'ShiftRight';
}

/**
 * Returns true if the keyboard event originates from a Shift modifier key,
 * including X11/Wayland keysym fallbacks (`Shift_L` / `Shift_R`) and legacy keyCode `16`.
 */
export function isShiftEvent(key: string, code: string, keyCode: number = 0): boolean {
  return (
    key === 'Shift' ||
    key === 'Shift_L' ||
    key === 'Shift_R' ||
    code === 'ShiftLeft' ||
    code === 'ShiftRight' ||
    keyCode === 16
  );
}

function normalizeShiftCode(code: string, key: string = ''): ShiftKeyCode {
  if (code === 'ShiftRight' || key === 'Shift_R') {
    return 'ShiftRight';
  }
  return 'ShiftLeft';
}

/**
 * Computes the next set of physically held Shift key codes on keydown/keyup.
 * Preserves active state when one Shift key is released while the opposite side stays held,
 * and resynchronizes against the OS `shiftKey` flag on non-Shift events to prevent stuck states.
 */
export function applyShiftKeyEvent(
  current: ReadonlySet<ShiftKeyCode>,
  eventType: 'keydown' | 'keyup',
  code: string,
  key: string,
  shiftKey: boolean,
  keyCode: number = 0,
): Set<ShiftKeyCode> {
  const next = new Set<ShiftKeyCode>(current);

  if (isShiftEvent(key, code, keyCode)) {
    const normalized = normalizeShiftCode(code, key);
    if (eventType === 'keydown') {
      next.add(normalized);
      return next;
    }

    next.delete(normalized);
    // If browser/compositor reports no Shift keys held (e.g. generic key === 'Shift' or synthetic release), clear all
    if (!shiftKey || (code !== 'ShiftLeft' && code !== 'ShiftRight')) {
      next.clear();
    }
    return next;
  }

  if (!shiftKey && next.size > 0) {
    next.clear();
  }
  return next;
}

/**
 * Array-backed pure wrapper of `applyShiftKeyEvent` for Svelte 5 `$state.raw` consumers.
 */
export function applyShiftKeyListEvent(
  current: readonly ShiftKeyCode[],
  eventType: 'keydown' | 'keyup',
  code: string,
  key: string,
  shiftKey: boolean,
  keyCode: number = 0,
): readonly ShiftKeyCode[] {
  // O(1) zero-allocation fast-path for regular typing keys when no Shift is held
  if (current.length === 0 && !shiftKey && !isShiftEvent(key, code, keyCode)) {
    return current;
  }
  const next = applyShiftKeyEvent(new Set(current), eventType, code, key, shiftKey, keyCode);
  if (next.size === current.length && current.every((item) => next.has(item))) {
    return current;
  }
  return [...next];
}

export function createInitialPreviewShiftState(): PreviewShiftState {
  return INITIAL_PREVIEW_SHIFT_STATE;
}

export function isPreviewShiftActive(state: PreviewShiftState): boolean {
  return state.locked || state.pointerHeld || state.heldShiftCodes.length > 0;
}

/**
 * Pure state reducer for keyboard Shift events in Settings Keymap Previews.
 * Also reconciles OS `shiftKey === true` if Shift was held prior to view mount/focus.
 */
export function reducePreviewShiftKeyEvent(
  state: PreviewShiftState,
  eventType: 'keydown' | 'keyup',
  code: string,
  key: string,
  shiftKey: boolean,
  keyCode: number = 0,
): PreviewShiftState {
  let nextCodes = applyShiftKeyListEvent(state.heldShiftCodes, eventType, code, key, shiftKey, keyCode);

  if (!isShiftEvent(key, code, keyCode) && eventType === 'keydown' && shiftKey && nextCodes.length === 0) {
    nextCodes = ['ShiftLeft'];
  }

  if (nextCodes === state.heldShiftCodes) {
    return state;
  }
  return {
    ...state,
    heldShiftCodes: nextCodes,
  };
}

export function reducePreviewShiftPointer(
  state: PreviewShiftState,
  held: boolean,
): PreviewShiftState {
  if (state.pointerHeld === held) return state;
  return {
    ...state,
    pointerHeld: held,
  };
}

export function togglePreviewShiftLock(state: PreviewShiftState): PreviewShiftState {
  return {
    ...state,
    locked: !state.locked,
  };
}

export function resetPreviewShiftState(state: PreviewShiftState): PreviewShiftState {
  if (state.heldShiftCodes.length === 0 && !state.pointerHeld) {
    return state;
  }
  return {
    ...state,
    heldShiftCodes: [],
    pointerHeld: false,
  };
}
