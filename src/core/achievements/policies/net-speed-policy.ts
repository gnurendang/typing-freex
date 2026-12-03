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
 * Stage 2.5 — Pure Net Speed & Session Integrity Policy
 * Single Source of Truth enforcing pure Net WPM/CPM evaluation and anti-mash
 * legitimacy gates across all Achievement & Advancement evaluators.
 * Zero Svelte, DOM, store, or rawWpm dependencies.
 */

import { STANDARD_COMPETITIVE_MODES } from '../mission-eligibility';

/** Minimum active duration (seconds) required for competitive progression */
export const MIN_LEGITIMATE_DURATION_SECONDS = 5;

/** Minimum pure Net WPM required so zero-word key-mashing cannot score progress */
export const MIN_LEGITIMATE_NET_WPM = 1;

/** Minimum typing accuracy (%) required so random key-mashing is rejected */
export const MIN_LEGITIMATE_ACCURACY = 50;

export interface NetSpeedSessionInput {
  readonly mode: string;
  readonly durationSeconds: number;
  readonly wpm: number;
  readonly accuracy: number;
}

/**
 * Sanitizes canonical Net WPM to a non-negative finite number.
 * Evaluators must use this value exclusively — never Raw WPM/CPM.
 */
export function resolvePureNetWpm(wpm: number): number {
  if (!Number.isFinite(wpm)) return 0;
  return Math.max(0, wpm);
}

/**
 * Verifies real typing output (anti-mash accuracy and minimum Net speed floor)
 * without restricting mode. Used by Custom/exploration guards.
 */
export function hasRealTypingActivity(wpm: number, accuracy: number): boolean {
  if (!Number.isFinite(accuracy) || accuracy < MIN_LEGITIMATE_ACCURACY) {
    return false;
  }
  return resolvePureNetWpm(wpm) >= MIN_LEGITIMATE_NET_WPM;
}

/**
 * Canonical legitimacy gate for competitive mode progression (time, words, quote, tech).
 * Rejects short tests (< 5s), near-zero Net WPM, and chaotic key-mashing (< 50% accuracy).
 */
export function isLegitimateCompetitiveSession(input: NetSpeedSessionInput): boolean {
  if (!STANDARD_COMPETITIVE_MODES.includes(input.mode)) {
    return false;
  }
  if (
    !Number.isFinite(input.durationSeconds) ||
    input.durationSeconds < MIN_LEGITIMATE_DURATION_SECONDS
  ) {
    return false;
  }
  return hasRealTypingActivity(input.wpm, input.accuracy);
}
