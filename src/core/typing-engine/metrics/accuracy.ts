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
 * Calculates Accuracy Percentage (§5.3 — FR-MET-003)
 * Formula: (correct_keystrokes / character_producing_keystrokes) * 100
 * Keystroke-level: a mistake later corrected by backspace still counts against accuracy.
 */
export function calculateAccuracy(
  correctKeystrokes: number,
  characterProducingKeystrokes: number
): number {
  if (characterProducingKeystrokes <= 0) return 100;
  const ratio = correctKeystrokes / characterProducingKeystrokes;
  const clamped = Math.max(0, Math.min(1, ratio));
  return Math.round(clamped * 10000) / 100;
}
