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

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildUpdaterManifest } from '../../scripts/ci/generate-updater-manifest.mjs';
import { parseAndValidateTauriSignature } from '../../scripts/ci/lib/minisign-sig.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const VERIFY_SIG_CLI = join(ROOT, 'scripts/ci/verify-updater-sig.mjs');

const tempDirs: string[] = [];

function createFixtureDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'tfx-updater-manifest-'));
  tempDirs.push(dir);
  return dir;
}

function makeFakeRawMinisign(version: string): string {
  return [
    'untrusted comment: signature from tauri secret key',
    'RWSFakeSignatureBytesForTestingOnly==',
    `trusted comment: timestamp:1798032630\tfile:TypingFreeX.bin\tversion:${version}`,
    'FakeGlobalSignatureBytesForTestingOnly==',
    '',
  ].join('\n');
}

/** Matches exact single-line Base64 output emitted by `@tauri-apps/cli` (`tauri build` / `tauri signer sign`). */
function makeFakeBase64Sig(version: string): string {
  return Buffer.from(makeFakeRawMinisign(version), 'utf8').toString('base64');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('Tauri v2 Base64 Minisign validator (lib/minisign-sig.mjs)', () => {
  it('accepts canonical single-line Base64 Minisign payloads and preserves Base64 verbatim', () => {
    const b64 = makeFakeBase64Sig('0.1.6');
    const parsed = parseAndValidateTauriSignature({
      sigText: `${b64}\n`,
      fileName: 'TypingFreeX-0.1.6-windows-x86_64-setup.exe.sig',
      expectedVersion: '0.1.6',
      requireSignedVersion: true,
    });
    expect(parsed.base64Signature).toBe(b64);
    expect(parsed.untrustedComment).toContain('untrusted comment:');
    expect(parsed.trustedComment).toContain('version:0.1.6');
  });

  it('rejects undecoded raw multi-line Minisign plaintext headers', () => {
    expect(() =>
      parseAndValidateTauriSignature({
        sigText: makeFakeRawMinisign('0.1.6'),
        fileName: 'raw.sig',
        expectedVersion: '0.1.6',
      }),
    ).toThrow(/expected single-line Base64/);
  });

  it('rejects corrupt/non-canonical Base64, truncated payloads, and missing global signature', () => {
    expect(() =>
      parseAndValidateTauriSignature({
        sigText: 'not-valid-base64!!!',
        fileName: 'bad.sig',
        expectedVersion: '0.1.6',
      }),
    ).toThrow(/Invalid Base64/);

    const twoLinesOnly = Buffer.from(
      'untrusted comment: signature from tauri secret key\nRWSFake==\n',
      'utf8',
    ).toString('base64');
    expect(() =>
      parseAndValidateTauriSignature({
        sigText: twoLinesOnly,
        fileName: 'short.sig',
        expectedVersion: '0.1.6',
      }),
    ).toThrow(/expected 4 lines/);

    const missingGlobalSig = Buffer.from(
      'untrusted comment: signature from tauri secret key\nRWSFake==\ntrusted comment: version:0.1.6\n   \n',
      'utf8',
    ).toString('base64');
    expect(() =>
      parseAndValidateTauriSignature({
        sigText: missingGlobalSig,
        fileName: 'missing-global.sig',
        expectedVersion: '0.1.6',
      }),
    ).toThrow(/expected 4 lines|Missing Ed25519 signature body/);
  });

  it('rejects signed version mismatch inside trusted comment', () => {
    expect(() =>
      parseAndValidateTauriSignature({
        sigText: makeFakeBase64Sig('0.1.5'),
        fileName: 'stale.sig',
        expectedVersion: '0.1.6',
      }),
    ).toThrow(/Signed version mismatch/);
  });
});

describe('Tauri v2 Updater Manifest Generator (latest.json)', () => {
  it('emits lightweight Windows NSIS/MSI and Linux AppImage/DEB keys with verbatim Base64 signatures and excludes offline-setup.exe', () => {
    const dir = createFixtureDir();
    const version = '0.1.6';
    const expectedSig = makeFakeBase64Sig(version);
    const files = [
      `TypingFreeX-${version}-windows-x86_64-setup.exe`,
      `TypingFreeX-${version}-windows-x86_64-offline-setup.exe`,
      `TypingFreeX-${version}-windows-x86_64.msi`,
      `TypingFreeX-${version}-gnu-linux-x86_64.AppImage`,
      `TypingFreeX-${version}-gnu-linux-x86_64.deb`,
    ];

    for (const file of files) {
      writeFileSync(join(dir, file), 'binary-stub');
      writeFileSync(join(dir, `${file}.sig`), expectedSig);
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
    expect(manifest?.platforms['windows-x86_64-nsis']?.signature).toBe(expectedSig);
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
    writeFileSync(join(dir, `${appImage}.sig`), makeFakeBase64Sig('0.1.6'));

    const partial = buildUpdaterManifest({ version: '0.1.6', assetsDir: dir });
    expect(Object.keys(partial?.platforms ?? {})).toEqual([
      'linux-x86_64',
      'linux-x86_64-appimage',
    ]);

    const badDir = createFixtureDir();
    writeFileSync(join(badDir, appImage), 'binary-stub');
    writeFileSync(join(badDir, `${appImage}.sig`), makeFakeBase64Sig('0.1.5'));
    expect(() => buildUpdaterManifest({ version: '0.1.6', assetsDir: badDir })).toThrow(
      /Signed version mismatch/,
    );
  });
});

describe('Stage 2 CLI verifier (verify-updater-sig.mjs)', () => {
  it('exits 0 on valid Base64 .sig and exits 1 on raw plaintext or version mismatch', () => {
    const dir = createFixtureDir();
    const goodSig = join(dir, 'good.sig');
    const badSig = join(dir, 'bad.sig');
    writeFileSync(goodSig, makeFakeBase64Sig('0.1.6'));
    writeFileSync(badSig, makeFakeRawMinisign('0.1.6'));

    const okRes = spawnSync(process.execPath, [VERIFY_SIG_CLI, '0.1.6', goodSig], {
      encoding: 'utf8',
    });
    expect(okRes.status).toBe(0);
    expect(okRes.stdout).toContain('OK: Verified Tauri v2 Minisign signature');

    const failRes = spawnSync(process.execPath, [VERIFY_SIG_CLI, '0.1.6', badSig], {
      encoding: 'utf8',
    });
    expect(failRes.status).toBe(1);
    expect(failRes.stderr).toContain('ERROR:');
  });
});
