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
 * Stage 5 — Pure Headless 30-Pose Selector, 1:1 Active Fingertip Targeting, & 5-Digit Glow Projector.
 * Zero DOM, Canvas, or Svelte dependencies (UNIX Rule of Separation).
 *
 * Independently resolves Left and Right hand sprite frames from `HandOverlayGeometryResult`,
 * aligns resting 4-finger span 1:1 with `A-S-D-F` / `J-K-L-;`, applies gentle outward thumb clearance
 * on compact non-split keyboards (`staggered`, `matrix`, `steno`), targets active fingertips onto
 * exact keycap centers across all 7 keyboard geometries, projects all 5 per-hand fingertip glow nodes,
 * and memoizes via bounded LRU cache.
 */

import type { FingerId, KeyboardLayoutDef } from '../../hand-guide/finger-map';
import type {
  HandGuideHands,
  HandVisualState,
  VisualFingerState,
} from '../../hand-guide/hand-state';
import type { KeymapLegendStyle } from '../../keymap/keymap-geometry';
import {
  resolveStaticOverlayEnvelopeHeightU,
  type FingerOverlayPose,
  type HandOverlayGeometryResult,
  type HandOverlayViewBox,
  type HandSideOverlayPose,
} from './hand-pose-solver';
import {
  HAND_SPRITE_ARCHETYPES,
  SPRITE_FOUR_FINGER_SPAN_NORM,
  SPRITE_HALF_CROP_PIXEL_HEIGHT,
  SPRITE_HALF_CROP_PIXEL_WIDTH,
  SPRITE_LEFT_FOUR_FINGER_CENTER_NORM_X,
  SPRITE_RIGHT_FOUR_FINGER_CENTER_NORM_X,
  resolveSpriteHalfPixelRect,
  type HandFingerRole,
  type HandSpritePoseId,
  type HandSpriteSide,
  type HandSpriteSourceRef,
  type SpriteCellPixelRect,
} from './hand-sprite-catalog';
import {
  resolveSpriteFingerBaseLabels,
  type LearningFingerBaseLabelNode,
} from './finger-base-labels';

export interface HandFingertipGlowNode {
  readonly role: HandFingerRole;
  readonly fingerId: FingerId;
  /** Fingertip X inside `<g class="lho-hand-motion">` local coordinates (`u`). */
  readonly localXU: number;
  /** Fingertip Y inside `<g class="lho-hand-motion">` local coordinates (`u`). */
  readonly localYU: number;
  /** Final world keyboard-unit coordinates after reach translation (`u`). */
  readonly worldXU: number;
  readonly worldYU: number;
  readonly state: VisualFingerState;
  readonly isPrimaryTarget: boolean;
}

export interface HandSpritePlacement {
  readonly poseId: HandSpritePoseId;
  readonly source: HandSpriteSourceRef;
  readonly pixelRect: SpriteCellPixelRect;
  /** Base bounding box in keyboard unit coordinates (`u`). */
  readonly xU: number;
  readonly yU: number;
  readonly widthU: number;
  readonly heightU: number;
  /** Symmetric 4-finger home center in keyboard unit coordinates (`u`). */
  readonly fourFingerCenterXU: number;
  readonly homeRowYU: number;
  /** Outward separation bias (u) applied on compact non-split keyboards to prevent thumb overlap. */
  readonly separationBiasXU: number;
  /** Smooth ergonomic reach translation (u) placing active fingertip over target keycap. */
  readonly reachShiftXU: number;
  readonly reachShiftYU: number;
  /** Instant strike depth offset (u) when `pressed` or `pressed_error`. */
  readonly strikePressYU: number;
  /** Resolved world-unit fingertip coordinates (`u`) after reach translation. */
  readonly activeTipWorldXU: number | null;
  readonly activeTipWorldYU: number | null;
}

