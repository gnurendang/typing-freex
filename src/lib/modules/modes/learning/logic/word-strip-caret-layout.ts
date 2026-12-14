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
 * Pure headless Caret geometry resolver for Learning Mode `word_strip` stages.
 * Zero Svelte, DOM, or reactive store dependencies (UNIX Rule of Separation).
 */

import { CARET_FALLBACK_WIDTH_PX, CARET_MIN_HEIGHT_PX } from '@/core/caret';

export interface OffsetBox {
  readonly offsetLeft: number;
  readonly offsetTop: number;
  readonly offsetWidth: number;
  readonly offsetHeight: number;
}

export interface WordStripCaretLayout {
  readonly caretX: number;
  readonly caretY: number;
  readonly caretW: number;
  readonly caretH: number;
}

/**
 * Normalizes a target character or space box coordinate relative to the strip viewport.
 */
export function resolveWordStripCaretBox(
  targetLeftInViewport: number,
  targetTopInViewport: number,
  targetWidth: number,
  targetHeight: number,
): WordStripCaretLayout {
  const caretX = Number.isFinite(targetLeftInViewport) ? targetLeftInViewport : 0;
  const caretY = Number.isFinite(targetTopInViewport) ? targetTopInViewport : 0;
  const caretW =
    Number.isFinite(targetWidth) && targetWidth > 0 ? targetWidth : CARET_FALLBACK_WIDTH_PX;
  const caretH =
    Number.isFinite(targetHeight) && targetHeight > 0 ? targetHeight : CARET_MIN_HEIGHT_PX;

  return { caretX, caretY, caretW, caretH };
}

/**
 * Sums a target-to-ancestor offsetParent chain (leaf first, excluding viewport itself)
 * so Caret placement stays immune to GPU CSS `transform` shake animations on mistyped glyphs.
 */
export function computeOffsetRelativeToAncestor(
  chain: readonly OffsetBox[],
): WordStripCaretLayout {
  if (chain.length === 0) {
    return resolveWordStripCaretBox(0, 0, CARET_FALLBACK_WIDTH_PX, CARET_MIN_HEIGHT_PX);
  }

  let left = 0;
  let top = 0;
  for (const node of chain) {
    left += Number.isFinite(node.offsetLeft) ? node.offsetLeft : 0;
    top += Number.isFinite(node.offsetTop) ? node.offsetTop : 0;
  }

  const leaf = chain[0]!;
  return resolveWordStripCaretBox(left, top, leaf.offsetWidth, leaf.offsetHeight);
}
