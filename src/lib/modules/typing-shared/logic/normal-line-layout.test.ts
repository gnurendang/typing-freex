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

import { describe, it, expect } from 'vitest';
import {
  groupBoxesIntoVisualLines,
  computeNormalLayout,
} from './normal-line-layout';

describe('normal-line-layout (pure headless layout engine)', () => {
  it('groups word boxes into distinct visual lines across xs..xl scales', () => {
    const boxes = [
      { offsetTop: 0, offsetHeight: 28 },
      { offsetTop: 2, offsetHeight: 28 },
      { offsetTop: 38, offsetHeight: 28 },
      { offsetTop: 39, offsetHeight: 28 },
      { offsetTop: 76, offsetHeight: 28 },
      { offsetTop: 0, offsetHeight: 0 }, // invisible break ignored
    ];

    const lines = groupBoxesIntoVisualLines(boxes, 10);
    expect(lines).toEqual([
      { top: 0, bottom: 30 },
      { top: 38, bottom: 67 },
      { top: 76, bottom: 104 },
    ]);
  });

  it('computes centered scrolling and exact viewportHeight when next line exists', () => {
    const lines = [
      { top: 0, bottom: 56 },
      { top: 66, bottom: 122 },
      { top: 132, bottom: 188 },
      { top: 198, bottom: 254 },
      { top: 264, bottom: 320 },
      { top: 330, bottom: 386 },
    ];

    const layout = computeNormalLayout({
      lines,
      measuredTop: 0,
      measuredStep: 66,
      streamLineHeight: 56,
      firstWordHeight: 56,
      visibleLines: 3,
      hasActiveWord: true,
      activeChar: {
        charLeft: 120,
        charTop: 134,
        charWidth: 24,
        charHeight: 54,
        isOverflow: false,
      },
    });

    expect(layout.activeLine).toBe(2);
    expect(layout.scrollY).toBe(66);
    expect(layout.viewportHeight).toBe(196); // lines[4] top 264 - lines[1] top 66 = 198 - 2 = 196
    expect(layout.caretX).toBe(120);
    expect(layout.caretH).toBe(Math.round(54 * 0.85));
  });

  it('falls back deterministically in JSDOM/0-height environments', () => {
    const layout = computeNormalLayout({
      lines: [],
      measuredTop: 0,
      measuredStep: 52,
      streamLineHeight: 44,
      firstWordHeight: 44,
      visibleLines: 5,
      hasActiveWord: false,
      activeChar: null,
    });

    expect(layout.viewportHeight).toBe(52 * 4 + 44 + 14);
    expect(layout.scrollY).toBe(0);
  });
});
