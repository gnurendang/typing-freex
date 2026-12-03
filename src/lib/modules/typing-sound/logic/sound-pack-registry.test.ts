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
  CLICK_PACKS,
  ERROR_PACKS,
  TIME_WARNING_OPTIONS,
  getClickPackById,
  getErrorPackById,
  getAllClickPacks,
  getAllErrorPacks,
  isValidClickPackId,
  isValidErrorPackId,
} from './sound-pack-registry';

describe('sound-pack-registry', () => {
  it('registers all Monkeytype click packs with unique IDs and valid variant counts', () => {
    const ids = new Set<string>();
    for (const pack of CLICK_PACKS) {
      expect(ids.has(pack.id)).toBe(false);
      ids.add(pack.id);
      expect(pack.variants).toBeGreaterThanOrEqual(1);
      expect(pack.category).toBe('click');
      expect(pack.label).toMatch(/^settings\.sound\./);
    }
    expect(CLICK_PACKS.length).toBeGreaterThanOrEqual(25);
  });

  it('registers error packs and time warning options', () => {
    expect(ERROR_PACKS.length).toBe(4);
    expect(TIME_WARNING_OPTIONS.map((o) => o.seconds)).toEqual([1, 3, 5, 10]);
  });

  it('lookup helpers resolve valid packs and return undefined for unknown IDs', () => {
    expect(getClickPackById('nk-creams')?.id).toBe('nk-creams');
    expect(getClickPackById('cherrymx-blue-pbt')?.id).toBe('cherrymx-blue-pbt');
    expect(getClickPackById('unknown')).toBeUndefined();

    expect(getErrorPackById('error-damage')?.id).toBe('error-damage');
    expect(getErrorPackById('unknown')).toBeUndefined();

    expect(isValidClickPackId('tealios-v2')).toBe(true);
    expect(isValidErrorPackId('error-square')).toBe(true);
    expect(getAllClickPacks()).toBe(CLICK_PACKS);
    expect(getAllErrorPacks()).toBe(ERROR_PACKS);
  });
});

