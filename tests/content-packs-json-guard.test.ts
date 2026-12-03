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
  guardEmptyContentPackJson,
  isContentPackJsonId,
} from '../scripts/vite-content-packs-json-guard';

describe('content-packs-json-guard (Vite plugin)', () => {
  it('matches only content-packs JSON module IDs and ignores raw/url/locales/node_modules', () => {
    expect(
      isContentPackJsonId('/repo/content-packs/quotes/ES/future.json')
    ).toBe(true);
    expect(
      isContentPackJsonId('C:\\repo\\content-packs\\tech\\CODE\\planned.json')
    ).toBe(true);
    expect(
      isContentPackJsonId('/repo/content-packs/wordlists/languages/_list.json')
    ).toBe(true);

    expect(isContentPackJsonId('/repo/content-packs/quotes/EN/a.json?raw')).toBe(false);
    expect(isContentPackJsonId('/repo/content-packs/quotes/EN/a.json?url')).toBe(false);
    expect(isContentPackJsonId('/repo/src/locales/en/common.json')).toBe(false);
    expect(isContentPackJsonId('/repo/node_modules/pkg/content-packs/a.json')).toBe(false);
    expect(isContentPackJsonId('/repo/content-packs/readme.md')).toBe(false);
  });

  it('converts empty, whitespace-only, and BOM-only content-packs JSON into ESM JS modules', () => {
    expect(
      guardEmptyContentPackJson('', '/repo/content-packs/quotes/ES/future.json')
    ).toEqual({ code: 'export default null;', map: null, moduleType: 'js' });

    expect(
      guardEmptyContentPackJson('   \n\t  ', '/repo/content-packs/tech/CODE/future.json')
    ).toEqual({ code: 'export default null;', map: null, moduleType: 'js' });

    expect(
      guardEmptyContentPackJson('\uFEFF \n', '/repo/content-packs/wordlists/languages/fr/future.json')
    ).toEqual({ code: 'export default null;', map: null, moduleType: 'js' });

    expect(
      guardEmptyContentPackJson('', '/repo/content-packs/quotes/_list.json')
    ).toEqual({ code: 'export default [];', map: null, moduleType: 'js' });
  });

  it('passes non-empty content-packs JSON and external JSON through untouched', () => {
    expect(
      guardEmptyContentPackJson('[{"text":"hi","source":"me"}]', '/repo/content-packs/quotes/EN/a.json')
    ).toBeUndefined();
    expect(
      guardEmptyContentPackJson('{}', '/repo/content-packs/quotes/ES/stub.json')
    ).toBeUndefined();
    expect(
      guardEmptyContentPackJson('', '/repo/src/locales/en/common.json')
    ).toBeUndefined();
  });
});

