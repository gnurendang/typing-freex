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
 * Stage 1 — Pure Anthropometric Constants & Keymap Unit Ratios.
 * Zero geometry-solver, DOM, SVG, or Svelte dependencies (UNIX Rule of Separation).
 *
 * Calibrated from real human hand dorsal anthropometry:
 * - Middle finger length / palm length ≈ 0.79
 * - Relative digit lengths: middle (1.00) > ring (0.93) ≈ index (0.91) > pinky (0.72) > thumb (0.68)
 * - Phalanx ratios (knuckle -> PIP -> DIP -> tip):
 *   3-phalanx digits: 0.45 / 0.30 / 0.25 (PIP at 0.45, DIP at 0.75)
 *   Thumb (1st MCP -> IP -> tip): 0.54 / 0.46 (IP at 0.54, distal tuft guide at 0.84)
 */

import type { FingerId } from '../../hand-guide/finger-map';

/** Canonical gap-to-unit ratio matching Keymap.svelte (`3px / 26px`). */
export const KEYMAP_GAP_RATIO = 3 / 26;

/**
 * Phalanx joint positions along the knuckle->tip axis shared by the pose solver.
 */
export const PHALANX_RATIOS = {
  finger: { pip: 0.45, dip: 0.75 },
  thumb: { pip: 0.54, dip: 0.84 },
} as const;

/** Anthropometric proximal finger widths in keycap units (`u`). */
export const FINGER_WIDTH_U: Readonly<Record<FingerId, number>> = {
  l_pinky: 0.39,
  l_ring: 0.46,
  l_middle: 0.51,
  l_index: 0.48,
  l_thumb: 0.58,
  r_thumb: 0.58,
  r_index: 0.48,
  r_middle: 0.51,
  r_ring: 0.46,
  r_pinky: 0.39,
};

/** Width taper factors at MCP base, PIP, DIP, and distal tip. */
export const FINGER_TAPER_FACTORS = {
  base: 0.50,
  pip: 0.43,
  dip: 0.37,
  tip: 0.30,
} as const;

/** Natural resting vertical offset from home key center (`yU`) for calm home-row poise. */
export const IDLE_TIP_OFFSET_Y_U = {
  pinky: 0.42,
  ring: -0.10,
  middle: -0.32,
  index: -0.06,
  thumb: -0.06,
} as const;

/**
 * Minimum off-home reach magnitude (`u`) before subtle coupled MCP knuckle glide engages.
 * Keeps home-row and short reaches 100% motionless (`0.000u` wobble).
 */
export const CALM_GLIDE_MIN_REACH_U = 0.65;

/**
 * Transverse MCP knuckle arch offsets relative to `homeRowY` (positive = toward wrist).
 * Produces realistic human dorsal projection lengths:
 * middle (1.00) > ring (~0.91) > index (~0.88) > pinky (~0.69) > thumb (~0.64).
 */
export const MCP_ARCH_OFFSET_Y_U = {
  pinky: 1.72,
  ring: 1.54,
  middle: 1.48,
  index: 1.54,
  thumb: 2.38,
} as const;

/** Dorsal palm and carpal wrist constants relative to `homeRowY` (in `u`). */
export const PALM_ANATOMY_U = {
  palmCenterOffsetY: 2.46,
  carpalCenterOffsetY: 3.36,
  wristBottomOffsetY: 3.88,
  wristHalfSpan: 1.04,
  wristRadialTiltY: 0.08,
  carpalUlnarShift: 0.14,
  coupledKnuckleGlideX: 0.06,
  coupledKnuckleGlideY: 0.10,
} as const;

/** Pure anatomical & knuckle-label geometry ratios for the procedural SVG hand rig. */
export const VECTOR_ANATOMY_METRICS = {
  nailLengthRatio: 0.52,
  nailWidthRatio: 0.66,
  pipCreaseSpanRatio: 0.56,
  dipCreaseSpanRatio: 0.52,
  labelPillWidthU: 0.72,
  labelPillHeightU: 0.50,
  labelPillStenoHeightU: 0.44,
  labelPillRadiusU: 0.16,
} as const;
