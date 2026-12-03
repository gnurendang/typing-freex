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

import { describe, expect, it } from 'vitest';
import { computeHandVisualState } from '../../hand-guide/hand-state';
import { DEFAULT_KEYBOARD_LAYOUT, type KeymapStyle } from '../../keymap';
import { computeHandOverlayPose } from '../hand-overlay-geometry';
import {
  HAND_SPRITE_ARCHETYPES,
  SPRITE_CELL_PIXEL_HEIGHT,
  SPRITE_CELL_PIXEL_WIDTH,
  SPRITE_LEFT_FOUR_FINGER_CENTER_NORM_X,
  SPRITE_RIGHT_FOUR_FINGER_CENTER_NORM_X,
  SPRITE_SHEET_PIXEL_HEIGHT,
  SPRITE_SHEET_PIXEL_WIDTH,
  cleanHandSpriteCellRgba,
  computeHandSpriteBlueprint,
  listRequiredSpriteSlices,
  resolveHandSidePoseId,
  resolveSpriteHalfBoundsNorm,
  resolveSpriteHalfPixelRect,
  resolveSpriteOverlayViewBox,
} from '../hand-sprite-guide';

const ALL_GEOMETRIES: readonly KeymapStyle[] = [
  'staggered',
  'alice',
  'matrix',
  'split',
  'split_matrix',
  'steno',
  'steno_matrix',
];

