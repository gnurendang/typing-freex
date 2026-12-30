/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, version 3 of the License.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

let prefersReducedMotion = $state(false);
let mediaQuery: MediaQueryList | null = null;
const handleReducedMotionChange = (e: MediaQueryListEvent) => {
  prefersReducedMotion = e.matches;
};

if (typeof window !== 'undefined' && 'matchMedia' in window) {
  mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  prefersReducedMotion = mediaQuery.matches;
  mediaQuery.addEventListener('change', handleReducedMotionChange);
}

export function disposeReducedMotion() {
  if (mediaQuery) {
    mediaQuery.removeEventListener('change', handleReducedMotionChange);
    mediaQuery = null;
  }
}

export function useReducedMotion() {
  return {
    get prefersReducedMotion() {
      return prefersReducedMotion;
    },
    dispose: disposeReducedMotion,
  };
}
