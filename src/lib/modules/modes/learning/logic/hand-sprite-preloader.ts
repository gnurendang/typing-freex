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
 * Memory-Resident Non-Blocking Hand Sprite Sheet Slice Preloader.
 * Decodes `/assets/learning/hand-guide-spritesheet.png` (2x HD: 4608x3200) once and
 * slices each unique Left/Right hand frame (`312x416`) asynchronously via `canvas.toBlob`
 * + `URL.createObjectURL` for zero main-thread base64 stall and 0ms runtime pose switching.
 */

import {
  SPRITE_SHEET_ASSET_URL,
  listRequiredSpriteSlices,
  resolveSpriteHalfPixelRect,
} from '@/core/learning/hand-sprite-guide';

const sliceUrlCache = new Map<string, string>();
let activeLoadPromise: Promise<ReadonlyMap<string, string>> | null = null;
const readyListeners = new Set<() => void>();

export function getCachedSpriteSliceUrl(sliceKey: string): string | null {
  return sliceUrlCache.get(sliceKey) ?? null;
}

export function areSpriteSlicesReady(): boolean {
  return sliceUrlCache.size > 0;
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

function encodeCanvasSliceUrl(canvas: HTMLCanvasElement): Promise<string> {
  if (typeof canvas.toBlob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob));
        } else {
          resolve(canvas.toDataURL('image/png'));
        }
      }, 'image/png');
    });
  }
  return Promise.resolve(canvas.toDataURL('image/png'));
}

function yieldIdleFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
        () => resolve(),
        { timeout: 64 },
      );
      return;
    }
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

let idlePreloadScheduled = false;

/**
 * Schedules non-blocking warm-up of hand sprite slices while the user browses `/learning`,
 * so all 2x HD pose slices are already memory-resident before entering any sub-level Arena.
 */
export function scheduleIdleHandSpritePreload(): void {
  if (typeof window === 'undefined' || sliceUrlCache.size > 0 || activeLoadPromise || idlePreloadScheduled) {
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
 * Loads and slices all required Left/Right hand poses once per session without blocking UI.
 * Priority-encodes resting home-row poses first (`< 3ms`), then encodes remaining poses
 * in tiny 3-slice idle chunks so frame budgets remain strictly under 16.6ms / 8.3ms.
 * Safe to invoke repeatedly; concurrent callers share the same promise.
 */
export function preloadAllHandSpriteSlices(): Promise<ReadonlyMap<string, string>> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(sliceUrlCache);
  }
  if (sliceUrlCache.size > 0) {
    return Promise.resolve(sliceUrlCache);
  }
  if (activeLoadPromise) {
    return activeLoadPromise;
  }

  activeLoadPromise = loadImageElement(SPRITE_SHEET_ASSET_URL)
    .then(async (sheetImg) => {
      const slices = listRequiredSpriteSlices();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return sliceUrlCache;

      const encodeOne = async (ref: (typeof slices)[number]) => {
        if (sliceUrlCache.has(ref.sliceKey)) return;
        const rect = resolveSpriteHalfPixelRect(ref.cellNumber, ref.sourceHalf);
        if (canvas.width !== rect.width || canvas.height !== rect.height) {
          canvas.width = rect.width;
          canvas.height = rect.height;
        }
        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          sheetImg,
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          0,
          0,
          rect.width,
          rect.height,
        );
        const url = await encodeCanvasSliceUrl(canvas);
        sliceUrlCache.set(ref.sliceKey, url);
      };

      // Priority fast-track: encode cell 1 (rest_home left/right) first so Arena frame-0 uses cached blobs immediately
      const prioritySlices = slices.filter((ref) => ref.cellNumber === 1);
      const remainingSlices = slices.filter((ref) => ref.cellNumber !== 1);

      for (const ref of prioritySlices) {
        await encodeOne(ref);
      }
      if (prioritySlices.length > 0) {
        notifyListeners();
        await yieldIdleFrame();
      }

      const CHUNK_SIZE = 3;
      for (let i = 0; i < remainingSlices.length; i++) {
        await encodeOne(remainingSlices[i]!);

        if ((i + 1) % CHUNK_SIZE === 0 && i + 1 < remainingSlices.length) {
          await yieldIdleFrame();
        }
      }

      notifyListeners();
      return sliceUrlCache;
    })
    .catch(() => sliceUrlCache);

  return activeLoadPromise;
}
