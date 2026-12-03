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

import type { SpeedUnit } from '../types';

export const CHARS_PER_WORD = 5 as const;

/**
 * Converts a standard WPM value to the target SpeedUnit.
 * Standard formula: 1 WPM = 5 CPM.
 */
export function toUnit(wpm: number, unit: SpeedUnit): number {
  if (unit === 'cpm') {
    return Math.round(wpm * CHARS_PER_WORD * 100) / 100;
  }
  return Math.round(wpm * 100) / 100;
}

/**
 * Formats a speed value into a localized string with unit suffix.
 */
export function formatSpeed(wpm: number, unit: SpeedUnit, locale: string = 'en'): string {
  const value = toUnit(wpm, unit);
  const formattedNum = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  }).format(value);

  const suffix = unit.toUpperCase();
  return `${formattedNum} ${suffix}`;
}
