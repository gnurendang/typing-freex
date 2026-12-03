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

import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import AppSearchbar from './AppSearchbar.svelte';

describe('AppSearchbar (Svelte 5)', () => {
  it('renders input with placeholder and initial value', () => {
    const { container } = render(AppSearchbar, {
      props: {
        value: 'Initial text',
        placeholder: 'Search items...',
      },
    });

    const input = container.querySelector('input');
    expect(input).not.toBeNull();
    expect(input?.getAttribute('placeholder')).toBe('Search items...');
    expect(input?.value).toBe('Initial text');
  });

  it('handles input events cleanly', async () => {
    const oninput = vi.fn();
    const { container } = render(AppSearchbar, {
      props: {
        value: '',
        oninput,
      },
    });

    const input = container.querySelector('input');
    expect(input).not.toBeNull();

    await fireEvent.input(input!, { target: { value: 'typing query' } });
    expect(oninput).toHaveBeenCalled();
  });

  it('triggers onclear and ondisable when cancel/disable action occurs', async () => {
    const onclear = vi.fn();
    const ondisable = vi.fn();
    const { container } = render(AppSearchbar, {
      props: {
        value: 'hello',
        disableButton: true,
        onclear,
        ondisable,
      },
    });

    const buttons = Array.from(container.querySelectorAll('button'));
    if (buttons.length > 0) {
      const cancelBtn = buttons[buttons.length - 1];
      await fireEvent.click(cancelBtn!);
      expect(onclear).toHaveBeenCalled();
      expect(ondisable).toHaveBeenCalled();
    }
  });
});
