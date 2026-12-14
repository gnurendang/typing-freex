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
import type {
  HandGuideLegendStyle,
  HandVisualState,
  VisualFingerState,
} from '../../hand-guide/hand-state';
import type { KeymapLegendStyle } from '../../keymap/keymap-geometry';
import {
  HAND_SPRITE_ARCHETYPES,
  type HandFingerRole,
  type HandSpritePoseId,
  type HandSpriteSide,
} from './hand-sprite-catalog';
import type { HandSideOverlayPose } from './hand-pose-solver';

export type LearningFingerLabelTone = 'idle' | 'target' | 'shift' | 'pressed' | 'error';
export type LearningFingerGlyphKind =
  | 'text'
  | 'spacebar'
  | 'shift'
  | 'enter'
  | 'backspace'
  | 'tab';

export interface LearningFingerBaseLabelNode {
  readonly fingerId: FingerId;
  readonly role: HandFingerRole;
  /** Center X inside `<g class="lho-hand-reach">` local coordinates (`u`). */
  readonly localXU: number;
  /** Center Y inside `<g class="lho-hand-reach">` local coordinates (`u`). */
  readonly localYU: number;
  /** World keyboard-unit X after reach translation (`u`). */
  readonly worldXU: number;
  /** World keyboard-unit Y after reach translation (`u`). */
  readonly worldYU: number;
  readonly widthU: number;
  readonly heightU: number;
  readonly bevelDepthU: number;
  readonly radiusU: number;
  readonly glyphFontSizeU: number;
  readonly visible: boolean;
  readonly text: string;
  readonly glyphKind: LearningFingerGlyphKind;
  readonly tone: LearningFingerLabelTone;
  readonly isEmphasized: boolean;
  readonly isCompactGlyph: boolean;
  /** True when an idle badge lies directly over/near an active highlighted keycap. */
  readonly isOccludingActiveKey: boolean;
}

export interface ActiveKeyTargetPoint {
  readonly xU: number;
  readonly yU: number;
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
  readonly handGuideLegendStyle?: HandGuideLegendStyle;
  readonly isShiftActive?: boolean;
  /** World-unit (`u`) coordinates of currently active/target/pressed keycaps across both hands. */
  readonly activeKeyTargets?: readonly ActiveKeyTargetPoint[];
}

export const FINGER_BASE_LABEL_SPEC = {
  /** Sub-unit scale factor so SVG `<text>` renders at ~16-22 units (immune to <1px WebKitGTK quantization). */
  glyphCoordinateScale: 100,
  /** Universal alphabetic baseline + 0.35em optical cap-height centering across Latin glyphs & modifiers. */
  capHeightCenterDyEm: 0.35,
  /** Adaptive sizing relative to measured inter-knuckle spacing across all 7 keyboard geometries. */
  fingerWidthToSpacingRatio: 0.50,
  minFingerWidthU: 0.36,
  maxFingerWidthU: 0.44,
  fingerAspectRatio: 0.76,
  minThumbWidthU: 0.42,
  maxThumbWidthU: 0.49,
  maxCompactThumbWidthU: 0.56,
  thumbAspectRatio: 0.68,
  bevelDepthRatio: 0.088,
  radiusRatio: 0.25,
  fontSizeToHeightRatio: 0.60,
  compactFontSizeToHeightRatio: 0.45,
  dorsalShiftNormY: 2.2 / 208,
  thumbShiftNormY: 0.8 / 208,
  activeYieldDxU: 0.52,
  activeYieldDyU: 0.48,
} as const;

const FINGER_ROLES: readonly HandFingerRole[] = ['pinky', 'ring', 'middle', 'index', 'thumb'];

