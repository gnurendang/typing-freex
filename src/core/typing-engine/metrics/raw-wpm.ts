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

import { CHARS_PER_WORD } from './units';

/**
 * Calculates Raw Words Per Minute (§5.3 — FR-MET-002)
 * Formula: (character_producing_keystrokes / 5) / (T_active_seconds / 60)
 * Counts all character-producing keypresses (correct or incorrect), excluding control keys.
 */
export function calculateRawWpm(
  characterProducingKeystrokes: number,
  activeSeconds: number
): number {
  if (activeSeconds <= 0) return 0;
  const minutes = activeSeconds / 60;
  const words = characterProducingKeystrokes / CHARS_PER_WORD;
  const rawWpm = words / minutes;
  return Math.max(0, Math.round(rawWpm * 100) / 100);
}
