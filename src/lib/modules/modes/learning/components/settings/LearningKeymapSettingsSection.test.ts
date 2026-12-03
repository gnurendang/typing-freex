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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import LearningKeymapSettingsSection from './LearningKeymapSettingsSection.svelte';
import {
  resetLearningSettingsToDefault,
  useLearningSettingsStore,
} from '../../stores/learning-settings.store.svelte.js';

describe('LearningKeymapSettingsSection Dynamic Shift preview', () => {
  beforeEach(async () => {
    await resetLearningSettingsToDefault();
  });

  afterEach(async () => {
    await resetLearningSettingsToDefault();
  });

  it('updates Dynamic Shift keycap legends immediately on physical Shift hold/release, pointer Shift hold, and header hold pill', async () => {
    const store = useLearningSettingsStore();
    const onupdate = vi.fn(async (key: string, value: string) => {
      await store.updateLearningSetting(key, value);
    });

    const { container } = render(LearningKeymapSettingsSection, {
      props: {
        onupdate: (k, v) => {
          void onupdate(k, v);
        },
      },
    });

    expect(store.keymapLegendStyle).toBe('dynamic');
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('q');
    expect(container.querySelector('[data-code="Digit1"] span')?.textContent).toBe('1');
    expect(container.querySelector('[data-code="Semicolon"] span')?.textContent).toBe(';');

    // 1. Physical ShiftLeft hold & release in default 'next' mode
    await fireEvent.keyDown(window, { key: 'Shift', code: 'ShiftLeft', shiftKey: true });
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('Q');
    expect(container.querySelector('[data-code="Digit1"] span')?.textContent).toBe('!');
    expect(container.querySelector('[data-code="Semicolon"] span')?.textContent).toBe(':');
    expect(container.querySelector('[data-code="ShiftLeft"]')?.classList.contains('is-shift-active')).toBe(true);
    expect(container.querySelector('[data-shift-preview-pill="true"]')?.getAttribute('data-shift-active')).toBe('true');

    await fireEvent.keyUp(window, { key: 'Shift', code: 'ShiftLeft', shiftKey: false });
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('q');
    expect(container.querySelector('[data-code="Digit1"] span')?.textContent).toBe('1');
    expect(container.querySelector('[data-code="Semicolon"] span')?.textContent).toBe(';');
    expect(container.querySelector('[data-code="ShiftLeft"]')?.classList.contains('is-shift-active')).toBe(false);

    // 2. Pointer hold/release on on-screen ShiftLeft keycap
    const shiftLeft = container.querySelector('[data-code="ShiftLeft"]') as HTMLElement;
    expect(shiftLeft).not.toBeNull();
    await fireEvent.pointerDown(shiftLeft, { button: 0 });
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('Q');
    expect(container.querySelector('[data-code="ShiftLeft"]')?.classList.contains('is-shift-active')).toBe(true);

    await fireEvent.pointerUp(window);
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('q');

    // 3. Preview header pill works strictly via hold-to-shift / release-to-revert even in minimal scope
    await store.updateLearningSetting('learning.pref.keymap_show_keys', 'minimal');
    const pill = container.querySelector('[data-shift-preview-pill="true"]') as HTMLButtonElement;
    expect(pill).not.toBeNull();
    await fireEvent.pointerDown(pill, { button: 0 });
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('Q');
    await fireEvent.pointerUp(window);
    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe('q');
  });
});

