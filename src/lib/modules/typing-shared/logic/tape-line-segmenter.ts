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

/**
 * Tape Mode Line Segmentation Module
 *
 * Headless pure-function module for segmenting word streams into logical horizontal lines
 * split at newline sentinels (`target === '\n'`).
 * Strictly adheres to UNIX philosophy: single responsibility, pure computation,
 * zero DOM/framework dependencies, and 100% testable in any runtime.
 */

export interface TapeLine {
  /** Inclusive start index in the words array */
  readonly startIndex: number;
  /** Exclusive end index in the words array */
  readonly endIndex: number;
}

/**
 * Segments words into logical lines by splitting at newline sentinels (`target === '\n'`).
 * Words with `target === '\n'` act as line terminators and are included as the final element
 * of the line they terminate.
 *
 * @example
 * // words: ["hello", "world", "\n", "foo", "bar"]
 * // -> [{ startIndex: 0, endIndex: 3 }, { startIndex: 3, endIndex: 5 }]
 */
export function segmentIntoTapeLines(
  words: ReadonlyArray<{ readonly target: string }>,
): TapeLine[] {
  const n = words.length;
  if (n === 0) return [];

  const lines: TapeLine[] = [];
  let lineStart = 0;

  for (let i = 0; i < n; i++) {
    if (words[i]?.target === "\n") {
      lines.push({ startIndex: lineStart, endIndex: i + 1 });
      lineStart = i + 1;
    }
  }

  if (lineStart < n) {
    lines.push({ startIndex: lineStart, endIndex: n });
  }

  return lines;
}

/**
 * Binary search lookup: finds which logical line a given word index belongs to.
 * Returns the 0-based line index, or 0 if not found / out of bounds.
 */
export function findLineForWord(
  lines: ReadonlyArray<TapeLine>,
  wordIndex: number,
): number {
  if (lines.length === 0 || wordIndex < 0) return 0;

  let low = 0;
  let high = lines.length - 1;

  while (low <= high) {
    const mid = (low + high) >>> 1;
    const line = lines[mid]!;

    if (wordIndex < line.startIndex) {
      high = mid - 1;
    } else if (wordIndex >= line.endIndex) {
      low = mid + 1;
    } else {
      return mid;
    }
  }

  return 0;
}

