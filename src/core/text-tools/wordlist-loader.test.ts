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
  hasNonEmptyWordlistContent,
  loadWordlist,
  type WordlistPack,
} from './wordlist-loader';

describe('loadWordlist', () => {
  it('decodes packed newline-delimited words into frozen array', () => {
    const pack: WordlistPack = {
      id: 'test-pack',
      name: 'Test Pack',
      version: '1.0.0',
      language: 'en',
      type: 'wordlist',
      packed: 'apple\nbanana\ncherry\n\ndate\n',
    };

    const words = loadWordlist(pack);
    expect(words).toEqual(['apple', 'banana', 'cherry', 'date']);
    expect(Object.isFrozen(words)).toBe(true);
  });

  it('falls back to items array if packed is not provided', () => {
    const pack: WordlistPack = {
      id: 'test-pack',
      name: 'Test Pack',
      version: '1.0.0',
      language: 'en',
      type: 'wordlist',
      items: ['alpha', 'beta', 'gamma'],
    };

    const words = loadWordlist(pack);
    expect(words).toEqual(['alpha', 'beta', 'gamma']);
  });

  it('returns empty array when neither packed nor items exists', () => {
    const pack: WordlistPack = {
      id: 'empty-pack',
      name: 'Empty Pack',
      version: '1.0.0',
      language: 'en',
      type: 'wordlist',
    };

    const words = loadWordlist(pack);
    expect(words).toEqual([]);
  });

  it('detects empty or placeholder wordlist packs cleanly', () => {
    expect(hasNonEmptyWordlistContent(null)).toBe(false);
    expect(hasNonEmptyWordlistContent({})).toBe(false);
    expect(hasNonEmptyWordlistContent([])).toBe(false);
    expect(hasNonEmptyWordlistContent({ id: 'future', packed: '' })).toBe(false);
    expect(hasNonEmptyWordlistContent({ id: 'future', packed: '  \n\t ' })).toBe(false);
    expect(hasNonEmptyWordlistContent({ id: 'future', items: [] })).toBe(false);
    expect(hasNonEmptyWordlistContent({ id: 'future', items: ['', '   '] })).toBe(false);
    expect(hasNonEmptyWordlistContent({ id: '', packed: 'word' })).toBe(false);

    expect(hasNonEmptyWordlistContent({ id: 'en', packed: 'the\nand' })).toBe(true);
    expect(hasNonEmptyWordlistContent({ id: 'en', items: ['the'] })).toBe(true);
  });
});
