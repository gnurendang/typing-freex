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
import { ABOUT_CREDITS_STACK } from '../../src/core/app/about-info.js';
import type { CurrentChangelogPayload } from '../../src/core/app/changelog-parser.js';
import { GITHUB_RELEASES_URL, OFFICIAL_DOWNLOAD_URL } from '../../src/core/external/index.js';
import type { RuntimeDistributionDto } from '../../src/core/ipc/contracts.js';
import {
  buildAboutDiagnosticText,
  buildAboutDialogViewModel,
  formatAboutSystemSummary,
  resolveAboutPackageLabel,
  resolveAboutPackageLabelKey,
} from '../../src/lib/modules/about/logic/about-dialog-presenter.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

const SAMPLE_DIST: RuntimeDistributionDto = {
  os: 'linux',
  arch: 'x86_64',
  distro_id: 'debian',
  distro_name: 'Debian GNU/Linux 13',
  package_format: 'appimage',
};

const VERSION_CHANGELOG: CurrentChangelogPayload = {
  requestedVersion: '0.1.4',
  resolvedHeading: '0.1.4',
  source: 'version',
  date: '2026-12-23',
  groups: [
    {
      heading: 'Added',
      items: [
        {
          segments: [{ kind: 'text', text: 'Single-version changelog view.' }],
          children: [],
        },
      ],
    },
  ],
};

const UNRELEASED_CHANGELOG: CurrentChangelogPayload = {
  requestedVersion: '0.1.4',
  resolvedHeading: 'Unreleased',
  source: 'unreleased',
  date: null,
  groups: [
    {
      heading: 'Changed',
      items: [
        {
          segments: [{ kind: 'text', text: 'Pending release entry.' }],
          children: [],
        },
      ],
    },
  ],
};

const EMPTY_CHANGELOG: CurrentChangelogPayload = {
  requestedVersion: '0.1.4',
  resolvedHeading: '',
  source: 'empty',
  date: null,
  groups: [],
};

describe('Global Bottles-Style About Dialog Presenter (Stage 3)', () => {
  it('builds overview groups, localized keys, and verified external links', () => {
    const vm = buildAboutDialogViewModel({
      activeView: 'overview',
      currentVersion: '0.1.4',
      currentChangelog: VERSION_CHANGELOG,
      distribution: SAMPLE_DIST,
      copyState: 'idle',
      launchState: 'idle',
    });

    expect(vm.isOverview).toBe(true);
    expect(vm.subViewTitleKey).toBeNull();
    expect(vm.brandName).toBe('Typing FreeX');
    expect(vm.versionTag).toBe('v0.1.4');
    expect(vm.packageFormatKey).toBe('aboutDialog.detailPackageAppImage');
    expect(vm.isVersionCopied).toBe(false);
    expect(vm.copyVersionAriaParams.summary).toBe(
      'Typing FreeX v0.1.4 (AppImage · Debian GNU/Linux 13 (x86_64))',
    );
    expect(vm.groups.map((g) => g.id)).toEqual(['release', 'links', 'governance']);

    const linkGroup = vm.groups.find((g) => g.id === 'links');
    expect(linkGroup?.rows.map((r) => r.action)).toEqual([
      { kind: 'external', url: OFFICIAL_DOWNLOAD_URL },
      { kind: 'external', url: GITHUB_RELEASES_URL },
    ]);
  });

  it('projects single-version What\'s New accurately for version, unreleased, and empty payloads', () => {
    const exactVm = buildAboutDialogViewModel({
      activeView: 'whats-new',
      currentVersion: '0.1.4',
      currentChangelog: VERSION_CHANGELOG,
      distribution: SAMPLE_DIST,
      copyState: 'idle',
      launchState: 'idle',
    });
    expect(exactVm.whatsNew.versionTag).toBe('v0.1.4');
    expect(exactVm.whatsNew.source).toBe('version');
    expect(exactVm.whatsNew.date).toBe('2026-12-23');
    expect(exactVm.whatsNew.statusLabelKey).toBeNull();
    expect(exactVm.whatsNew.emptyMessageKey).toBeNull();
    expect(exactVm.whatsNew.groups).toHaveLength(1);

    const unreleasedVm = buildAboutDialogViewModel({
      activeView: 'whats-new',
      currentVersion: '0.1.4',
      currentChangelog: UNRELEASED_CHANGELOG,
      distribution: SAMPLE_DIST,
      copyState: 'idle',
      launchState: 'idle',
    });
    expect(unreleasedVm.whatsNew.source).toBe('unreleased');
    expect(unreleasedVm.whatsNew.date).toBeNull();
    expect(unreleasedVm.whatsNew.statusLabelKey).toBe('aboutDialog.whatsNewUnreleasedLabel');
    expect(unreleasedVm.whatsNew.sourceNoteKey).toBe('aboutDialog.whatsNewUnreleasedNote');

    const emptyVm = buildAboutDialogViewModel({
      activeView: 'whats-new',
      currentVersion: '0.1.4',
      currentChangelog: EMPTY_CHANGELOG,
      distribution: SAMPLE_DIST,
      copyState: 'idle',
      launchState: 'idle',
    });
    expect(emptyVm.whatsNew.source).toBe('empty');
    expect(emptyVm.whatsNew.emptyMessageKey).toBe('aboutDialog.whatsNewEmpty');
    expect(emptyVm.whatsNew.groups).toEqual([]);
  });

  it('resolves drilldown sub-views, localized credits/details, and diagnostic copy strings', () => {
    expect(resolveAboutPackageLabel(SAMPLE_DIST)).toBe('AppImage');
    expect(resolveAboutPackageLabel(null)).toBe('Desktop Native');
    expect(resolveAboutPackageLabelKey(SAMPLE_DIST)).toBe('aboutDialog.detailPackageAppImage');
    expect(resolveAboutPackageLabelKey(null)).toBe('aboutDialog.detailPackageDesktopNative');
    expect(formatAboutSystemSummary(SAMPLE_DIST)).toBe('Debian GNU/Linux 13 (x86_64)');
    expect(buildAboutDiagnosticText('0.1.4', SAMPLE_DIST)).toBe(
      'Typing FreeX v0.1.4 (AppImage · Debian GNU/Linux 13 (x86_64))',
    );

    const detailsVm = buildAboutDialogViewModel({
      activeView: 'details',
      currentVersion: '0.1.4',
      currentChangelog: VERSION_CHANGELOG,
      distribution: SAMPLE_DIST,
      copyState: 'copied',
      launchState: 'idle',
    });
    expect(detailsVm.isOverview).toBe(false);
    expect(detailsVm.isVersionCopied).toBe(true);
    expect(detailsVm.subViewTitleKey).toBe('aboutDialog.details');
    expect(detailsVm.feedback).toEqual({
      tone: 'success',
      messageKey: 'aboutDialog.copiedStatus',
    });
    expect(detailsVm.detailRows.find((r) => r.id === 'package')?.valueKey).toBe(
      'aboutDialog.detailPackageAppImage',
    );
    expect(detailsVm.detailRows.find((r) => r.id === 'privacy')?.valueKey).toBe(
      'aboutDialog.detailPrivacyValue',
    );

    // Every credit entry must use localized detailKey (zero hardcoded English prose)
    for (const credit of ABOUT_CREDITS_STACK) {
      expect(credit.detailKey).toMatch(/^aboutDialog\.credit\w+Detail$/);
    }
  });
});

