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

import { Mulberry32 } from '../prng';

export function generateWordsText(
  wordList: readonly string[],
  count: number,
  seed: number,
  punctuation: boolean = false,
  numbers: boolean = false
): string {
  if (wordList.length === 0) return '';
  const prng = new Mulberry32(seed);
  const selected: string[] = [];

  for (let i = 0; i < count; i++) {
    let word: string;

    if (numbers && prng.next() < 0.15) {
      word = String(prng.nextInt(1, 9999));
    } else {
      word = prng.pick(wordList);
    }

    if (punctuation && prng.next() < 0.2) {
      const punct = prng.pick([',', '.', '!', '?', ';', ':']);
      word = `${word}${punct}`;
    }

    selected.push(word);
  }

  return selected.join(' ');
}
