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
 * Stage 3 — Thin Reactive Mode Select Controller (`mode-select.controller.svelte.ts`).
 * Manages focus index, coming-soon feedback timer, tactile SFX, and safe route transitions.
 */

import { goto } from '$app/navigation';
import {
  playMenuCancel,
  playMenuConfirm,
  playMenuTick,
} from '#lib/shared/audio/menu-sfx.js';
import {
  MODE_SELECT_DEFINITIONS,
  findModeDefinition,
} from '../logic/mode-select-registry.js';
import { resolveNextModeIndex } from '../logic/mode-select-navigation.js';
import type { ModeId } from '../types/mode-select.types.js';

export function createModeSelectController() {
  let focusedIndex = $state(0);
  let flashingModeKey = $state<ModeId | null>(null);
  let flashTimer: ReturnType<typeof setTimeout> | null = null;

  const modes = MODE_SELECT_DEFINITIONS;

  function clearFlashTimer() {
    if (flashTimer !== null) {
      clearTimeout(flashTimer);
      flashTimer = null;
    }
  }

  async function navigateTo(route: string): Promise<void> {
    try {
      await goto(route);
    } catch {
      if (typeof window !== 'undefined') {
        window.location.href = route;
      }
    }
  }

  function setFocusedIndex(index: number): void {
    if (index < 0 || index >= modes.length) return;
    focusedIndex = index;
  }

  function moveFocus(delta: -1 | 1): number {
    const nextIndex = resolveNextModeIndex(focusedIndex, delta, modes.length);
    if (nextIndex !== focusedIndex) {
      focusedIndex = nextIndex;
      playMenuTick();
    }
    return nextIndex;
  }

  function jumpFocus(index: number): number {
    if (modes.length === 0) return 0;
    const clamped = Math.max(0, Math.min(modes.length - 1, index));
    if (clamped !== focusedIndex) {
      focusedIndex = clamped;
      playMenuTick();
    }
    return clamped;
  }

  async function activateMode(modeKey: ModeId | string): Promise<void> {
    const mode = findModeDefinition(modeKey);
    if (!mode) return;

    const modeIdx = modes.findIndex((m) => m.key === mode.key);
    if (modeIdx >= 0) {
      focusedIndex = modeIdx;
    }

    if (mode.available && mode.route) {
      playMenuConfirm();
      await navigateTo(mode.route);
      return;
    }

    playMenuCancel();
    flashingModeKey = mode.key;
    clearFlashTimer();
    flashTimer = setTimeout(() => {
      flashingModeKey = null;
      flashTimer = null;
    }, 900);
  }

  async function activateFocused(): Promise<void> {
    const current = modes[focusedIndex];
    if (!current) return;
    await activateMode(current.key);
  }

  async function goBack(): Promise<void> {
    playMenuCancel();
    await navigateTo('/main-menu');
  }

  function dispose(): void {
    clearFlashTimer();
  }

  return {
    get modes() {
      return modes;
    },
    get focusedIndex() {
      return focusedIndex;
    },
    get flashingModeKey() {
      return flashingModeKey;
    },
    setFocusedIndex,
    moveFocus,
    jumpFocus,
    activateMode,
    activateFocused,
    goBack,
    dispose,
  };
}
