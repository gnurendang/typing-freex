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
import fc from 'fast-check';
import { toUnit, formatSpeed, CHARS_PER_WORD } from './units';

describe('Speed Units (§5.10)', () => {
  it('converts WPM to WPM without scaling', () => {
    expect(toUnit(60, 'wpm')).toBe(60);
  });

  it('converts WPM to CPM exactly by multiplying by 5', () => {
    expect(toUnit(60, 'cpm')).toBe(300);
    expect(toUnit(12.5, 'cpm')).toBe(62.5);
  });

  it('satisfies property test: cpm is always 5 * wpm for any non-negative number', () => {
    fc.assert(
      fc.property(fc.float({ min: 0, max: 500, noNaN: true }), (wpm) => {
        const cpm = toUnit(wpm, 'cpm');
        const expected = Math.round(wpm * CHARS_PER_WORD * 100) / 100;
        return Math.abs(cpm - expected) < 1e-5;
      })
    );
  });

  it('formats speed with correct suffix and formatting', () => {
    expect(formatSpeed(60, 'wpm')).toBe('60 WPM');
    expect(formatSpeed(60, 'cpm')).toBe('300 CPM');
  });
});
