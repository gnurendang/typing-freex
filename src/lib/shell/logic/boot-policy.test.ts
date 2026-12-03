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

import { describe, it, expect } from 'vitest';
import { resolveBootGuardRoute } from './boot-policy';

describe('boot-policy — resolveBootGuardRoute', () => {
  it('redirects first-run users away from non-welcome routes', () => {
    expect(
      resolveBootGuardRoute({
        firstRunDone: false,
        hasActiveSession: false,
        currentPath: '/',
      }),
    ).toBe('/welcome');
    expect(
      resolveBootGuardRoute({
        firstRunDone: false,
        hasActiveSession: false,
        currentPath: '/welcome',
      }),
    ).toBeNull();
  });

  it('redirects completed first-run users away from /welcome to /main-menu', () => {
    expect(
      resolveBootGuardRoute({
        firstRunDone: true,
        hasActiveSession: false,
        currentPath: '/welcome',
      }),
    ).toBe('/main-menu');
  });

  it('guards protected routes when no session is active while allowing /main-menu and /mode-select', () => {
    expect(
      resolveBootGuardRoute({
        firstRunDone: true,
        hasActiveSession: false,
        currentPath: '/analytics',
      }),
    ).toBe('/main-menu');
    expect(
      resolveBootGuardRoute({
        firstRunDone: true,
        hasActiveSession: false,
        currentPath: '/main-menu',
      }),
    ).toBeNull();
    expect(
      resolveBootGuardRoute({
        firstRunDone: true,
        hasActiveSession: false,
        currentPath: '/mode-select',
      }),
    ).toBeNull();
  });

  it('allows protected routes when an active session is present', () => {
    expect(
      resolveBootGuardRoute({
        firstRunDone: true,
        hasActiveSession: true,
        currentPath: '/',
      }),
    ).toBeNull();
    expect(
      resolveBootGuardRoute({
        firstRunDone: true,
        hasActiveSession: true,
        currentPath: '/learning',
      }),
    ).toBeNull();
  });
});
