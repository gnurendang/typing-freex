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
const VERIFY_PACKAGE_SCRIPT = path.join(ROOT, 'scripts/ci/verify-package.sh');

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
  for (const util of ['dirname', 'bash', 'env', 'basename', 'mktemp', 'rm', 'wc', 'tr', 'grep', 'head', 'cat']) {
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

function writeFakeBundleVerifierBins(
  binDir: string,
  options?: {
    importExitCode?: number;
    importStderr?: string;
    refsOutput?: string;
    metadataOutput?: string;
    binListingOutput?: string;
  },
): void {
  const importExitCode = options?.importExitCode ?? 0;
  const importStderr = options?.importStderr ?? '';
  const refsOutput = options?.refsOutput ?? 'app/com.typing_freex.app/x86_64/master\n';
  const metadataOutput =
    options?.metadataOutput ??
    '[Application]\nname=com.typing_freex.app\nruntime=org.gnome.Platform/x86_64/51\ncommand=typing_freex\n';
  const binListingOutput = options?.binListingOutput ?? '-00755 0 0 2048000 /files/bin/typing_freex\n';

  fs.writeFileSync(
    path.join(binDir, 'flatpak'),
    `#!/usr/bin/env bash
if [[ "$1" == "info" ]]; then
  echo "ERROR: flatpak info must never be called on .flatpak bundles" >&2
  exit 99
fi
if [[ "$1" == "build-import-bundle" ]]; then
  if [[ -n ${JSON.stringify(importStderr)} ]]; then
    printf '%s\n' ${JSON.stringify(importStderr)} >&2
  fi
  exit ${importExitCode}
fi
exit 1
`,
    { mode: 0o755 },
  );

  const refsFile = path.join(binDir, 'refs.txt');
  const metaFile = path.join(binDir, 'metadata.ini');
  const lsFile = path.join(binDir, 'bin-ls.txt');
  fs.writeFileSync(refsFile, refsOutput);
  fs.writeFileSync(metaFile, metadataOutput);
  fs.writeFileSync(lsFile, binListingOutput);

  fs.writeFileSync(
    path.join(binDir, 'ostree'),
    `#!/usr/bin/env bash
shift # --repo=...
case "$1" in
  init)
    exit 0
    ;;
  refs)
    cat ${JSON.stringify(refsFile)}
    exit 0
    ;;
  cat)
    cat ${JSON.stringify(metaFile)}
    exit 0
    ;;
  ls)
    cat ${JSON.stringify(lsFile)}
    exit 0
    ;;
esac
exit 1
`,
    { mode: 0o755 },
  );
}

function createDummyBundleFile(dir: string): string {
  const bundlePath = path.join(dir, 'TypingFreeX-0.1.6-gnu-linux-x86_64.flatpak');
  fs.writeFileSync(bundlePath, Buffer.alloc(1048576 + 16, 0));
  return bundlePath;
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

  it('fails fast under --tools-only when ostree is missing', () => {
    const fixture = createFixture();
    const binDir = createFakeBinDir({
      flatpak: 0,
      'flatpak-builder': 0,
      'eu-strip': 0,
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
    expect(res.stderr).toContain('ostree');
  });

  it('fails fast under --tools-only when eu-strip is missing (Release #29 regression)', () => {
    const fixture = createFixture();
    const binDir = createFakeBinDir({
      flatpak: 0,
      'flatpak-builder': 0,
      ostree: 0,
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
      ostree: 0,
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
      ostree: 0,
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
      ostree: 0,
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

  it('passes --all with complete stubbed Flatpak + ostree + elfutils + appstreamcli toolchain', () => {
    const fixture = createFixture();
    const binDir = createFakeBinDir({
      appstreamcli: 0,
      flatpak: 0,
      'flatpak-builder': 0,
      ostree: 0,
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
  it('checks ostree/eu-strip/eu-elfcompress and installs ostree + elfutils under --flatpak', () => {
    const script = fs.readFileSync(INSTALL_DEPS_SCRIPT, 'utf8');
    expect(script).toContain('command -v ostree');
    expect(script).toContain('command -v eu-strip');
    expect(script).toContain('command -v eu-elfcompress');
    expect(script).toContain('PACKAGES+=(flatpak flatpak-builder ostree elfutils)');
  });
});

describe('verify-package.sh gnu-linux-flatpak contract', () => {
  it('never invokes flatpak info on uninstalled .flatpak bundles', () => {
    const script = fs.readFileSync(VERIFY_PACKAGE_SCRIPT, 'utf8');
    expect(script).not.toMatch(/\bflatpak\s+info\b/);
    expect(script).toContain('flatpak build-import-bundle --no-update-summary');
    expect(script).toContain('ostree --repo=');
  });

  it('passes with valid imported bundle ref, metadata, and binary listing', () => {
    const dir = makeTempDir();
    const binDir = path.join(dir, 'bin');
    fs.mkdirSync(binDir, { recursive: true });
    writeFakeBundleVerifierBins(binDir);
    const bundlePath = createDummyBundleFile(dir);

    const res = spawnSync('bash', [VERIFY_PACKAGE_SCRIPT, 'gnu-linux-flatpak', bundlePath], {
      encoding: 'utf8',
      env: { ...process.env, PATH: buildIsolatedPath(binDir) },
    });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('OK: Verified Flatpak bundle & manifest integrity');
  });

  it('fails cleanly when expected app ref is missing', () => {
    const dir = makeTempDir();
    const binDir = path.join(dir, 'bin');
    fs.mkdirSync(binDir, { recursive: true });
    writeFakeBundleVerifierBins(binDir, { refsOutput: 'app/com.other.app/x86_64/master\n' });
    const bundlePath = createDummyBundleFile(dir);

    const res = spawnSync('bash', [VERIFY_PACKAGE_SCRIPT, 'gnu-linux-flatpak', bundlePath], {
      encoding: 'utf8',
      env: { ...process.env, PATH: buildIsolatedPath(binDir) },
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('missing expected app ref');
  });

  it('fails cleanly when metadata misses command=typing_freex or GNOME 51 runtime', () => {
    const dir = makeTempDir();
    const binDir = path.join(dir, 'bin');
    fs.mkdirSync(binDir, { recursive: true });
    writeFakeBundleVerifierBins(binDir, {
      metadataOutput: '[Application]\nname=com.typing_freex.app\nruntime=org.gnome.Platform/x86_64/47\n',
    });
    const bundlePath = createDummyBundleFile(dir);

    const res = spawnSync('bash', [VERIFY_PACKAGE_SCRIPT, 'gnu-linux-flatpak', bundlePath], {
      encoding: 'utf8',
      env: { ...process.env, PATH: buildIsolatedPath(binDir) },
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('command=typing_freex');
  });

  it('fails cleanly when /files/bin misses typing_freex', () => {
    const dir = makeTempDir();
    const binDir = path.join(dir, 'bin');
    fs.mkdirSync(binDir, { recursive: true });
    writeFakeBundleVerifierBins(binDir, { binListingOutput: '-00755 0 0 1234 /files/bin/other_bin\n' });
    const bundlePath = createDummyBundleFile(dir);

    const res = spawnSync('bash', [VERIFY_PACKAGE_SCRIPT, 'gnu-linux-flatpak', bundlePath], {
      encoding: 'utf8',
      env: { ...process.env, PATH: buildIsolatedPath(binDir) },
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('/files/bin/typing_freex');
  });

  it('preserves stderr when flatpak build-import-bundle fails (run 51303033447 regression)', () => {
    const dir = makeTempDir();
    const binDir = path.join(dir, 'bin');
    fs.mkdirSync(binDir, { recursive: true });
    writeFakeBundleVerifierBins(binDir, {
      importExitCode: 1,
      importStderr: 'error: Corrupted static delta fixture',
    });
    const bundlePath = createDummyBundleFile(dir);

    const res = spawnSync('bash', [VERIFY_PACKAGE_SCRIPT, 'gnu-linux-flatpak', bundlePath], {
      encoding: 'utf8',
      env: { ...process.env, PATH: buildIsolatedPath(binDir) },
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('Corrupted static delta fixture');
  });
});