export interface HandSideSpriteBlueprint {
  readonly side: HandSpriteSide;
  readonly rotationDeg: number;
  readonly originXU: number;
  readonly originYU: number;
  readonly hasActiveFinger: boolean;
  readonly activeState: VisualFingerState;
  readonly sprite: HandSpritePlacement;
  /** Pixel-calibrated fingertip positions across all 5 digits on this hand for optional interactive glow. */
  readonly fingertips: readonly HandFingertipGlowNode[];
  /** Pixel-calibrated knuckle-base keycap character badges across all 5 digits. */
  readonly baseLabels: readonly LearningFingerBaseLabelNode[];
}

export interface HandSpriteOverlayBlueprint {
  readonly leftHand: HandSideSpriteBlueprint;
  readonly rightHand: HandSideSpriteBlueprint;
  readonly maxBottomYU: number;
}

const MAX_CACHE_ENTRIES = 128;
const handSpriteCache = new Map<string, HandSideSpriteBlueprint>();

const CROP_ASPECT_HEIGHT_PER_WIDTH =
  SPRITE_HALF_CROP_PIXEL_HEIGHT / SPRITE_HALF_CROP_PIXEL_WIDTH;

const FINGER_ROLES: readonly HandFingerRole[] = ['pinky', 'ring', 'middle', 'index', 'thumb'];

function isBottomRowReach(finger: FingerOverlayPose): boolean {
  return finger.tipYU - finger.homeYU > 0.55;
}

function isTopOrNumberReach(finger: FingerOverlayPose): boolean {
  return finger.tipYU - finger.homeYU < -0.45;
}

function isNumberRowReach(finger: FingerOverlayPose): boolean {
  return finger.tipYU - finger.homeYU < -1.45;
}

function isOuterHorizontalReach(finger: FingerOverlayPose, side: HandSpriteSide): boolean {
  const dx = finger.tipXU - finger.homeXU;
  // ANSI number row `'1'` sits at `-0.745u` left of `'A'`; `-0.90u` keeps `'1'` in `pinky_far_up`
  // while genuine left outer (`Tab`/`Caps`/`~`/`\\`) and right outer (`'`, `[`, `Enter`, `-`, `=`) route to outer poses.
  return side === 'left' ? dx < -0.90 : dx > 0.80;
}

function isWideOuterReach(finger: FingerOverlayPose, side: HandSpriteSide): boolean {
  const dx = finger.tipXU - finger.homeXU;
  return side === 'left' ? dx < -1.32 : dx > 1.32;
}

