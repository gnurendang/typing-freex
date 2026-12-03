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
  TIME_REFILL_BATCH_SIZE,
  TIME_REFILL_LOOKAHEAD_THRESHOLD,
  needsTimeRefill,
  generateTimeRefillText,
} from './time-refill';

describe('time-refill pure generator', () => {
  it('returns true when remaining words drop to or below threshold', () => {
    expect(needsTimeRefill(0, 0)).toBe(true);
    expect(needsTimeRefill(20, 60)).toBe(true);
    expect(needsTimeRefill(21, 60)).toBe(true);
    expect(needsTimeRefill(120, 160, TIME_REFILL_LOOKAHEAD_THRESHOLD)).toBe(true);
  });

  it('returns false when remaining words exceed threshold', () => {
    expect(needsTimeRefill(19, 60)).toBe(false);
    expect(needsTimeRefill(0, 160)).toBe(false);
    expect(needsTimeRefill(119, 160, TIME_REFILL_LOOKAHEAD_THRESHOLD)).toBe(false);
  });

  it('generates requested batch size deterministically and differs by seed', () => {
    const wordlist = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot'];
    const batchA = generateTimeRefillText(wordlist, TIME_REFILL_BATCH_SIZE, 1001);
    const batchASame = generateTimeRefillText(wordlist, TIME_REFILL_BATCH_SIZE, 1001);
    const batchB = generateTimeRefillText(wordlist, TIME_REFILL_BATCH_SIZE, 1002);

    const wordsA = batchA.split(' ');
    const wordsB = batchB.split(' ');

    expect(wordsA).toHaveLength(TIME_REFILL_BATCH_SIZE);
    expect(wordsB).toHaveLength(TIME_REFILL_BATCH_SIZE);
    expect(batchA).toBe(batchASame);
    expect(batchA).not.toBe(batchB);
  });

  it('returns empty string for empty wordlist or non-positive batch size', () => {
    expect(generateTimeRefillText([], 60, 1)).toBe('');
    expect(generateTimeRefillText(['word'], 0, 1)).toBe('');
    expect(generateTimeRefillText(['word'], -5, 1)).toBe('');
  });

  it('supports punctuation and numbers flags', () => {
    const wordlist = ['alpha', 'bravo', 'charlie'];
    const generated = generateTimeRefillText(wordlist, 120, 42, true, true);
    const tokens = generated.split(' ');

    expect(tokens).toHaveLength(120);
    expect(tokens.some((w) => /\d/.test(w))).toBe(true);
    expect(tokens.some((w) => /[.,!?;:]$/.test(w))).toBe(true);
  });
});
