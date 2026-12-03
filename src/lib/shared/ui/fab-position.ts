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

export const FAB_SIZE = 48;
export const FAB_EDGE_PADDING = 12;
export const FAB_DEFAULT_MARGIN = 20;
export const FAB_STORAGE_KEY = 'typing_freex_fab_pos';
export const MIN_VALID_VIEWPORT = FAB_SIZE + FAB_EDGE_PADDING * 2;
export const FAB_CAPSULE_FLIP_THRESHOLD_Y = 220;

export interface FabViewport {
  readonly width: number;
  readonly height: number;
}

export interface FabCoords {
  readonly x: number;
  readonly y: number;
}

export interface FabBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export type FabAnchorX = 'left' | 'right';
export type FabAnchorY = 'top' | 'bottom';

export type FabAnchorState =
  | { readonly kind: 'default' }
  | {
      readonly kind: 'anchored';
      readonly anchorX: FabAnchorX;
      readonly anchorY: FabAnchorY;
      readonly offsetX: number;
      readonly offsetY: number;
    };

export interface ParsedFabStorageResult {
  readonly state: FabAnchorState;
  readonly shouldPersistMigrated: boolean;
}

export function clampFabCoord(val: number, min: number, max: number): number {
  if (min > max) return min;
  return Math.min(Math.max(val, min), max);
}

export function hasUsableViewport(viewport: FabViewport): boolean {
  return (
    Number.isFinite(viewport.width) &&
    Number.isFinite(viewport.height) &&
    viewport.width >= MIN_VALID_VIEWPORT &&
    viewport.height >= MIN_VALID_VIEWPORT
  );
}

export function getFabBounds(viewport: FabViewport, topInsetPx = 0): FabBounds {
  const safeTopInset = Math.max(0, topInsetPx);
  const minY = FAB_EDGE_PADDING + safeTopInset;
  return {
    minX: FAB_EDGE_PADDING,
    maxX: Math.max(FAB_EDGE_PADDING, viewport.width - FAB_SIZE - FAB_EDGE_PADDING),
    minY,
    maxY: Math.max(minY, viewport.height - FAB_SIZE - FAB_EDGE_PADDING),
  };
}

export function getDefaultFabPosition(viewport: FabViewport, topInsetPx = 0): FabCoords {
  const bounds = getFabBounds(viewport, topInsetPx);
  return {
    x: clampFabCoord(viewport.width - FAB_SIZE - FAB_DEFAULT_MARGIN, bounds.minX, bounds.maxX),
    y: clampFabCoord(viewport.height - FAB_SIZE - FAB_DEFAULT_MARGIN, bounds.minY, bounds.maxY),
  };
}

export function createAnchoredFabState(
  coords: FabCoords,
  viewport: FabViewport,
  topInsetPx = 0,
): FabAnchorState {
  const bounds = getFabBounds(viewport, topInsetPx);
  const clampedX = clampFabCoord(coords.x, bounds.minX, bounds.maxX);
  const clampedY = clampFabCoord(coords.y, bounds.minY, bounds.maxY);

  const centerX = clampedX + FAB_SIZE / 2;
  const centerY = clampedY + FAB_SIZE / 2;
  const anchorX: FabAnchorX = centerX <= viewport.width / 2 ? 'left' : 'right';
  const anchorY: FabAnchorY = centerY <= viewport.height / 2 ? 'top' : 'bottom';

  const offsetX = anchorX === 'left' ? clampedX : viewport.width - FAB_SIZE - clampedX;
  const offsetY = anchorY === 'top' ? clampedY : viewport.height - FAB_SIZE - clampedY;

  return {
    kind: 'anchored',
    anchorX,
    anchorY,
    offsetX: Math.round(Math.max(FAB_EDGE_PADDING, offsetX)),
    offsetY: Math.round(Math.max(FAB_EDGE_PADDING, offsetY)),
  };
}

export function resolveFabPosition(
  state: FabAnchorState,
  viewport: FabViewport,
  topInsetPx = 0,
): FabCoords {
  if (state.kind === 'default') {
    return getDefaultFabPosition(viewport, topInsetPx);
  }

  const bounds = getFabBounds(viewport, topInsetPx);
  const rawX =
    state.anchorX === 'left' ? state.offsetX : viewport.width - FAB_SIZE - state.offsetX;
  const rawY =
    state.anchorY === 'top' ? state.offsetY : viewport.height - FAB_SIZE - state.offsetY;

  return {
    x: clampFabCoord(rawX, bounds.minX, bounds.maxX),
    y: clampFabCoord(rawY, bounds.minY, bounds.maxY),
  };
}

export function parseStoredFabState(
  raw: string | null,
  viewport: FabViewport,
): ParsedFabStorageResult {
  if (!raw) {
    return { state: { kind: 'default' }, shouldPersistMigrated: false };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { state: { kind: 'default' }, shouldPersistMigrated: false };
    }

    const record = parsed as Record<string, unknown>;

    if (
      record.version === 2 &&
      (record.anchorX === 'left' || record.anchorX === 'right') &&
      (record.anchorY === 'top' || record.anchorY === 'bottom') &&
      typeof record.offsetX === 'number' &&
      Number.isFinite(record.offsetX) &&
      typeof record.offsetY === 'number' &&
      Number.isFinite(record.offsetY)
    ) {
      return {
        state: {
          kind: 'anchored',
          anchorX: record.anchorX,
          anchorY: record.anchorY,
          offsetX: Math.max(FAB_EDGE_PADDING, record.offsetX),
          offsetY: Math.max(FAB_EDGE_PADDING, record.offsetY),
        },
        shouldPersistMigrated: false,
      };
    }

    if (
      typeof record.x === 'number' &&
      Number.isFinite(record.x) &&
      typeof record.y === 'number' &&
      Number.isFinite(record.y)
    ) {
      return {
        state: createAnchoredFabState({ x: record.x, y: record.y }, viewport),
        shouldPersistMigrated: true,
      };
    }
  } catch {
    // Ignore malformed storage payload and fall back to default bottom-right position
  }

  return { state: { kind: 'default' }, shouldPersistMigrated: false };
}

export function serializeFabState(state: FabAnchorState): string {
  if (state.kind === 'anchored') {
    return JSON.stringify({
      version: 2,
      anchorX: state.anchorX,
      anchorY: state.anchorY,
      offsetX: state.offsetX,
      offsetY: state.offsetY,
    });
  }
  return JSON.stringify({ version: 2, kind: 'default' });
}

export function resolveFabCapsuleDirection(
  y: number,
  viewportHeight: number,
  topInsetPx = 0,
): 'up' | 'down' {
  const safeTopInset = Math.max(0, topInsetPx);
  if (
    y < FAB_CAPSULE_FLIP_THRESHOLD_Y + safeTopInset &&
    viewportHeight - (y + FAB_SIZE) > y - safeTopInset
  ) {
    return 'down';
  }
  return 'up';
}