function isInnerHorizontalReach(finger: FingerOverlayPose, side: HandSpriteSide): boolean {
  const dx = finger.tipXU - finger.homeXU;
  // On ANSI staggered bottom row, `ShiftLeft` (`+0.558u`) shifts `'v'` slightly right (`+0.558u`);
  // threshold `0.72u` separates genuine Left inner reaches (`t` +0.84u, `g` +1.12u, `b` +1.67u)
  // while Right inner reaches move left (`n` -0.56u, `h` -1.12u, `y` -1.39u) so `-0.45u` catches all.
  return side === 'left' ? dx > 0.72 : dx < -0.45;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickPrimaryActiveFinger(hand: HandSideOverlayPose): FingerOverlayPose | null {
  return (
    hand.fingers.find((f) => f.state === 'target') ??
    hand.fingers.find((f) => f.state === 'shift_target') ??
    hand.fingers.find((f) => f.state === 'pressed_error') ??
    hand.fingers.find((f) => f.state === 'pressed') ??
    null
  );
}

/**
 * Selects one of the 30 canonical poised sprite pose archetypes for a single hand side
 * based on active finger role and 2D reach vector (`dx`, `dy`).
 */
export function resolveHandSidePoseId(hand: HandSideOverlayPose): HandSpritePoseId {
  const active = pickPrimaryActiveFinger(hand);
  if (!active) {
    return 'rest_home';
  }

  const role = active.fingerId.slice(2) as HandFingerRole;

  switch (role) {
    case 'thumb':
      return isInnerHorizontalReach(active, hand.side) ? 'thumb_inner' : 'thumb_space';

    case 'pinky': {
      if (active.state === 'shift_target') {
        return 'pinky_outer_down';
      }
      if (isWideOuterReach(active, hand.side)) {
        return 'wide_stretch';
      }
      if (isOuterHorizontalReach(active, hand.side)) {
        if (isTopOrNumberReach(active)) return 'pinky_outer_up';
        if (isBottomRowReach(active)) return 'pinky_outer_down';
        return 'pinky_outer';
      }
      if (isBottomRowReach(active)) return 'pinky_down';
      if (isNumberRowReach(active)) return 'pinky_far_up';
      if (isTopOrNumberReach(active)) return 'pinky_up';
      return 'pinky_home_tap';
    }

    case 'ring': {
      if (isBottomRowReach(active)) return 'ring_down';
      if (isNumberRowReach(active)) return 'ring_far_up';
      if (isTopOrNumberReach(active)) return 'ring_up';
      return 'ring_home_tap';
    }

    case 'middle': {
      if (isBottomRowReach(active)) return 'middle_down';
      if (isNumberRowReach(active)) return 'middle_far_up';
      if (isTopOrNumberReach(active)) return 'middle_up';
      return 'middle_home_tap';
    }

    case 'index': {
      if (isInnerHorizontalReach(active, hand.side)) {
        if (isBottomRowReach(active)) return 'index_inner_down';
        if (isNumberRowReach(active)) return 'index_inner_far_up';
        if (isTopOrNumberReach(active)) return 'index_inner_top';
        return 'index_inner_mid';
      }
      if (isBottomRowReach(active)) return 'index_down';
      if (isNumberRowReach(active)) return 'index_far_up';
      if (isTopOrNumberReach(active)) return 'index_up';
      return 'index_home_tap';
    }

    default:
      return 'rest_home';
  }
}

const HOME_ROW_POSES = new Set<HandSpritePoseId>([
  'rest_home',
  'index_home_tap',
  'middle_home_tap',
  'ring_home_tap',
  'pinky_home_tap',
]);

function isHomeRowPose(poseId: HandSpritePoseId): boolean {
  return HOME_ROW_POSES.has(poseId);
}

function buildCacheKey(
  hand: HandSideOverlayPose,
  innerGapU: number,
  targetChar: string | null,
  legendStyle: KeymapLegendStyle,
  isShiftActive: boolean,
  layoutId: string,
  pressedLabels: Readonly<Partial<Record<FingerId, string>>> | undefined,
): string {
  const effectiveShift = legendStyle === 'dynamic' && isShiftActive ? 1 : 0;
  let key =
    `${hand.side}|${hand.rotationDeg}|${Math.round(innerGapU * 100)}|` +
    `${targetChar ?? ''}|${legendStyle}|${effectiveShift}|${layoutId}|` +
    `${Math.round(hand.originXU * 100)},${Math.round(hand.originYU * 100)}`;

  for (let i = 0; i < hand.fingers.length; i++) {
    const f = hand.fingers[i]!;
    key +=
      `|${f.fingerId}:${f.state}:${Math.round(f.homeXU * 100)},${Math.round(f.homeYU * 100)}>` +
      `${Math.round(f.tipXU * 100)},${Math.round(f.tipYU * 100)}:${pressedLabels?.[f.fingerId] ?? ''}`;
  }
  return key;
}

function computeSideSpritePlacement(
  hand: HandSideOverlayPose,
  poseId: HandSpritePoseId,
  _innerGapU: number,
): HandSpritePlacement {
  const archetype = HAND_SPRITE_ARCHETYPES[poseId];
  const source = hand.side === 'left' ? archetype.left : archetype.right;
  const pixelRect = resolveSpriteHalfPixelRect(source.cellNumber, source.sourceHalf);

  const pinky = hand.fingers.find((f) => f.fingerId.endsWith('_pinky'));
  const ring = hand.fingers.find((f) => f.fingerId.endsWith('_ring'));
  const middle = hand.fingers.find((f) => f.fingerId.endsWith('_middle'));
  const index = hand.fingers.find((f) => f.fingerId.endsWith('_index'));

  const fourFingerSpanU =
    pinky && index ? Math.abs(index.homeXU - pinky.homeXU) : 3.346;

  // Keep resting 4-finger span aligned 1:1 with A-S-D-F / J-K-L-; across all 7 geometries.
  // G & H already separate the two index fingers by 3.35u (thumb gap > 1.85u with zero bias).
  const widthU = clamp(fourFingerSpanU / SPRITE_FOUR_FINGER_SPAN_NORM, 5.4, 6.45);
  const heightU = widthU * CROP_ASPECT_HEIGHT_PER_WIDTH;

  const fourFingerCenterXU =
    pinky && index ? (pinky.homeXU + index.homeXU) * 0.5 : hand.palmCenterXU;

  const homeRowSamples: number[] = [];
  if (pinky) homeRowSamples.push(pinky.homeYU);
  if (ring) homeRowSamples.push(ring.homeYU);
  if (middle) homeRowSamples.push(middle.homeYU);
  if (index) homeRowSamples.push(index.homeYU);
  const homeRowYU =
    homeRowSamples.length > 0
      ? homeRowSamples.reduce((acc, v) => acc + v, 0) / homeRowSamples.length
      : hand.palmCenterYU - 2.46;

  const centerNormX =
    hand.side === 'left'
      ? SPRITE_LEFT_FOUR_FINGER_CENTER_NORM_X
      : SPRITE_RIGHT_FOUR_FINGER_CENTER_NORM_X;

  const separationBiasXU = 0;
  const xU = fourFingerCenterXU + separationBiasXU - widthU * centerNormX;
  const yU = homeRowYU - heightU * archetype.homeTipAnchorNormY;

  const active = pickPrimaryActiveFinger(hand);

  let reachShiftXU = 0;
  let reachShiftYU = 0;
  let activeTipWorldXU: number | null = null;
  let activeTipWorldYU: number | null = null;

  if (active) {
    const activeRole = active.fingerId.slice(2) as HandFingerRole;
    const tipNorm = archetype.leftFingerTipsNorm[activeRole];
    const tipNormX = hand.side === 'left' ? tipNorm.x : 1 - tipNorm.x;
    const tipNormY = tipNorm.y;
    const baseTipXU = xU + widthU * tipNormX;
    const baseTipYU = yU + heightU * tipNormY;

    const rawDx = active.tipXU - baseTipXU;
    const rawDy = active.tipYU - baseTipYU;

    // Calm Home-Row Stabilization: keep palms rock-steady when tapping A-S-D-F / J-K-L-;
    // while keeping full 1:1 targeting for off-home reaches across all 7 keyboard geometries.
    if (isHomeRowPose(poseId)) {
      reachShiftXU = clamp(rawDx * 0.20, -0.10, 0.10);
      reachShiftYU = clamp(rawDy * 0.14, -0.08, 0.08);
    } else {
      reachShiftXU = clamp(rawDx, -3.25, 3.25);
      reachShiftYU = clamp(rawDy, -2.75, 2.25);
    }
    activeTipWorldXU = baseTipXU + reachShiftXU;
    activeTipWorldYU = baseTipYU + reachShiftYU;
  }

  const strikePressYU =
    active && (active.state === 'pressed' || active.state === 'pressed_error')
      ? 0.03
      : 0;

  return {
    poseId,
    source,
    pixelRect,
    xU,
    yU,
    widthU,
    heightU,
    fourFingerCenterXU,
    homeRowYU,
    separationBiasXU,
    reachShiftXU,
    reachShiftYU,
    strikePressYU,
    activeTipWorldXU,
    activeTipWorldYU,
  };
}

function projectFingertipGlowNodes(
  hand: HandSideOverlayPose,
  sprite: HandSpritePlacement,
  primaryActive: FingerOverlayPose | null,
): readonly HandFingertipGlowNode[] {
  const archetype = HAND_SPRITE_ARCHETYPES[sprite.poseId];
  const sidePrefix = hand.side === 'left' ? 'l_' : 'r_';

  return FINGER_ROLES.map((role) => {
    const fingerId = `${sidePrefix}${role}` as FingerId;
    const fingerPose = hand.fingers.find((f) => f.fingerId === fingerId);
    const tipNorm = archetype.leftFingerTipsNorm[role];
    const normX = hand.side === 'left' ? tipNorm.x : 1 - tipNorm.x;
    const localXU = sprite.xU + sprite.widthU * normX;
    const localYU = sprite.yU + sprite.heightU * tipNorm.y;

    return {
      role,
      fingerId,
      localXU,
      localYU,
      worldXU: localXU + sprite.reachShiftXU,
      worldYU: localYU + sprite.reachShiftYU,
      state: fingerPose?.state ?? 'idle',
      isPrimaryTarget: primaryActive?.fingerId === fingerId,
    };
  });
}

function rotatePoint(
  xU: number,
  yU: number,
  originXU: number,
  originYU: number,
  rotationDeg: number,
): { readonly xU: number; readonly yU: number } {
  if (rotationDeg === 0) return { xU, yU };
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = xU - originXU;
  const dy = yU - originYU;
  return {
    xU: originXU + dx * cos - dy * sin,
    yU: originYU + dx * sin + dy * cos,
  };
}

function computeRotatedSpriteBounds(hand: HandSideSpriteBlueprint): {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
} {
  const s = hand.sprite;
  const corners = [
    { x: s.xU + s.reachShiftXU, y: s.yU + s.reachShiftYU },
    { x: s.xU + s.widthU + s.reachShiftXU, y: s.yU + s.reachShiftYU },
    { x: s.xU + s.reachShiftXU, y: s.yU + s.heightU + s.reachShiftYU + 0.1 },
    { x: s.xU + s.widthU + s.reachShiftXU, y: s.yU + s.heightU + s.reachShiftYU + 0.1 },
  ];

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const pt of corners) {
    const r = rotatePoint(pt.x, pt.y, hand.originXU, hand.originYU, hand.rotationDeg);
    if (r.xU < minX) minX = r.xU;
    if (r.yU < minY) minY = r.yU;
    if (r.xU > maxX) maxX = r.xU;
    if (r.yU > maxY) maxY = r.yU;
  }

  return { minX, minY, maxX, maxY };
}

