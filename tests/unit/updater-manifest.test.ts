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

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildUpdaterManifest } from '../../scripts/ci/generate-updater-manifest.mjs';

const tempDirs: string[] = [];

function createFixtureDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'tfx-updater-manifest-'));
  tempDirs.push(dir);
  return dir;
}

function makeFakeSig(version: string): string {
  return [
    'untrusted comment: signature from tauri secret key',
    'RWSFakeSignatureBytesForTestingOnly==',
    `trusted comment: timestamp:1766462400\tversion:${version}`,
    'FakeGlobalSignatureBytesForTestingOnly==',
  ].join('\n');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('Tauri v2 Updater Manifest Generator (latest.json)', () => {
  it('emits lightweight Windows NSIS/MSI and Linux AppImage/DEB keys while excluding offline-setup.exe', () => {
    const dir = createFixtureDir();
    const version = '0.1.6';
    const files = [
      `TypingFreeX-${version}-windows-x86_64-setup.exe`,
      `TypingFreeX-${version}-windows-x86_64-offline-setup.exe`,
      `TypingFreeX-${version}-windows-x86_64.msi`,
      `TypingFreeX-${version}-gnu-linux-x86_64.AppImage`,
      `TypingFreeX-${version}-gnu-linux-x86_64.deb`,
    ];

    for (const file of files) {
      writeFileSync(join(dir, file), 'binary-stub');
      writeFileSync(join(dir, `${file}.sig`), makeFakeSig(version));
    }

    const manifest = buildUpdaterManifest({
      version,
      assetsDir: dir,
      notesText: 'Bug fixes',
      pubDate: '2026-12-23T00:00:00Z',
    });

    expect(manifest).not.toBeNull();
    expect(manifest?.version).toBe(version);
    expect(Object.keys(manifest?.platforms ?? {})).toEqual([
      'linux-x86_64',
      'linux-x86_64-appimage',
      'linux-x86_64-deb',
      'windows-x86_64',
      'windows-x86_64-msi',
      'windows-x86_64-nsis',
    ]);
    expect(manifest?.platforms['windows-x86_64-nsis']?.url).toContain('-setup.exe');
    expect(manifest?.platforms['windows-x86_64-nsis']?.url).not.toContain('offline-setup.exe');
    expect(manifest?.platforms['windows-x86_64']?.url).not.toContain('offline-setup.exe');
    expect(JSON.stringify(manifest)).not.toContain('offline-setup.exe');
  });

  it('returns null cleanly when no .sig files are present (unsigned build)', () => {
    const dir = createFixtureDir();
    writeFileSync(join(dir, 'TypingFreeX-0.1.6-gnu-linux-x86_64.AppImage'), 'binary-stub');
    expect(buildUpdaterManifest({ version: '0.1.6', assetsDir: dir })).toBeNull();
  });

  it('handles partial OS builds cleanly and rejects mismatched signed versions', () => {
    const dir = createFixtureDir();
    const appImage = 'TypingFreeX-0.1.6-gnu-linux-x86_64.AppImage';
    writeFileSync(join(dir, appImage), 'binary-stub');
    writeFileSync(join(dir, `${appImage}.sig`), makeFakeSig('0.1.6'));

    const partial = buildUpdaterManifest({ version: '0.1.6', assetsDir: dir });
    expect(Object.keys(partial?.platforms ?? {})).toEqual([
      'linux-x86_64',
      'linux-x86_64-appimage',
    ]);

    const badDir = createFixtureDir();
    writeFileSync(join(badDir, appImage), 'binary-stub');
    writeFileSync(join(badDir, `${appImage}.sig`), makeFakeSig('0.1.5'));
    expect(() => buildUpdaterManifest({ version: '0.1.6', assetsDir: badDir })).toThrow(
      /Signed version mismatch/,
    );
  });
});
