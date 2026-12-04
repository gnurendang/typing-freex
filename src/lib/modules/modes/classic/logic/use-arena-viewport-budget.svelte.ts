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
 * Reactive viewport measurement adapter for Classic Typing Arena.
 * Connects ResizeObserver on the Central Stage container to the pure
 * `resolveClassicArenaLayout()` engine with rAF coalescing (zero layout thrashing).
 */

import { WINDOW_TITLEBAR_HEIGHT_PX } from '@/core/window';
import { fullscreenStore } from '#lib/shared/utils/fullscreen.svelte.js';

function getFallbackStageBounds(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 960, height: 540 };
  }
  const width = Math.max(280, Math.min(1216, window.innerWidth - 48));
  const titlebarOffset =
    '__TAURI_INTERNALS__' in window && !fullscreenStore.isFullscreen
      ? WINDOW_TITLEBAR_HEIGHT_PX
      : 0;
  // Titlebar (0|36px) + Navigation toolbar (44px) + ModeBar (~88px) + Footer (~32px) + padding (16px)
  const height = Math.max(200, window.innerHeight - (180 + titlebarOffset));
  return { width, height };
}

export function useArenaViewportBudget() {
  const initial = getFallbackStageBounds();
  let stageWidth = $state(initial.width);
  let stageHeight = $state(initial.height);

  function observeStage(node: HTMLElement) {
    let rafId: number | null = null;

    const commitMeasurement = () => {
      const w = Math.round(node.clientWidth / 2) * 2;
      const h = Math.round(node.clientHeight / 2) * 2;
      if (w > 0 && w !== stageWidth) {
        stageWidth = w;
      }
      if (h > 0 && h !== stageHeight) {
        stageHeight = h;
      }
    };

    const scheduleMeasurement = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        commitMeasurement();
      });
    };

    // Synchronous initial sync if node already has layout dimensions on mount,
    // plus post-reveal rAF & window resize fallbacks for hidden Wayland/Tauri windows.
    commitMeasurement();
    if (typeof requestAnimationFrame === 'function') {
      scheduleMeasurement();
    }

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            scheduleMeasurement();
          })
        : null;
    observer?.observe(node);

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', scheduleMeasurement, { passive: true });
    }

    return {
      destroy() {
        observer?.disconnect();
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', scheduleMeasurement);
        }
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
    };
  }

  return {
    get stageWidth() {
      return stageWidth;
    },
    get stageHeight() {
      return stageHeight;
    },
    observeStage,
  };
}
