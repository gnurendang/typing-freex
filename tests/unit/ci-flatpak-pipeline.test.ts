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
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');
const PREFLIGHT_SCRIPT = path.join(ROOT, 'scripts/ci/verify-flatpak-preflight.sh');
const INSTALL_DEPS_SCRIPT = path.join(ROOT, 'scripts/ci/install-gnu-linux-deps.sh');

const REQUIRED_ICONS = [
  '32x32.png',
  '48x48.png',
  '64x64.png',
  '128x128.png',
  '128x128@2x.png',
  'icon.png',
  'icon.svg',
];

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-ci-flatpak-'));
  tempDirs.push(dir);
  return dir;
}

function createFixture(overrides?: {
  manifest?: string;
  metainfo?: string;
  desktop?: string;
  version?: string;
}): { flatpakDir: string; iconsDir: string; pkgPath: string } {
  const dir = makeTempDir();
  const flatpakDir = path.join(dir, 'flatpak');
  const iconsDir = path.join(dir, 'icons');
  const pkgPath = path.join(dir, 'package.json');

  fs.mkdirSync(flatpakDir, { recursive: true });
  fs.mkdirSync(iconsDir, { recursive: true });

  const version = overrides?.version ?? '0.1.6';
  fs.writeFileSync(pkgPath, JSON.stringify({ version }));

  const manifest =
    overrides?.manifest ??
    [
      'app-id: com.typing_freex.app',
      'runtime: org.gnome.Platform',
      "runtime-version: '51'",
      'sdk: org.gnome.Sdk',
      'command: typing_freex',
      'finish-args:',
      '  - --share=ipc',
      '  - --share=network',
    ].join('\n');
  fs.writeFileSync(path.join(flatpakDir, 'com.typing_freex.app.yml'), manifest);

  const metainfo =
    overrides?.metainfo ??
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<component type="desktop-application">',
      '  <id>com.typing_freex.app</id>',
      '  <launchable type="desktop-id">com.typing_freex.app.desktop</launchable>',
      '  <provides><binary>typing_freex</binary></provides>',
      '  <url type="homepage">https://typing-freex.unix.my.id/</url>',
      `  <releases><release version="${version}" date="2026-09-30"/></releases>`,
      '</component>',
    ].join('\n');
  fs.writeFileSync(path.join(flatpakDir, 'com.typing_freex.app.metainfo.xml'), metainfo);

  const desktop =
    overrides?.desktop ??
    ['[Desktop Entry]', 'Name=Typing FreeX', 'Icon=com.typing_freex.app', 'StartupWMClass=typing_freex'].join('\n');
  fs.writeFileSync(path.join(flatpakDir, 'com.typing_freex.app.desktop'), desktop);

  for (const icon of REQUIRED_ICONS) {
    fs.writeFileSync(path.join(iconsDir, icon), 'stub');
  }

  return { flatpakDir, iconsDir, pkgPath };
}

function createFakeBinDir(tools: Record<string, number>): string {
  const binDir = path.join(makeTempDir(), 'bin');
  fs.mkdirSync(binDir, { recursive: true });
  for (const [name, exitCode] of Object.entries(tools)) {
    const file = path.join(binDir, name);
    fs.writeFileSync(file, `#!/bin/sh\nexit ${exitCode}\n`, { mode: 0o755 });
  }
  return binDir;
}

