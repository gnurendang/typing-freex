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
  ALLOWED_EXTERNAL_URLS,
  DONATE_TRAKTEER_URL,
  GITHUB_RELEASES_URL,
  OFFICIAL_DOWNLOAD_URL,
  isAllowedExternalUrl,
  resolveAllowedExternalUrl,
} from '../../src/core/external/index.js';
import type { ReleaseAssetDto, RuntimeDistributionDto } from '../../src/core/ipc/contracts.js';
import {
  UPDATE_CHECK_COOLDOWN_MS,
  compareSemver,
  isNewerVersion,
  isUpdateAvailable,
  parseCachedReleaseJson,
  resolvePreferredArtifactNames,
  selectRecommendedAsset,
  serializeCachedReleaseJson,
  shouldTriggerAutoCheck,
} from '../../src/core/update/index.js';
import {
  buildUpdateDialogViewModel,
  formatByteSize,
  formatDistributionSummary,
} from '../../src/lib/modules/update/logic/update-presenter.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('External URL Allowlist Policy (Stage 1)', () => {
  it('allows Trakteer, official download website, and GitHub releases only', () => {
    expect(ALLOWED_EXTERNAL_URLS).toContain(DONATE_TRAKTEER_URL);
    expect(ALLOWED_EXTERNAL_URLS).toContain(OFFICIAL_DOWNLOAD_URL);
    expect(ALLOWED_EXTERNAL_URLS).toContain(GITHUB_RELEASES_URL);

    expect(resolveAllowedExternalUrl(OFFICIAL_DOWNLOAD_URL)).toBe(OFFICIAL_DOWNLOAD_URL);
    expect(resolveAllowedExternalUrl(`  ${GITHUB_RELEASES_URL}  `)).toBe(GITHUB_RELEASES_URL);
    expect(isAllowedExternalUrl(OFFICIAL_DOWNLOAD_URL)).toBe(true);

    expect(resolveAllowedExternalUrl('http://typing-freex.unix.my.id/download/')).toBeNull();
    expect(resolveAllowedExternalUrl('https://typing-freex.unix.my.id/evil')).toBeNull();
    expect(resolveAllowedExternalUrl('https://github.com/other/repo/releases')).toBeNull();
    expect(resolveAllowedExternalUrl('javascript:alert(1)')).toBeNull();
  });
});

