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
 * Clean Facade for the Learning Mode Sprite Sheet Hand Guide Pipeline (`src/core/learning/hand-guide/`).
 * All implementation lives in modular pure-function stages under `src/core/learning/hand-guide/`.
 */

export {
  HAND_SPRITE_ARCHETYPES,
  SPRITE_CELL_PIXEL_HEIGHT,
  SPRITE_CELL_PIXEL_WIDTH,
  SPRITE_FOUR_FINGER_SPAN_NORM,
  SPRITE_HALF_CROP_PIXEL_HEIGHT,
  SPRITE_HALF_CROP_PIXEL_WIDTH,
  SPRITE_LEFT_CROP_OFFSET_X,
  SPRITE_LEFT_FOUR_FINGER_CENTER_NORM_X,
  SPRITE_RIGHT_CROP_OFFSET_X,
  SPRITE_RIGHT_FOUR_FINGER_CENTER_NORM_X,
  SPRITE_SHEET_ASSET_URL,
  SPRITE_SHEET_COLS,
  SPRITE_SHEET_PIXEL_HEIGHT,
  SPRITE_SHEET_PIXEL_WIDTH,
  SPRITE_SHEET_ROWS,
  SPRITE_SHEET_TOTAL_CELLS,
  buildSpriteSliceKey,
  listRequiredSpriteSlices,
  resolveSpriteHalfBoundsNorm,
  resolveSpriteHalfPixelRect,
  type HandFingerRole,
  type HandSpriteArchetypeDef,
  type HandSpritePoseId,
  type HandSpriteSide,
  type HandSpriteSourceRef,
  type SpriteCellBoundsNorm,
  type SpriteCellPixelRect,
  type SpriteNormalizedPoint,
} from './hand-guide/hand-sprite-catalog';

export {
  cleanHandSpriteCellRgba,
  isNeutralSpriteBackdropPixel,
  unmixInkEdgeAlpha,
  type SpriteCleanerOptions,
  type SpriteCleanerRegion,
} from './hand-guide/hand-sprite-cleaner';

export {
  computeHandSpriteBlueprint,
  resolveHandSidePoseId,
  resolveSpriteOverlayViewBox,
  type HandFingertipGlowNode,
  type HandSideSpriteBlueprint,
  type HandSpriteOverlayBlueprint,
  type HandSpritePlacement,
} from './hand-guide/hand-sprite-selector';

export {
  FINGER_BASE_LABEL_SPEC,
  resolveSpriteFingerBaseLabels,
  type ActiveKeyTargetPoint,
  type LearningFingerBaseLabelNode,
  type LearningFingerGlyphKind,
  type LearningFingerLabelTone,
  type ResolveSpriteFingerBaseLabelsInput,
} from './hand-guide/finger-base-labels';

export {
  FINGERTIP_GLOW_SPEC,
  projectFingertipGlowNodes,
  type FingertipGlowRingStyle,
  type FingertipGlowTone,
} from './hand-guide/fingertip-glow';

