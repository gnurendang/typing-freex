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
import {
  isShellHiddenRoute,
  isClassicArenaFixedRoute,
} from './shell-viewport-policy';
import { resetScrollContainers } from './scroll-reset';

describe('shell-viewport-policy & scroll-reset', () => {
  it('locks fixed overflow-y-hidden viewport strictly on Classic Typing Arena route', () => {
    expect(isClassicArenaFixedRoute('/')).toBe(true);
    expect(isClassicArenaFixedRoute('/analytics')).toBe(false);
    expect(isClassicArenaFixedRoute('/history')).toBe(false);
    expect(isClassicArenaFixedRoute('/settings')).toBe(false);
    expect(isClassicArenaFixedRoute('/profiles')).toBe(false);
    expect(isClassicArenaFixedRoute('/custom-text')).toBe(false);
    expect(isClassicArenaFixedRoute('/result')).toBe(false);
    expect(isClassicArenaFixedRoute('/learning')).toBe(false);
  });

  it('identifies shell-hidden routes accurately', () => {
    expect(isShellHiddenRoute('/welcome')).toBe(true);
    expect(isShellHiddenRoute('/main-menu')).toBe(true);
    expect(isShellHiddenRoute('/mode-select')).toBe(true);
    expect(isShellHiddenRoute('/learning')).toBe(true);
    expect(isShellHiddenRoute('/learning/chapter-1')).toBe(true);
    expect(isShellHiddenRoute('/')).toBe(false);
    expect(isShellHiddenRoute('/analytics')).toBe(false);
  });

  it('resets main container, overflow-hidden shell wrapper, and document scroll offsets to 0', () => {
    const shellRoot = document.createElement('div');
    const mainEl = document.createElement('main');
    shellRoot.appendChild(mainEl);

    mainEl.scrollTop = 1480;
    mainEl.scrollLeft = 40;
    shellRoot.scrollTop = 320;
    document.documentElement.scrollTop = 120;

    const changed = resetScrollContainers(mainEl);
    expect(changed).toBe(true);
    expect(mainEl.scrollTop).toBe(0);
    expect(mainEl.scrollLeft).toBe(0);
    expect(shellRoot.scrollTop).toBe(0);
    expect(document.documentElement.scrollTop).toBe(0);

    // Calling again is a clean no-op
    expect(resetScrollContainers(mainEl)).toBe(false);
  });
});