describe('hand-sprite-selector & sprite-cleaner pipeline', () => {
  it('resolves valid non-overlapping pixel crops inside 4608x3200 2x HD poised sprite sheet for all 30 cells', () => {
    expect(SPRITE_SHEET_PIXEL_WIDTH).toBe(4608);
    expect(SPRITE_SHEET_PIXEL_HEIGHT).toBe(3200);

    for (let cell = 1; cell <= 30; cell++) {
      const left = resolveSpriteHalfPixelRect(cell, 'left');
      const right = resolveSpriteHalfPixelRect(cell, 'right');

      expect(left.x).toBeGreaterThanOrEqual(0);
      expect(left.y).toBeGreaterThanOrEqual(0);
      expect(left.x + left.width).toBeLessThan(right.x);
      expect(right.x + right.width).toBeLessThanOrEqual(SPRITE_SHEET_PIXEL_WIDTH);
      expect(left.y + left.height).toBeLessThanOrEqual(SPRITE_SHEET_PIXEL_HEIGHT);
      expect(left.width).toBe(312);
      expect(left.height).toBe(416);

      const cellColZeroX = left.col * SPRITE_CELL_PIXEL_WIDTH;
      const cellRowZeroY = left.row * SPRITE_CELL_PIXEL_HEIGHT;
      expect(left.x).toBeGreaterThan(cellColZeroX);
      expect(left.y).toBeGreaterThan(cellRowZeroY);

      const normLeft = resolveSpriteHalfBoundsNorm(cell, 'left');
      expect(normLeft.normX).toBeGreaterThanOrEqual(0);
      expect(normLeft.normX + normLeft.normW).toBeLessThanOrEqual(1);
    }

    const requiredSlices = listRequiredSpriteSlices();
    expect(requiredSlices.length).toBe(60);
  });

  it('defines dedicated symmetric Left/Right cells and all 5 calibrated fingertip coordinates per archetype', () => {
    const archetypes = Object.values(HAND_SPRITE_ARCHETYPES);
    expect(archetypes).toHaveLength(30);

    for (const arch of archetypes) {
      expect(arch.left.sourceHalf).toBe('left');
      expect(arch.right.sourceHalf).toBe('right');
      expect(arch.left.cellNumber).toBe(arch.right.cellNumber);
      expect(arch.left.mirrorX).toBe(false);
      expect(arch.right.mirrorX).toBe(false);

      for (const role of ['pinky', 'ring', 'middle', 'index', 'thumb'] as const) {
        const pt = arch.leftFingerTipsNorm[role];
        expect(pt.x).toBeGreaterThan(0);
        expect(pt.x).toBeLessThan(1);
        expect(pt.y).toBeGreaterThan(0);
        expect(pt.y).toBeLessThan(1);

        const basePt = arch.leftKnuckleBasesNorm[role];
        expect(basePt.x).toBeGreaterThan(0);
        expect(basePt.x).toBeLessThan(1);
        expect(basePt.y).toBeGreaterThan(pt.y);
        expect(basePt.y).toBeLessThan(1);
      }
    }
  });

  it('keeps non-split hands cleanly separated, projects 5 fingertip glow nodes, and targets active keycaps across all 7 geometries', () => {
    for (const style of ALL_GEOMETRIES) {
      const visualState = computeHandVisualState(
        'R',
        'Running',
        DEFAULT_KEYBOARD_LAYOUT,
        {},
        1000,
        'next',
      );
      const pose = computeHandOverlayPose({
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style,
        showKeys: 'full',
        visualState,
        nextExpectedChar: 'R',
      });

      expect(resolveHandSidePoseId(pose.leftHand)).toBe('index_up');
      expect(resolveHandSidePoseId(pose.rightHand)).toBe('pinky_outer_down');

      const bp = computeHandSpriteBlueprint({ pose });

      const leftMeasuredCenterX =
        bp.leftHand.sprite.xU + bp.leftHand.sprite.widthU * SPRITE_LEFT_FOUR_FINGER_CENTER_NORM_X;
      const rightMeasuredCenterX =
        bp.rightHand.sprite.xU + bp.rightHand.sprite.widthU * SPRITE_RIGHT_FOUR_FINGER_CENTER_NORM_X;
      expect(leftMeasuredCenterX).toBeCloseTo(
        bp.leftHand.sprite.fourFingerCenterXU + bp.leftHand.sprite.separationBiasXU,
        3,
      );
      expect(rightMeasuredCenterX).toBeCloseTo(
        bp.rightHand.sprite.fourFingerCenterXU + bp.rightHand.sprite.separationBiasXU,
        3,
      );

      // Active target fingertip AND opposite-hand Shift fingertip land accurately on target keycap centers
      const leftIndex = pose.leftHand.fingers.find((f) => f.fingerId === 'l_index')!;
      const rightPinky = pose.rightHand.fingers.find((f) => f.fingerId === 'r_pinky')!;
      expect(bp.leftHand.sprite.separationBiasXU).toBe(0);
      expect(bp.rightHand.sprite.separationBiasXU).toBe(0);
      expect(bp.leftHand.sprite.activeTipWorldXU).toBeCloseTo(leftIndex.tipXU, 3);
      expect(bp.leftHand.sprite.activeTipWorldYU).toBeCloseTo(leftIndex.tipYU, 3);
      expect(bp.rightHand.sprite.activeTipWorldXU).toBeCloseTo(rightPinky.tipXU, 3);
      expect(bp.rightHand.sprite.activeTipWorldYU).toBeCloseTo(rightPinky.tipYU, 3);

      // All 5 fingertip glow nodes projected per hand, with primary target matching active digit
      expect(bp.leftHand.fingertips).toHaveLength(5);
      expect(bp.rightHand.fingertips).toHaveLength(5);
      const leftIndexTipGlow = bp.leftHand.fingertips.find((n) => n.fingerId === 'l_index')!;
      expect(leftIndexTipGlow.isPrimaryTarget).toBe(true);
      expect(leftIndexTipGlow.state).toBe('target');
      expect(leftIndexTipGlow.worldXU).toBeCloseTo(leftIndex.tipXU, 3);
      expect(leftIndexTipGlow.worldYU).toBeCloseTo(leftIndex.tipYU, 3);

      const overlayVb = resolveSpriteOverlayViewBox(bp, pose, 'both', false);
      expect(overlayVb.heightU).toBeGreaterThanOrEqual(bp.maxBottomYU);
    }

    // Verify clean thumb clearance on Staggered at rest
    const idlePose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState: computeHandVisualState(null, 'Idle', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'static'),
      nextExpectedChar: null,
    });
    const idleBp = computeHandSpriteBlueprint({ pose: idlePose });
    const leftThumbEdge = idleBp.leftHand.sprite.xU + idleBp.leftHand.sprite.widthU * 0.9;
    const rightThumbEdge = idleBp.rightHand.sprite.xU + idleBp.rightHand.sprite.widthU * 0.1;
    expect(rightThumbEdge - leftThumbEdge).toBeGreaterThan(0.15);
  });

  it('routes distinct poised animations across all 5 fingers & rows including full Ring Finger poses', () => {
    const cases: ReadonlyArray<{
      readonly char: string;
      readonly side: 'left' | 'right';
      readonly expectedPose: string;
    }> = [
      // Index (home, upper, number, lower, inner)
      { char: 'f', side: 'left', expectedPose: 'index_home_tap' },
      { char: 'j', side: 'right', expectedPose: 'index_home_tap' },
      { char: 'r', side: 'left', expectedPose: 'index_up' },
      { char: '4', side: 'left', expectedPose: 'index_far_up' },
      { char: 'v', side: 'left', expectedPose: 'index_down' },
      { char: 'g', side: 'left', expectedPose: 'index_inner_mid' },
      { char: 't', side: 'left', expectedPose: 'index_inner_top' },
      { char: '6', side: 'right', expectedPose: 'index_inner_far_up' },
      { char: 'b', side: 'left', expectedPose: 'index_inner_down' },
      { char: 'n', side: 'right', expectedPose: 'index_inner_down' },

      // Middle (home, upper, number, lower)
      { char: 'd', side: 'left', expectedPose: 'middle_home_tap' },
      { char: 'e', side: 'left', expectedPose: 'middle_up' },
      { char: '8', side: 'right', expectedPose: 'middle_far_up' },
      { char: 'c', side: 'left', expectedPose: 'middle_down' },

      // Ring Finger (dedicated animations for ALL 4 rows!)
      { char: 's', side: 'left', expectedPose: 'ring_home_tap' },
      { char: 'l', side: 'right', expectedPose: 'ring_home_tap' },
      { char: 'w', side: 'left', expectedPose: 'ring_up' },
      { char: 'o', side: 'right', expectedPose: 'ring_up' },
      { char: '2', side: 'left', expectedPose: 'ring_far_up' },
      { char: '9', side: 'right', expectedPose: 'ring_far_up' },
      { char: 'x', side: 'left', expectedPose: 'ring_down' },
      { char: '.', side: 'right', expectedPose: 'ring_down' },

      // Pinky (home, upper, number, lower, outer, wide stretch)
      { char: 'a', side: 'left', expectedPose: 'pinky_home_tap' },
      { char: 'p', side: 'right', expectedPose: 'pinky_up' },
      { char: '1', side: 'left', expectedPose: 'pinky_far_up' },
      { char: '/', side: 'right', expectedPose: 'pinky_down' },
      { char: '\'', side: 'right', expectedPose: 'pinky_outer' },
      { char: '[', side: 'right', expectedPose: 'pinky_outer_up' },
      { char: '=', side: 'right', expectedPose: 'wide_stretch' },
      { char: 'J', side: 'left', expectedPose: 'pinky_outer_down' },
      { char: 'A', side: 'right', expectedPose: 'pinky_outer_down' },

      // Thumb
      { char: ' ', side: 'right', expectedPose: 'thumb_space' },
    ];

    for (const tc of cases) {
      const visualState = computeHandVisualState(
        tc.char,
        'Running',
        DEFAULT_KEYBOARD_LAYOUT,
        {},
        1000,
        'next',
      );
      const pose = computeHandOverlayPose({
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style: 'staggered',
        showKeys: 'full',
        visualState,
        nextExpectedChar: tc.char,
      });

      const bp = computeHandSpriteBlueprint({ pose });
      const handBp = tc.side === 'left' ? bp.leftHand : bp.rightHand;
      const otherHandBp = tc.side === 'left' ? bp.rightHand : bp.leftHand;

      expect(handBp.sprite.poseId).toBe(tc.expectedPose);
      if (tc.char !== 'A' && tc.char !== 'J') {
        expect(otherHandBp.sprite.poseId).toBe('rest_home');
      }
    }
  });

  it('memoizes per-hand sprite blueprints deterministically across repeated calls', () => {
    const visualState = computeHandVisualState(
      'j',
      'Running',
      DEFAULT_KEYBOARD_LAYOUT,
      {},
      1000,
      'next',
    );
    const pose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState,
      nextExpectedChar: 'j',
    });

    const first = computeHandSpriteBlueprint({ pose });
    const second = computeHandSpriteBlueprint({ pose });
    expect(first.leftHand).toBe(second.leftHand);
    expect(first.rightHand).toBe(second.rightHand);
  });

  it('strips both exterior neutral gray background AND enclosed interior pockets between fingers while preserving skin tones', () => {
    const w = 28;
    const h = 28;
    const rgba = new Uint8ClampedArray(w * h * 4);

    // Fill outer background light gray
    for (let i = 0; i < w * h; i++) {
      rgba[i * 4] = 222;
      rgba[i * 4 + 1] = 222;
      rgba[i * 4 + 2] = 222;
      rgba[i * 4 + 3] = 255;
    }

    // Draw warm skin rectangle with dark ink outline (x: 6..21, y: 6..21)
    for (let y = 6; y <= 21; y++) {
      for (let x = 6; x <= 21; x++) {
        const isOuterEdge = x === 6 || x === 21 || y === 6 || y === 21;
        const off = (y * w + x) * 4;
        if (isOuterEdge) {
          rgba[off] = 25;
          rgba[off + 1] = 20;
          rgba[off + 2] = 18;
        } else {
          rgba[off] = 242;
          rgba[off + 1] = 186;
          rgba[off + 2] = 148;
        }
      }
    }

    // Seal a trapped interior neutral gray pocket (x: 11..15, y: 11..15) behind dark ink ring (10..16, 10..16)
    for (let y = 10; y <= 16; y++) {
      for (let x = 10; x <= 16; x++) {
        const isRingEdge = x === 10 || x === 16 || y === 10 || y === 16;
        const off = (y * w + x) * 4;
        if (isRingEdge) {
          rgba[off] = 25;
          rgba[off + 1] = 20;
          rgba[off + 2] = 18;
        } else {
          rgba[off] = 226;
          rgba[off + 1] = 226;
          rgba[off + 2] = 228;
        }
      }
    }

    cleanHandSpriteCellRgba(rgba, w, h, { x: 0, y: 0, width: w, height: h });

    // Exterior cleared
    expect(rgba[(2 * w + 2) * 4 + 3]).toBe(0);
    // Warm skin preserved inside [7..9] band
    expect(rgba[(8 * w + 8) * 4 + 3]).toBe(255);
    expect(rgba[(8 * w + 8) * 4]).toBe(242);
    // Sealed interior white/gray pocket completely cleared to alpha=0
    expect(rgba[(13 * w + 13) * 4 + 3]).toBe(0);
  });

  it('keeps overlay viewBox strictly keystroke-invariant and prevents post-press fingers from hijacking next-key targets', () => {
    const sampleChars = ['1', '4', 'r', 'f', 'v', ' ', 'R', 'J', '=', '\n'];
    const heights = new Set<number>();

    for (const ch of sampleChars) {
      const visualState = computeHandVisualState(
        ch,
        'Running',
        DEFAULT_KEYBOARD_LAYOUT,
        {},
        1000,
        'next',
      );
      const pose = computeHandOverlayPose({
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style: 'staggered',
        showKeys: 'full',
        visualState,
        nextExpectedChar: ch,
      });
      const bp = computeHandSpriteBlueprint({ pose });
      const vb = resolveSpriteOverlayViewBox(bp, pose, 'both', false);
      heights.add(Number(vb.heightU.toFixed(4)));
    }
    expect(heights.size).toBe(1);

    // Simulate just pressed 'f' (l_index pressed) while next expected char is 'j' (r_index target)
    const crossHandState = computeHandVisualState(
      'j',
      'Running',
      DEFAULT_KEYBOARD_LAYOUT,
      { l_index: { startTime: 960, isError: false } },
      1000,
      'next',
    );
    const crossPose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState: crossHandState,
      nextExpectedChar: 'j',
    });
    const lIndex = crossPose.leftHand.fingers.find((f) => f.fingerId === 'l_index')!;
    const rIndex = crossPose.rightHand.fingers.find((f) => f.fingerId === 'r_index')!;
    const keyF = crossPose.layoutMap.keys['KeyF']!;
    const keyJ = crossPose.layoutMap.keys['KeyJ']!;

    // Left index MUST stay on KeyF (never teleport across to KeyJ!)
    expect(lIndex.tipXU).toBeCloseTo(keyF.cx, 2);
    expect(rIndex.tipXU).toBeCloseTo(keyJ.cx, 3);

    // Same-hand consecutive transition: l_index pressed ('f') while next char is 'e' (l_middle target)
    const sameHandState = computeHandVisualState(
      'e',
      'Running',
      DEFAULT_KEYBOARD_LAYOUT,
      { l_index: { startTime: 960, isError: false } },
      1000,
      'next',
    );
    const samePose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState: sameHandState,
      nextExpectedChar: 'e',
    });
    const sameBp = computeHandSpriteBlueprint({ pose: samePose });
    expect(sameBp.leftHand.sprite.poseId).toBe('middle_up');
    const keyE = samePose.layoutMap.keys['KeyE']!;
    expect(sameBp.leftHand.sprite.activeTipWorldXU).toBeCloseTo(keyE.cx, 3);
    expect(sameBp.leftHand.sprite.activeTipWorldYU).toBeCloseTo(keyE.cy, 3);
  });

  it('stabilizes home-row palm vertical motion (anti-wobble <= 0.08u) while keeping micro strike <= 0.03u', () => {
    const homeChars = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'] as const;
    for (const ch of homeChars) {
      const vs = computeHandVisualState(
        ch,
        'Running',
        DEFAULT_KEYBOARD_LAYOUT,
        { l_index: { startTime: 990, isError: false } },
        1000,
        'next',
      );
      const pose = computeHandOverlayPose({
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style: 'staggered',
        showKeys: 'full',
        visualState: vs,
        nextExpectedChar: ch,
      });
      const bp = computeHandSpriteBlueprint({ pose, visualState: vs, layout: DEFAULT_KEYBOARD_LAYOUT });
      expect(Math.abs(bp.leftHand.sprite.reachShiftYU)).toBeLessThanOrEqual(0.08);
      expect(Math.abs(bp.rightHand.sprite.reachShiftYU)).toBeLessThanOrEqual(0.08);
      expect(Math.abs(bp.leftHand.sprite.reachShiftXU)).toBeLessThanOrEqual(0.10);
      expect(Math.abs(bp.rightHand.sprite.reachShiftXU)).toBeLessThanOrEqual(0.10);
      expect(bp.leftHand.sprite.strikePressYU).toBeLessThanOrEqual(0.03);
      expect(bp.rightHand.sprite.strikePressYU).toBeLessThanOrEqual(0.03);
    }
  });
});
