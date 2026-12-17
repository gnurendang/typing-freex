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
 * Stage 3 — Declarative 6x5 Compact Poised Touch-Typing Hand Sprite Sheet Atlas Catalog (`3744x2080`).
 * Pure data module — zero DOM, Canvas, or Svelte dependencies (UNIX Rule of Separation).
 *
 * Preserves 100% of the original 30-pose hand illustrations at sharpened 2x HD resolution
 * (`3744x2080`, `624x416` per Left+Right cell pair, `312x416` per borderless transparent hand crop)
 * with pixel-calibrated fingertip and MCP knuckle-base anchors for all 5 digits.
 */

export const SPRITE_SHEET_ASSET_URL = '/assets/learning/hand-guide-spritesheet.png';
export const SPRITE_SHEET_COLS = 6;
export const SPRITE_SHEET_ROWS = 5;
export const SPRITE_SHEET_TOTAL_CELLS = 30;

export const SPRITE_SHEET_PIXEL_WIDTH = 3744;
export const SPRITE_SHEET_PIXEL_HEIGHT = 2080;
export const SPRITE_CELL_PIXEL_WIDTH = 624;
export const SPRITE_CELL_PIXEL_HEIGHT = 416;

export const SPRITE_HALF_CROP_PIXEL_WIDTH = 312;
export const SPRITE_HALF_CROP_PIXEL_HEIGHT = 416;
export const SPRITE_HALF_CROP_OFFSET_Y = 0;
export const SPRITE_LEFT_CROP_OFFSET_X = 0;
export const SPRITE_RIGHT_CROP_OFFSET_X = 312;

/** Base 1x logical reference dimensions for normalized coordinate conversion. */
const BASE_1X_CROP_W = 156;
const BASE_1X_CROP_H = 208;

/**
 * Calibrated horizontal geometry of the 4 fingers (`pinky..index`) inside the hand crop:
 * Measured center-to-center distance (`pinky 35.44 -> index 121.62` in 1x = `86.18 / 156`).
 */
export const SPRITE_FOUR_FINGER_SPAN_NORM = 86.18 / BASE_1X_CROP_W;
export const SPRITE_LEFT_FOUR_FINGER_CENTER_NORM_X = 78.53 / BASE_1X_CROP_W;
export const SPRITE_RIGHT_FOUR_FINGER_CENTER_NORM_X = 77.47 / BASE_1X_CROP_W;

export type HandSpriteSide = 'left' | 'right';
export type HandFingerRole = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';

export type HandSpritePoseId =
  | 'rest_home'
  | 'open_ready'
  | 'index_home_tap'
  | 'index_up'
  | 'index_far_up'
  | 'index_down'
  | 'index_inner_mid'
  | 'index_inner_top'
  | 'index_inner_far_up'
  | 'index_inner_down'
  | 'middle_home_tap'
  | 'middle_up'
  | 'middle_far_up'
  | 'middle_down'
  | 'ring_home_tap'
  | 'ring_up'
  | 'ring_far_up'
  | 'ring_down'
  | 'pinky_home_tap'
  | 'pinky_up'
  | 'pinky_far_up'
  | 'pinky_down'
  | 'pinky_outer'
  | 'pinky_outer_up'
  | 'pinky_outer_down'
  | 'wide_stretch'
  | 'thumb_space'
  | 'thumb_inner'
  | 'middle_ring_poised'
  | 'alice_ergo_poised';

export interface SpriteNormalizedPoint {
  readonly x: number;
  readonly y: number;
}

export interface HandSpriteSourceRef {
  readonly cellNumber: number;
  readonly sourceHalf: HandSpriteSide;
  readonly mirrorX: boolean;
  readonly sliceKey: string;
}