function buildFallbackVisualState(hand: HandSideOverlayPose, targetChar: string | null): HandVisualState {
  const states: Record<FingerId, VisualFingerState> = {
    l_pinky: 'idle',
    l_ring: 'idle',
    l_middle: 'idle',
    l_index: 'idle',
    l_thumb: 'idle',
    r_thumb: 'idle',
    r_index: 'idle',
    r_middle: 'idle',
    r_ring: 'idle',
    r_pinky: 'idle',
  };
  for (const fg of hand.fingers) {
    states[fg.fingerId] = fg.state;
  }
  return {
    fingerStates: states,
    targetChar,
    isSuspended: false,
  };
}

function buildHandSideSpriteBlueprint(
  hand: HandSideOverlayPose,
  innerGapU: number,
  visualState: HandVisualState | undefined,
  layout: KeyboardLayoutDef | undefined,
  legendStyle: KeymapLegendStyle,
  isShiftActive: boolean,
): HandSideSpriteBlueprint {
  const key = buildCacheKey(
    hand,
    innerGapU,
    visualState?.targetChar ?? null,
    legendStyle,
    isShiftActive,
    layout?.id ?? 'default',
    visualState?.pressedLabels,
  );
  const cached = handSpriteCache.get(key);
  if (cached) {
    handSpriteCache.delete(key);
    handSpriteCache.set(key, cached);
    return cached;
  }

  const poseId = resolveHandSidePoseId(hand);
  const sprite = computeSideSpritePlacement(hand, poseId, innerGapU);
  const primaryActive = pickPrimaryActiveFinger(hand);
  const fingertips = projectFingertipGlowNodes(hand, sprite, primaryActive);
  const resolvedVisualState = visualState ?? buildFallbackVisualState(hand, null);
  const baseLabels = resolveSpriteFingerBaseLabels({
    hand,
    poseId,
    spriteBox: sprite,
    visualState: resolvedVisualState,
    layout,
    keymapLegendStyle: legendStyle,
    isShiftActive,
  });

  const result: HandSideSpriteBlueprint = {
    side: hand.side,
    rotationDeg: hand.rotationDeg,
    originXU: hand.originXU,
    originYU: hand.originYU,
    hasActiveFinger: primaryActive !== null,
    activeState: primaryActive ? primaryActive.state : 'idle',
    sprite,
    fingertips,
    baseLabels,
  };

  if (handSpriteCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = handSpriteCache.keys().next().value;
    if (oldest !== undefined) {
      handSpriteCache.delete(oldest);
    }
  }
  handSpriteCache.set(key, result);
  return result;
}

