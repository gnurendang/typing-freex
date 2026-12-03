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
 * Pure Progressive Batch Slicing Policy (UNIX Rule of Separation).
 * Zero Svelte or DOM dependencies.
 */

export function resolveInitialBatchLimit(totalCount: number, initialSize: number): number {
  const safeTotal = Math.max(0, Math.floor(totalCount));
  const safeInitial = Math.max(1, Math.floor(initialSize));
  return Math.min(safeTotal, safeInitial);
}

export function clampBatchLimit(totalCount: number, currentLimit: number): number {
  const safeTotal = Math.max(0, Math.floor(totalCount));
  const safeLimit = Math.max(0, Math.floor(currentLimit));
  return Math.min(safeTotal, safeLimit);
}

export function advanceBatchLimit(
  totalCount: number,
  currentLimit: number,
  chunkSize: number,
): number {
  const safeTotal = Math.max(0, Math.floor(totalCount));
  const safeCurrent = clampBatchLimit(safeTotal, currentLimit);
  const safeChunk = Math.max(1, Math.floor(chunkSize));
  return Math.min(safeTotal, safeCurrent + safeChunk);
}

export interface GroupedBatchSlice<K, T> {
  readonly key: K;
  readonly totalCount: number;
  readonly items: readonly T[];
}

/**
 * Slices ordered groups under a shared cumulative budget `limit`, preserving exact
 * group `totalCount` counts while bounding rendered DOM nodes during progressive mount.
 */
export function sliceGroupsWithinBudget<K, T>(
  orderedKeys: readonly K[],
  itemsForKey: (key: K) => readonly T[],
  limit: number,
): GroupedBatchSlice<K, T>[] {
  let remaining = Math.max(0, Math.floor(limit));
  const out: GroupedBatchSlice<K, T>[] = [];

  for (const key of orderedKeys) {
    if (remaining <= 0) break;
    const groupItems = itemsForKey(key);
    if (groupItems.length === 0) continue;

    const slice =
      groupItems.length <= remaining ? groupItems : groupItems.slice(0, remaining);
    out.push({
      key,
      totalCount: groupItems.length,
      items: slice,
    });
    remaining -= slice.length;
  }

  return out;
}
