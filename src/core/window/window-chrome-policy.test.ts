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
import {
  WINDOW_TITLEBAR_HEIGHT_PX,
  resolveTitlebarContext,
  resolveWindowChromeLayout,
  shouldPreserveTypingFocusOnPointerDown,
} from './window-chrome-policy';

describe('window-chrome-policy', () => {
  it('enables custom titlebar, resize handles, and perimeter border on floating Linux/Windows Tauri windows', () => {
    expect(
      resolveWindowChromeLayout({
        isTauri: true,
        isFullscreen: false,
        isMaximized: false,
        isFocused: true,
        isTyping: false,
        platform: 'linux',
        supportsEdgeResize: true,
      }),
    ).toEqual({
      showCustomTitlebar: true,
      showResizeHandles: true,
      showPerimeterBorder: true,
      controlAlignment: 'right',
      titlebarOffsetPx: WINDOW_TITLEBAR_HEIGHT_PX,
      shouldSubtleDim: false,
    });
  });

  it('drops resize handles and perimeter border when maximized while preserving custom titlebar', () => {
    const spec = resolveWindowChromeLayout({
      isTauri: true,
      isFullscreen: false,
      isMaximized: true,
      isFocused: true,
      isTyping: true,
      platform: 'windows',
      supportsEdgeResize: true,
    });

    expect(spec.showCustomTitlebar).toBe(true);
    expect(spec.showResizeHandles).toBe(false);
    expect(spec.showPerimeterBorder).toBe(false);
    expect(spec.controlAlignment).toBe('right');
    expect(spec.shouldSubtleDim).toBe(true);
  });

  it('hides titlebar, resize handles, and perimeter border in fullscreen', () => {
    const spec = resolveWindowChromeLayout({
      isTauri: true,
      isFullscreen: true,
      isMaximized: false,
      isFocused: true,
      isTyping: true,
      platform: 'linux',
      supportsEdgeResize: true,
    });

    expect(spec.showCustomTitlebar).toBe(false);
    expect(spec.showResizeHandles).toBe(false);
    expect(spec.showPerimeterBorder).toBe(false);
    expect(spec.titlebarOffsetPx).toBe(0);
    expect(spec.shouldSubtleDim).toBe(false);
  });

  it('aligns controls to the left on macOS and suppresses custom titlebar outside Tauri browser runtime', () => {
    const macSpec = resolveWindowChromeLayout({
      isTauri: true,
      isFullscreen: false,
      isMaximized: false,
      isFocused: false,
      isTyping: true,
      platform: 'macos',
      supportsEdgeResize: false,
    });
    expect(macSpec.controlAlignment).toBe('left');
    expect(macSpec.showResizeHandles).toBe(false);
    expect(macSpec.shouldSubtleDim).toBe(false);

    const webSpec = resolveWindowChromeLayout({
      isTauri: false,
      isFullscreen: false,
      isMaximized: false,
      isFocused: true,
      isTyping: false,
      platform: 'linux',
      supportsEdgeResize: true,
    });
    expect(webSpec.showCustomTitlebar).toBe(false);
    expect(webSpec.titlebarOffsetPx).toBe(0);
  });

  it('resolves localized context descriptors across all application routes', () => {
    expect(resolveTitlebarContext('/')).toEqual({ contextKey: 'nav.typing', showModeTag: true });
    expect(resolveTitlebarContext('/learning')).toEqual({
      contextKey: 'window.contextLearning',
      showModeTag: true,
    });
    expect(resolveTitlebarContext('/mode-select')).toEqual({
      contextKey: 'window.contextModeSelect',
      showModeTag: false,
    });
    expect(resolveTitlebarContext('/main-menu')).toEqual({
      contextKey: 'window.contextMainMenu',
      showModeTag: false,
    });
    expect(resolveTitlebarContext('/welcome')).toEqual({
      contextKey: 'window.contextWelcome',
      showModeTag: false,
    });
    expect(resolveTitlebarContext('/settings')).toEqual({
      contextKey: 'nav.settings',
      showModeTag: true,
    });
  });

  it('preserves typing arena focus when maximizing or toggling fullscreen via mouse', () => {
    expect(shouldPreserveTypingFocusOnPointerDown('maximize')).toBe(true);
    expect(shouldPreserveTypingFocusOnPointerDown('fullscreen')).toBe(true);
    expect(shouldPreserveTypingFocusOnPointerDown('minimize')).toBe(false);
    expect(shouldPreserveTypingFocusOnPointerDown('close')).toBe(false);
  });
});
