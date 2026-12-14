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
 * Stage 5b — Pure Headless Active-Only Fingertip Target Glow Projector.
 * Zero DOM, Canvas, SVG, or Svelte dependencies (UNIX Rule of Separation).
 *
 * Projects crisp, non-occluding fingertip indicators exclusively onto active digits
 * (`target`, `shift_target`, `pressed`, `pressed_error`), keeping resting fingernails
 * 100% free of murky smudges and pairing semantic colors with WCAG 1.4.1 shape cues.
 */

import type { FingerId } from '../../hand-guide/finger-map';
import type { VisualFingerState } from '../../hand-guide/hand-state';
import type { FingerOverlayPose, HandSideOverlayPose } from './hand-pose-solver';
import {
  HAND_SPRITE_ARCHETYPES,
  type HandFingerRole,
  type HandSpritePoseId,
  type HandSpriteSide,
} from './hand-sprite-catalog';

export type FingertipGlowTone = 'target' | 'shift' | 'pressed' | 'error';
export type FingertipGlowRingStyle = 'solid' | 'dashed' | 'double' | 'cross';

export const FINGERTIP_GLOW_SPEC = {
  haloRadiusU: 0.22,
  ringRadiusU: 0.132,
  ringStrokeU: 0.024,
  rimStrokeU: 0.042,
  coreRadiusU: 0.046,
} as const;

export interface HandFingertipGlowNode {
  readonly role: HandFingerRole;
  readonly fingerId: FingerId;
  /** Fingertip X inside `<g class="lho-hand-reach">` local coordinates (`u`). */
  readonly localXU: number;
  /** Fingertip Y inside `<g class="lho-hand-reach">` local coordinates (`u`). */
  readonly localYU: number;
  /** Final world keyboard-unit coordinates after reach translation (`u`). */
  readonly worldXU: number;
  readonly worldYU: number;
  readonly state: VisualFingerState;
  readonly isVisible: boolean;
  readonly tone: FingertipGlowTone | null;
  readonly ringStyle: FingertipGlowRingStyle | null;
  readonly haloRadiusU: number;
  readonly ringRadiusU: number;
  readonly coreRadiusU: number;
  readonly isPrimaryTarget: boolean;
}

export interface FingertipGlowSpriteBox {
  readonly poseId: HandSpritePoseId;
  readonly xU: number;
  readonly yU: number;
  readonly widthU: number;
  readonly heightU: number;
  readonly reachShiftXU: number;
  readonly reachShiftYU: number;
}

const FINGER_ROLES: readonly HandFingerRole[] = ['pinky', 'ring', 'middle', 'index', 'thumb'];

function resolveGlowTone(state: VisualFingerState): FingertipGlowTone | null {
  switch (state) {
    case 'target':
      return 'target';
    case 'shift_target':
      return 'shift';
    case 'pressed':
      return 'pressed';
    case 'pressed_error':
      return 'error';
    case 'idle':
    default:
      return null;
  }
}

function resolveRingStyle(state: VisualFingerState): FingertipGlowRingStyle | null {
  switch (state) {
    case 'target':
      return 'solid';
    case 'shift_target':
      return 'dashed';
    case 'pressed':
      return 'double';
    case 'pressed_error':
      return 'cross';
    case 'idle':
    default:
      return null;
  }
}

/**
 * Projects all 5 fingertip anchor coordinates for a hand side and marks only active
 * fingers (`state !== 'idle'`) visible for crisp, smudge-free visual guidance.
 */
export function projectFingertipGlowNodes(
  hand: HandSideOverlayPose,
  sprite: FingertipGlowSpriteBox,
  primaryActive: FingerOverlayPose | null,
): readonly HandFingertipGlowNode[] {
  const archetype = HAND_SPRITE_ARCHETYPES[sprite.poseId];
  const side: HandSpriteSide = hand.side;
  const sidePrefix = side === 'left' ? 'l_' : 'r_';

  return FINGER_ROLES.map((role) => {
    const fingerId = `${sidePrefix}${role}` as FingerId;
    const fingerPose = hand.fingers.find((f) => f.fingerId === fingerId);
    const state: VisualFingerState = fingerPose?.state ?? 'idle';
    const tipNorm = archetype.leftFingerTipsNorm[role];
    const normX = side === 'left' ? tipNorm.x : 1 - tipNorm.x;
    const localXU = sprite.xU + sprite.widthU * normX;
    const localYU = sprite.yU + sprite.heightU * tipNorm.y;
    const isVisible = state !== 'idle';

    return {
      role,
      fingerId,
      localXU,
      localYU,
      worldXU: localXU + sprite.reachShiftXU,
      worldYU: localYU + sprite.reachShiftYU,
      state,
      isVisible,
      tone: resolveGlowTone(state),
      ringStyle: resolveRingStyle(state),
      haloRadiusU: isVisible ? FINGERTIP_GLOW_SPEC.haloRadiusU : 0,
      ringRadiusU: isVisible ? FINGERTIP_GLOW_SPEC.ringRadiusU : 0,
      coreRadiusU: isVisible ? FINGERTIP_GLOW_SPEC.coreRadiusU : 0,
      isPrimaryTarget: primaryActive?.fingerId === fingerId,
    };
  });
}
