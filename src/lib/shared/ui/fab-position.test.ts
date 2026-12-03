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

import { describe, it, expect } from 'vitest';
import {
  FAB_DEFAULT_MARGIN,
  FAB_EDGE_PADDING,
  FAB_SIZE,
  MIN_VALID_VIEWPORT,
  clampFabCoord,
  createAnchoredFabState,
  getDefaultFabPosition,
  getFabBounds,
  hasUsableViewport,
  parseStoredFabState,
  resolveFabCapsuleDirection,
  resolveFabPosition,
  serializeFabState,
} from './fab-position.js';

describe('fab-position (pure geometry & persistence)', () => {
  it('detects unusable 0x0 or undersized viewports before window reveal', () => {
    expect(hasUsableViewport({ width: 0, height: 0 })).toBe(false);
    expect(hasUsableViewport({ width: 1024, height: 0 })).toBe(false);
    expect(hasUsableViewport({ width: MIN_VALID_VIEWPORT - 1, height: 720 })).toBe(false);
    expect(hasUsableViewport({ width: Number.NaN, height: 720 })).toBe(false);
    expect(hasUsableViewport({ width: MIN_VALID_VIEWPORT, height: MIN_VALID_VIEWPORT })).toBe(true);
    expect(hasUsableViewport({ width: 1024, height: 720 })).toBe(true);
  });

  it('defaults to the bottom-right corner across desktop viewports', () => {
    expect(getDefaultFabPosition({ width: 1024, height: 720 })).toEqual({
      x: 1024 - FAB_SIZE - FAB_DEFAULT_MARGIN,
      y: 720 - FAB_SIZE - FAB_DEFAULT_MARGIN,
    });
    expect(getDefaultFabPosition({ width: 1920, height: 1080 })).toEqual({
      x: 1852,
      y: 1012,
    });
  });

  it('keeps default FAB pinned to bottom-right when window is maximized or resized', () => {
    const defaultState = { kind: 'default' } as const;
    expect(resolveFabPosition(defaultState, { width: 1024, height: 720 })).toEqual({
      x: 956,
      y: 652,
    });
    expect(resolveFabPosition(defaultState, { width: 1600, height: 900 })).toEqual({
      x: 1532,
      y: 832,
    });
  });

  it('anchors user-moved coordinates to the nearest edges across resizes', () => {
    const topRightState = createAnchoredFabState({ x: 960, y: 24 }, { width: 1024, height: 720 });
    expect(topRightState).toEqual({
      kind: 'anchored',
      anchorX: 'right',
      anchorY: 'top',
      offsetX: 16,
      offsetY: 24,
    });

    expect(resolveFabPosition(topRightState, { width: 1600, height: 900 })).toEqual({
      x: 1600 - FAB_SIZE - 16,
      y: 24,
    });

    const bottomLeftState = createAnchoredFabState(
      { x: 28, y: 640 },
      { width: 1024, height: 720 },
    );
    expect(resolveFabPosition(bottomLeftState, { width: 1440, height: 900 })).toEqual({
      x: 28,
      y: 900 - FAB_SIZE - 32,
    });
  });

  it('parses empty, malformed, v2, and legacy storage payloads safely', () => {
    const viewport = { width: 1280, height: 800 };

    expect(parseStoredFabState(null, viewport)).toEqual({
      state: { kind: 'default' },
      shouldPersistMigrated: false,
    });

    expect(parseStoredFabState('{not-valid-json', viewport)).toEqual({
      state: { kind: 'default' },
      shouldPersistMigrated: false,
    });

    const v2Raw = serializeFabState({
      kind: 'anchored',
      anchorX: 'right',
      anchorY: 'bottom',
      offsetX: 30,
      offsetY: 40,
    });
    expect(parseStoredFabState(v2Raw, viewport)).toEqual({
      state: {
        kind: 'anchored',
        anchorX: 'right',
        anchorY: 'bottom',
        offsetX: 30,
        offsetY: 40,
      },
      shouldPersistMigrated: false,
    });

    const legacyMigrated = parseStoredFabState(JSON.stringify({ x: 20, y: 36 }), viewport);
    expect(legacyMigrated).toEqual({
      state: {
        kind: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        offsetX: 20,
        offsetY: 36,
      },
      shouldPersistMigrated: true,
    });
  });

  it('clamps coordinates inside viewport bounds safely', () => {
    const bounds = getFabBounds({ width: 500, height: 400 });
    expect(bounds).toEqual({
      minX: FAB_EDGE_PADDING,
      maxX: 500 - FAB_SIZE - FAB_EDGE_PADDING,
      minY: FAB_EDGE_PADDING,
      maxY: 400 - FAB_SIZE - FAB_EDGE_PADDING,
    });
    expect(clampFabCoord(-50, bounds.minX, bounds.maxX)).toBe(FAB_EDGE_PADDING);
    expect(clampFabCoord(9999, bounds.minX, bounds.maxX)).toBe(bounds.maxX);
  });

  it('opens capsule upward at bottom-right and downward near the top edge', () => {
    expect(resolveFabCapsuleDirection(652, 720)).toBe('up');
    expect(resolveFabCapsuleDirection(24, 720)).toBe('down');
  });

  it('respects custom titlebar topInsetPx so ThemeFab cannot overlap window controls', () => {
    const bounds = getFabBounds({ width: 1024, height: 720 }, 36);
    expect(bounds.minY).toBe(FAB_EDGE_PADDING + 36);
    expect(clampFabCoord(8, bounds.minY, bounds.maxY)).toBe(FAB_EDGE_PADDING + 36);
  });
});
