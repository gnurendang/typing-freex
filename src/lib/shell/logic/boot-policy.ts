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
 * Pure Boot & Navigation Guard Policy (UNIX Rule of Separation).
 * Zero Svelte, DOM, or IPC dependencies.
 */

export interface BootGuardInput {
  readonly firstRunDone: boolean;
  readonly hasActiveSession: boolean;
  readonly currentPath: string;
}

/**
 * Resolves whether the app should redirect from `currentPath` based on first-run state
 * and active profile session state. Returns `null` when the current route is valid.
 */
export function resolveBootGuardRoute(input: BootGuardInput): string | null {
  const { firstRunDone, hasActiveSession, currentPath } = input;

  if (!firstRunDone && currentPath !== '/welcome') {
    return '/welcome';
  }

  if (firstRunDone && currentPath === '/welcome') {
    return '/main-menu';
  }

  if (
    firstRunDone &&
    !hasActiveSession &&
    currentPath !== '/main-menu' &&
    currentPath !== '/mode-select'
  ) {
    return '/main-menu';
  }

  return null;
}
