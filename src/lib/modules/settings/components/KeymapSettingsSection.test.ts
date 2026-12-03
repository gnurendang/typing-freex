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

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import KeymapSettingsSection from './KeymapSettingsSection.svelte';
import { resetSettingsState, useSettingsStore } from '../stores/settings.store.svelte.js';

describe('KeymapSettingsSection Dynamic Shift preview', () => {
  beforeEach(() => {
    resetSettingsState();
    const store = useSettingsStore();
    store.keymapLegendStyle = 'dynamic';
    store.keymapShowKeys = 'full';
    store.keymapStyle = 'staggered';
    store.keymapMode = 'static';
  });

  afterEach(() => {
    resetSettingsState();
  });

  it('updates keycap legends immediately on physical Shift hold/release, on-screen Shift hold/release, and hold pill', async () => {
    const { container } = render(KeymapSettingsSection);

    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('q');
    expect(container.querySelector('[data-code="Digit1"] span')?.textContent).toBe('1');
    expect(container.querySelector('[data-code="Semicolon"] span')?.textContent).toBe(';');

    // 1. Physical Shift hold -> immediate uppercase/shifted symbols
    await fireEvent.keyDown(window, { key: 'Shift', code: 'ShiftLeft', shiftKey: true });
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('Q');
    expect(container.querySelector('[data-code="Digit1"] span')?.textContent).toBe('!');
    expect(container.querySelector('[data-code="Semicolon"] span')?.textContent).toBe(':');
    expect(container.querySelector('[data-code="ShiftLeft"]')?.classList.contains('is-shift-active')).toBe(true);
    expect(container.querySelector('[data-shift-preview-pill="true"]')?.getAttribute('data-shift-active')).toBe('true');

    // Release physical Shift -> immediate revert
    await fireEvent.keyUp(window, { key: 'Shift', code: 'ShiftLeft', shiftKey: false });
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('q');
    expect(container.querySelector('[data-code="Digit1"] span')?.textContent).toBe('1');
    expect(container.querySelector('[data-code="Semicolon"] span')?.textContent).toBe(';');
    expect(container.querySelector('[data-code="ShiftLeft"]')?.classList.contains('is-shift-active')).toBe(false);

    // 2. Pointer hold/release on on-screen ShiftRight keycap
    const shiftRightSpan = container.querySelector('[data-code="ShiftRight"] span') as HTMLElement;
    expect(shiftRightSpan).not.toBeNull();
    await fireEvent.pointerDown(shiftRightSpan, { button: 0 });
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('Q');
    expect(container.querySelector('[data-code="ShiftRight"]')?.classList.contains('is-shift-active')).toBe(true);

    await fireEvent.pointerUp(window);
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('q');

    // 3. Preview header pill works strictly via hold-to-shift / release-to-revert even in minimal mode
    const store = useSettingsStore();
    store.keymapShowKeys = 'minimal';
    await new Promise((resolve) => setTimeout(resolve, 0));

    const pill = container.querySelector('[data-shift-preview-pill="true"]') as HTMLButtonElement;
    expect(pill).not.toBeNull();
    await fireEvent.pointerDown(pill, { button: 0 });
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('Q');
    await fireEvent.pointerUp(window);
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('q');
  });
});

