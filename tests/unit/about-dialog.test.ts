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
import { GITHUB_RELEASES_URL, OFFICIAL_DOWNLOAD_URL } from '../../src/core/external/index.js';
import type { RuntimeDistributionDto } from '../../src/core/ipc/contracts.js';
import {
  buildAboutDiagnosticText,
  buildAboutDialogViewModel,
  formatAboutSystemSummary,
  resolveAboutPackageLabel,
} from '../../src/lib/modules/about/logic/about-dialog-presenter.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('Global Bottles-Style About Dialog Presenter (Stage 2)', () => {
  const sampleDist: RuntimeDistributionDto = {
    os: 'linux',
    arch: 'x86_64',
    distro_id: 'debian',
    distro_name: 'Debian GNU/Linux 13',
    package_format: 'appimage',
  };

  it('builds overview groups with subviews and verified external links', () => {
    const vm = buildAboutDialogViewModel({
      activeView: 'overview',
      currentVersion: '0.1.2',
      distribution: sampleDist,
      copyState: 'idle',
      launchState: 'idle',
    });

    expect(vm.isOverview).toBe(true);
    expect(vm.subViewTitleKey).toBeNull();
    expect(vm.brandName).toBe('Typing FreeX');
    expect(vm.versionPillText).toBe('v0.1.2 (AppImage)');
    expect(vm.groups.map((g) => g.id)).toEqual(['release', 'links', 'governance']);

    const linkGroup = vm.groups.find((g) => g.id === 'links');
    expect(linkGroup?.rows.map((r) => r.action)).toEqual([
      { kind: 'external', url: OFFICIAL_DOWNLOAD_URL },
      { kind: 'external', url: GITHUB_RELEASES_URL },
    ]);
  });

  it('resolves drilldown sub-views, package labels, and diagnostic copy strings', () => {
    expect(resolveAboutPackageLabel(sampleDist)).toBe('AppImage');
    expect(resolveAboutPackageLabel(null)).toBe('Desktop Native');
    expect(formatAboutSystemSummary(sampleDist)).toBe('Debian GNU/Linux 13 (x86_64)');
    expect(buildAboutDiagnosticText('0.1.2', sampleDist)).toBe(
      'Typing FreeX v0.1.2 (AppImage · Debian GNU/Linux 13 (x86_64))',
    );

    const detailsVm = buildAboutDialogViewModel({
      activeView: 'details',
      currentVersion: '0.1.2',
      distribution: sampleDist,
      copyState: 'copied',
      launchState: 'idle',
    });
    expect(detailsVm.isOverview).toBe(false);
    expect(detailsVm.subViewTitleKey).toBe('aboutDialog.details');
    expect(detailsVm.feedback).toEqual({
      tone: 'success',
      messageKey: 'aboutDialog.copiedStatus',
    });
    expect(detailsVm.detailRows.find((r) => r.id === 'package')?.value).toBe('AppImage');
    expect(detailsVm.releaseNotes.length).toBeGreaterThanOrEqual(3);
    expect(detailsVm.credits.length).toBeGreaterThanOrEqual(4);
  });
});

describe('Global About Dialog Anti-AI-Slop & Token Symmetry Contracts', () => {
  const svelteFiles = [
    'src/lib/modules/about/components/AboutDialog.svelte',
    'src/lib/modules/about/components/AboutOverview.svelte',
    'src/lib/modules/about/components/AboutSubView.svelte',
  ];

  it('enforces >= 0.8125rem text, zero AppBadge, zero blur/transition-all/hex/em-dash', () => {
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
      expect(source).not.toContain('—');
    }
  });

  it('defines symmetrical Light & Dark --tt-about-* tokens in tokens.css', () => {
    const tokensCss = readRepoFile('src/lib/shared/styles/tokens.css');
    const requiredTokens = [
      '--tt-about-panel-bg',
      '--tt-about-panel-border',
      '--tt-about-panel-divider',
      '--tt-about-row-hover',
      '--tt-about-pill-bg',
      '--tt-about-pill-hover',
      '--tt-about-pill-fg',
      '--tt-about-text-muted',
    ];
    for (const token of requiredTokens) {
      const matches = tokensCss.match(new RegExp(token, 'g')) ?? [];
      expect(matches.length).toBeGreaterThanOrEqual(2);
    }
  });
});
