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

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildWindowHeaderMenuItems,
} from '../../src/lib/shell/window-chrome/logic/window-menu-presenter.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('Window Header Hamburger Menu Presenter (2-Item Bottles-Inspired)', () => {
  it('exposes exactly 2 global items (check-updates and about) always enabled', () => {
    const idleItems = buildWindowHeaderMenuItems({
      hasAvailableUpdate: false,
      latestVersionTag: null,
    });

    expect(idleItems.map((i) => i.id)).toEqual(['check-updates', 'about']);
    expect(idleItems.every((i) => !i.disabled)).toBe(true);
    expect(idleItems[0]?.hasUpdateDot).toBe(false);
    expect(idleItems[0]?.statusText).toBeUndefined();

    const updateItems = buildWindowHeaderMenuItems({
      hasAvailableUpdate: true,
      latestVersionTag: '0.1.3',
    });
    expect(updateItems.map((i) => i.id)).toEqual(['check-updates', 'about']);
    expect(updateItems[0]?.hasUpdateDot).toBe(true);
    expect(updateItems[0]?.statusText).toBe('v0.1.3');
  });
});

describe('Window Header Menu Anti-AI-Slop, Lazy Import & Token Parity Contracts', () => {
  it('keeps WindowMenuButton and WindowHeaderMenu clean (>= 0.8125rem, no blur/hex/transition-all)', () => {
    const svelteFiles = [
      'src/lib/shell/window-chrome/WindowMenuButton.svelte',
      'src/lib/shell/window-chrome/WindowHeaderMenu.svelte',
    ];

    for (const filePath of svelteFiles) {
      const source = readRepoFile(filePath)
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      expect(source).not.toContain('AppBadge');
      expect(source).not.toMatch(/\btext-(?:xs|2xs|3xs)\b/);
      expect(source).not.toContain('transition-all');
      expect(source).not.toContain('backdrop-blur');
      expect(source).not.toMatch(/uppercase\s+tracking-wider/);
      expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }

    const menuSrc = readRepoFile('src/lib/shell/window-chrome/WindowHeaderMenu.svelte');
    expect(menuSrc).toContain('use:portal');
    expect(menuSrc).toContain('role="menu"');
    expect(menuSrc).toContain('role="menuitem"');
  });

  it('lazily imports UpdateCheckDialog and AboutDialog inside WindowChromeFrame', () => {
    const frameSrc = readRepoFile('src/lib/shell/window-chrome/WindowChromeFrame.svelte');
    expect(frameSrc).toContain("import('#lib/modules/update/components/UpdateCheckDialog.svelte')");
    expect(frameSrc).toContain("import('#lib/modules/about/components/AboutDialog.svelte')");
    expect(frameSrc).not.toMatch(/^import\s+(?:UpdateCheckDialog|AboutDialog)\s+from/m);
  });

  it('defines symmetrical Light & Dark --tt-update-* and --tt-menu-* tokens in tokens.css', () => {
    const tokensCss = readRepoFile('src/lib/shared/styles/tokens.css');
    const requiredTokens = [
      '--tt-update-panel-bg',
      '--tt-update-panel-border',
      '--tt-update-control-bg',
      '--tt-update-control-hover',
      '--tt-update-text-muted',
      '--tt-update-progress-track',
      '--tt-update-progress-fill',
      '--tt-menu-bg',
      '--tt-menu-border',
      '--tt-menu-hover',
      '--tt-menu-divider',
      '--tt-menu-shortcut',
    ];
    for (const token of requiredTokens) {
      const matches = tokensCss.match(new RegExp(token, 'g')) ?? [];
      expect(matches.length).toBeGreaterThanOrEqual(2);
    }
  });
});
