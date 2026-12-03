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

import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import WindowTitlebar from './WindowTitlebar.svelte';

describe('WindowTitlebar', () => {
  it('renders right-aligned controls, drag region, and context label on Linux/Windows', async () => {
    const onminimize = vi.fn();
    const ontogglemaximize = vi.fn();
    const ontogglefullscreen = vi.fn();
    const onclose = vi.fn();

    const { container, getByTitle } = render(WindowTitlebar, {
      props: {
        alignment: 'right',
        contextLabel: 'Typing',
        isMaximized: false,
        isFocused: true,
        isDimmed: false,
        onminimize,
        ontogglemaximize,
        ontogglefullscreen,
        onclose,
      },
    });

    const header = container.querySelector('[data-window-titlebar="true"]');
    expect(header).not.toBeNull();
    expect(header?.getAttribute('data-window-focused')).toBe('true');

    const dragRegion = container.querySelector('[data-tauri-drag-region]');
    expect(dragRegion).not.toBeNull();
    expect(dragRegion?.textContent).toContain('Typing FreeX');
    expect(dragRegion?.textContent).toContain('Typing');

    await fireEvent.click(getByTitle('Minimize'));
    await fireEvent.click(getByTitle('Maximize'));
    await fireEvent.click(getByTitle('Toggle Fullscreen (F11)'));
    await fireEvent.click(getByTitle('Close'));

    expect(onminimize).toHaveBeenCalledTimes(1);
    expect(ontogglemaximize).toHaveBeenCalledTimes(1);
    expect(ontogglefullscreen).toHaveBeenCalledTimes(1);
    expect(onclose).toHaveBeenCalledTimes(1);
  });

  it('switches maximize label to Restore when maximized and supports macOS left controls', () => {
    const { container, getByTitle } = render(WindowTitlebar, {
      props: {
        alignment: 'left',
        contextLabel: 'Learning',
        isMaximized: true,
        isFocused: false,
        onminimize: vi.fn(),
        ontogglemaximize: vi.fn(),
        ontogglefullscreen: vi.fn(),
        onclose: vi.fn(),
      },
    });

    const header = container.querySelector('[data-window-titlebar="true"]');
    expect(header?.getAttribute('data-window-focused')).toBe('false');
    expect(header?.getAttribute('data-window-maximized')).toBe('true');
    expect(getByTitle('Restore')).toBeTruthy();
    expect(container.querySelector('[data-window-control="fullscreen"]')).toBeNull();
  });
});