const FINGER_ROLE_SHORT_NAMES: Readonly<Record<HandFingerRole, string>> = {
  pinky: 'P',
  ring: 'R',
  middle: 'M',
  index: 'I',
  thumb: 'T',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function resolveMinNeighborSpacingU(
  knuckles: Readonly<Record<HandFingerRole, { readonly x: number }>>,
  spriteWidthU: number,
): number {
  const dx1 = Math.abs(knuckles.ring.x - knuckles.pinky.x) * spriteWidthU;
  const dx2 = Math.abs(knuckles.middle.x - knuckles.ring.x) * spriteWidthU;
  const dx3 = Math.abs(knuckles.index.x - knuckles.middle.x) * spriteWidthU;
  const minDx = Math.min(dx1, dx2, dx3);
  return Number.isFinite(minDx) && minDx > 0.2 ? minDx : 0.82;
}

function resolveAdaptiveCardGeometry(
  role: HandFingerRole,
  isCompactGlyph: boolean,
  minNeighborSpacingU: number,
): {
  readonly widthU: number;
  readonly heightU: number;
  readonly bevelDepthU: number;
  readonly radiusU: number;
  readonly glyphFontSizeU: number;
} {
  const baseFingerW = clamp(
    minNeighborSpacingU * FINGER_BASE_LABEL_SPEC.fingerWidthToSpacingRatio,
    FINGER_BASE_LABEL_SPEC.minFingerWidthU,
    FINGER_BASE_LABEL_SPEC.maxFingerWidthU,
  );
  const baseFingerH = baseFingerW * FINGER_BASE_LABEL_SPEC.fingerAspectRatio;

  const isThumb = role === 'thumb';
  const widthU = isThumb
    ? clamp(
        baseFingerW * 1.12 + (isCompactGlyph ? 0.04 : 0),
        FINGER_BASE_LABEL_SPEC.minThumbWidthU,
        isCompactGlyph
          ? FINGER_BASE_LABEL_SPEC.maxCompactThumbWidthU
          : FINGER_BASE_LABEL_SPEC.maxThumbWidthU,
      )
    : clamp(
        baseFingerW + (isCompactGlyph ? 0.03 : 0),
        FINGER_BASE_LABEL_SPEC.minFingerWidthU,
        FINGER_BASE_LABEL_SPEC.maxFingerWidthU + (isCompactGlyph ? 0.04 : 0),
      );

  const heightU = isThumb
    ? clamp(baseFingerH * 0.96, 0.27, 0.33)
    : clamp(widthU * FINGER_BASE_LABEL_SPEC.fingerAspectRatio, 0.28, 0.34);

  const bevelDepthU = heightU * FINGER_BASE_LABEL_SPEC.bevelDepthRatio;
  const radiusU = heightU * FINGER_BASE_LABEL_SPEC.radiusRatio;
  const glyphFontSizeU =
    heightU *
    (isCompactGlyph
      ? FINGER_BASE_LABEL_SPEC.compactFontSizeToHeightRatio
      : FINGER_BASE_LABEL_SPEC.fontSizeToHeightRatio);

  return { widthU, heightU, bevelDepthU, radiusU, glyphFontSizeU };
}

function resolveDefaultActiveKeyTargets(hand: HandSideOverlayPose): readonly ActiveKeyTargetPoint[] {
  const pts: ActiveKeyTargetPoint[] = [];
  for (const f of hand.fingers) {
    if (f.state !== 'idle') {
      pts.push({ xU: f.tipXU, yU: f.tipYU });
    }
  }
  return pts;
}

function checkOccludesActiveKey(
  state: VisualFingerState,
  worldXU: number,
  worldYU: number,
  widthU: number,
  heightU: number,
  targets: readonly ActiveKeyTargetPoint[],
): boolean {
  if (state !== 'idle' || targets.length === 0) return false;
  const rx = Math.max(FINGER_BASE_LABEL_SPEC.activeYieldDxU, widthU * 0.5 + 0.30);
  const ry = Math.max(FINGER_BASE_LABEL_SPEC.activeYieldDyU, heightU * 0.5 + 0.30);
  for (let i = 0; i < targets.length; i++) {
    const pt = targets[i]!;
    if (Math.abs(worldXU - pt.xU) <= rx && Math.abs(worldYU - pt.yU) <= ry) {
      return true;
    }
  }
  return false;
}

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

function resolveGlyphKind(text: string): LearningFingerGlyphKind {
  switch (text) {
    case '␣':
      return 'spacebar';
    case '⇧':
      return 'shift';
    case '↵':
      return 'enter';
    case '⌫':
      return 'backspace';
    case '⇥':
      return 'tab';
    default:
      return 'text';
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
  role: HandFingerRole,
  state: VisualFingerState,
  visualState: HandVisualState,
  layout: KeyboardLayoutDef | undefined,
  keymapLegendStyle: KeymapLegendStyle,
  handGuideLegendStyle: HandGuideLegendStyle,
): { readonly visible: boolean; readonly text: string; readonly isEmphasized: boolean } {
  if (handGuideLegendStyle === 'blank') {
    return { visible: false, text: '', isEmphasized: false };
  }

  if (handGuideLegendStyle === 'finger_name') {
    const isEmphasized = state !== 'idle';
    const text = state === 'shift_target' ? '⇧' : FINGER_ROLE_SHORT_NAMES[role];
    return { visible: true, text, isEmphasized };
  }

  if (state === 'shift_target') {
    return { visible: true, text: '⇧', isEmphasized: true };
  }

  if (handGuideLegendStyle === 'keys') {
    const homeText = formatCharacterForLegend(
      resolveHomeKeyLabel(fingerId, layout),
      keymapLegendStyle,
    );
    return { visible: homeText.length > 0, text: homeText, isEmphasized: state !== 'idle' };
  }

  // 'dynamic' (default): calm home-row anchors when idle, active target/pressed glyph on strike
  if (state === 'target') {
    const targetGlyph = formatCharacterForLegend(visualState.targetChar, keymapLegendStyle);
    if (targetGlyph.length > 0) {
      return { visible: true, text: targetGlyph, isEmphasized: true };
    }
  }

  if (state === 'pressed' || state === 'pressed_error') {
    const pressedRaw = visualState.pressedLabels?.[fingerId];
    const pressedGlyph =
      formatCharacterForLegend(pressedRaw, keymapLegendStyle) ||
      formatCharacterForLegend(visualState.targetChar, keymapLegendStyle) ||
      formatCharacterForLegend(resolveHomeKeyLabel(fingerId, layout), keymapLegendStyle);
    return { visible: pressedGlyph.length > 0, text: pressedGlyph, isEmphasized: true };
  }

  const homeText = formatCharacterForLegend(
    resolveHomeKeyLabel(fingerId, layout),
    keymapLegendStyle,
  );
  return { visible: homeText.length > 0, text: homeText, isEmphasized: false };
}

/**
 * Resolves 5 non-overlapping MCP knuckle-base keycap badges anchored directly to
 * the hand illustration's knuckle coordinates.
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
    handGuideLegendStyle = 'dynamic',
    activeKeyTargets,
  } = input;

  const archetype = HAND_SPRITE_ARCHETYPES[poseId];
  const side: HandSpriteSide = hand.side;
  const sidePrefix = side === 'left' ? 'l_' : 'r_';
  const minNeighborSpacingU = resolveMinNeighborSpacingU(
    archetype.leftKnuckleBasesNorm,
    spriteBox.widthU,
  );
  const targets = activeKeyTargets ?? resolveDefaultActiveKeyTargets(hand);

  return FINGER_ROLES.map((role) => {
    const fingerId = `${sidePrefix}${role}` as FingerId;
    const fingerPose = hand.fingers.find((f) => f.fingerId === fingerId);
    const state: VisualFingerState = fingerPose?.state ?? 'idle';

    const baseNorm = archetype.leftKnuckleBasesNorm[role];
    const normX = side === 'left' ? baseNorm.x : 1 - baseNorm.x;
    const dorsalOffsetNormY =
      role === 'thumb'
        ? FINGER_BASE_LABEL_SPEC.thumbShiftNormY
        : FINGER_BASE_LABEL_SPEC.dorsalShiftNormY;
    const localXU = spriteBox.xU + spriteBox.widthU * normX;
    const localYU = spriteBox.yU + spriteBox.heightU * (baseNorm.y + dorsalOffsetNormY);

    const { visible, text, isEmphasized } = resolveLabelTextAndEmphasis(
      fingerId,
      role,
      state,
      visualState,
      layout,
      keymapLegendStyle,
      handGuideLegendStyle,
    );

    const isCompactGlyph = text.length > 1;
    const { widthU, heightU, bevelDepthU, radiusU, glyphFontSizeU } =
      resolveAdaptiveCardGeometry(role, isCompactGlyph, minNeighborSpacingU);

    const worldXU = localXU + spriteBox.reachShiftXU;
    const worldYU = localYU + spriteBox.reachShiftYU;

    return {
      fingerId,
      role,
      localXU,
      localYU,
      worldXU,
      worldYU,
      widthU,
      heightU,
      bevelDepthU,
      radiusU,
      glyphFontSizeU,
      visible,
      text,
      glyphKind: resolveGlyphKind(text),
      tone: resolveTone(state),
      isEmphasized,
      isCompactGlyph,
      isOccludingActiveKey: checkOccludesActiveKey(
        state,
        worldXU,
        worldYU,
        widthU,
        heightU,
        targets,
      ),
    };
  });
}
