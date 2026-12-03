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
import type { WordState } from '@/core/typing-engine';
import {
  buildTileBoxIndex,
  EMPTY_TILE_BOX_INDEX,
  sliceTileBoxWindow,
} from '../tile-box-index';
import { buildTileBoxWindow } from '../stage-instruction';

function makeWords(tokens: readonly string[]): WordState[] {
  return tokens.map((target) => ({
    target,
    chars: Array.from(target).map((char) => ({ char, status: 'untyped' as const })),
    extraChars: [],
    isCompleted: false,
    hasError: false,
  }));
}

describe('tile-box-index (O(1) pre-indexed slicer)', () => {
  it('handles empty drill buffers safely', () => {
    const idx = buildTileBoxIndex([]);
    expect(idx).toBe(EMPTY_TILE_BOX_INDEX);
    expect(sliceTileBoxWindow(idx, [], 0, 0, 8)).toEqual({
      items: [],
      activeIndexInWindow: -1,
      pageIndex: 0,
      totalPages: 1,
      totalItems: 0,
      completedItems: 0,
    });
  });

  it('indexes multi-word drills with space separators and tracks active char/space accurately', () => {
    const words = makeWords(['ff', 'jj', 'fj', 'jf', 'fff']);
    // Mark first word typed with one error on index 1
    words[0] = {
      ...words[0]!,
      isCompleted: true,
      hasError: true,
      chars: [
        { char: 'f', status: 'correct' },
        { char: 'f', status: 'incorrect' },
      ],
    };
    words[1] = {
      ...words[1]!,
      chars: [
        { char: 'j', status: 'correct' },
        { char: 'j', status: 'untyped' },
      ],
    };

    const index = buildTileBoxIndex(words);
    // Lengths: 2 + 1(sp) + 2 + 1(sp) + 2 + 1(sp) + 2 + 1(sp) + 3 = 15
    expect(index.totalItems).toBe(15);
    expect(index.wordStartOffsets).toEqual([0, 3, 6, 9, 12]);

    // Cursor on word 1, char 1 (linear index 4)
    const winChar = sliceTileBoxWindow(index, words, 1, 1, 8);
    expect(winChar.pageIndex).toBe(0);
    expect(winChar.totalPages).toBe(2);
    expect(winChar.activeIndexInWindow).toBe(4);
    expect(winChar.completedItems).toBe(4);
    expect(winChar.items.map((item) => item.status)).toEqual([
      'correct',
      'incorrect',
      'incorrect', // space after errored word 0
      'correct',
      'active',
      'pending',
      'pending',
      'pending',
    ]);
    expect(buildTileBoxWindow(words, 1, 1, 8, index)).toEqual(winChar);

    // Cursor on space after word 2 (linear index 8 -> page 1)
    const winSpace = sliceTileBoxWindow(index, words, 2, 2, 8);
    expect(winSpace.pageIndex).toBe(1);
    expect(winSpace.activeIndexInWindow).toBe(0);
    expect(winSpace.items[0]?.isSpace).toBe(true);
    expect(winSpace.items[0]?.displayLabel).toBe('␣');
    expect(winSpace.items[0]?.status).toBe('active');
    expect(winSpace.items.length).toBe(7); // items 8..14
  });

  it('handles non-spaced continuous drills (e.g., Level 1 Sub-level 1 ffffffff)', () => {
    const words = makeWords(['ffffffffffff']);
    const index = buildTileBoxIndex(words);
    expect(index.totalItems).toBe(12);
    expect(index.wordStartOffsets).toEqual([0]);

    const page2 = sliceTileBoxWindow(index, words, 0, 9, 8);
    expect(page2.pageIndex).toBe(1);
    expect(page2.totalPages).toBe(2);
    expect(page2.activeIndexInWindow).toBe(1);
    expect(page2.items.length).toBe(4);

    // Past end of last word clamps cleanly to final tile
    const finished = sliceTileBoxWindow(index, words, 0, 12, 8);
    expect(finished.pageIndex).toBe(1);
    expect(finished.completedItems).toBe(12);
  });
});
