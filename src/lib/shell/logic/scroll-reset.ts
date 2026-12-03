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
 * Deterministic Route Scroll Reset & Compositor Guard Utilities.
 * Zero Svelte dependencies (UNIX Rule of Separation).
 */

function zeroElementScroll(el: HTMLElement | null | undefined): boolean {
  if (!el) return false;
  const changed = el.scrollTop !== 0 || el.scrollLeft !== 0;
  if (el.scrollTop !== 0) el.scrollTop = 0;
  if (el.scrollLeft !== 0) el.scrollLeft = 0;
  return changed;
}

/**
 * Synchronously resets `<main>`, its overflow-hidden shell wrapper (which can be scrolled
 * programmatically by focus-scroll-into-view), and document scroll roots back to `(0, 0)`.
 */
export function resetScrollContainers(mainEl: HTMLElement | null): boolean {
  let changed = zeroElementScroll(mainEl);
  if (mainEl?.parentElement) {
    changed = zeroElementScroll(mainEl.parentElement) || changed;
  }

  if (typeof document !== 'undefined') {
    changed = zeroElementScroll(document.documentElement) || changed;
    changed = zeroElementScroll(document.body) || changed;
  }

  if (typeof window !== 'undefined' && (window.scrollX !== 0 || window.scrollY !== 0)) {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    changed = true;
  }

  return changed;
}

/**
 * Resets scroll synchronously and installs a single next-frame guard so neither
 * async route mounting nor focus settle can leave `<main>` or its ancestor scrolled.
 */
export function schedulePostNavigationScrollGuard(
  mainEl: HTMLElement | null,
): () => void {
  resetScrollContainers(mainEl);

  if (typeof requestAnimationFrame !== 'function') {
    return () => {};
  }

  const rafId = requestAnimationFrame(() => {
    resetScrollContainers(mainEl);
  });

  return () => {
    cancelAnimationFrame(rafId);
  };
}
