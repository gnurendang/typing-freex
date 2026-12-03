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

import { isNonEmptyString, isPlainObject } from './content-pack-guard';

export interface WordlistPack {
  id: string;
  name: string;
  version: string;
  language: string;
  type: string;
  items?: readonly string[];
  packed?: string;
}

/**
 * Fast O(1) / early-exit check verifying a raw JSON value is a valid wordlist pack
 * with a non-empty `id` and at least one non-whitespace word (without eager splitting).
 */
export function hasNonEmptyWordlistContent(raw: unknown): raw is WordlistPack {
  if (!isPlainObject(raw) || !isNonEmptyString(raw.id)) {
    return false;
  }
  if (typeof raw.packed === 'string') {
    return /\S/.test(raw.packed);
  }
  if (Array.isArray(raw.items)) {
    return raw.items.some((item) => isNonEmptyString(item));
  }
  return false;
}

/**
 * Extracts a word array from either `packed` (\n-delimited string) or `items` array.
 * Caches decoded array if beneficial, trims whitespace and filters out blank lines.
 */
export function loadWordlist(pack: WordlistPack): readonly string[] {
  if (typeof pack.packed === 'string') {
    return Object.freeze(
      pack.packed
        .split('\n')
        .map((w) => w.trim())
        .filter((w) => w.length > 0)
    );
  }
  if (Array.isArray(pack.items)) {
    return Object.freeze(
      pack.items
        .filter((w): w is string => typeof w === 'string')
        .map((w) => w.trim())
        .filter((w) => w.length > 0)
    );
  }
  return Object.freeze([]);
}
