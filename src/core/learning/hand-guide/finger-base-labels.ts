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
 * Stage 5 — Pure Knuckle-Base Finger Label Resolver for Learning Mode Sprite Hands.
 * Zero DOM, Canvas, or Svelte dependencies (UNIX Rule of Separation).
 *
 * Anchors crisp keycap-character badges directly at the MCP knuckle bases measured from
 * the original poised hand artwork (`leftKnuckleBasesNorm` in `hand-sprite-catalog.ts`),
 * so badges stay neatly aligned across all 7 keyboard geometries and never occlude keycaps.
 */

import type { FingerId, KeyboardLayoutDef } from '../../hand-guide/finger-map';
import {
  formatKeyDisplayGlyph,
  resolveHomeKeyLabel,
} from '../../hand-guide/finger-label-resolver';
import type { HandVisualState, VisualFingerState } from '../../hand-guide/hand-state';
import type { KeymapLegendStyle } from '../../keymap/keymap-geometry';
import {
  HAND_SPRITE_ARCHETYPES,
  type HandFingerRole,
  type HandSpritePoseId,
  type HandSpriteSide,
} from './hand-sprite-catalog';
import type { HandSideOverlayPose } from './hand-pose-solver';

export type LearningFingerLabelTone = 'idle' | 'target' | 'shift' | 'pressed' | 'error';

export interface LearningFingerBaseLabelNode {
  readonly fingerId: FingerId;
  readonly role: HandFingerRole;
  /** Center X inside `<g class="lho-hand-motion">` local coordinates (`u`). */
  readonly localXU: number;
  /** Center Y inside `<g class="lho-hand-motion">` local coordinates (`u`). */
  readonly localYU: number;
  /** World keyboard-unit X after reach translation (`u`). */
  readonly worldXU: number;
  /** World keyboard-unit Y after reach translation (`u`). */
  readonly worldYU: number;
  readonly widthU: number;
  readonly heightU: number;
  readonly radiusU: number;
  readonly text: string;
  readonly tone: LearningFingerLabelTone;
  readonly isEmphasized: boolean;
  readonly isCompactGlyph: boolean;
}

export interface ResolveSpriteFingerBaseLabelsInput {
  readonly hand: HandSideOverlayPose;
  readonly poseId: HandSpritePoseId;
  readonly spriteBox: {
    readonly xU: number;
    readonly yU: number;
    readonly widthU: number;
    readonly heightU: number;
    readonly reachShiftXU: number;
    readonly reachShiftYU: number;
  };
  readonly visualState: HandVisualState;
  readonly layout?: KeyboardLayoutDef;
  readonly keymapLegendStyle?: KeymapLegendStyle;
  readonly isShiftActive?: boolean;
}

const FINGER_ROLES: readonly HandFingerRole[] = ['pinky', 'ring', 'middle', 'index', 'thumb'];

const SPRITE_LABEL_PILL_WIDTH_U = 0.54;
const SPRITE_LABEL_PILL_HEIGHT_U = 0.40;
const SPRITE_LABEL_PILL_RADIUS_U = 0.11;

function resolveTone(state: VisualFingerState): LearningFingerLabelTone {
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
      return 'idle';
  }
}

/**
 * Formats any typing character or keycap anchor with 100% consistent case across
 * idle, target, and pressed badges: follows `lowercase` when explicitly chosen, and
 * uses canonical uppercase keycap glyphs in `uppercase`/`dynamic` modes so every
 * knuckle badge shares uniform cap-height and clean visual rhythm.
 */
function formatCharacterForLegend(
  rawChar: string | null | undefined,
  legendStyle: KeymapLegendStyle,
): string {
  if (!rawChar) return '';
  if (rawChar === ' ' || rawChar === 'Space' || rawChar === 'Spacebar') return '␣';
  if (rawChar === '\n' || rawChar === '\r' || rawChar === 'Enter') return '↵';
  if (rawChar === '\t' || rawChar === 'Tab') return '⇥';
  if (rawChar === 'Backspace') return '⌫';
  if (rawChar === 'Shift' || rawChar === 'ShiftLeft' || rawChar === 'ShiftRight') return '⇧';

  if (rawChar.length === 1 && /[a-zA-Z]/.test(rawChar)) {
    return legendStyle === 'lowercase' ? rawChar.toLowerCase() : rawChar.toUpperCase();
  }

  return formatKeyDisplayGlyph(rawChar);
}

function resolveLabelTextAndEmphasis(
  fingerId: FingerId,
  state: VisualFingerState,
  visualState: HandVisualState,
  layout: KeyboardLayoutDef | undefined,
  legendStyle: KeymapLegendStyle,
): { readonly text: string; readonly isEmphasized: boolean } {
  if (state === 'shift_target') {
    return { text: '⇧', isEmphasized: true };
  }

  if (state === 'target') {
    const targetGlyph = formatCharacterForLegend(visualState.targetChar, legendStyle);
    if (targetGlyph.length > 0) {
      return { text: targetGlyph, isEmphasized: true };
    }
  }

  if (state === 'pressed' || state === 'pressed_error') {
    const pressedRaw = visualState.pressedLabels?.[fingerId];
    const pressedGlyph =
      formatCharacterForLegend(pressedRaw, legendStyle) ||
      formatCharacterForLegend(visualState.targetChar, legendStyle) ||
      formatCharacterForLegend(resolveHomeKeyLabel(fingerId, layout), legendStyle);
    return { text: pressedGlyph, isEmphasized: true };
  }

  const homeText = formatCharacterForLegend(
    resolveHomeKeyLabel(fingerId, layout),
    legendStyle,
  );
  return { text: homeText, isEmphasized: false };
}

/**
 * Resolves 5 non-overlapping MCP knuckle-base character badges anchored directly to
 * the original hand illustration's knuckle coordinates.
 */
export function resolveSpriteFingerBaseLabels(
  input: ResolveSpriteFingerBaseLabelsInput,
): readonly LearningFingerBaseLabelNode[] {
  const {
    hand,
    poseId,
    spriteBox,
    visualState,
    layout,
    keymapLegendStyle = 'dynamic',
  } = input;

  const archetype = HAND_SPRITE_ARCHETYPES[poseId];
  const side: HandSpriteSide = hand.side;
  const sidePrefix = side === 'left' ? 'l_' : 'r_';

  return FINGER_ROLES.map((role) => {
    const fingerId = `${sidePrefix}${role}` as FingerId;
    const fingerPose = hand.fingers.find((f) => f.fingerId === fingerId);
    const state: VisualFingerState = fingerPose?.state ?? 'idle';

    const baseNorm = archetype.leftKnuckleBasesNorm[role];
    const normX = side === 'left' ? baseNorm.x : 1 - baseNorm.x;
    const localXU = spriteBox.xU + spriteBox.widthU * normX;
    const localYU = spriteBox.yU + spriteBox.heightU * baseNorm.y;

    const { text, isEmphasized } = resolveLabelTextAndEmphasis(
      fingerId,
      state,
      visualState,
      layout,
      keymapLegendStyle,
    );

    return {
      fingerId,
      role,
      localXU,
      localYU,
      worldXU: localXU + spriteBox.reachShiftXU,
      worldYU: localYU + spriteBox.reachShiftYU,
      widthU: SPRITE_LABEL_PILL_WIDTH_U,
      heightU: SPRITE_LABEL_PILL_HEIGHT_U,
      radiusU: SPRITE_LABEL_PILL_RADIUS_U,
      text,
      tone: resolveTone(state),
      isEmphasized,
      isCompactGlyph: text.length > 1,
    };
  });
}
