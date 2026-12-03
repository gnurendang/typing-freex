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
 * Thin Backward-Compatible Facade for Stage 2 Pose Solver (`src/core/learning/hand-guide/hand-pose-solver.ts`).
 * All implementation lives in the modular 7-stage UNIX pipeline under `src/core/learning/hand-guide/`.
 */

export {
  KEYMAP_GAP_RATIO,
  PHALANX_RATIOS,
  buildKeycapUnitLayoutMap,
  computeHandOverlayPose,
  resolveHandOverlayViewBox,
  resolveKeycapUnitPosition,
  resolveStaticOverlayEnvelopeHeightU,
  type FingerOverlayPose,
  type HandOverlayGeometryResult,
  type HandOverlayViewBox,
  type HandSideOverlayPose,
  type KeycapUnitLayoutMap,
  type UnitBox,
} from './hand-guide/hand-pose-solver';
