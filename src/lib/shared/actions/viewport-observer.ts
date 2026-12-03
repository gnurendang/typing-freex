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
 * Shared singleton IntersectionObserver for lazy-mounting heavy SVG/trophy cards
 * only when entering the 300px viewport buffer (04-performance.md §2.4).
 */

export type ViewportVisibilityCallback = (visible: boolean) => void;

const subscribers = new WeakMap<Element, ViewportVisibilityCallback>();
let sharedObserver: IntersectionObserver | null = null;

function getSharedObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = subscribers.get(entry.target);
            if (cb) {
              cb(true);
              sharedObserver?.unobserve(entry.target);
              subscribers.delete(entry.target);
            }
          }
        }
      },
      { rootMargin: '300px 0px' },
    );
  }
  return sharedObserver;
}

export function observeViewport(
  node: HTMLElement,
  onVisible: ViewportVisibilityCallback,
): () => void {
  const obs = getSharedObserver();
  if (!obs) {
    onVisible(true);
    return () => {};
  }
  subscribers.set(node, onVisible);
  obs.observe(node);
  return () => {
    obs.unobserve(node);
    subscribers.delete(node);
  };
}
