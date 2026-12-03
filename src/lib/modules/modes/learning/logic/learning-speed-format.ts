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
 * Pure headless speed conversion & unit label helpers for Learning Mode.
 * Zero Svelte, DOM, or store dependencies (UNIX Rule of Separation).
 *
 * Canonical SQLite progress (`best_wpm`) and curriculum thresholds (`minWpm`, `starWpm`)
 * remain strictly in WPM (Linus's Law: Single Source of Truth). Conversion to CPM
 * occurs solely at the presentation boundary (`1 WPM = 5 CPM`).
 */
import { toUnit, type SpeedUnit } from '@/core/typing-engine';

/**
 * Converts a canonical WPM value to a rounded integer in the active SpeedUnit.
 */
export function convertLearningSpeed(wpm: number, unit: SpeedUnit): number {
  if (!Number.isFinite(wpm) || wpm <= 0) return 0;
  return Math.round(toUnit(wpm, unit));
}

/**
 * Resolves the canonical i18n unit label key (`unit.wpm` | `unit.cpm`).
 */
export function resolveSpeedUnitLabelKey(unit: SpeedUnit): 'unit.wpm' | 'unit.cpm' {
  return unit === 'cpm' ? 'unit.cpm' : 'unit.wpm';
}

