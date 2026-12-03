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
  resolveClassicArenaLayout,
  type ArenaFontSizePreset,
  type ArenaVisualAssist,
  type ClassicArenaLayoutInput,
} from './arena-layout-budget';
import type { KeymapStyle } from '@/core/keymap';

const PRESETS: readonly ArenaFontSizePreset[] = ['xs', 'sm', 'md', 'lg', 'xl'];
const LINES = [1, 2, 3, 4, 5] as const;
const ASSISTS: readonly ArenaVisualAssist[] = ['none', 'keymap', 'hand_guide'];
const STAGES: readonly { name: string; width: number; height: number }[] = [
  { name: 'tiny-min-window', width: 328, height: 220 },
  { name: 'compact-800x600', width: 752, height: 420 },
  { name: 'default-1024x720-drawer-open', width: 960, height: 488 },
  { name: 'default-1024x720-drawer-closed', width: 960, height: 540 },
  { name: 'laptop-1366x768', width: 1216, height: 590 },
  { name: 'desktop-1920x1080', width: 1216, height: 900 },
  { name: 'qhd-2560x1440', width: 1216, height: 1260 },
];

function makeInput(overrides: Partial<ClassicArenaLayoutInput> = {}): ClassicArenaLayoutInput {
  return {
    stageWidthPx: 960,
    stageHeightPx: 540,
    fontSizePreset: 'md',
    visibleLines: 3,
    tapeEnabled: false,
    showLiveStats: true,
    isCustomDrawerOpen: false,
    visualAssist: 'none',
    keymapSize: 1.0,
    keymapStyle: 'staggered',
    keymapShowKeys: 'full',
    handGuideSize: 1.0,
    handGuideHands: 'both',
    ...overrides,
  };
}

