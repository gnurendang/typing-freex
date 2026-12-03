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
import KeymapSettingsSection from '#lib/modules/settings/components/KeymapSettingsSection.svelte';
import {
  resetSettingsState,
  useSettingsStore,
} from '#lib/modules/settings/stores/settings.store.svelte.js';

describe('usePreviewShift reactive Svelte 5 lifecycle', () => {
  beforeEach(() => {
    resetSettingsState();
    const store = useSettingsStore();
    store.keymapLegendStyle = 'dynamic';
    store.keymapShowKeys = 'full';
    store.keymapStyle = 'staggered';
  });

  afterEach(() => {
    resetSettingsState();
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  });

  it('handles dual Shift hold, X11 keysyms, blur/visibility reset, and unmount cleanup', async () => {
    const { container, unmount } = render(KeymapSettingsSection);

    const getPillActive = () =>
      container.querySelector('[data-shift-preview-pill="true"]')?.getAttribute('data-shift-active');

    expect(getPillActive()).toBe('false');

    // Dual shift hold: releasing left while right stays held keeps active=true
    await fireEvent.keyDown(window, { key: 'Shift', code: 'ShiftLeft', shiftKey: true });
    expect(getPillActive()).toBe('true');

    await fireEvent.keyDown(window, { key: 'Shift', code: 'ShiftRight', shiftKey: true });
    expect(getPillActive()).toBe('true');

    await fireEvent.keyUp(window, { key: 'Shift', code: 'ShiftLeft', shiftKey: true });
    expect(getPillActive()).toBe('true');

    await fireEvent.keyUp(window, { key: 'Shift', code: 'ShiftRight', shiftKey: false });
    expect(getPillActive()).toBe('false');

    // X11 keysym & keyCode 16 fallbacks + window blur reset
    await fireEvent.keyDown(window, { key: 'Shift_L', code: '', keyCode: 16, shiftKey: true });
    expect(getPillActive()).toBe('true');

    await fireEvent.blur(window);
    expect(getPillActive()).toBe('false');

    // WebKitGTK Process/empty code with keyCode 16 keyDown/keyUp hold-and-release
    await fireEvent.keyDown(window, { key: 'Process', code: '', keyCode: 16, shiftKey: false });
    expect(getPillActive()).toBe('true');

    await fireEvent.keyUp(window, { key: 'Process', code: '', keyCode: 16, shiftKey: false });
    expect(getPillActive()).toBe('false');

    // Document visibilitychange hidden resets transient Shift hold
    await fireEvent.keyDown(window, { key: 'Shift', code: 'ShiftRight', shiftKey: true });
    expect(getPillActive()).toBe('true');

    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getPillActive()).toBe('false');

    unmount();
  });
});
