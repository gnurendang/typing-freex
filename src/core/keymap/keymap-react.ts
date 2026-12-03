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
 * Headless pure-function helper for Keymap React Mode pulse.
 * Evaluates keypress correctness for keymap pulse without DOM/Svelte dependencies.
 */

export interface ReactPulseResult {
  readonly code: string;
  readonly isCorrect: boolean;
}

export interface KeypressPayload {
  readonly code: string;
  readonly key: string;
}

/**
 * Resolves whether a keypress in Keymap React mode was correct or an error.
 *
 * @param event - The keypress event or payload containing code and key.
 * @param expected - The next expected character (or null if none/zen).
 * @param mode - The current typing mode (e.g. 'zen', 'words', 'time').
 */
export function evaluateReactPulse(
  event: KeypressPayload,
  expected: string | null,
  mode: string,
): ReactPulseResult {
  const isCorrect =
    mode === 'zen' ||
    expected === null ||
    (event.key === 'Enter' ? expected === '\n' : event.key === expected);

  return {
    code: event.code,
    isCorrect,
  };
}

