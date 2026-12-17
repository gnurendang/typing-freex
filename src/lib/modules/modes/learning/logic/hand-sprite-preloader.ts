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
 * Zero-Blob Single-Decode Hand Sprite Sheet Preloader.
 * Pre-decodes `/assets/learning/hand-guide-spritesheet.png` (compact 3744x2080 borderless atlas)
 * once into the browser/GPU texture cache without allocating 60 PNG `blob:` URLs or running
 * canvas re-encoding loops on the main thread.
 */

import { SPRITE_SHEET_ASSET_URL } from '@/core/learning/hand-sprite-guide';

const sliceUrlCache = new Map<string, string>();
let sheetReady = false;
let activeLoadPromise: Promise<ReadonlyMap<string, string>> | null = null;
const readyListeners = new Set<() => void>();

export function getCachedSpriteSliceUrl(sliceKey: string): string | null {
  return sliceUrlCache.get(sliceKey) ?? null;
}

export function areSpriteSlicesReady(): boolean {
  return sheetReady || sliceUrlCache.size > 0;
}

export function subscribeSpriteSlicesReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

function notifyListeners(): void {
  for (const listener of readyListeners) {
    listener();
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Image is already loaded; ignore decode quirk in headless environments
        }
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load hand sprite sheet: ${src}`));
    img.src = src;
  });
}

let idlePreloadScheduled = false;

/**
 * Schedules non-blocking texture decode warm-up while the user browses `/learning`,
 * so entering any sub-level Arena renders immediately from the decoded atlas.
 */
export function scheduleIdleHandSpritePreload(): void {
  if (typeof window === 'undefined' || sheetReady || activeLoadPromise || idlePreloadScheduled) {
    return;
  }
  idlePreloadScheduled = true;
  const trigger = () => {
    idlePreloadScheduled = false;
    void preloadAllHandSpriteSlices();
  };
  if ('requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
      trigger,
      { timeout: 350 },
    );
  } else {
    setTimeout(trigger, 120);
  }
}

/**
 * Pre-decodes the compact single-atlas PNG once per session with zero canvas/Blob overhead.
 * Safe to invoke repeatedly; concurrent callers share the same promise.
 */
export function preloadAllHandSpriteSlices(): Promise<ReadonlyMap<string, string>> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(sliceUrlCache);
  }
  if (sheetReady) {
    return Promise.resolve(sliceUrlCache);
  }
  if (activeLoadPromise) {
    return activeLoadPromise;
  }

  activeLoadPromise = loadImageElement(SPRITE_SHEET_ASSET_URL)
    .then(() => {
      sheetReady = true;
      notifyListeners();
      return sliceUrlCache;
    })
    .catch(() => {
      activeLoadPromise = null;
      return sliceUrlCache;
    });

  return activeLoadPromise;
}
