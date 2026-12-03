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
import {
  applyShiftKeyEvent,
  createInitialPreviewShiftState,
  isPreviewShiftActive,
  isShiftEvent,
  isShiftKeyCode,
  reducePreviewShiftKeyEvent,
  reducePreviewShiftPointer,
  resetPreviewShiftState,
  togglePreviewShiftLock,
  type ShiftKeyCode,
} from './preview-shift';

describe('preview-shift pure state reducer', () => {
  it('recognizes Left, Right, generic Shift, X11 keysyms, and WebKitGTK keyCode 16 fallback cleanly', () => {
    expect(isShiftEvent('Shift', 'ShiftLeft')).toBe(true);
    expect(isShiftEvent('Shift', 'ShiftRight')).toBe(true);
    expect(isShiftEvent('Shift', '')).toBe(true);
    expect(isShiftEvent('Shift_L', '')).toBe(true);
    expect(isShiftEvent('Shift_R', '')).toBe(true);
    expect(isShiftEvent('Process', '', 16)).toBe(true);
    expect(isShiftEvent('a', 'KeyA', 65)).toBe(false);
    expect(isShiftKeyCode('ShiftLeft')).toBe(true);
    expect(isShiftKeyCode('ShiftRight')).toBe(true);
    expect(isShiftKeyCode('KeyA')).toBe(false);
  });

  it('tracks simultaneous ShiftLeft + ShiftRight holds without premature release', () => {
    let held: Set<ShiftKeyCode> = new Set();

    held = applyShiftKeyEvent(held, 'keydown', 'ShiftLeft', 'Shift', true);
    expect(held.size).toBe(1);
    expect(held.has('ShiftLeft')).toBe(true);

    held = applyShiftKeyEvent(held, 'keydown', 'ShiftRight', 'Shift', true);
    expect(held.size).toBe(2);

    // Releasing Left Shift while Right Shift remains pressed keeps active state
    held = applyShiftKeyEvent(held, 'keyup', 'ShiftLeft', 'Shift', true);
    expect(held.size).toBe(1);
    expect(held.has('ShiftRight')).toBe(true);

    held = applyShiftKeyEvent(held, 'keyup', 'ShiftRight', 'Shift', false);
    expect(held.size).toBe(0);
  });

  it('clears stuck Shift codes if OS reports shiftKey=false on non-Shift events', () => {
    const stuck = new Set<ShiftKeyCode>(['ShiftLeft']);
    const cleared = applyShiftKeyEvent(stuck, 'keydown', 'KeyA', 'a', false);
    expect(cleared.size).toBe(0);
  });

  it('reduces full PreviewShiftState across keyboard, pointer, lock, and reset', () => {
    let state = createInitialPreviewShiftState();
    expect(isPreviewShiftActive(state)).toBe(false);

    // Reconciles pre-held OS Shift if keydown arrives with shiftKey=true
    state = reducePreviewShiftKeyEvent(state, 'keydown', 'KeyF', 'F', true);
    expect(isPreviewShiftActive(state)).toBe(true);
    expect(state.heldShiftCodes).toEqual(['ShiftLeft']);

    // keyCode 16 fallback when WebKitGTK emits empty code / Process key
    state = reducePreviewShiftKeyEvent(state, 'keydown', '', 'Process', true, 16);
    expect(isPreviewShiftActive(state)).toBe(true);
    state = reducePreviewShiftKeyEvent(state, 'keyup', '', 'Process', false, 16);
    expect(isPreviewShiftActive(state)).toBe(false);

    // Releasing via non-Shift keyup with shiftKey=false clears physical hold
    state = reducePreviewShiftKeyEvent(state, 'keyup', 'KeyF', 'f', false);
    expect(isPreviewShiftActive(state)).toBe(false);

    // Pointer hold/release
    state = reducePreviewShiftPointer(state, true);
    expect(isPreviewShiftActive(state)).toBe(true);
    state = reducePreviewShiftPointer(state, false);
    expect(isPreviewShiftActive(state)).toBe(false);

    // Lock toggle persists across transient blur/reset while clearing transient holds
    state = togglePreviewShiftLock(state);
    expect(state.locked).toBe(true);
    expect(isPreviewShiftActive(state)).toBe(true);

    state = reducePreviewShiftPointer(state, true);
    state = resetPreviewShiftState(state);
    expect(state.pointerHeld).toBe(false);
    expect(state.heldShiftCodes).toEqual([]);
    expect(state.locked).toBe(true);

    state = togglePreviewShiftLock(state);
    expect(isPreviewShiftActive(state)).toBe(false);
  });
});

