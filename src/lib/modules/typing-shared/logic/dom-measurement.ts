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
 * DOM Measurement Utilities
 *
 * Deterministic, invariant DOM inspection helpers adhering to UNIX philosophy:
 * single responsibility, zero framework dependencies, pure DOM hierarchy traversal.
 */

export interface RelativeOffset {
  left: number;
  top: number;
}

/**
 * Calculates the exact cumulative offset of an element relative to a specific ancestor.
 * Invariant against any intermediate positioned ancestors (e.g. position: relative on words or wrappers).
 */
export function getOffsetRelativeTo(
  element: HTMLElement,
  ancestor: HTMLElement,
): RelativeOffset {
  let left = 0;
  let top = 0;
  let curr: HTMLElement | null = element;

  while (curr && curr !== ancestor) {
    left += curr.offsetLeft;
    top += curr.offsetTop;
    curr = curr.offsetParent as HTMLElement | null;
  }

  return { left, top };
}

