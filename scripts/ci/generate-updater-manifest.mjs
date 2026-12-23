#!/usr/bin/env node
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

/**
 * Deterministic Tauri v2 `latest.json` Updater Manifest Generator.
 * Zero external dependencies (UNIX single-responsibility module).
 *
 * Guarantees:
 * - Windows `windows-x86_64-nsis` and `windows-x86_64` ALWAYS point to the lightweight
 *   `*-setup.exe` (`embedBootstrapper`, ~11 MB) and NEVER `*-offline-setup.exe` (~295 MB).
 * - Only includes platform entries whose artifact AND valid Minisign `.sig` exist.
 * - Verifies `trusted comment:` version binding when `--require-signed-version` is enabled.
 * - Skips cleanly (exit 0, no broken `latest.json`) when no signed updater assets exist.
 *
 * Usage:
 *   node scripts/ci/generate-updater-manifest.mjs <version> <assets_dir> <notes_file> <output_json> [--base-url=<url>] [--require-signed-version=true|false]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_BASE_URL = 'https://github.com/gnurendang/typing-freex/releases/download';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateSignatureText(sigText, fileName, version, requireSignedVersion) {
  const trimmed = sigText.trim();
  const lines = trimmed.split(/\r?\n/);
  if (lines.length < 2 || !lines[0].startsWith('untrusted comment:')) {
    throw new Error(`Invalid Minisign signature header in ${fileName}`);
  }
  if (requireSignedVersion) {
    const trustedLine = lines.find((line) => line.startsWith('trusted comment:'));
    if (!trustedLine) {
      throw new Error(`Missing 'trusted comment:' line in ${fileName} (required for requireSignedVersion)`);
    }
    const verPattern = new RegExp(`(?:^|[^0-9A-Za-z.-])v?${escapeRegex(version)}(?:$|[^0-9A-Za-z.-])`);
    if (!verPattern.test(trustedLine)) {
      throw new Error(
        `Signed version mismatch in ${fileName}: expected version '${version}' inside trusted comment`,
      );
    }
  }
  return trimmed;
}

export function buildUpdaterManifest({
  version,
  assetsDir,
  notesText = '',
  baseUrl = DEFAULT_BASE_URL,
  pubDate = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  requireSignedVersion = true,
}) {
  const cleanVersion = version.replace(/^v/i, '').trim();
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(cleanVersion)) {
    throw new Error(`Invalid release version '${version}'`);
  }

  const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
  const releasePrefix = `${normalizedBaseUrl}/v${cleanVersion}`;

  const specs = [
    {
      filename: `TypingFreeX-${cleanVersion}-windows-x86_64-setup.exe`,
      keys: ['windows-x86_64-nsis', 'windows-x86_64'],
    },
    {
      filename: `TypingFreeX-${cleanVersion}-windows-x86_64.msi`,
      keys: ['windows-x86_64-msi'],
    },
    {
      filename: `TypingFreeX-${cleanVersion}-gnu-linux-x86_64.AppImage`,
      keys: ['linux-x86_64-appimage', 'linux-x86_64'],
    },
    {
      filename: `TypingFreeX-${cleanVersion}-gnu-linux-x86_64.deb`,
      keys: ['linux-x86_64-deb'],
    },
  ];

  const platforms = {};
  let signedCount = 0;

  for (const spec of specs) {
    if (spec.filename.includes('-offline-setup.exe')) {
      continue;
    }
    const assetPath = path.join(assetsDir, spec.filename);
    const sigPath = `${assetPath}.sig`;
    if (!fs.existsSync(assetPath) || !fs.existsSync(sigPath)) {
      continue;
    }
    const rawSig = fs.readFileSync(sigPath, 'utf8');
    const signature = validateSignatureText(rawSig, `${spec.filename}.sig`, cleanVersion, requireSignedVersion);
    const url = `${releasePrefix}/${spec.filename}`;

    for (const key of spec.keys) {
      platforms[key] = {
        signature,
        url,
      };
    }
    signedCount += 1;
  }

  if (signedCount === 0) {
    return null;
  }

  const sortedPlatforms = {};
  for (const key of Object.keys(platforms).sort()) {
    sortedPlatforms[key] = platforms[key];
  }

  return {
    version: cleanVersion,
    notes: notesText.trim(),
    pub_date: pubDate,
    platforms: sortedPlatforms,
  };
}

function parseCliArgs(argv) {
  const positional = [];
  let baseUrl = DEFAULT_BASE_URL;
  let requireSignedVersion = true;

  for (const arg of argv) {
    if (arg.startsWith('--base-url=')) {
      baseUrl = arg.slice('--base-url='.length);
    } else if (arg.startsWith('--require-signed-version=')) {
      requireSignedVersion = arg.slice('--require-signed-version='.length) !== 'false';
    } else if (arg === '-h' || arg === '--help') {
      console.log(
        'Usage: generate-updater-manifest.mjs <version> <assets_dir> <notes_file> <output_json> [--base-url=<url>] [--require-signed-version=true|false]',
      );
      process.exit(0);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length !== 4) {
    throw new Error('Expected 4 positional arguments: <version> <assets_dir> <notes_file> <output_json>');
  }

  return {
    version: positional[0],
    assetsDir: positional[1],
    notesFile: positional[2],
    outputJson: positional[3],
    baseUrl,
    requireSignedVersion,
  };
}

function main() {
  const args = parseCliArgs(process.argv.slice(2));
  const notesText = fs.existsSync(args.notesFile) ? fs.readFileSync(args.notesFile, 'utf8') : '';
  const manifest = buildUpdaterManifest({
    version: args.version,
    assetsDir: args.assetsDir,
    notesText,
    baseUrl: args.baseUrl,
    requireSignedVersion: args.requireSignedVersion,
  });

  if (!manifest) {
    console.log(
      'Notice: No signed updater artifacts (.sig) found in release assets; skipping latest.json generation.',
    );
    return;
  }

  fs.mkdirSync(path.dirname(args.outputJson), { recursive: true });
  fs.writeFileSync(args.outputJson, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(
    `Generated ${args.outputJson} for v${manifest.version} with targets: ${Object.keys(manifest.platforms).join(', ')}`,
  );
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  try {
    main();
  } catch (err) {
    console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
