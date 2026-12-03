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

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import HandGuide from './HandGuide.svelte';
import type { HandVisualState } from '@/core/hand-guide';

const mockVisualState: HandVisualState = {
  fingerStates: {
    l_pinky: 'target',
    l_ring: 'idle',
    l_middle: 'idle',
    l_index: 'pressed',
    l_thumb: 'idle',
    r_thumb: 'idle',
    r_index: 'pressed_error',
    r_middle: 'idle',
    r_ring: 'idle',
    r_pinky: 'shift_target',
  },
  targetChar: 'Q',
  isSuspended: false,
  pressedLabels: {
    l_index: 'F',
    r_index: 'J',
  },
};

describe('HandGuide (Svelte 5)', () => {
  it('renders with zero layout shift structure and aria-hidden', () => {
    const { container } = render(HandGuide, {
      props: {
        visualState: mockVisualState,
      },
    });

    const root = container.firstElementChild;
    expect(root?.getAttribute('aria-hidden')).toBe('true');
    expect(root?.classList.contains('pointer-events-none')).toBe(true);
    expect(root?.classList.contains('select-none')).toBe(true);
    expect(root?.getAttribute('data-style')).toBe('robot');
  });

  it('renders all 10 fingers across both hands', () => {
    const { container } = render(HandGuide, {
      props: {
        visualState: mockVisualState,
      },
    });

    const fingerNodes = container.querySelectorAll('[data-finger]');
    expect(fingerNodes).toHaveLength(10);
  });

  it('exposes semantic data-state attributes for each finger state', () => {
    const { container } = render(HandGuide, {
      props: {
        visualState: mockVisualState,
      },
    });

    expect(container.querySelector('[data-finger="l_pinky"]')?.getAttribute('data-state')).toBe('target');
    expect(container.querySelector('[data-finger="l_index"]')?.getAttribute('data-state')).toBe('pressed');
    expect(container.querySelector('[data-finger="r_index"]')?.getAttribute('data-state')).toBe('pressed_error');
    expect(container.querySelector('[data-finger="r_pinky"]')?.getAttribute('data-state')).toBe('shift_target');
    expect(container.querySelector('[data-finger="l_ring"]')?.getAttribute('data-state')).toBe('idle');
  });

  it('renders distinct ASCII sprites across robot, minimal, and cyber styles', () => {
    const { container: robotDom } = render(HandGuide, {
      props: { visualState: mockVisualState, style: 'robot' },
    });
    const { container: minimalDom } = render(HandGuide, {
      props: { visualState: mockVisualState, style: 'minimal' },
    });
    const { container: cyberDom } = render(HandGuide, {
      props: { visualState: mockVisualState, style: 'cyber' },
    });

    const robotArt = robotDom.querySelector('.hg-palm')?.textContent ?? '';
    const minimalArt = minimalDom.querySelector('.hg-palm')?.textContent ?? '';
    const cyberArt = cyberDom.querySelector('.hg-palm')?.textContent ?? '';

    expect(robotArt).not.toBe(minimalArt);
    expect(robotArt).not.toBe(cyberArt);
    expect(minimalArt).not.toBe(cyberArt);
  });

  it('isolates hands when showHands is left or right', () => {
    const { container: leftContainer } = render(HandGuide, {
      props: {
        visualState: mockVisualState,
        showHands: 'left',
      },
    });
    expect(leftContainer.querySelectorAll('[data-hand]')).toHaveLength(1);
    expect(leftContainer.querySelector('[data-hand="left"]')).not.toBeNull();
    expect(leftContainer.querySelector('[data-hand="right"]')).toBeNull();

    const { container: rightContainer } = render(HandGuide, {
      props: {
        visualState: mockVisualState,
        showHands: 'right',
      },
    });
    expect(rightContainer.querySelectorAll('[data-hand]')).toHaveLength(1);
    expect(rightContainer.querySelector('[data-hand="right"]')).not.toBeNull();
    expect(rightContainer.querySelector('[data-hand="left"]')).toBeNull();
  });

  it('renders smart labels for keys, finger_name, and dynamic (with ⇧ on shift_target)', () => {
    const { container: keysDom } = render(HandGuide, {
      props: { visualState: mockVisualState, legendStyle: 'keys' },
    });
    expect(keysDom.querySelector('[data-finger="l_ring"] .hg-finger-label')?.textContent?.trim()).toBe('S');
    expect(keysDom.querySelector('[data-finger="l_pinky"] .hg-finger-label')?.textContent?.trim()).toBe('A→Q');
    expect(keysDom.querySelector('[data-finger="r_pinky"] .hg-finger-label')?.textContent?.trim()).toBe('⇧');

    const { container: dynamicDom } = render(HandGuide, {
      props: { visualState: mockVisualState, legendStyle: 'dynamic' },
    });
    expect(dynamicDom.querySelector('[data-finger="l_pinky"] .hg-finger-label')?.textContent?.trim()).toBe('Q');
    expect(dynamicDom.querySelector('[data-finger="r_pinky"] .hg-finger-label')?.textContent?.trim()).toBe('⇧');
    expect(dynamicDom.querySelector('[data-finger="l_index"] .hg-finger-label')?.textContent?.trim()).toBe('F');
    expect(dynamicDom.querySelector('[data-finger="l_ring"] .hg-finger-label')).toBeNull();

    const { container: compactNamesDom } = render(HandGuide, {
      props: { visualState: mockVisualState, legendStyle: 'finger_name', size: 0.6 },
    });
    const compactLabel = compactNamesDom.querySelector('[data-finger="l_index"] .hg-finger-label');
    expect(compactLabel?.getAttribute('data-compact')).toBe('true');
  });

  it('renders nothing when mode is off', () => {
    const { container } = render(HandGuide, {
      props: {
        visualState: mockVisualState,
        mode: 'off',
      },
    });
    expect(container.querySelector('.handguide-root')).toBeNull();
  });
});
