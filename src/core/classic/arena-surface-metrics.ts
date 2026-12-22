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
 * Pure chrome metric definitions for Classic Mode Card vs Cardless surfaces.
 * Zero Svelte, DOM, or store dependencies (UNIX Rule of Separation).
 *
 * `CHROME_METRICS` is locked to preserve Card mode layout 1:1.
 * `CARDLESS_CHROME_METRICS` aligns row and visual-assist gaps with Card mode
 * so Keymap and Hand Guide spacing never shifts across surface toggles.
 */

export type ArenaFontSizePreset = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ArenaVisualAssist = 'none' | 'keymap' | 'hand_guide';
export type ArenaLayoutDensity = 'spacious' | 'balanced' | 'compact';
export type CardlessRestartPlacement = 'below' | 'header_right';

export interface CardChromeMetrics {
  readonly heightPx: number;
  readonly defaultRowGapPx: number;
  readonly defaultAssistMarginTopPx: number;
}

export interface CardSurfaceChromeTableEntry {
  readonly baseNoStats: number;
  readonly liveStats: number;
  readonly rowGap: number;
  readonly assistGapKeymap: number;
  readonly assistGapHand: number;
}

export interface CardlessSurfaceChromeTableEntry {
  readonly topHeader: number;
  readonly restartAction: number;
  readonly rowGap: number;
  readonly assistGapKeymap: number;
  readonly assistGapHand: number;
}

export const CHROME_METRICS: Readonly<Record<ArenaLayoutDensity, CardSurfaceChromeTableEntry>> = {
  spacious: { baseNoStats: 74, liveStats: 50, rowGap: 10, assistGapKeymap: 28, assistGapHand: 10 },
  balanced: { baseNoStats: 64, liveStats: 44, rowGap: 8, assistGapKeymap: 16, assistGapHand: 8 },
  compact: { baseNoStats: 54, liveStats: 38, rowGap: 5, assistGapKeymap: 8, assistGapHand: 6 },
};

export const CARDLESS_CHROME_METRICS: Readonly<
  Record<ArenaLayoutDensity, CardlessSurfaceChromeTableEntry>
> = {
  spacious: { topHeader: 40, restartAction: 52, rowGap: 10, assistGapKeymap: 28, assistGapHand: 10 },
  balanced: { topHeader: 36, restartAction: 48, rowGap: 8, assistGapKeymap: 16, assistGapHand: 8 },
  compact: { topHeader: 32, restartAction: 44, rowGap: 5, assistGapKeymap: 8, assistGapHand: 6 },
};

const HEADER_RIGHT_RESTART_MIN_HEIGHT_PX = 44;

export function resolveCardlessTopChromePx(
  density: ArenaLayoutDensity,
  restartPlacement: CardlessRestartPlacement = 'below',
): number {
  const c = CARDLESS_CHROME_METRICS[density];
  if (restartPlacement === 'header_right') {
    return Math.max(c.topHeader, HEADER_RIGHT_RESTART_MIN_HEIGHT_PX);
  }
  return c.topHeader;
}

export function resolveCardlessBottomChromePx(
  density: ArenaLayoutDensity,
  restartPlacement: CardlessRestartPlacement = 'below',
): number {
  if (restartPlacement === 'header_right') {
    return 0;
  }
  return CARDLESS_CHROME_METRICS[density].restartAction;
}

export function estimateCardlessChromeHeightPx(
  density: ArenaLayoutDensity,
  restartPlacement: CardlessRestartPlacement = 'below',
): number {
  return (
    resolveCardlessTopChromePx(density, restartPlacement) +
    resolveCardlessBottomChromePx(density, restartPlacement)
  );
}

export function resolveCardChromeHeightPx(
  density: ArenaLayoutDensity,
  showLiveStats: boolean,
): number {
  const m = CHROME_METRICS[density];
  return m.baseNoStats + (showLiveStats ? m.liveStats : 0);
}

export function getArenaChromeMetrics(
  density: ArenaLayoutDensity,
  showLiveStats: boolean,
  visualAssist: ArenaVisualAssist,
  arenaCardless: boolean,
): CardChromeMetrics {
  if (arenaCardless) {
    const c = CARDLESS_CHROME_METRICS[density];
    return {
      heightPx: c.topHeader + c.restartAction,
      defaultRowGapPx: c.rowGap,
      defaultAssistMarginTopPx:
        visualAssist === 'keymap'
          ? c.assistGapKeymap
          : visualAssist === 'hand_guide'
            ? c.assistGapHand
            : 0,
    };
  }
  const m = CHROME_METRICS[density];
  return {
    heightPx: m.baseNoStats + (showLiveStats ? m.liveStats : 0),
    defaultRowGapPx: m.rowGap,
    defaultAssistMarginTopPx:
      visualAssist === 'keymap'
        ? m.assistGapKeymap
        : visualAssist === 'hand_guide'
          ? m.assistGapHand
          : 0,
  };
}