function buildIsolatedPath(binDir: string): string {
  const nodeDir = path.dirname(process.execPath);
  for (const util of ['dirname', 'bash', 'env']) {
    const dest = path.join(binDir, util);
    if (!fs.existsSync(dest)) {
      const candidate = [`/usr/bin/${util}`, `/bin/${util}`].find((p) => fs.existsSync(p));
      if (candidate) {
        fs.symlinkSync(candidate, dest);
      }
    }
  }
  return [...new Set([binDir, nodeDir])].join(':');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('verify-flatpak-preflight.sh', () => {
  it('passes --metadata-only on the real repository files', () => {
    const binDir = createFakeBinDir({ appstreamcli: 0 });
    const res = spawnSync('bash', [PREFLIGHT_SCRIPT, '--metadata-only'], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${binDir}:${process.env.PATH ?? ''}` },
    });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('OK: Verified Flatpak manifest, AppStream metainfo');
  });

  it('rejects metainfo.xml missing <url type="homepage"> (Release #29 regression)', () => {
    const fixture = createFixture({
      metainfo: [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<component type="desktop-application">',
        '  <id>com.typing_freex.app</id>',
        '  <launchable type="desktop-id">com.typing_freex.app.desktop</launchable>',
        '  <provides><binary>typing_freex</binary></provides>',
        '  <releases><release version="0.1.6" date="2026-09-30"/></releases>',
        '</component>',
      ].join('\n'),
    });
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--metadata-only',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      { encoding: 'utf8' },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('url-homepage-missing');
  });

  it('rejects <urls> wrapper tag in metainfo.xml', () => {
    const fixture = createFixture({
      metainfo: [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<component type="desktop-application">',
        '  <id>com.typing_freex.app</id>',
        '  <launchable type="desktop-id">com.typing_freex.app.desktop</launchable>',
        '  <provides><binary>typing_freex</binary></provides>',
        '  <urls><url type="homepage">https://typing-freex.unix.my.id/</url></urls>',
        '  <releases><release version="0.1.6" date="2026-09-30"/></releases>',
        '</component>',
      ].join('\n'),
    });
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--metadata-only',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      { encoding: 'utf8' },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('no <urls> wrapper');
  });

  it('rejects metainfo.xml release version mismatch against package.json', () => {
    const fixture = createFixture({ version: '0.2.0' });
    fs.writeFileSync(fixture.pkgPath, JSON.stringify({ version: '0.2.1' }));
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--metadata-only',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      { encoding: 'utf8' },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('does not match package.json');
  });

  it('rejects WEBKIT_DISABLE_DMABUF_RENDERER=0 and missing --share=network in manifest', () => {
    const fixture = createFixture({
      manifest: [
        'app-id: com.typing_freex.app',
        'finish-args:',
        '  - --share=ipc',
        '  - --env=WEBKIT_DISABLE_DMABUF_RENDERER=0',
      ].join('\n'),
    });
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--metadata-only',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      { encoding: 'utf8' },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('--share=network');
    expect(res.stderr).toContain('WEBKIT_DISABLE_DMABUF_RENDERER=0');
  });

  it('fails fast under --tools-only when eu-strip is missing (Release #29 regression)', () => {
    const fixture = createFixture();
    const binDir = createFakeBinDir({
      flatpak: 0,
      'flatpak-builder': 0,
      'eu-elfcompress': 0,
    });
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--tools-only',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      {
        encoding: 'utf8',
        env: { ...process.env, PATH: buildIsolatedPath(binDir) },
      },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('eu-strip');
    expect(res.stderr).toContain('elfutils');
  });

  it('fails fast under --tools-only when eu-elfcompress is missing', () => {
    const fixture = createFixture();
    const binDir = createFakeBinDir({
      flatpak: 0,
      'flatpak-builder': 0,
      'eu-strip': 0,
    });
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--tools-only',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      { encoding: 'utf8', env: { ...process.env, PATH: buildIsolatedPath(binDir) } },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('eu-elfcompress');
    expect(res.stderr).toContain('elfutils');
  });

  it('allows --tools-only without elfutils when manifest sets no-debuginfo: true', () => {
    const fixture = createFixture({
      manifest: [
        'app-id: com.typing_freex.app',
        'no-debuginfo: true',
        'finish-args:',
        '  - --share=network',
      ].join('\n'),
    });
    const binDir = createFakeBinDir({
      flatpak: 0,
      'flatpak-builder': 0,
    });
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--tools-only',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      { encoding: 'utf8', env: { ...process.env, PATH: buildIsolatedPath(binDir) } },
    );
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('OK: Verified Flatpak host toolchain');
  });

  it('propagates appstreamcli failure without swallowing (no || true)', () => {
    const fixture = createFixture();
    const binDir = createFakeBinDir({
      appstreamcli: 1,
      flatpak: 0,
      'flatpak-builder': 0,
      'eu-strip': 0,
      'eu-elfcompress': 0,
    });
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--all',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      { encoding: 'utf8', env: { ...process.env, PATH: `${binDir}:${process.env.PATH ?? ''}` } },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('appstreamcli validation failed');
  });

  it('passes --all with complete stubbed Flatpak + elfutils + appstreamcli toolchain', () => {
    const fixture = createFixture();
    const binDir = createFakeBinDir({
      appstreamcli: 0,
      flatpak: 0,
      'flatpak-builder': 0,
      'eu-strip': 0,
      'eu-elfcompress': 0,
    });
    const res = spawnSync(
      'bash',
      [
        PREFLIGHT_SCRIPT,
        '--all',
        '--flatpak-dir',
        fixture.flatpakDir,
        '--icons-dir',
        fixture.iconsDir,
        '--package-json',
        fixture.pkgPath,
      ],
      { encoding: 'utf8', env: { ...process.env, PATH: `${binDir}:${process.env.PATH ?? ''}` } },
    );
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('OK: Verified Flatpak manifest, AppStream metainfo');
    expect(res.stdout).toContain('OK: Verified Flatpak host toolchain');
  });
});

describe('install-gnu-linux-deps.sh Flatpak contract', () => {
  it('checks eu-strip/eu-elfcompress and installs elfutils under --flatpak', () => {
    const script = fs.readFileSync(INSTALL_DEPS_SCRIPT, 'utf8');
    expect(script).toContain('command -v eu-strip');
    expect(script).toContain('command -v eu-elfcompress');
    expect(script).toContain('PACKAGES+=(flatpak flatpak-builder elfutils)');
  });
});
