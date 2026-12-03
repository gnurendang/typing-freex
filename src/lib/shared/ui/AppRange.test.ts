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
import AppRange from './AppRange.svelte';

describe('AppRange', () => {
  it('preserves exact fractional range value (e.g. 2.0 on 0.5..2.0 step 0.1) without HTML5 step-1 clamping', () => {
    const { getByRole, rerender } = render(AppRange, {
      props: {
        value: 2.0,
        min: 0.5,
        max: 2.0,
        step: 0.1,
        'aria-label': 'Scale',
      },
    });

    const slider = getByRole('slider') as HTMLInputElement;
    expect(slider.min).toBe('0.5');
    expect(slider.max).toBe('2');
    expect(slider.step).toBe('0.1');
    expect(slider.value).toBe('2');

    rerender({
      value: 1.5,
      min: 0.5,
      max: 2.0,
      step: 0.1,
      'aria-label': 'Scale',
    });
    expect(slider.value).toBe('1.5');
  });
});

