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
  extractRawQuotes,
  isNonEmptyString,
  isPlainObject,
  normalizeManifestEntries,
  parseContentPackJson,
} from './content-pack-guard';

describe('content-pack-guard', () => {
  it('safely parses raw JSON strings including empty, whitespace, BOM-only, and invalid stubs', () => {
    expect(parseContentPackJson('')).toBeNull();
    expect(parseContentPackJson('   \n\t ')).toBeNull();
    expect(parseContentPackJson('\uFEFF   ')).toBeNull();
    expect(parseContentPackJson('not valid json')).toBeNull();
    expect(parseContentPackJson(undefined)).toBeNull();
    expect(parseContentPackJson('{"items":[]}')).toEqual({ items: [] });
    expect(parseContentPackJson('\uFEFF[{"text":"a","source":"b"}]')).toEqual([
      { text: 'a', source: 'b' },
    ]);
  });
  it('validates plain objects and non-empty strings', () => {
    expect(isPlainObject({ a: 1 })).toBe(true);
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(null)).toBe(false);
    expect(isPlainObject('str')).toBe(false);

    expect(isNonEmptyString('hello')).toBe(true);
    expect(isNonEmptyString('  a  ')).toBe(true);
    expect(isNonEmptyString('')).toBe(false);
    expect(isNonEmptyString('   \n\t ')).toBe(false);
    expect(isNonEmptyString(null)).toBe(false);
  });

  it('ignores empty/placeholder quote JSON payloads safely', () => {
    expect(extractRawQuotes(null)).toEqual([]);
    expect(extractRawQuotes(undefined)).toEqual([]);
    expect(extractRawQuotes({})).toEqual([]);
    expect(extractRawQuotes([])).toEqual([]);
    expect(extractRawQuotes({ items: [] })).toEqual([]);
    expect(
      extractRawQuotes([
        null,
        {},
        { text: '', source: 'Author' },
        { text: '   ', source: 'Author' },
        { text: 'Valid text', source: '' },
      ])
    ).toEqual([]);
  });

  it('extracts and trims valid quotes from array or { items } object payloads', () => {
    expect(
      extractRawQuotes([
        { text: '  Hello world. ', source: ' Someone  ' },
        { text: '', source: 'Invalid' },
      ])
    ).toEqual([{ text: 'Hello world.', source: 'Someone' }]);

    expect(
      extractRawQuotes({
        items: [{ text: '  fn main() {} ', source: ' Rust ' }],
      })
    ).toEqual([{ text: 'fn main() {}', source: 'Rust' }]);
  });

  it('normalizes manifest arrays and rejects empty/non-array manifests', () => {
    interface Entry {
      code: string;
    }
    const isEntry = (v: unknown): v is Entry => isPlainObject(v) && isNonEmptyString(v.code);

    expect(normalizeManifestEntries(null, isEntry)).toEqual([]);
    expect(normalizeManifestEntries({}, isEntry)).toEqual([]);
    expect(normalizeManifestEntries([], isEntry)).toEqual([]);
    expect(
      normalizeManifestEntries([{ code: 'en' }, { code: '' }, null, { bad: true }], isEntry)
    ).toEqual([{ code: 'en' }]);
  });
});

