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

/**
 * Pure Window Chrome Layout & Context Policy (UNIX Rule of Separation).
 * Zero Svelte, DOM, or Tauri runtime dependencies.
 */

import type { DesktopPlatform, WindowControlAlignment } from '../ipc/contracts';

export const WINDOW_TITLEBAR_HEIGHT_PX = 36;

export interface WindowChromeLayoutInput {
  readonly isTauri: boolean;
  readonly isFullscreen: boolean;
  readonly isMaximized: boolean;
  readonly isFocused: boolean;
  readonly isTyping: boolean;
  readonly platform: DesktopPlatform;
  readonly supportsEdgeResize: boolean;
}

export interface WindowChromeLayoutSpec {
  readonly showCustomTitlebar: boolean;
  readonly showResizeHandles: boolean;
  readonly showPerimeterBorder: boolean;
  readonly controlAlignment: WindowControlAlignment;
  readonly titlebarOffsetPx: number;
  readonly shouldSubtleDim: boolean;
}

export interface TitlebarContextSpec {
  readonly contextKey: string;
  readonly showModeTag: boolean;
}

/**
 * Resolves pure visual and structural layout flags for the desktop window chrome.
 */
export function resolveWindowChromeLayout(input: WindowChromeLayoutInput): WindowChromeLayoutSpec {
  const showCustomTitlebar = input.isTauri && !input.isFullscreen;
  const showResizeHandles =
    showCustomTitlebar && input.supportsEdgeResize && !input.isMaximized;
  const showPerimeterBorder = showCustomTitlebar && !input.isMaximized;
  const controlAlignment: WindowControlAlignment =
    input.platform === 'macos' ? 'left' : 'right';

  return {
    showCustomTitlebar,
    showResizeHandles,
    showPerimeterBorder,
    controlAlignment,
    titlebarOffsetPx: showCustomTitlebar ? WINDOW_TITLEBAR_HEIGHT_PX : 0,
    shouldSubtleDim: showCustomTitlebar && input.isTyping && input.isFocused,
  };
}

/**
 * Resolves the localized route context label displayed beside the brand mark in WindowTitlebar.
 */
export function resolveTitlebarContext(pathname: string): TitlebarContextSpec {
  if (pathname === '/') {
    return { contextKey: 'nav.typing', showModeTag: true };
  }
  if (pathname.startsWith('/learning')) {
    return { contextKey: 'window.contextLearning', showModeTag: true };
  }
  if (pathname.startsWith('/custom-text')) {
    return { contextKey: 'nav.customText', showModeTag: true };
  }
  if (pathname.startsWith('/analytics')) {
    return { contextKey: 'nav.analytics', showModeTag: true };
  }
  if (pathname.startsWith('/history')) {
    return { contextKey: 'nav.history', showModeTag: true };
  }
  if (pathname.startsWith('/profiles')) {
    return { contextKey: 'nav.profiles', showModeTag: true };
  }
  if (pathname.startsWith('/settings')) {
    return { contextKey: 'nav.settings', showModeTag: true };
  }
  if (pathname.startsWith('/mode-select')) {
    return { contextKey: 'window.contextModeSelect', showModeTag: false };
  }
  if (pathname.startsWith('/main-menu')) {
    return { contextKey: 'window.contextMainMenu', showModeTag: false };
  }
  if (pathname.startsWith('/welcome')) {
    return { contextKey: 'window.contextWelcome', showModeTag: false };
  }
  return { contextKey: 'app.name', showModeTag: false };
}

/**
 * Prevents non-destructive window chrome controls from stealing focus away from
 * active typing inputs when triggered via mouse pointer.
 */
export function shouldPreserveTypingFocusOnPointerDown(
  kind: 'minimize' | 'maximize' | 'fullscreen' | 'close',
): boolean {
  return kind === 'maximize' || kind === 'fullscreen';
}
