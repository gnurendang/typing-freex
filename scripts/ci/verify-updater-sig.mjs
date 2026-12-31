#!/usr/bin/env node
/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, version 3 of the License.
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
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  parseAndValidateTauriSignature,
  verifyTauriArtifactSignature,
} from './lib/minisign-sig.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_TAURI_CONF = path.resolve(__dirname, '../../src-tauri/tauri.conf.json');

export function loadDefaultPubkey(tauriConfPath) {
  if (!fs.existsSync(tauriConfPath)) {
    throw new Error(`Tauri config file not found: ${tauriConfPath}`);
  }
  const conf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8'));
  const pubkey = conf?.plugins?.updater?.pubkey;
  if (typeof pubkey !== 'string' || !pubkey.trim()) {
    throw new Error(`Missing plugins.updater.pubkey in ${tauriConfPath}`);
  }
  return pubkey.trim();
}

function parseArgs(argv) {
  const positional = [];
  let requireSignedVersion = true;
  let requireCrypto = false;
  let pubkeyOverride = null;

  for (const arg of argv) {
    if (arg.startsWith('--require-signed-version=')) {
      requireSignedVersion = arg.slice('--require-signed-version='.length) !== 'false';
    } else if (arg === '--require-crypto') {
      requireCrypto = true;
    } else if (arg.startsWith('--pubkey=')) {
      pubkeyOverride = arg.slice('--pubkey='.length);
    } else if (arg === '-h' || arg === '--help') {
      console.log(
        'Usage: verify-updater-sig.mjs <version> <sig_file> [<sig_file>...] [--require-signed-version=true|false] [--require-crypto] [--pubkey=<b64>]',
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
    requireCrypto,
    pubkeyOverride,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  let cachedPubkey = args.pubkeyOverride;

  for (const sigFile of args.sigFiles) {
    if (!fs.existsSync(sigFile)) {
      throw new Error(`Signature file not found: ${sigFile}`);
    }
    const raw = fs.readFileSync(sigFile, 'utf8');
    const artifactPath = sigFile.endsWith('.sig') ? sigFile.slice(0, -4) : null;
    const hasArtifact = Boolean(artifactPath && fs.existsSync(artifactPath));

    if (args.requireCrypto && !hasArtifact) {
      throw new Error(`Signed artifact not found next to ${path.basename(sigFile)} (expected ${artifactPath})`);
    }

    if (hasArtifact && artifactPath) {
      const pubkey = cachedPubkey ?? loadDefaultPubkey(DEFAULT_TAURI_CONF);
      cachedPubkey = pubkey;
      const artifactBytes = fs.readFileSync(artifactPath);
      verifyTauriArtifactSignature({
        sigText: raw,
        fileName: path.basename(sigFile),
        artifactBytes,
        publicKeyBase64: pubkey,
        expectedVersion: args.version,
        requireSignedVersion: args.requireSignedVersion,
      });
      console.log(`OK: Cryptographically verified Ed25519 Minisign signature -> ${path.basename(sigFile)}`);
    } else {
      parseAndValidateTauriSignature({
        sigText: raw,
        fileName: path.basename(sigFile),
        expectedVersion: args.version,
        requireSignedVersion: args.requireSignedVersion,
      });
      console.log(`OK: Verified Tauri v2 Minisign signature -> ${path.basename(sigFile)}`);
    }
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
