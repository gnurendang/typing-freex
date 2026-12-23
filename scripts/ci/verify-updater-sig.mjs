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
 * Fail-fast CLI validator for Tauri v2 updater `.sig` files (Stage 2 UNIX pipe).
 * Delegates all parsing and version-binding checks to `scripts/ci/lib/minisign-sig.mjs`.
 *
 * Usage:
 *   node scripts/ci/verify-updater-sig.mjs <version> <sig_file> [<sig_file>...] [--require-signed-version=true|false]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseAndValidateTauriSignature } from './lib/minisign-sig.mjs';

function parseArgs(argv) {
  const positional = [];
  let requireSignedVersion = true;

  for (const arg of argv) {
    if (arg.startsWith('--require-signed-version=')) {
      requireSignedVersion = arg.slice('--require-signed-version='.length) !== 'false';
    } else if (arg === '-h' || arg === '--help') {
      console.log(
        'Usage: verify-updater-sig.mjs <version> <sig_file> [<sig_file>...] [--require-signed-version=true|false]',
      );
      process.exit(0);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length < 2) {
    throw new Error(
      'Expected version and at least one .sig file: <version> <sig_file> [<sig_file>...]',
    );
  }

  return {
    version: positional[0],
    sigFiles: positional.slice(1),
    requireSignedVersion,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  for (const sigFile of args.sigFiles) {
    if (!fs.existsSync(sigFile)) {
      throw new Error(`Signature file not found: ${sigFile}`);
    }
    const raw = fs.readFileSync(sigFile, 'utf8');
    parseAndValidateTauriSignature({
      sigText: raw,
      fileName: path.basename(sigFile),
      expectedVersion: args.version,
      requireSignedVersion: args.requireSignedVersion,
    });
    console.log(`OK: Verified Tauri v2 Minisign signature -> ${path.basename(sigFile)}`);
  }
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
