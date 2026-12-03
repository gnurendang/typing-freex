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

import {
  createInitialPreviewShiftState,
  isPreviewShiftActive,
  reducePreviewShiftKeyEvent,
  reducePreviewShiftPointer,
  resetPreviewShiftState,
  togglePreviewShiftLock,
  type PreviewShiftState,
} from '@/core/keymap';

export interface PreviewShiftController {
  readonly active: boolean;
  readonly physicalActive: boolean;
  readonly pointerActive: boolean;
  readonly locked: boolean;
  setPointerActive: (next: boolean) => void;
  toggleLock: () => void;
  reset: () => void;
}

/**
 * Reactive Svelte 5 hook tracking live Shift state across Arenas and Settings Previews.
 * Combines 0ms physical keyboard Shift hold/release (`ShiftLeft` / `ShiftRight` + X11/WebKitGTK fallbacks)
 * and pointer hold-to-shift on on-screen preview Shift controls.
 */
export function usePreviewShift(): PreviewShiftController {
  let state = $state.raw<PreviewShiftState>(createInitialPreviewShiftState());

  const active = $derived(isPreviewShiftActive(state));
  const physicalActive = $derived(state.heldShiftCodes.length > 0);
  const pointerActive = $derived(state.pointerHeld);
  const locked = $derived(state.locked);

  $effect(() => {
    if (typeof window === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const effectiveShiftKey = Boolean(e.shiftKey || e.getModifierState?.('Shift'));
      state = reducePreviewShiftKeyEvent(
        state,
        'keydown',
        e.code ?? '',
        e.key ?? '',
        effectiveShiftKey,
        e.keyCode ?? 0,
      );
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const effectiveShiftKey = Boolean(e.shiftKey || e.getModifierState?.('Shift'));
      state = reducePreviewShiftKeyEvent(
        state,
        'keyup',
        e.code ?? '',
        e.key ?? '',
        effectiveShiftKey,
        e.keyCode ?? 0,
      );
    };

    const resetTransient = () => {
      state = resetPreviewShiftState(state);
    };

    const releasePointerHold = () => {
      if (state.pointerHeld) {
        state = reducePreviewShiftPointer(state, false);
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        resetTransient();
      }
    };

    // Capture phase ensures instant 0ms updates across WebKitGTK/Linux compositors without blocking inputs
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('pointerup', releasePointerHold, true);
    window.addEventListener('pointercancel', releasePointerHold, true);
    window.addEventListener('blur', resetTransient);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('pointerup', releasePointerHold, true);
      window.removeEventListener('pointercancel', releasePointerHold, true);
      window.removeEventListener('blur', resetTransient);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  });

  function setPointerActive(next: boolean) {
    state = reducePreviewShiftPointer(state, next);
  }

  function toggleLock() {
    state = togglePreviewShiftLock(state);
  }

  function reset() {
    state = createInitialPreviewShiftState();
  }

  return {
    get active() {
      return active;
    },
    get physicalActive() {
      return physicalActive;
    },
    get pointerActive() {
      return pointerActive;
    },
    get locked() {
      return locked;
    },
    setPointerActive,
    toggleLock,
    reset,
  };
}
