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
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { DONATE_QR_ASSET_PATH, DONATE_TRAKTEER_URL } from '$core/donate';
import { resetMockStore } from '@/core/ipc/client';
import { getMockStore } from '@/core/ipc/mock/store';
import DonateDialog from '#lib/modules/donate/components/DonateDialog.svelte';
import WindowControls from '#lib/shell/window-chrome/WindowControls.svelte';

describe('WindowControls support button placement', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the Support heart trigger immediately before the Fullscreen toggle on right alignment', () => {
    const onsupport = vi.fn();
    const { container } = render(WindowControls, {
      props: {
        alignment: 'right',
        isMaximized: false,
        isFocused: true,
        isSupportOpen: false,
        onminimize: vi.fn(),
        ontogglemaximize: vi.fn(),
        ontogglefullscreen: vi.fn(),
        onsupport,
        onclose: vi.fn(),
      },
    });

    const buttons = Array.from(container.querySelectorAll('button[data-window-control]'));
    const order = buttons.map((b) => b.getAttribute('data-window-control'));
    expect(order).toEqual(['support', 'fullscreen', 'minimize', 'maximize', 'close']);

    const supportBtn = container.querySelector('button[data-window-control="support"]') as HTMLButtonElement;
    expect(supportBtn).not.toBeNull();
    supportBtn.click();
    expect(onsupport).toHaveBeenCalledTimes(1);
  });
});

describe('DonateDialog', () => {
  beforeEach(() => {
    resetMockStore();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders offline Trakteer QR, launches allowlisted URL, copies link, and toggles QR zoom', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    const onclose = vi.fn();
    const { getByRole, container } = render(DonateDialog, {
      props: {
        opened: true,
        onclose,
      },
    });

    const dialog = getByRole('dialog');
    expect(dialog).not.toBeNull();

    const qrImg = dialog.querySelector('img') as HTMLImageElement;
    expect(qrImg).not.toBeNull();
    expect(qrImg.getAttribute('src')).toBe(DONATE_QR_ASSET_PATH);

    const openBtn = dialog.querySelector('button[data-donate-action="open-trakteer"]') as HTMLButtonElement;
    await fireEvent.click(openBtn);

    await waitFor(() => {
      expect(getMockStore().openedExternalUrls).toEqual([DONATE_TRAKTEER_URL]);
    });
    expect(openSpy).toHaveBeenCalledWith(DONATE_TRAKTEER_URL, '_blank', 'noopener,noreferrer');

    const copyBtn = dialog.querySelector('button[data-donate-action="copy-link"]') as HTMLButtonElement;
    await fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(DONATE_TRAKTEER_URL);
      expect(copyBtn.textContent).toContain('Copied!');
    });

    const zoomBtn = dialog.querySelector('button[data-donate-action="zoom-qr"]') as HTMLButtonElement;
    expect(zoomBtn.getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(zoomBtn);
    expect(zoomBtn.getAttribute('aria-pressed')).toBe('true');
    expect(qrImg.className).toContain('w-52');

    expect(dialog.closest('.app-dialog-portal-root')).not.toBeNull();
    expect(container.querySelector('[role="dialog"]')).toBe(dialog);

    const closeBtn = dialog.querySelector('button[aria-label="Close"]') as HTMLButtonElement;
    expect(closeBtn).not.toBeNull();
    await fireEvent.click(closeBtn);
    expect(onclose).toHaveBeenCalledTimes(1);
  });
});
