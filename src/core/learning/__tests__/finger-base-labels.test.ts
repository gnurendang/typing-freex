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
import { DEFAULT_KEYBOARD_LAYOUT, type KeymapShowKeys, type KeymapStyle } from '../../keymap';
import { computeHandOverlayPose } from '../hand-overlay-geometry';
import {
  computeHandSpriteBlueprint,
  type LearningFingerBaseLabelNode,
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

const ALL_SCOPES: readonly KeymapShowKeys[] = ['minimal', 'minimal_numrow', 'full'];

function boxesOverlap(a: LearningFingerBaseLabelNode, b: LearningFingerBaseLabelNode): boolean {
  const halfWa = a.widthU * 0.5;
  const halfHa = a.heightU * 0.5;
  const halfWb = b.widthU * 0.5;
  const halfHb = b.heightU * 0.5;
  const xOverlap = Math.abs(a.localXU - b.localXU) < halfWa + halfWb - 0.01;
  const yOverlap = Math.abs(a.localYU - b.localYU) < halfHa + halfHb - 0.01;
  return xOverlap && yOverlap;
}

describe('finger-base-labels pure sprite resolver', () => {
  it('places 5 non-overlapping MCP knuckle-base labels per hand across all 7 geometries and 3 scopes', () => {
    for (const style of ALL_GEOMETRIES) {
      for (const showKeys of ALL_SCOPES) {
        const vs = computeHandVisualState('f', 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'next');
        const pose = computeHandOverlayPose({
          layout: DEFAULT_KEYBOARD_LAYOUT,
          style,
          showKeys,
          visualState: vs,
          nextExpectedChar: 'f',
        });
        const bp = computeHandSpriteBlueprint({
          pose,
          visualState: vs,
          layout: DEFAULT_KEYBOARD_LAYOUT,
        });

        for (const hand of [bp.leftHand, bp.rightHand]) {
          expect(hand.baseLabels).toHaveLength(5);
          for (let i = 0; i < hand.baseLabels.length; i++) {
            for (let j = i + 1; j < hand.baseLabels.length; j++) {
              expect(boxesOverlap(hand.baseLabels[i]!, hand.baseLabels[j]!)).toBe(false);
            }
          }
        }
      }
    }
  });

  it('shows upcoming target characters, Shift ⇧, pressed feedback, and calm home anchors accurately', () => {
    const shiftVs = computeHandVisualState('R', 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'next');
    const shiftPose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState: shiftVs,
      nextExpectedChar: 'R',
    });
    const shiftBp = computeHandSpriteBlueprint({
      pose: shiftPose,
      visualState: shiftVs,
      layout: DEFAULT_KEYBOARD_LAYOUT,
      keymapLegendStyle: 'dynamic',
    });

    const lIndex = shiftBp.leftHand.baseLabels.find((l) => l.fingerId === 'l_index')!;
    const rPinky = shiftBp.rightHand.baseLabels.find((l) => l.fingerId === 'r_pinky')!;
    const lMiddle = shiftBp.leftHand.baseLabels.find((l) => l.fingerId === 'l_middle')!;

    expect(lIndex.text).toBe('R');
    expect(lIndex.tone).toBe('target');
    expect(lIndex.isEmphasized).toBe(true);
    expect(rPinky.text).toBe('⇧');
    expect(rPinky.tone).toBe('shift');
    expect(rPinky.isEmphasized).toBe(true);
    expect(lMiddle.text).toBe('D');
    expect(lMiddle.tone).toBe('idle');
    expect(lMiddle.isEmphasized).toBe(false);

    // Uniform uppercase consistency in dynamic mode even for lowercase target characters ('k' -> 'K')
    const dynamicLowerTargetVs = computeHandVisualState(
      'k',
      'Running',
      DEFAULT_KEYBOARD_LAYOUT,
      {},
      1000,
      'next',
    );
    const dynamicLowerTargetPose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'alice',
      showKeys: 'full',
      visualState: dynamicLowerTargetVs,
      nextExpectedChar: 'k',
    });
    const dynamicLowerTargetBp = computeHandSpriteBlueprint({
      pose: dynamicLowerTargetPose,
      visualState: dynamicLowerTargetVs,
      layout: DEFAULT_KEYBOARD_LAYOUT,
      keymapLegendStyle: 'dynamic',
    });
    expect(dynamicLowerTargetBp.rightHand.baseLabels.find((l) => l.fingerId === 'r_middle')?.text).toBe('K');
    expect(dynamicLowerTargetBp.rightHand.baseLabels.find((l) => l.fingerId === 'r_index')?.text).toBe('J');
    expect(dynamicLowerTargetBp.rightHand.baseLabels.find((l) => l.fingerId === 'r_ring')?.text).toBe('L');

    // Lowercase legend style
    const lowerVs = computeHandVisualState('r', 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'next');
    const lowerPose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState: lowerVs,
      nextExpectedChar: 'r',
    });
    const lowerBp = computeHandSpriteBlueprint({
      pose: lowerPose,
      visualState: lowerVs,
      layout: DEFAULT_KEYBOARD_LAYOUT,
      keymapLegendStyle: 'lowercase',
    });
    expect(lowerBp.leftHand.baseLabels.find((l) => l.fingerId === 'l_index')?.text).toBe('r');
    expect(lowerBp.leftHand.baseLabels.find((l) => l.fingerId === 'l_ring')?.text).toBe('s');

    // Spacebar target
    const spaceVs = computeHandVisualState(' ', 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 1000, 'next');
    const spacePose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState: spaceVs,
      nextExpectedChar: ' ',
    });
    const spaceBp = computeHandSpriteBlueprint({
      pose: spacePose,
      visualState: spaceVs,
      layout: DEFAULT_KEYBOARD_LAYOUT,
    });
    const rThumb = spaceBp.rightHand.baseLabels.find((l) => l.fingerId === 'r_thumb')!;
    expect(rThumb.text).toBe('␣');
    expect(rThumb.tone).toBe('target');

    // Error press feedback (maintains consistent uppercase in dynamic mode)
    const errVs = computeHandVisualState(
      'f',
      'Running',
      DEFAULT_KEYBOARD_LAYOUT,
      { l_ring: { startTime: 980, isError: true, keyLabel: 'x' } },
      1000,
      'next',
    );
    const errPose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState: errVs,
      nextExpectedChar: 'f',
    });
    const errBp = computeHandSpriteBlueprint({
      pose: errPose,
      visualState: errVs,
      layout: DEFAULT_KEYBOARD_LAYOUT,
    });
    const lRingErr = errBp.leftHand.baseLabels.find((l) => l.fingerId === 'l_ring')!;
    expect(lRingErr.text).toBe('X');
    expect(lRingErr.tone).toBe('error');
    expect(lRingErr.isEmphasized).toBe(true);
  });
});