describe('Update Policy: Semver, OS/Distro/Format Matching, & Event-Driven Gate', () => {
  it('compares semantic versions accurately including prereleases', () => {
    expect(compareSemver('v0.1.3', '0.1.2')).toBe(1);
    expect(compareSemver('0.1.2', 'v0.1.2')).toBe(0);
    expect(compareSemver('0.1.2', '0.2.0')).toBe(-1);
    expect(compareSemver('0.2.0-rc.1', '0.2.0')).toBe(-1);
    expect(compareSemver('0.2.0', '0.2.0-rc.1')).toBe(1);

    expect(isNewerVersion('0.1.2', 'v0.1.3')).toBe(true);
    expect(isNewerVersion('0.1.2', 'v0.1.2')).toBe(false);
    expect(isUpdateAvailable('0.1.2', 'v0.1.3', '0.1.3')).toBe(false);
    expect(isUpdateAvailable('0.1.2', 'v0.1.4', '0.1.3')).toBe(true);
  });

  it('selects canonical release assets matching every OS and package format', () => {
    const assets: ReleaseAssetDto[] = [
      { name: 'TypingFreeX-0.1.3-gnu-linux-x86_64.AppImage', size_bytes: 25_000_000 },
      { name: 'TypingFreeX-0.1.3-gnu-linux-x86_64.deb', size_bytes: 12_500_000 },
      { name: 'TypingFreeX-0.1.3-gnu-linux-x86_64.flatpak', size_bytes: 22_000_000 },
      { name: 'TypingFreeX-0.1.3-windows-x86_64-setup.exe', size_bytes: 14_000_000 },
      { name: 'TypingFreeX-0.1.3-windows-x86_64.msi', size_bytes: 15_000_000 },
      { name: 'TypingFreeX-0.1.3-macos-arm64.dmg', size_bytes: 18_000_000 },
      { name: 'TypingFreeX-0.1.3-macos-x86_64.dmg', size_bytes: 19_000_000 },
    ];

    const flatpakDist: RuntimeDistributionDto = {
      os: 'linux',
      arch: 'x86_64',
      distro_id: 'debian',
      distro_name: 'GNOME 51',
      package_format: 'flatpak',
    };
    expect(selectRecommendedAsset(assets, flatpakDist, 'v0.1.3')?.name).toBe(
      'TypingFreeX-0.1.3-gnu-linux-x86_64.flatpak',
    );

    const debDist: RuntimeDistributionDto = {
      os: 'linux',
      arch: 'x86_64',
      distro_id: 'ubuntu debian',
      distro_name: 'Ubuntu 24.04 LTS',
      package_format: 'deb',
    };
    expect(selectRecommendedAsset(assets, debDist, 'v0.1.3')?.name).toBe(
      'TypingFreeX-0.1.3-gnu-linux-x86_64.deb',
    );

    const appImageDist: RuntimeDistributionDto = {
      os: 'linux',
      arch: 'x86_64',
      distro_id: 'arch',
      distro_name: 'Arch Linux',
      package_format: 'appimage',
    };
    expect(selectRecommendedAsset(assets, appImageDist, 'v0.1.3')?.name).toBe(
      'TypingFreeX-0.1.3-gnu-linux-x86_64.AppImage',
    );

    const winDist: RuntimeDistributionDto = {
      os: 'windows',
      arch: 'x86_64',
      distro_id: 'windows',
      distro_name: 'Windows',
      package_format: 'exe',
    };
    expect(selectRecommendedAsset(assets, winDist, 'v0.1.3')?.name).toBe(
      'TypingFreeX-0.1.3-windows-x86_64-setup.exe',
    );

    const macArmDist: RuntimeDistributionDto = {
      os: 'macos',
      arch: 'arm64',
      distro_id: 'macos',
      distro_name: 'macOS',
      package_format: 'dmg',
    };
    expect(selectRecommendedAsset(assets, macArmDist, 'v0.1.3')?.name).toBe(
      'TypingFreeX-0.1.3-macos-arm64.dmg',
    );
    expect(resolvePreferredArtifactNames(macArmDist, 'v0.1.3')).toEqual([
      'TypingFreeX-0.1.3-macos-arm64.dmg',
      'TypingFreeX-0.1.3-macos-universal.dmg',
    ]);
  });

  it('enforces event-driven auto-check gate (optional, online-only, typing-safe, cooldown)', () => {
    const now = 1_750_000_000_000;
    expect(
      shouldTriggerAutoCheck({
        autoCheckEnabled: true,
        isOnline: true,
        isTyping: false,
        isChecking: false,
        lastCheckedAtMs: 0,
        nowMs: now,
      }),
    ).toBe(true);

    expect(
      shouldTriggerAutoCheck({
        autoCheckEnabled: false,
        isOnline: true,
        isTyping: false,
        isChecking: false,
        lastCheckedAtMs: 0,
        nowMs: now,
      }),
    ).toBe(false);

    expect(
      shouldTriggerAutoCheck({
        autoCheckEnabled: true,
        isOnline: false,
        isTyping: false,
        isChecking: false,
        lastCheckedAtMs: 0,
        nowMs: now,
      }),
    ).toBe(false);

    expect(
      shouldTriggerAutoCheck({
        autoCheckEnabled: true,
        isOnline: true,
        isTyping: true,
        isChecking: false,
        lastCheckedAtMs: 0,
        nowMs: now,
      }),
    ).toBe(false);

    expect(
      shouldTriggerAutoCheck({
        autoCheckEnabled: true,
        isOnline: true,
        isTyping: false,
        isChecking: false,
        lastCheckedAtMs: now - (UPDATE_CHECK_COOLDOWN_MS - 1000),
        nowMs: now,
      }),
    ).toBe(false);

    expect(
      shouldTriggerAutoCheck({
        autoCheckEnabled: true,
        isOnline: true,
        isTyping: false,
        isChecking: false,
        lastCheckedAtMs: now - UPDATE_CHECK_COOLDOWN_MS,
        nowMs: now,
      }),
    ).toBe(true);
  });

  it('round-trips compact cached release JSON safely', () => {
    const encoded = serializeCachedReleaseJson({
      tagName: 'v0.1.3',
      publishedAt: '2026-10-01T10:00:00Z',
      assets: [{ name: 'TypingFreeX-0.1.3-gnu-linux-x86_64.deb', size_bytes: 12_000_000 }],
    });
    const decoded = parseCachedReleaseJson(encoded);
    expect(decoded?.tagName).toBe('v0.1.3');
    expect(decoded?.assets[0]?.name).toBe('TypingFreeX-0.1.3-gnu-linux-x86_64.deb');
    expect(parseCachedReleaseJson('{invalid')).toBeNull();
  });
});