/**
 * Computes independent Left & Right hand sprite blueprints with 1:1 keycap alignment,
 * calm home-row stability, 5-digit fingertip glow coordinates, knuckle-base labels, and LRU memoization.
 */
export function computeHandSpriteBlueprint(options: {
  readonly pose: HandOverlayGeometryResult;
  readonly visualState?: HandVisualState;
  readonly layout?: KeyboardLayoutDef;
  readonly keymapLegendStyle?: KeymapLegendStyle;
  readonly isShiftActive?: boolean;
}): HandSpriteOverlayBlueprint {
  const {
    pose,
    visualState,
    layout,
    keymapLegendStyle = 'dynamic',
    isShiftActive = false,
  } = options;
  const lIndex = pose.leftHand.fingers.find((f) => f.fingerId === 'l_index');
  const rIndex = pose.rightHand.fingers.find((f) => f.fingerId === 'r_index');
  const innerGapU = lIndex && rIndex ? rIndex.homeXU - lIndex.homeXU : 4.5;

  const leftHand = buildHandSideSpriteBlueprint(
    pose.leftHand,
    innerGapU,
    visualState,
    layout,
    keymapLegendStyle,
    isShiftActive,
  );
  const rightHand = buildHandSideSpriteBlueprint(
    pose.rightHand,
    innerGapU,
    visualState,
    layout,
    keymapLegendStyle,
    isShiftActive,
  );
  const leftBounds = computeRotatedSpriteBounds(leftHand);
  const rightBounds = computeRotatedSpriteBounds(rightHand);
  const maxBottomYU = Math.max(pose.layoutMap.totalHeightU + 0.2, leftBounds.maxY, rightBounds.maxY);

  return {
    leftHand,
    rightHand,
    maxBottomYU,
  };
}

