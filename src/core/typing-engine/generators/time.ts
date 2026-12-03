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

import { generateWordsText } from './words';

/**
 * For Time mode, generates an initial buffer of words (e.g. 100 words),
 * which can be extended lazily as the user approaches the end.
 */
export function generateTimeText(
  wordList: readonly string[],
  timeSeconds: number,
  seed: number,
  punctuation: boolean = false,
  numbers: boolean = false
): string {
  // Approximate words needed based on a fast typist (e.g. 180 WPM max ceiling)
  // 60 seconds -> ~180 words, 30s -> ~90 words, 15s -> ~50 words.
  const estimatedWords = Math.max(60, Math.ceil((timeSeconds / 60) * 160));
  return generateWordsText(wordList, estimatedWords, seed, punctuation, numbers);
}
