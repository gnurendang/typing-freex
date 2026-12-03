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
 * Pure headless O(1) Pre-Indexed Tile-Box Window Slicer (UNIX Rule of Separation).
 * Zero Svelte, DOM, or store dependencies.
 *
 * Built once per drill mount (`buildTileBoxIndex`), then sliced in O(windowSize)
 * per keystroke without flattening or allocating the entire drill buffer.
 */

import type { WordState } from '../typing-engine/types';
import type { TileBoxItem, TileBoxWindow } from './stage-instruction';

export interface TileBoxSlot {
  readonly index: number;
  readonly wordIndex: number;
  readonly charIndex: number;
  readonly char: string;
  readonly displayLabel: string;
  readonly isSpace: boolean;
}

export interface TileBoxIndex {
  readonly wordStartOffsets: readonly number[];
  readonly slots: readonly TileBoxSlot[];
  readonly totalItems: number;
}

export const EMPTY_TILE_BOX_INDEX: TileBoxIndex = Object.freeze({
  wordStartOffsets: Object.freeze([]),
  slots: Object.freeze([]),
  totalItems: 0,
});

/**
 * Precomputes static linear slot coordinates for a drill's words once on session mount.
 */
export function buildTileBoxIndex(words: readonly WordState[]): TileBoxIndex {
  if (words.length === 0) return EMPTY_TILE_BOX_INDEX;

  const wordStartOffsets: number[] = new Array(words.length);
  const slots: TileBoxSlot[] = [];

  for (let wIdx = 0; wIdx < words.length; wIdx++) {
    const word = words[wIdx]!;
    wordStartOffsets[wIdx] = slots.length;

    for (let cIdx = 0; cIdx < word.target.length; cIdx++) {
      const rawChar = word.target[cIdx] ?? '';
      slots.push({
        index: slots.length,
        wordIndex: wIdx,
        charIndex: cIdx,
        char: rawChar,
        displayLabel: rawChar,
        isSpace: false,
      });
    }

    if (wIdx < words.length - 1) {
      slots.push({
        index: slots.length,
        wordIndex: wIdx,
        charIndex: word.target.length,
        char: ' ',
        displayLabel: '␣',
        isSpace: true,
      });
    }
  }

  return {
    wordStartOffsets,
    slots,
    totalItems: slots.length,
  };
}

function resolveSlotStatus(
  slot: TileBoxSlot,
  words: readonly WordState[],
  currentWordIndex: number,
  currentCharIndex: number,
): TileBoxItem['status'] {
  const word = words[slot.wordIndex];
  if (!word) return 'pending';

  if (slot.isSpace) {
    if (slot.wordIndex === currentWordIndex && currentCharIndex >= word.target.length) {
      return 'active';
    }
    if (slot.wordIndex < currentWordIndex) {
      return word.hasError ? 'incorrect' : 'correct';
    }
    return 'pending';
  }

  if (slot.wordIndex === currentWordIndex && slot.charIndex === currentCharIndex) {
    return 'active';
  }

  const chState = word.chars[slot.charIndex];
  if (
    slot.wordIndex < currentWordIndex ||
    (slot.wordIndex === currentWordIndex && slot.charIndex < currentCharIndex)
  ) {
    return chState?.status === 'incorrect' ? 'incorrect' : 'correct';
  }
  if (chState?.status === 'correct') return 'correct';
  if (chState?.status === 'incorrect') return 'incorrect';
  return 'pending';
}

/**
 * Slices the active paginated tile window in O(windowSize) using a precomputed `TileBoxIndex`.
 */
export function sliceTileBoxWindow(
  index: TileBoxIndex,
  words: readonly WordState[],
  currentWordIndex: number,
  currentCharIndex: number,
  windowSize = 8,
): TileBoxWindow {
  const safeWindow = Math.max(4, Math.min(12, windowSize));
  const totalItems = index.totalItems;

  if (totalItems === 0 || words.length === 0) {
    return {
      items: [],
      activeIndexInWindow: -1,
      pageIndex: 0,
      totalPages: 1,
      totalItems: 0,
      completedItems: 0,
    };
  }

  let activeLinearIndex = 0;
  let foundActive = false;

  if (currentWordIndex >= 0 && currentWordIndex < words.length) {
    const word = words[currentWordIndex]!;
    const wordStart = index.wordStartOffsets[currentWordIndex] ?? 0;

    if (currentCharIndex >= 0 && currentCharIndex < word.target.length) {
      activeLinearIndex = wordStart + currentCharIndex;
      foundActive = true;
    } else if (currentCharIndex >= word.target.length && currentWordIndex < words.length - 1) {
      activeLinearIndex = wordStart + word.target.length;
      foundActive = true;
    }
  }

  if (!foundActive) {
    activeLinearIndex = Math.max(0, totalItems - 1);
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / safeWindow));
  const pageIndex = Math.min(totalPages - 1, Math.floor(activeLinearIndex / safeWindow));
  const start = pageIndex * safeWindow;
  const end = Math.min(totalItems, start + safeWindow);

  const items: TileBoxItem[] = new Array(end - start);
  for (let i = start; i < end; i++) {
    const slot = index.slots[i]!;
    items[i - start] = {
      index: slot.index,
      wordIndex: slot.wordIndex,
      charIndex: slot.charIndex,
      char: slot.char,
      displayLabel: slot.displayLabel,
      isSpace: slot.isSpace,
      status: resolveSlotStatus(slot, words, currentWordIndex, currentCharIndex),
    };
  }

  return {
    items,
    activeIndexInWindow: activeLinearIndex - start,
    pageIndex,
    totalPages,
    totalItems,
    completedItems: foundActive ? activeLinearIndex : totalItems,
  };
}
