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
 * Reactive Desktop Window Chrome Controller (Svelte 5 Runes).
 * Bridges `@tauri-apps/api/window`, `windowApi.getChromeInfo()`, `fullscreenStore`,
 * and pure `window-chrome-policy.ts` with rAF-coalesced window state tracking.
 */

import { windowApi } from '@/core/ipc/client';
import type { DesktopPlatform, WindowChromeInfoDto } from '@/core/ipc/contracts';
import { fullscreenStore } from '#lib/shared/utils/fullscreen.svelte.js';

export type WindowResizeDirection =
  | 'East'
  | 'North'
  | 'NorthEast'
  | 'NorthWest'
  | 'South'
  | 'SouthEast'
  | 'SouthWest'
  | 'West';

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function resolveFallbackPlatform(): DesktopPlatform {
  if (typeof navigator === 'undefined') return 'unknown';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('mac')) return 'macos';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux')) return 'linux';
  return 'unknown';
}

function createInitialChromeInfo(): WindowChromeInfoDto {
  const platform = resolveFallbackPlatform();
  return {
    platform,
    desktop_env: 'unknown',
    session_type: platform === 'linux' ? 'unknown' : 'native',
    uses_custom_titlebar: true,
    control_alignment: platform === 'macos' ? 'left' : 'right',
    supports_edge_resize: platform === 'linux' || platform === 'windows',
  };
}

class WindowChromeController {
  isTauri = $state(isTauriRuntime());
  chromeInfo = $state<WindowChromeInfoDto>(createInitialChromeInfo());
  isMaximized = $state(false);
  isFocused = $state(true);
  isMinimizable = $state(true);
  isMaximizable = $state(true);
  isClosable = $state(true);

  private activeInitToken = 0;
  private unlistenResized: (() => void) | null = null;
  private unlistenFocus: (() => void) | null = null;
  private resizeRafId: number | null = null;
  private isDisposed = false;

  init(): () => void {
    const tauri = isTauriRuntime();
    this.isTauri = tauri;
    if (!tauri || typeof window === 'undefined') {
      return () => {};
    }

    const token = ++this.activeInitToken;
    this.isDisposed = false;

    void this.attachWindowListeners(token);

    return () => {
      this.destroy();
    };
  }

  private async attachWindowListeners(token: number): Promise<void> {
    try {
      const [info, windowMod] = await Promise.all([
        windowApi.getChromeInfo().catch(() => null),
        import('@tauri-apps/api/window'),
      ]);

      if (this.isDisposed || token !== this.activeInitToken) return;

      if (info) {
        this.chromeInfo = info;
      }

      const win = windowMod.getCurrentWindow();

      const [maximized, focused, minimizable, maximizable, closable] = await Promise.all([
        win.isMaximized().catch(() => false),
        win.isFocused().catch(() => true),
        win.isMinimizable().catch(() => true),
        win.isMaximizable().catch(() => true),
        win.isClosable().catch(() => true),
      ]);

      if (this.isDisposed || token !== this.activeInitToken) return;

      this.isMaximized = maximized;
      this.isFocused = focused;
      this.isMinimizable = minimizable;
      this.isMaximizable = maximizable;
      this.isClosable = closable;

      const scheduleResizeSync = () => {
        if (this.resizeRafId !== null || typeof requestAnimationFrame !== 'function') return;
        this.resizeRafId = requestAnimationFrame(() => {
          this.resizeRafId = null;
          void this.syncWindowGeometryState();
        });
      };

      const unlistenResized = await win.onResized(() => {
        scheduleResizeSync();
      });
      if (this.isDisposed || token !== this.activeInitToken) {
        unlistenResized();
        return;
      }
      this.unlistenResized = unlistenResized;

      const unlistenFocus = await win.onFocusChanged(({ payload }) => {
        this.isFocused = payload;
      });
      if (this.isDisposed || token !== this.activeInitToken) {
        unlistenFocus();
        return;
      }
      this.unlistenFocus = unlistenFocus;
    } catch {
      // Keep safe defaults if window API is unavailable
    }
  }

  async syncWindowGeometryState(): Promise<void> {
    if (!this.isTauri || this.isDisposed) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const win = getCurrentWindow();
      const [maximized] = await Promise.all([
        win.isMaximized().catch(() => this.isMaximized),
        fullscreenStore.syncState(),
      ]);
      if (!this.isDisposed) {
        this.isMaximized = maximized;
      }
    } catch {
      // Ignore transient query failures
    }
  }

  async minimize(): Promise<void> {
    if (!this.isTauri) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().minimize();
    } catch {
      // Ignore unsupported WM call
    }
  }

  async toggleMaximize(): Promise<void> {
    if (!this.isTauri) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const win = getCurrentWindow();
      await win.toggleMaximize();
      this.isMaximized = await win.isMaximized().catch(() => !this.isMaximized);
    } catch {
      // Ignore unsupported WM call
    }
  }

  async toggleFullscreen(): Promise<void> {
    await fullscreenStore.toggle();
    await this.syncWindowGeometryState();
  }

  async close(): Promise<void> {
    if (!this.isTauri) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().close();
    } catch {
      // Ignore
    }
  }

  async startResizeDragging(direction: WindowResizeDirection): Promise<void> {
    if (!this.isTauri) return;
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().startResizeDragging(direction);
    } catch {
      // Ignore on compositors that block programmatic resize drag
    }
  }

  destroy(): void {
    this.isDisposed = true;
    this.activeInitToken++;
    if (this.resizeRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.resizeRafId);
      this.resizeRafId = null;
    }
    this.unlistenResized?.();
    this.unlistenResized = null;
    this.unlistenFocus?.();
    this.unlistenFocus = null;
  }
}

export const windowChromeController = new WindowChromeController();
