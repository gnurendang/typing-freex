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

import {
  advanceBatchLimit,
  clampBatchLimit,
  resolveInitialBatchLimit,
} from './batch-policy';

/**
 * Svelte 5 Runes Progressive Batch Revealer.
 * Renders the initial batch synchronously for fast <16ms route mount, then expands
 * remaining cards incrementally over animation frames without main-thread frame drops.
 */
export function createProgressiveBatch(
  getTotalCount: () => number,
  initialSize = 24,
  chunkSize = 24,
) {
  let renderedLimit = $state(resolveInitialBatchLimit(getTotalCount(), initialSize));
  let rafId: number | null = null;

  $effect(() => {
    const total = Math.max(0, Math.floor(getTotalCount()));
    if (total <= initialSize) {
      renderedLimit = total;
      return;
    }

    if (renderedLimit < initialSize) {
      renderedLimit = Math.min(total, initialSize);
    }

    if (renderedLimit >= total) {
      return;
    }

    if (typeof requestAnimationFrame !== 'function') {
      renderedLimit = total;
      return;
    }

    let cancelled = false;
    const step = () => {
      rafId = null;
      if (cancelled) return;
      const next = advanceBatchLimit(total, renderedLimit, chunkSize);
      renderedLimit = next;
      if (next < total) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelled = true;
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
  });

  return {
    get visibleCount(): number {
      return clampBatchLimit(getTotalCount(), renderedLimit);
    },
  };
}
