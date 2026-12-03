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
import type { QuoteLengthFilter } from '../types';

export interface QuoteItem {
  id: string;
  text: string;
  source: string;
  length?: number;
}

export function classifyQuoteLength(charCount: number): QuoteLengthFilter {
  if (charCount <= 100) return 'short';
  if (charCount <= 250) return 'medium';
  if (charCount <= 600) return 'long';
  return 'thicc';
}

export function pickQuote(
  quotes: readonly QuoteItem[],
  seed: number,
  lengthFilter: QuoteLengthFilter = 'all'
): QuoteItem {
  if (quotes.length === 0) {
    throw new Error('No quotes available');
  }
  const filtered =
    lengthFilter === 'all'
      ? quotes
      : quotes.filter((q) => classifyQuoteLength(q.text.length) === lengthFilter);

  const pool = filtered.length > 0 ? filtered : quotes;
  const prng = new Mulberry32(seed);
  return prng.pick(pool);
}
