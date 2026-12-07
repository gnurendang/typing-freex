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
 * Stage 2c — Pure Keyboard & Focus Navigation Guard (`mode-select-navigation.ts`).
 * Prevents modal/menu keystroke bleed and Back-button Enter activation races.
 * Zero Svelte, DOM, or store dependencies.
 */

import type {
  ModeSelectKeyCommand,
  ModeSelectKeyInput,
} from '../types/mode-select.types';

export function resolveNextModeIndex(
  currentIndex: number,
  delta: -1 | 1,
  totalModes: number,
): number {
  if (totalModes <= 0) return 0;
  const safeCurrent = ((currentIndex % totalModes) + totalModes) % totalModes;
  return (safeCurrent + delta + totalModes) % totalModes;
}

export function classifyModeSelectKeyEvent(
  input: ModeSelectKeyInput,
  totalModes: number,
): ModeSelectKeyCommand {
  if (
    input.defaultPrevented ||
    input.isComposing ||
    input.ctrlKey ||
    input.metaKey ||
    input.altKey ||
    input.hasBlockingOverlay ||
    input.isFormControlFocused ||
    totalModes <= 0
  ) {
    return { type: 'none' };
  }

  if (input.key === 'ArrowDown' || input.key === 'ArrowRight') {
    return { type: 'move', delta: 1 };
  }

  if (input.key === 'ArrowUp' || input.key === 'ArrowLeft') {
    return { type: 'move', delta: -1 };
  }

  if (input.key === 'Home') {
    return { type: 'jump', index: 0 };
  }

  if (input.key === 'End') {
    return { type: 'jump', index: totalModes - 1 };
  }

  if (input.key === 'Enter' || input.key === ' ') {
    if (input.isBackButtonFocused) {
      return { type: 'none' };
    }
    return { type: 'activate_focused' };
  }

  if (input.key === 'Escape') {
    return { type: 'back' };
  }

  return { type: 'none' };
}
