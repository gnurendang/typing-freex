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

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import ThemeFab from './ThemeFab.svelte';
import { FAB_STORAGE_KEY } from './fab-position.js';
import { settingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
import { resetMockStore } from '@/core/ipc/client';

function setViewportSize(width: number, height: number): void {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    writable: true,
    value: height,
  });
}

describe('ThemeFab (Svelte 5 Runes)', () => {
  const initialInnerWidth = window.innerWidth;
  const initialInnerHeight = window.innerHeight;

  beforeEach(async () => {
    localStorage.clear();
    resetMockStore();
    settingsStore.resetSettingsState();
    await settingsStore.updateSetting('ui.theme', 'dark');
  });

  afterEach(() => {
    localStorage.clear();
    setViewportSize(initialInnerWidth, initialInnerHeight);
  });

  it('renders theme fab button with correct attributes', () => {
    const { container } = render(ThemeFab);
    const button = container.querySelector('#theme-fab-button');
    expect(button).not.toBeNull();
    expect(button?.getAttribute('type')).toBe('button');
  });

  it('expands capsule menu on click and toggles theme via sub-button', async () => {
    const { container } = render(ThemeFab);
    const button = container.querySelector('#theme-fab-button') as HTMLButtonElement;
    expect(button).not.toBeNull();

    // Default theme is 'dark' and capsule is closed
    expect(settingsStore.theme).toBe('dark');
    expect(container.querySelector('#fab-capsule-menu')).toBeNull();

    // Click primary FAB to expand capsule upward
    await fireEvent.pointerDown(button, { clientX: 100, clientY: 100, button: 0 });
    await fireEvent.pointerUp(button, { clientX: 100, clientY: 100, button: 0 });

    const capsule = container.querySelector('#fab-capsule-menu');
    expect(capsule).not.toBeNull();

    const themeSubBtn = container.querySelector('#fab-action-theme') as HTMLButtonElement;
    expect(themeSubBtn).not.toBeNull();

    // Click theme action inside capsule
    await fireEvent.click(themeSubBtn);
    expect(settingsStore.theme).toBe('light');

    // Click theme action again to toggle back to 'dark'
    await fireEvent.click(themeSubBtn);
    expect(settingsStore.theme).toBe('dark');
  });

  it('toggles capsule menu when pressing Enter or Space key', async () => {
    const { container } = render(ThemeFab);
    const button = container.querySelector('#theme-fab-button') as HTMLButtonElement;
    expect(button).not.toBeNull();

    expect(container.querySelector('#fab-capsule-menu')).toBeNull();

    await fireEvent.keyDown(button, { key: 'Enter' });
    expect(container.querySelector('#fab-capsule-menu')).not.toBeNull();

    const themeSubBtn = container.querySelector('#fab-action-theme') as HTMLButtonElement;
    await fireEvent.click(themeSubBtn);
    expect(settingsStore.theme).toBe('light');

    await fireEvent.keyDown(button, { key: ' ' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('does not open capsule menu if pointer moved significantly (dragging)', async () => {
    const { container } = render(ThemeFab);
    const button = container.querySelector('#theme-fab-button') as HTMLButtonElement;
    expect(button).not.toBeNull();

    expect(container.querySelector('#fab-capsule-menu')).toBeNull();

    // Pointer down at 100, 100
    await fireEvent.pointerDown(button, { clientX: 100, clientY: 100, button: 0 });
    // Pointer move to 200, 200 (delta 100px > 5px threshold)
    await fireEvent.pointerMove(button, { clientX: 200, clientY: 200 });
    // Pointer up
    await fireEvent.pointerUp(button, { clientX: 200, clientY: 200 });

    // Capsule should remain closed because it was a drag operation
    expect(container.querySelector('#fab-capsule-menu')).toBeNull();
  });

  it('applies dimmed opacity when dimmed prop is true', () => {
    const { container } = render(ThemeFab, {
      props: {
        dimmed: true,
      },
    });
    const rootEl = container.firstElementChild as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.className).toContain('opacity-20');
  });

  it('automatically closes open capsule menu when typing starts (dimmed becomes true)', async () => {
    const { container, rerender } = render(ThemeFab, {
      props: { dimmed: false },
    });
    const button = container.querySelector('#theme-fab-button') as HTMLButtonElement;

    await fireEvent.pointerDown(button, { clientX: 100, clientY: 100, button: 0 });
    await fireEvent.pointerUp(button, { clientX: 100, clientY: 100, button: 0 });
    expect(container.querySelector('#fab-capsule-menu')).not.toBeNull();

    await rerender({ dimmed: true });
    expect(container.querySelector('#fab-capsule-menu')).toBeNull();
  });

  it('defaults to the bottom-right corner on a 1024x720 viewport', async () => {
    setViewportSize(1024, 720);
    const { container } = render(ThemeFab);
    const rootEl = container.firstElementChild as HTMLElement;

    await waitFor(() => {
      expect(rootEl.className).toContain('opacity-100');
      expect(rootEl.getAttribute('style')).toContain('translate3d(956px, 652px, 0)');
    });
  });

  it('defers positioning when mounted at 0x0 and resolves to bottom-right once window reveals', async () => {
    setViewportSize(0, 0);
    const { container } = render(ThemeFab);
    const rootEl = container.firstElementChild as HTMLElement;

    expect(rootEl.className).toContain('opacity-0');
    expect(rootEl.getAttribute('style')).not.toContain('translate3d(12px, 12px, 0)');

    setViewportSize(1280, 800);
    await fireEvent(window, new Event('resize'));

    await waitFor(() => {
      expect(rootEl.className).toContain('opacity-100');
      expect(rootEl.getAttribute('style')).toContain('translate3d(1212px, 732px, 0)');
    });
  });

  it('keeps default FAB docked to bottom-right when window is maximized or resized', async () => {
    setViewportSize(1024, 720);
    const { container } = render(ThemeFab);
    const rootEl = container.firstElementChild as HTMLElement;

    await waitFor(() => {
      expect(rootEl.getAttribute('style')).toContain('translate3d(956px, 652px, 0)');
    });

    setViewportSize(1600, 900);
    await fireEvent(window, new Event('resize'));

    await waitFor(() => {
      expect(rootEl.getAttribute('style')).toContain('translate3d(1532px, 832px, 0)');
    });
  });

  it('persists anchored edge offsets after drag and keeps them across resizes', async () => {
    setViewportSize(1024, 720);
    const { container } = render(ThemeFab);
    const rootEl = container.firstElementChild as HTMLElement;
    const button = container.querySelector('#theme-fab-button') as HTMLButtonElement;

    await waitFor(() => {
      expect(rootEl.getAttribute('style')).toContain('translate3d(956px, 652px, 0)');
    });

    await fireEvent.pointerDown(button, { button: 0, clientX: 980, clientY: 676, pointerId: 1 });
    await fireEvent.pointerMove(button, { clientX: 80, clientY: 76, pointerId: 1 });
    await fireEvent.pointerUp(button, { button: 0, clientX: 80, clientY: 76, pointerId: 1 });

    await waitFor(() => {
      expect(rootEl.getAttribute('style')).toContain('translate3d(56px, 52px, 0)');
    });

    const savedRaw = localStorage.getItem(FAB_STORAGE_KEY);
    expect(savedRaw).not.toBeNull();
    expect(JSON.parse(savedRaw!)).toEqual({
      version: 2,
      anchorX: 'left',
      anchorY: 'top',
      offsetX: 56,
      offsetY: 52,
    });

    setViewportSize(1600, 900);
    await fireEvent(window, new Event('resize'));

    await waitFor(() => {
      expect(rootEl.getAttribute('style')).toContain('translate3d(56px, 52px, 0)');
    });
  });

  it('opens capsule menu upward at bottom-right and downward when moved near top edge', async () => {
    setViewportSize(1024, 720);
    const { container } = render(ThemeFab);
    const button = container.querySelector('#theme-fab-button') as HTMLButtonElement;

    await waitFor(() => {
      expect(container.firstElementChild?.className).toContain('opacity-100');
    });

    await fireEvent.keyDown(button, { key: 'Enter' });
    const menuAtBottom = container.querySelector('#fab-capsule-menu') as HTMLElement;
    expect(menuAtBottom).not.toBeNull();
    expect(menuAtBottom.className).toContain('bottom-14');

    await fireEvent.keyDown(button, { key: 'Escape' });

    await fireEvent.pointerDown(button, { button: 0, clientX: 980, clientY: 676, pointerId: 2 });
    await fireEvent.pointerMove(button, { clientX: 60, clientY: 56, pointerId: 2 });
    await fireEvent.pointerUp(button, { button: 0, clientX: 60, clientY: 56, pointerId: 2 });

    await fireEvent.keyDown(button, { key: 'Enter' });
    const menuAtTop = container.querySelector('#fab-capsule-menu') as HTMLElement;
    expect(menuAtTop).not.toBeNull();
    expect(menuAtTop.className).toContain('top-14');
  });
});
