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
import { render } from '@testing-library/svelte';
import { computeHandVisualState } from '@/core/hand-guide';
import { DEFAULT_KEYBOARD_LAYOUT } from '@/core/keymap';
import { computeHandOverlayPose } from '@/core/learning/hand-overlay-geometry';
import LearningHandOverlay from './LearningHandOverlay.svelte';

function buildFixture(char: string | null) {
  const visualState = computeHandVisualState(
    char,
    char ? 'Running' : 'Idle',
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
    nextExpectedChar: char,
  });
  return { visualState, pose };
}

describe('LearningHandOverlay (2x HD Poised Sprite + Knuckle-Base Labels)', () => {
  it('renders original 2x HD poised spritesheet hands with 4608x3200 atlas coordinates and zero mirrorX distortion', () => {
    const { visualState, pose } = buildFixture('R');
    const { container } = render(LearningHandOverlay, {
      props: {
        pose,
        visualState,
        layout: DEFAULT_KEYBOARD_LAYOUT,
        targetChar: 'R',
      },
    });

    const images = container.querySelectorAll('image.lho-sprite-image');
    expect(images).toHaveLength(2);
    expect(images[0]?.getAttribute('width')).toBe('4608');
    expect(images[0]?.getAttribute('height')).toBe('3200');
    expect(container.querySelector('[data-hand-overlay="left"]')?.getAttribute('data-hand-pose')).toBe('index_up');
    expect(container.querySelector('[data-hand-overlay="right"]')?.getAttribute('data-hand-pose')).toBe('pinky_outer_down');
    expect(container.querySelector('[data-hand-overlay="left"]')?.getAttribute('data-hand-mirrored')).toBe('false');
    expect(container.querySelector('[data-hand-overlay="right"]')?.getAttribute('data-hand-mirrored')).toBe('false');
  });

  it('renders knuckle-base character labels when showFingerLabels is true and unmounts them cleanly when false', () => {
    const { visualState, pose } = buildFixture('R');

    const { container: withLabels } = render(LearningHandOverlay, {
      props: {
        pose,
        visualState,
        layout: DEFAULT_KEYBOARD_LAYOUT,
        showFingerLabels: true,
        targetChar: 'R',
      },
    });

    const labelNodes = withLabels.querySelectorAll('[data-base-label-finger]');
    expect(labelNodes).toHaveLength(10);
    expect(withLabels.querySelector('[data-base-label-finger="l_index"] text')?.textContent?.trim()).toBe('R');
    expect(withLabels.querySelector('[data-base-label-finger="r_pinky"] text')?.textContent?.trim()).toBe('⇧');
    expect(withLabels.querySelector('[data-base-label-finger="l_index"]')?.getAttribute('data-label-tone')).toBe('target');
    expect(withLabels.querySelector('[data-base-label-finger="r_pinky"]')?.getAttribute('data-label-tone')).toBe('shift');

    const { container: withoutLabels } = render(LearningHandOverlay, {
      props: {
        pose,
        visualState,
        layout: DEFAULT_KEYBOARD_LAYOUT,
        showFingerLabels: false,
        targetChar: 'R',
      },
    });

    expect(withoutLabels.querySelectorAll('[data-base-label-finger]')).toHaveLength(0);
    expect(withoutLabels.querySelector('svg')?.getAttribute('data-finger-labels')).toBe('off');
  });

  it('toggles fingertip target glow and isolates left/right hand visibility cleanly', () => {
    const { visualState, pose } = buildFixture('f');

    const { container: leftOnly } = render(LearningHandOverlay, {
      props: {
        pose,
        visualState,
        showHands: 'left',
        showFingertipGlow: false,
      },
    });

    expect(leftOnly.querySelectorAll('[data-hand-overlay]')).toHaveLength(1);
    expect(leftOnly.querySelector('[data-hand-overlay="left"]')).not.toBeNull();
    expect(leftOnly.querySelector('[data-hand-overlay="right"]')).toBeNull();
    expect(leftOnly.querySelectorAll('[data-fingertip-role]')).toHaveLength(0);
    expect(leftOnly.querySelector('svg')?.getAttribute('data-tip-glow')).toBe('off');
  });
});
