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
 * Pure headless Caret Snap vs Glide Policy.
 * Determines deterministically when WordStream must snap the caret immediately (`0ms`)
 * vs animate smoothly along keystrokes.
 *
 * Zero Svelte, DOM, or store dependencies (UNIX Rule of Separation).
 */

import type { CaretVisualStyle, SmoothCaretSpeed } from '@/core/caret';

export interface CaretPlacementSnapshot {
  readonly hasPlacedOnce: boolean;
  readonly wordIndex: number;
  readonly charIndex: number;
  readonly firstWordTarget: string | null;
  readonly wordsLength: number;
  readonly caretStyle: CaretVisualStyle;
  readonly smoothSpeed: SmoothCaretSpeed;
  readonly showCaret: boolean;
  readonly resetKey: number;
}

export interface CaretPlacementTransitionFlags {
  readonly forceImmediate?: boolean;
  readonly windowSlid?: boolean;
}

/**
 * Returns `true` when the caret should teleport immediately (`0ms`) rather than glide:
 * - First paint (`!prev.hasPlacedOnce`)
 * - Explicit relayout (resize, font load, typography/tape/visibleLines change)
 * - Sliding DOM window shift (`windowStart !== prevWindowStart`)
 * - Session reset (`resetKey` changed)
 * - Caret style, smooth speed, or visibility restoration
 * - Jump back to `(0, 0)` from deeper in a test or replaced wordset
 *   (while preserving smooth Backspace glide from `(0, 1) -> (0, 0)`).
 */
export function detectCaretImmediateSnap(
  prev: CaretPlacementSnapshot | null,
  next: Omit<CaretPlacementSnapshot, 'hasPlacedOnce'>,
  flags?: CaretPlacementTransitionFlags,
): boolean {
  if (!prev || !prev.hasPlacedOnce) return true;
  if (flags?.forceImmediate || flags?.windowSlid) return true;
  if (prev.resetKey !== next.resetKey) return true;
  if (prev.caretStyle !== next.caretStyle) return true;
  if (prev.smoothSpeed !== next.smoothSpeed) return true;
  if (!prev.showCaret && next.showCaret) return true;

  if (next.wordIndex === 0 && next.charIndex === 0) {
    const isSingleBackspaceToOrigin =
      prev.wordIndex === 0 &&
      prev.charIndex === 1 &&
      prev.firstWordTarget === next.firstWordTarget &&
      prev.wordsLength === next.wordsLength;
    const isUnchangedOrigin =
      prev.wordIndex === 0 &&
      prev.charIndex === 0 &&
      prev.firstWordTarget === next.firstWordTarget;
    if (!isSingleBackspaceToOrigin && !isUnchangedOrigin) {
      return true;
    }
  }

  return false;
}
