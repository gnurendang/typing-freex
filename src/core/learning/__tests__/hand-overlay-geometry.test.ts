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
import {
  buildKeycapUnitLayoutMap,
  computeHandOverlayPose,
  resolveHandOverlayViewBox,
  resolveKeycapUnitPosition,
  resolveStaticOverlayEnvelopeHeightU,
} from '../hand-overlay-geometry';
import { computeHandSpriteBlueprint, resolveSpriteOverlayViewBox } from '../hand-sprite-guide';
import { computeHandVisualState } from '../../hand-guide/hand-state';
import { DEFAULT_KEYBOARD_LAYOUT, type KeymapShowKeys, type KeymapStyle } from '../../keymap';

const ALL_STYLES: readonly KeymapStyle[] = [
  'staggered',
  'alice',
  'matrix',
  'split',
  'split_matrix',
  'steno',
  'steno_matrix',
];

const ALL_SCOPES: readonly KeymapShowKeys[] = ['minimal', 'minimal_numrow', 'full'];

describe('hand-overlay-geometry', () => {
  it('computes valid positive dimensions and home-row coordinates for all 7 keyboard geometries and 3 scopes', () => {
    for (const style of ALL_STYLES) {
      for (const showKeys of ALL_SCOPES) {
        const map = buildKeycapUnitLayoutMap(DEFAULT_KEYBOARD_LAYOUT, style, showKeys);
        expect(map.totalWidthU).toBeGreaterThan(8);
        expect(map.totalHeightU).toBeGreaterThan(2.5);
        expect(map.keys['KeyF']).toBeDefined();
        expect(map.keys['KeyJ']).toBeDefined();
        expect(map.keys['KeyF']!.cx).toBeLessThan(map.keys['KeyJ']!.cx);

        const visualState = computeHandVisualState(
          'f',
          'Running',
          DEFAULT_KEYBOARD_LAYOUT,
          {},
          1000,
          'next',
        );
        const pose = computeHandOverlayPose({
          layout: DEFAULT_KEYBOARD_LAYOUT,
          style,
          showKeys,
          visualState,
          nextExpectedChar: 'f',
        });

        expect(pose.leftHand.fingers).toHaveLength(5);
        expect(pose.rightHand.fingers).toHaveLength(5);
        const leftIndex = pose.leftHand.fingers.find((f) => f.fingerId === 'l_index')!;
        expect(leftIndex.state).toBe('target');
        expect(leftIndex.isHighlighted).toBe(true);
        expect(leftIndex.tipXU).toBeCloseTo(map.keys['KeyF']!.cx, 3);
        expect(leftIndex.tipYU).toBeCloseTo(map.keys['KeyF']!.cy, 3);
      }
    }
  });

  it('tracks target reach keys and opposite-hand Shift placement dynamically', () => {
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
      style: 'staggered',
      showKeys: 'full',
      visualState,
      nextExpectedChar: 'R',
    });

    const keyR = resolveKeycapUnitPosition(pose.layoutMap, 'KeyR')!;
    const shiftRight = resolveKeycapUnitPosition(pose.layoutMap, 'ShiftRight')!;
    const leftIndex = pose.leftHand.fingers.find((f) => f.fingerId === 'l_index')!;
    const rightPinky = pose.rightHand.fingers.find((f) => f.fingerId === 'r_pinky')!;

    expect(leftIndex.state).toBe('target');
    expect(leftIndex.tipXU).toBeCloseTo(keyR.cx, 3);
    expect(leftIndex.tipYU).toBeCloseTo(keyR.cy, 3);

    expect(rightPinky.state).toBe('shift_target');
    expect(rightPinky.tipXU).toBeCloseTo(shiftRight.cx, 3);
    expect(rightPinky.tipYU).toBeCloseTo(shiftRight.cy, 3);
  });

  it('applies split gap and Alice +/-12deg hand rotations symmetrically', () => {
    const alicePose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'alice',
      showKeys: 'full',
      visualState: computeHandVisualState('f', 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'next'),
      nextExpectedChar: 'f',
    });
    expect(alicePose.leftHand.rotationDeg).toBe(12);
    expect(alicePose.rightHand.rotationDeg).toBe(-12);

    const splitPose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'split',
      showKeys: 'full',
      visualState: computeHandVisualState('f', 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'next'),
      nextExpectedChar: 'f',
    });
    expect(splitPose.layoutMap.splitGapU).toBe(2.5);
    expect(splitPose.rightHand.palmCenterXU - splitPose.leftHand.palmCenterXU).toBeGreaterThan(7);

    // Verify natural anatomical finger proportions (middle > ring/index > pinky, full palm height)
    const pinky = splitPose.leftHand.fingers.find((f) => f.fingerId === 'l_pinky')!;
    const ring = splitPose.leftHand.fingers.find((f) => f.fingerId === 'l_ring')!;
    const index = splitPose.leftHand.fingers.find((f) => f.fingerId === 'l_index')!;
    const middle = splitPose.leftHand.fingers.find((f) => f.fingerId === 'l_middle')!;
    expect(middle.lengthU).toBeGreaterThan(index.lengthU);
    expect(middle.lengthU).toBeGreaterThan(ring.lengthU);
    expect(index.lengthU).toBeGreaterThan(pinky.lengthU);
    expect(ring.lengthU).toBeGreaterThan(pinky.lengthU);
    const pinkyToMiddle = pinky.lengthU / middle.lengthU;
    expect(pinkyToMiddle).toBeGreaterThanOrEqual(0.64);
    expect(pinkyToMiddle).toBeLessThanOrEqual(0.76);
    expect(splitPose.leftHand.wristBottomYU - middle.knuckleYU).toBeGreaterThan(2.0);
  });

  it('keeps thumbs medial with realistic lateral abduction and frames standalone viewBoxes cleanly', () => {
    for (const style of ALL_STYLES) {
      const pose = computeHandOverlayPose({
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style,
        showKeys: 'full',
        visualState: computeHandVisualState('f', 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'next'),
        nextExpectedChar: 'f',
      });

      const leftThumb = pose.leftHand.fingers.find((f) => f.fingerId === 'l_thumb')!;
      const leftIndex = pose.leftHand.fingers.find((f) => f.fingerId === 'l_index')!;
      const rightThumb = pose.rightHand.fingers.find((f) => f.fingerId === 'r_thumb')!;
      const rightIndex = pose.rightHand.fingers.find((f) => f.fingerId === 'r_index')!;

      expect(leftThumb.tipXU - leftThumb.knuckleXU).toBeGreaterThanOrEqual(0.5);
      expect(leftThumb.tipXU).toBeGreaterThan(leftIndex.homeXU);
      expect(rightThumb.knuckleXU - rightThumb.tipXU).toBeGreaterThanOrEqual(0.5);
      expect(rightThumb.tipXU).toBeLessThan(rightIndex.homeXU);

      // Thumb 1st MCP must never drop below the Spacebar/bottom row
      const spaceBox = resolveKeycapUnitPosition(pose.layoutMap, 'Space', 'left');
      if (spaceBox) {
        expect(leftThumb.knuckleYU).toBeLessThan(spaceBox.cy + 0.35);
        expect(rightThumb.knuckleYU).toBeLessThan(spaceBox.cy + 0.35);
      }

      const overlayVb = resolveHandOverlayViewBox(pose, 'both', false);
      expect(overlayVb.xU).toBe(0);
      expect(overlayVb.yU).toBe(0);
      expect(overlayVb.heightU).toBe(pose.totalViewHeightU);

      const standaloneBothVb = resolveHandOverlayViewBox(pose, 'both', true);
      expect(standaloneBothVb.yU).toBeGreaterThan(0.5);
      expect(standaloneBothVb.heightU).toBeLessThan(pose.totalViewHeightU);

      const standaloneLeftVb = resolveHandOverlayViewBox(pose, 'left', true);
      expect(standaloneLeftVb.widthU).toBeLessThan(standaloneBothVb.widthU);
    }

    const alicePose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'alice',
      showKeys: 'full',
      visualState: computeHandVisualState('f', 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'next'),
      nextExpectedChar: 'f',
    });
    expect(alicePose.totalViewHeightU).toBeGreaterThan(8.5);

    const spriteBp = computeHandSpriteBlueprint({ pose: alicePose });
    const standaloneSpriteVb = resolveSpriteOverlayViewBox(spriteBp, alicePose, 'both', true);
    expect(standaloneSpriteVb.widthU).toBeGreaterThan(10);
    expect(standaloneSpriteVb.heightU).toBeGreaterThan(6);

    const staticEnvelope = resolveStaticOverlayEnvelopeHeightU(alicePose.layoutMap);
    expect(staticEnvelope).toBeGreaterThanOrEqual(spriteBp.maxBottomYU);
  });
});