/**
 * Resolves the exact SVG `viewBox` framing the sprite hands without wrist clipping
 * in both Keyboard Overlay mode (`standalone = false`) and Hand Guide Preview (`standalone = true`).
 */
export function resolveSpriteOverlayViewBox(
  blueprint: HandSpriteOverlayBlueprint,
  pose: HandOverlayGeometryResult,
  showHands: HandGuideHands,
  standalone: boolean,
): HandOverlayViewBox {
  if (!standalone) {
    const widthU = pose.layoutMap.totalWidthU;
    const heightU = resolveStaticOverlayEnvelopeHeightU(pose.layoutMap);
    return {
      xU: 0,
      yU: 0,
      widthU,
      heightU,
      viewBoxAttr: `0 0 ${widthU.toFixed(3)} ${heightU.toFixed(3)}`,
    };
  }

  const boxes = [];
  if (showHands === 'both' || showHands === 'left') {
    boxes.push(computeRotatedSpriteBounds(blueprint.leftHand));
  }
  if (showHands === 'both' || showHands === 'right') {
    boxes.push(computeRotatedSpriteBounds(blueprint.rightHand));
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const b of boxes) {
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  const padX = 0.35;
  const padY = 0.35;
  const xU = minX - padX;
  const yU = minY - padY;
  const widthU = Math.max(4, maxX - minX + padX * 2);
  const heightU = Math.max(4, maxY - minY + padY * 2);

  return {
    xU,
    yU,
    widthU,
    heightU,
    viewBoxAttr: `${xU.toFixed(3)} ${yU.toFixed(3)} ${widthU.toFixed(3)} ${heightU.toFixed(3)}`,
  };
}
