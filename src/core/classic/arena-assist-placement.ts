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
 * Pure placement resolver locking Cardless visual-assist vertical coordinates
 * (Keymap / Hand Guide) to the exact non-Cardless reference slot height.
 * Zero Svelte, DOM, or store dependencies (UNIX Rule of Separation).
 */

import type { ClassicArenaLayoutInput, ClassicArenaLayoutSpec } from './arena-layout-budget';
import {
  resolveCardChromeHeightPx,
  resolveCardlessBottomChromePx,
  resolveCardlessTopChromePx,
  type CardlessRestartPlacement,
} from './arena-surface-metrics';

export interface ClassicStagePlacement {
  readonly effectiveLayout: ClassicArenaLayoutSpec;
  readonly surfaceSlotMinHeightPx: number | undefined;
  readonly cardlessRestartPlacement: CardlessRestartPlacement;
  readonly cardlessTopChromePx: number;
  readonly cardlessBottomChromePx: number;
  readonly restartOverlapSafePx: number;
}

/**
 * Determines where the Cardless Restart button sits so the Cardless surface
 * never exceeds the reference Card surface height while Keymap or Hand Guide is visible.
 */
export function resolveCardlessRestartPlacement(
  visualAssist: ClassicArenaLayoutInput['visualAssist'],
  showLiveStats: boolean,
): CardlessRestartPlacement {
  if (visualAssist !== 'none' && !showLiveStats) {
    return 'header_right';
  }
  return 'below';
}

/**
 * Computes deterministic vertical anchoring for Classic TypingArena.
 *
 * Contract:
 * - Card mode (`arenaCardless: false`) is untouched (`surfaceSlotMinHeightPx: undefined`).
 * - Cardless mode with Keymap/Hand Guide uses `cardRefSpec` so typography, density,
 *   assist scale, and `assistMarginTopPx` match Card mode 1:1.
 * - `surfaceSlotMinHeightPx` matches the Card reference surface height (`cardChromePx + wordStreamPx`)
 *   so the bottom edge of the surface slot and the top edge of Keymap/Hand Guide achieve 0px Y-delta.
 */
export function resolveClassicStagePlacement(
  input: Pick<ClassicArenaLayoutInput, 'arenaCardless' | 'showLiveStats' | 'visualAssist'>,
  cardRefSpec: ClassicArenaLayoutSpec,
  activeSpec: ClassicArenaLayoutSpec,
): ClassicStagePlacement {
  const isCardless = Boolean(input.arenaCardless);
  const restartPlacement = resolveCardlessRestartPlacement(input.visualAssist, input.showLiveStats);
  const effectiveLayout = isCardless && input.visualAssist !== 'none' ? cardRefSpec : activeSpec;

  const cardlessTopChromePx = resolveCardlessTopChromePx(effectiveLayout.density, restartPlacement);
  const cardlessBottomChromePx = resolveCardlessBottomChromePx(
    effectiveLayout.density,
    restartPlacement,
  );
  const cardChromePx = resolveCardChromeHeightPx(effectiveLayout.density, input.showLiveStats);
  const cardRefSurfaceHeightPx = cardChromePx + effectiveLayout.estimatedWordStreamHeightPx;
  const cardlessChromePx = cardlessTopChromePx + cardlessBottomChromePx;
  const restartOverlapSafePx = Math.max(0, cardChromePx - cardlessChromePx);

  if (!isCardless || input.visualAssist === 'none') {
    return {
      effectiveLayout: isCardless ? activeSpec : cardRefSpec,
      surfaceSlotMinHeightPx: undefined,
      cardlessRestartPlacement: restartPlacement,
      cardlessTopChromePx,
      cardlessBottomChromePx,
      restartOverlapSafePx,
    };
  }

  return {
    effectiveLayout,
    surfaceSlotMinHeightPx: cardRefSurfaceHeightPx,
    cardlessRestartPlacement: restartPlacement,
    cardlessTopChromePx,
    cardlessBottomChromePx,
    restartOverlapSafePx,
  };
}
