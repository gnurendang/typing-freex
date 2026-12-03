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
 * DOM Reader stage for Custom Text Editor Gutter (UNIX Pipeline).
 * Isolates all browser/DOM layout reads (getComputedStyle, clientWidth, offsetHeight)
 * from the pure mathematical gutter line wrapper calculations in gutter-measurer.ts.
 */

export interface TextareaMetrics {
  clientWidth: number;
  paddingLeft: number;
  paddingRight: number;
}

/**
 * Reads clientWidth and horizontal padding from a textarea element.
 */
export function readTextareaMetrics(
  textareaEl: HTMLTextAreaElement | null
): TextareaMetrics | null {
  if (!textareaEl || typeof window === 'undefined') return null;
  const comp = window.getComputedStyle(textareaEl);
  const paddingLeft = parseFloat(comp.paddingLeft) || 16;
  const paddingRight = parseFloat(comp.paddingRight) || 16;
  return {
    clientWidth: textareaEl.clientWidth,
    paddingLeft,
    paddingRight,
  };
}

/**
 * Reads rendered offsetHeight of each logical line child inside the hidden mirror element.
 */
export function readMirrorLineHeights(mirrorEl: HTMLElement | null): number[] {
  if (!mirrorEl) return [];
  const children = mirrorEl.children;
  const count = children.length;
  const heights: number[] = new Array(count);
  for (let i = 0; i < count; i++) {
    const el = children[i] as HTMLElement;
    heights[i] = el.offsetHeight;
  }
  return heights;
}

