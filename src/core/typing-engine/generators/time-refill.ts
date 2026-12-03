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
 * Default refill configuration for time mode.
 * Words are generated in batches; a refill is triggered when the cursor
 * approaches the end of the current buffer.
 */
export const TIME_REFILL_BATCH_SIZE = 60;
export const TIME_REFILL_LOOKAHEAD_THRESHOLD = 40;

/**
 * Pure function: determines whether the buffer needs more words.
 * Returns true when the remaining untyped words drop below or equal the threshold.
 *
 * @param currentWordIndex - Current word the user is typing
 * @param totalWords - Total words currently in the buffer
 * @param threshold - Minimum remaining words before triggering refill
 */
export function needsTimeRefill(
  currentWordIndex: number,
  totalWords: number,
  threshold: number = TIME_REFILL_LOOKAHEAD_THRESHOLD
): boolean {
  if (totalWords <= 0) return true;
  return totalWords - currentWordIndex <= threshold;
}

/**
 * Pure function: generates additional words for time mode refill.
 * Uses an incremented seed to produce a different but deterministic batch.
 *
 * @param wordList - Source wordlist
 * @param batchSize - Number of words to generate
 * @param seed - Seed for deterministic PRNG (should be incremented per batch)
 * @param punctuation - Whether to include punctuation
 * @param numbers - Whether to include numbers
 * @returns Space-separated string of new words
 */
export function generateTimeRefillText(
  wordList: readonly string[],
  batchSize: number = TIME_REFILL_BATCH_SIZE,
  seed: number = Date.now(),
  punctuation: boolean = false,
  numbers: boolean = false
): string {
  if (batchSize <= 0) return '';
  return generateWordsText(wordList, batchSize, seed, punctuation, numbers);
}