describe('Classic Arena Layout Budget Engine', () => {
  it('never exceeds stageHeightPx across all realistic screen, preset, line, and assist combinations', () => {
    for (const stage of STAGES) {
      for (const preset of PRESETS) {
        for (const lines of LINES) {
          for (const visualAssist of ASSISTS) {
            for (const assistScale of [0.8, 1.0, 1.5, 2.0]) {
              const spec = resolveClassicArenaLayout(
                makeInput({
                  stageWidthPx: stage.width,
                  stageHeightPx: stage.height,
                  fontSizePreset: preset,
                  visibleLines: lines,
                  visualAssist,
                  keymapSize: assistScale,
                  handGuideSize: assistScale,
                  isCustomDrawerOpen: stage.name.includes('drawer-open'),
                }),
              );

              expect(
                spec.estimatedTotalHeightPx,
                `${stage.name} preset=${preset} lines=${lines} assist=${visualAssist}@${assistScale}`,
              ).toBeLessThanOrEqual(stage.height);
              expect(spec.effectiveVisibleLines).toBeGreaterThanOrEqual(1);
              expect(spec.effectiveVisibleLines).toBeLessThanOrEqual(lines);
              expect(spec.fontSizePx).toBeGreaterThanOrEqual(10);
              expect(spec.lineHeightPx).toBeGreaterThan(spec.fontSizePx);
            }
          }
        }
      }
    }
  });

  it('maintains monotonic font sizes xs <= sm <= md <= lg <= xl on every screen and line count', () => {
    for (const stage of STAGES) {
      for (const lines of LINES) {
        for (const visualAssist of ASSISTS) {
          const sizes = PRESETS.map((preset) =>
            resolveClassicArenaLayout(
              makeInput({
                stageWidthPx: stage.width,
                stageHeightPx: stage.height,
                fontSizePreset: preset,
                visibleLines: lines,
                visualAssist,
                keymapSize: 1.0,
                handGuideSize: 1.0,
              }),
            ).fontSizePx,
          );

          for (let i = 1; i < sizes.length; i++) {
            expect(sizes[i]).toBeGreaterThanOrEqual(sizes[i - 1]!);
          }
        }
      }
    }
  });

  it('preserves full nominal sizes without unnecessary compression on roomy desktop displays', () => {
    const spec = resolveClassicArenaLayout(
      makeInput({
        stageWidthPx: 1216,
        stageHeightPx: 900,
        fontSizePreset: 'xl',
        visibleLines: 5,
        visualAssist: 'keymap',
        keymapSize: 1.5,
      }),
    );

    expect(spec.fontSizePx).toBe(40);
    expect(spec.effectiveVisibleLines).toBe(5);
    expect(spec.effectiveKeymapScale).toBe(1.5);
    expect(spec.isAdapted).toBe(false);
  });

  it('keeps xl + 5 lines + Keymap inside 1024x720 drawer-open without clipping lines or crashing into ModeBar', () => {
    const spec = resolveClassicArenaLayout(
      makeInput({
        stageWidthPx: 960,
        stageHeightPx: 488,
        fontSizePreset: 'xl',
        visibleLines: 5,
        visualAssist: 'keymap',
        keymapSize: 1.0,
        isCustomDrawerOpen: true,
      }),
    );

    expect(spec.estimatedTotalHeightPx).toBeLessThanOrEqual(488);
    expect(spec.effectiveVisibleLines).toBe(5);
    expect(spec.opticalOffsetPx).toBe(0);
    expect(spec.fontSizePx).toBeGreaterThanOrEqual(20);
    expect(spec.effectiveKeymapScale).toBeLessThanOrEqual(1.0);
    expect(spec.effectiveKeymapScale).toBeGreaterThanOrEqual(0.52);
  });

  it('clamps keymap scale horizontally across all 7 keymap geometries on narrow windows', () => {
    const styles: readonly KeymapStyle[] = [
      'staggered',
      'alice',
      'matrix',
      'split',
      'split_matrix',
      'steno',
      'steno_matrix',
    ];

    for (const style of styles) {
      const spec = resolveClassicArenaLayout(
        makeInput({
          stageWidthPx: 420,
          stageHeightPx: 620,
          fontSizePreset: 'md',
          visibleLines: 3,
          visualAssist: 'keymap',
          keymapStyle: style,
          keymapShowKeys: 'full',
          keymapSize: 2.0,
        }),
      );

      if (style === 'alice' || style === 'split' || style === 'staggered') {
        expect(spec.effectiveKeymapScale).toBeLessThan(1.2);
      }
      expect(spec.estimatedTotalHeightPx).toBeLessThanOrEqual(620);
    }
  });

  it('zeroes opticalOffsetPx whenever customize drawer is open, tape is enabled, or assist is active', () => {
    const withDrawer = resolveClassicArenaLayout(
      makeInput({ isCustomDrawerOpen: true, visibleLines: 2, stageHeightPx: 700 }),
    );
    const withTape = resolveClassicArenaLayout(
      makeInput({ tapeEnabled: true, visibleLines: 2, stageHeightPx: 700 }),
    );
    const withKeymap = resolveClassicArenaLayout(
      makeInput({ visualAssist: 'keymap', visibleLines: 2, stageHeightPx: 700 }),
    );
    const spaciousIdle = resolveClassicArenaLayout(
      makeInput({ visibleLines: 2, stageHeightPx: 700 }),
    );

    expect(withDrawer.opticalOffsetPx).toBe(0);
    expect(withTape.opticalOffsetPx).toBe(0);
    expect(withKeymap.opticalOffsetPx).toBe(0);
    expect(spaciousIdle.opticalOffsetPx).toBeLessThan(0);
  });

  it('locks tape mode to 1 effective line regardless of visibleLines preference', () => {
    const spec = resolveClassicArenaLayout(
      makeInput({
        stageWidthPx: 960,
        stageHeightPx: 488,
        fontSizePreset: 'xl',
        visibleLines: 5,
        tapeEnabled: true,
      }),
    );

    expect(spec.effectiveVisibleLines).toBe(1);
    expect(spec.fontSizePx).toBe(40);
  });
});
