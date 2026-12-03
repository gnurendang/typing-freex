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
 * Pure route viewport & shell visibility policy (zero DOM/Svelte dependencies).
 */

export function isShellHiddenRoute(pathname: string): boolean {
  return (
    pathname === '/welcome' ||
    pathname === '/main-menu' ||
    pathname === '/mode-select' ||
    pathname.startsWith('/learning')
  );
}

/**
 * Classic Typing Arena (`/`) is strictly a non-scrolling full-viewport stage.
 * Locking `<main>` to `overflow-y-hidden` on `/` prevents stale scroll offsets
 * or programmatic `.focus()` scroll-into-view shifts from leaving a blank viewport.
 */
export function isClassicArenaFixedRoute(pathname: string): boolean {
  return pathname === '/';
}

/**
 * Routes that manage their own full-viewport docked shell (`100dvh`) and internal
 * scroll container, so the outer AppShell `<main>` stays `overflow-y-hidden` without
 * double scrollbars or scrolling away the route's own docked top navbar.
 */
export function isSelfContainedViewportRoute(pathname: string): boolean {
  return isClassicArenaFixedRoute(pathname) || pathname.startsWith('/learning');
}