describe('Update Presenter & Anti-AI-Slop Contracts (Stage 4)', () => {
  it('builds flat specification rows for available update', () => {
    const vm = buildUpdateDialogViewModel({
      status: 'available',
      currentVersion: '0.1.2',
      latestTag: 'v0.1.3',
      publishedAt: '2026-10-01T10:00:00Z',
      distribution: {
        os: 'linux',
        arch: 'x86_64',
        distro_id: 'debian',
        distro_name: 'Debian GNU/Linux 13',
        package_format: 'deb',
      },
      assets: [{ name: 'TypingFreeX-0.1.3-gnu-linux-x86_64.deb', size_bytes: 12_582_912 }],
      autoCheckEnabled: true,
      isSkipped: false,
      lastCheckedAtMs: 1_750_000_000_000,
      launchState: 'idle',
      errorMessage: null,
    });

    expect(vm.hasUpdate).toBe(true);
    expect(vm.canSkipVersion).toBe(true);
    expect(vm.heroTitleKey).toBe('update.availableTitle');
    expect(vm.specRows.find((r) => r.id === 'installed')?.value).toBe('v0.1.2');
    expect(vm.specRows.find((r) => r.id === 'latest')?.value).toBe('v0.1.3');
    expect(vm.specRows.find((r) => r.id === 'system')?.value).toBe(
      'Debian GNU/Linux 13 (x86_64, .deb)',
    );
    expect(vm.specRows.find((r) => r.id === 'package')?.value).toBe(
      'TypingFreeX-0.1.3-gnu-linux-x86_64.deb (12.0 MB)',
    );
    expect(formatByteSize(12_582_912)).toBe('12.0 MB');
    expect(formatDistributionSummary(null)).toBe('Desktop');
  });

  it('enforces zero polling, >= 0.8125rem UI text, zero AppBadge, zero blur/transition-all/hex', () => {
    const controllerSrc = readRepoFile(
      'src/lib/modules/update/controllers/update.controller.svelte.ts',
    );
    expect(controllerSrc).not.toContain('setInterval');
    expect(controllerSrc).toContain("addEventListener('online'");

    const rawDialogSrc = readRepoFile('src/lib/modules/update/components/UpdateCheckDialog.svelte');
    const dialogSrc = rawDialogSrc.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(dialogSrc).not.toContain('open-github-releases');
    expect(dialogSrc).toContain('open-official-download');
    expect(dialogSrc).not.toContain('AppBadge');
    expect(dialogSrc).not.toMatch(/\btext-(?:xs|2xs|3xs)\b/);
    expect(dialogSrc).not.toContain('transition-all');
    expect(dialogSrc).not.toContain('backdrop-blur');
    expect(dialogSrc).not.toMatch(/uppercase\s+tracking-wider/);
    expect(dialogSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(dialogSrc).not.toContain('—');
  });
});
