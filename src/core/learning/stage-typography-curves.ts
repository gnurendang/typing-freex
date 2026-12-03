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
 * Pure Data & WCAG 2.2 AA Bounds for Learning Mode Dynamic Stage Typography.
 * Zero Svelte, DOM, or store dependencies (UNIX Rule of Separation).
 *
 * Calibrated mathematically across 720p, 900p, 1080p, and 1440p viewports so
 * cardless `sentence_stage` sub-levels (`phrase_rhythm`, `sentence_precision`,
 * `speed_stamina`, `mastery_check`) remain comfortably large (~29-40px) with
 * zero vertical overflow or scrollbar conflicts inside the 100dvh 3-zone arena.
 */

export type StageTypographyTier =
  | 'intro_discovery'
  | 'tile_isolation'
  | 'tile_pattern'
  | 'word_foundation'
  | 'word_fluency'
  | 'phrase_rhythm'
  | 'sentence_precision'
  | 'speed_stamina'
  | 'mastery_check';

export type StageContentDomain =
  | 'standard'
  | 'shift'
  | 'numeric'
  | 'coding'
  | 'career'
  | 'elite';

export interface StageTierCurve {
  readonly minRem: number;
  readonly maxRem: number;
  readonly baseRem: number;
  readonly vwCoeff: number;
  readonly dvhCoeff: number;
  readonly lineHeightRatio: number;
}

/** WCAG 2.2 AA absolute minimum comfortable arena reading floor (20px at 16px root). */
export const LEARNING_WCAG_MIN_FLOOR_REM = 1.25;

/** WCAG 2.2 AA comfortable floor for cardless sentence/paragraph sub-levels (24px at 16px root). */
export const LEARNING_CARDLESS_WCAG_FLOOR_REM = 1.5;

/** Maximum safe arena font ceiling to prevent 3-line overflow even on 4K displays. */
export const LEARNING_MAX_CEILING_REM = 3.25;

export const STAGE_TIER_CURVES: Readonly<Record<StageTypographyTier, StageTierCurve>> = Object.freeze({
  intro_discovery: Object.freeze({
    minRem: 1.5,
    maxRem: 2.1875,
    baseRem: 0.92,
    vwCoeff: 1.7,
    dvhCoeff: 1.7,
    lineHeightRatio: 1.32,
  }),
  tile_isolation: Object.freeze({
    minRem: 1.75,
    maxRem: 3.0,
    baseRem: 1.0,
    vwCoeff: 2.55,
    dvhCoeff: 2.8,
    lineHeightRatio: 1.15,
  }),
  tile_pattern: Object.freeze({
    minRem: 1.625,
    maxRem: 2.75,
    baseRem: 0.95,
    vwCoeff: 2.3,
    dvhCoeff: 2.5,
    lineHeightRatio: 1.15,
  }),
  word_foundation: Object.freeze({
    minRem: 1.625,
    maxRem: 2.5,
    baseRem: 0.95,
    vwCoeff: 2.15,
    dvhCoeff: 2.35,
    lineHeightRatio: 1.42,
  }),
  word_fluency: Object.freeze({
    minRem: 1.5,
    maxRem: 2.3125,
    baseRem: 0.9,
    vwCoeff: 1.95,
    dvhCoeff: 2.15,
    lineHeightRatio: 1.42,
  }),
  phrase_rhythm: Object.freeze({
    minRem: 1.625,
    maxRem: 2.5,
    baseRem: 0.96,
    vwCoeff: 2.05,
    dvhCoeff: 2.28,
    lineHeightRatio: 1.46,
  }),
  sentence_precision: Object.freeze({
    minRem: 1.5625,
    maxRem: 2.375,
    baseRem: 0.92,
    vwCoeff: 1.92,
    dvhCoeff: 2.15,
    lineHeightRatio: 1.46,
  }),
  speed_stamina: Object.freeze({
    minRem: 1.5,
    maxRem: 2.25,
    baseRem: 0.88,
    vwCoeff: 1.8,
    dvhCoeff: 2.02,
    lineHeightRatio: 1.48,
  }),
  mastery_check: Object.freeze({
    minRem: 1.5,
    maxRem: 2.25,
    baseRem: 0.88,
    vwCoeff: 1.8,
    dvhCoeff: 2.02,
    lineHeightRatio: 1.48,
  }),
});