describe('Global About Dialog Anti-AI-Slop, Security, Focus & Token Symmetry Contracts', () => {
  const svelteFiles = [
    'src/lib/modules/about/components/AboutDialog.svelte',
    'src/lib/modules/about/components/AboutOverview.svelte',
    'src/lib/modules/about/components/AboutWhatsNewView.svelte',
    'src/lib/modules/about/components/AboutDetailsView.svelte',
    'src/lib/modules/about/components/AboutLegalView.svelte',
    'src/lib/modules/about/components/AboutCreditsView.svelte',
  ];

  it('enforces >= 0.8125rem text, zero AppBadge, zero {@html}/innerHTML, zero blue-box focus, zero blur/transition-all/hex/em-dash', () => {
    for (const filePath of svelteFiles) {
      const source = readRepoFile(filePath)
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      expect(source, filePath).not.toContain('AppBadge');
      expect(source, filePath).not.toMatch(/\btext-(?:xs|2xs|3xs)\b/);
      expect(source, filePath).not.toContain('transition-all');
      expect(source, filePath).not.toContain('backdrop-blur');
      expect(source, filePath).not.toMatch(/uppercase\s+tracking-wider/);
      expect(source, filePath).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(source, filePath).not.toContain('—');
      expect(source, filePath).not.toContain('{@html');
      expect(source, filePath).not.toContain('innerHTML');
      expect(source, filePath).not.toContain('focus-visible:outline-2');
      expect(source, filePath).not.toContain('focus-visible:outline-tt-focus-ring');
      expect(source, filePath).not.toContain('focus-visible:ring-tt-focus-ring');
    }

    const overviewSrc = readRepoFile('src/lib/modules/about/components/AboutOverview.svelte');
    expect(overviewSrc).toContain('data-about-action="copy-version"');
    expect(overviewSrc).toContain('min-h-[44px]');
    expect(overviewSrc).not.toContain('min-h-[36px]');
  });

  it('defines symmetrical solid Light & Dark --tt-about-* tokens in tokens.css', () => {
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

    // Pill tokens must be solid colors (no translucent rgba washes)
    expect(tokensCss).not.toMatch(/--tt-about-pill-bg:\s*rgba\(/);
    expect(tokensCss).not.toMatch(/--tt-about-pill-hover:\s*rgba\(/);
  });

  it('prevents long inline code paths and tokens from clipping horizontally in About and AppDialog', () => {
    const appDialogSrc = readRepoFile('src/lib/shared/ui/AppDialog.svelte');
    expect(appDialogSrc).toContain('overflow-y-auto overflow-x-hidden min-w-0 flex-1');

    const whatsNewSrc = readRepoFile('src/lib/modules/about/components/AboutWhatsNewView.svelte');
    expect(whatsNewSrc).toContain('code.about-changelog-code');
    expect(whatsNewSrc).toContain('word-break: break-all;');
    expect(whatsNewSrc).toContain('overflow-wrap: anywhere;');
    expect(whatsNewSrc).toContain('box-decoration-break: clone;');
    expect(whatsNewSrc).toContain('overflow-hidden');

    for (const relPath of [
      'src/lib/modules/about/components/AboutDetailsView.svelte',
      'src/lib/modules/about/components/AboutLegalView.svelte',
      'src/lib/modules/about/components/AboutCreditsView.svelte',
    ]) {
      const src = readRepoFile(relPath);
      expect(src, `${relPath} must constrain horizontal overflow`).toContain('overflow-hidden');
      expect(src, `${relPath} must allow long unbroken tokens to wrap`).toContain('[overflow-wrap:anywhere]');
    }
  });
});