export interface HandSpriteArchetypeDef {
  readonly poseId: HandSpritePoseId;
  readonly left: HandSpriteSourceRef;
  readonly right: HandSpriteSourceRef;
  /** Vertical position [0..1] inside `312x416` aligned to `homeRowY` when resting. */
  readonly homeTipAnchorNormY: number;
  /** Measured active fingertip coordinate [0..1] in canonical Left-hand space (Right = 1 - x). */
  readonly leftActiveTipNormX: number;
  readonly leftActiveTipNormY: number;
  /** Calibrated normalized positions [0..1] for all 5 fingertips in canonical Left-hand space. */
  readonly leftFingerTipsNorm: Readonly<Record<HandFingerRole, SpriteNormalizedPoint>>;
  /** Calibrated normalized MCP knuckle-base anchors [0..1] in canonical Left-hand space. */
  readonly leftKnuckleBasesNorm: Readonly<Record<HandFingerRole, SpriteNormalizedPoint>>;
}

export interface SpriteCellPixelRect {
  readonly cellNumber: number;
  readonly col: number;
  readonly row: number;
  readonly half: HandSpriteSide;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface SpriteCellBoundsNorm {
  readonly cellNumber: number;
  readonly col: number;
  readonly row: number;
  readonly half: HandSpriteSide;
  readonly normX: number;
  readonly normY: number;
  readonly normW: number;
  readonly normH: number;
}

export function buildSpriteSliceKey(cellNumber: number, half: HandSpriteSide): string {
  const padded = String(cellNumber).padStart(2, '0');
  return `cell${padded}_${half}`;
}

function makeRef(cellNumber: number, sourceHalf: HandSpriteSide): HandSpriteSourceRef {
  return {
    cellNumber,
    sourceHalf,
    mirrorX: false,
    sliceKey: buildSpriteSliceKey(cellNumber, sourceHalf),
  };
}

function pt(px: number, py: number): SpriteNormalizedPoint {
  return {
    x: px / BASE_1X_CROP_W,
    y: py / BASE_1X_CROP_H,
  };
}

function buildKnuckleBases(palmDy: number): Readonly<Record<HandFingerRole, SpriteNormalizedPoint>> {
  return {
    pinky: pt(45.5, 123.5 + palmDy),
    ring: pt(67.5, 115.5 + palmDy),
    middle: pt(90.5, 112.5 + palmDy),
    index: pt(112.5, 117.0 + palmDy),
    thumb: pt(127.5, 147.0 + palmDy),
  };
}

function buildActiveTips(
  palmDy: number,
  activeRole?: HandFingerRole,
  activePt?: SpriteNormalizedPoint,
): Readonly<Record<HandFingerRole, SpriteNormalizedPoint>> {
  const baseScaleOff = activeRole ? 2.0 : 0.0;
  const defaults: Record<HandFingerRole, SpriteNormalizedPoint> = {
    pinky: pt(35.42, (activeRole ? 69.09 : 67.83) + palmDy),
    ring: pt(62.88, (activeRole ? 52.15 : 49.9) + palmDy),
    middle: pt(90.5, (activeRole ? 48.07 : 45.47) + palmDy),
    index: pt(121.64, (activeRole ? 54.98 : 52.81) + palmDy),
    thumb: pt(135.15, 102.54 + palmDy),
  };
  if (activeRole && activePt) {
    defaults[activeRole] = activePt;
  } else if (baseScaleOff === 0) {
    defaults.pinky = pt(35.44, 67.83);
    defaults.ring = pt(62.9, 49.9);
    defaults.middle = pt(90.5, 45.47);
    defaults.index = pt(121.62, 52.81);
  }
  return defaults;
}

function makeArchetype(
  poseId: HandSpritePoseId,
  cellNumber: number,
  palmDy: number,
  activeRole: HandFingerRole | null,
  activePx: readonly [number, number],
): HandSpriteArchetypeDef {
  const activeNorm = pt(activePx[0], activePx[1]);
  return {
    poseId,
    left: makeRef(cellNumber, 'left'),
    right: makeRef(cellNumber, 'right'),
    homeTipAnchorNormY: 54 / BASE_1X_CROP_H,
    leftActiveTipNormX: activeNorm.x,
    leftActiveTipNormY: activeNorm.y,
    leftFingerTipsNorm: buildActiveTips(palmDy, activeRole ?? undefined, activeNorm),
    leftKnuckleBasesNorm: buildKnuckleBases(palmDy),
  };
}

/**
 * 30 biomechanical hand pose archetypes mapped 1:1 to cells 01..30 of the poised
 * `4608x3200` (`6x5` 2x HD) sprite sheet with pixel-verified fingertip and MCP knuckle anchors.
 */
export const HAND_SPRITE_ARCHETYPES: Readonly<Record<HandSpritePoseId, HandSpriteArchetypeDef>> = {
  rest_home: makeArchetype('rest_home', 1, 0, null, [78.53, 54.0]),
  open_ready: {
    poseId: 'open_ready',
    left: makeRef(2, 'left'),
    right: makeRef(2, 'right'),
    homeTipAnchorNormY: 47 / BASE_1X_CROP_H,
    leftActiveTipNormX: 78.53 / BASE_1X_CROP_W,
    leftActiveTipNormY: 47 / BASE_1X_CROP_H,
    leftFingerTipsNorm: {
      pinky: pt(31.64, 64.36),
      ring: pt(60.71, 41.96),
      middle: pt(91.0, 35.73),
      index: pt(125.44, 47.35),
      thumb: pt(143.43, 103.78),
    },
    leftKnuckleBasesNorm: buildKnuckleBases(0),
  },

  // Index Finger (Cells 03..10)
  index_home_tap: makeArchetype('index_home_tap', 3, 0, 'index', [122.0, 45.98]),
  index_up: makeArchetype('index_up', 4, -2, 'index', [122.48, 32.69]),
  index_far_up: makeArchetype('index_far_up', 5, -5, 'index', [123.05, 21.39]),
  index_down: makeArchetype('index_down', 6, 2, 'index', [121.16, 70.78]),
  index_inner_mid: makeArchetype('index_inner_mid', 7, 0, 'index', [136.01, 49.47]),
  index_inner_top: makeArchetype('index_inner_top', 8, -2, 'index', [135.34, 36.28]),
  index_inner_far_up: makeArchetype('index_inner_far_up', 9, -5, 'index', [135.93, 24.47]),
  index_inner_down: makeArchetype('index_inner_down', 10, 2, 'index', [133.68, 73.5]),

  // Middle Finger (Cells 11..14)
  middle_home_tap: makeArchetype('middle_home_tap', 11, 0, 'middle', [90.5, 34.42]),
  middle_up: makeArchetype('middle_up', 12, -2, 'middle', [90.5, 19.95]),
  middle_far_up: makeArchetype('middle_far_up', 13, -5, 'middle', [90.5, 9.01]),
  middle_down: makeArchetype('middle_down', 14, 2, 'middle', [90.5, 64.26]),

  // Ring Finger (Cells 15..18 — complete 4-row animation coverage)
  ring_home_tap: makeArchetype('ring_home_tap', 15, 0, 'ring', [61.1, 39.92]),
  ring_up: makeArchetype('ring_up', 16, -2, 'ring', [59.44, 25.96]),
  ring_far_up: makeArchetype('ring_far_up', 17, -5, 'ring', [58.2, 15.16]),
  ring_down: makeArchetype('ring_down', 18, 2, 'ring', [63.56, 69.48]),

  // Pinky Finger (Cells 19..26)
  pinky_home_tap: makeArchetype('pinky_home_tap', 19, 0, 'pinky', [34.27, 63.25]),
  pinky_up: makeArchetype('pinky_up', 20, -2, 'pinky', [32.33, 52.55]),
  pinky_far_up: makeArchetype('pinky_far_up', 21, -5, 'pinky', [30.27, 44.27]),
  pinky_down: makeArchetype('pinky_down', 22, 2, 'pinky', [36.59, 83.79]),
  pinky_outer: makeArchetype('pinky_outer', 23, 0, 'pinky', [24.64, 61.8]),
  pinky_outer_up: makeArchetype('pinky_outer_up', 24, -2, 'pinky', [22.13, 53.66]),
  pinky_outer_down: makeArchetype('pinky_outer_down', 25, 1.5, 'pinky', [27.64, 77.01]),
  wide_stretch: makeArchetype('wide_stretch', 26, -2, 'pinky', [17.24, 55.9]),

  // Thumb & Ergonomic Poised Variants (Cells 27..30)
  thumb_space: makeArchetype('thumb_space', 27, 1, 'thumb', [148.13, 105.57]),
  thumb_inner: makeArchetype('thumb_inner', 28, 0.5, 'thumb', [150.7, 103.23]),
  middle_ring_poised: {
    poseId: 'middle_ring_poised',
    left: makeRef(29, 'left'),
    right: makeRef(29, 'right'),
    homeTipAnchorNormY: 50 / BASE_1X_CROP_H,
    leftActiveTipNormX: 76 / BASE_1X_CROP_W,
    leftActiveTipNormY: 40 / BASE_1X_CROP_H,
    leftFingerTipsNorm: {
      pinky: pt(35.4, 70.29),
      ring: pt(61.64, 43.52),
      middle: pt(90.5, 37.13),
      index: pt(121.66, 57.06),
      thumb: pt(135.15, 102.54),
    },
    leftKnuckleBasesNorm: buildKnuckleBases(0),
  },
  alice_ergo_poised: {
    poseId: 'alice_ergo_poised',
    left: makeRef(30, 'left'),
    right: makeRef(30, 'right'),
    homeTipAnchorNormY: 54 / BASE_1X_CROP_H,
    leftActiveTipNormX: 79 / BASE_1X_CROP_W,
    leftActiveTipNormY: 51 / BASE_1X_CROP_H,
    leftFingerTipsNorm: {
      pinky: pt(33.16, 65.64),
      ring: pt(62.86, 54.31),
      middle: pt(90.5, 50.55),
      index: pt(125.21, 49.16),
      thumb: pt(135.15, 102.54),
    },
    leftKnuckleBasesNorm: buildKnuckleBases(0),
  },
};

/**
 * Returns the exact pixel crop rectangle `(x, y, width, height)` in the
 * `2304x1600` transparent sprite sheet for one hand half (`left` or `right`).
 */
export function resolveSpriteHalfPixelRect(
  cellNumber: number,
  half: HandSpriteSide,
): SpriteCellPixelRect {
  const clampedCell = Math.max(1, Math.min(SPRITE_SHEET_TOTAL_CELLS, Math.round(cellNumber)));
  const zeroIdx = clampedCell - 1;
  const col = zeroIdx % SPRITE_SHEET_COLS;
  const row = Math.floor(zeroIdx / SPRITE_SHEET_COLS);

  const cellOriginX = col * SPRITE_CELL_PIXEL_WIDTH;
  const cellOriginY = row * SPRITE_CELL_PIXEL_HEIGHT;
  const offsetX = half === 'left' ? SPRITE_LEFT_CROP_OFFSET_X : SPRITE_RIGHT_CROP_OFFSET_X;

  return {
    cellNumber: clampedCell,
    col,
    row,
    half,
    x: cellOriginX + offsetX,
    y: cellOriginY + SPRITE_HALF_CROP_OFFSET_Y,
    width: SPRITE_HALF_CROP_PIXEL_WIDTH,
    height: SPRITE_HALF_CROP_PIXEL_HEIGHT,
  };
}

/**
 * Returns normalized `[0..1]` crop coordinates for one hand half inside `2304x1600`.
 */
export function resolveSpriteHalfBoundsNorm(
  cellNumber: number,
  half: HandSpriteSide,
): SpriteCellBoundsNorm {
  const px = resolveSpriteHalfPixelRect(cellNumber, half);
  return {
    cellNumber: px.cellNumber,
    col: px.col,
    row: px.row,
    half,
    normX: px.x / SPRITE_SHEET_PIXEL_WIDTH,
    normY: px.y / SPRITE_SHEET_PIXEL_HEIGHT,
    normW: px.width / SPRITE_SHEET_PIXEL_WIDTH,
    normH: px.height / SPRITE_SHEET_PIXEL_HEIGHT,
  };
}

/** Enumerates all unique `(cellNumber, sourceHalf)` slices referenced by the archetypes. */
export function listRequiredSpriteSlices(): readonly HandSpriteSourceRef[] {
  const seen = new Set<string>();
  const list: HandSpriteSourceRef[] = [];
  for (const arch of Object.values(HAND_SPRITE_ARCHETYPES)) {
    for (const ref of [arch.left, arch.right]) {
      if (!seen.has(ref.sliceKey)) {
        seen.add(ref.sliceKey);
        list.push(ref);
      }
    }
  }
  return list;
}
