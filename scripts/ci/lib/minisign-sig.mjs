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
 * Pure zero-dependency validator for Tauri v2 Base64-encoded Minisign `.sig` payloads.
 * Single Source of Truth shared between Stage 2 early-fail validation (`verify-updater-sig.mjs`)
 * and Stage 3 manifest generation (`generate-updater-manifest.mjs`).
 *
 * Contract:
 * - `@tauri-apps/cli` (`tauri build` and `tauri signer sign`) emits a single-line canonical
 *   Base64 string wrapping the 4-line Minisign signature document.
 * - `tauri-plugin-updater` 2.14.1 expects that EXACT Base64 string in `latest.json`.
 * - We decode internally to inspect headers, signature lines, and `trusted comment:` version
 *   binding, while returning the untouched canonical Base64 string for `latest.json`.
 */

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * @param {{ sigText: string, fileName: string, expectedVersion?: string, requireSignedVersion?: boolean }} params
 * @returns {{ base64Signature: string, untrustedComment: string, trustedComment: string }}
 */
export function parseAndValidateTauriSignature({
  sigText,
  fileName,
  expectedVersion,
  requireSignedVersion = true,
}) {
  const compact = String(sigText ?? '').trim();
  if (!compact) {
    throw new Error(`Empty signature file: ${fileName}`);
  }

  if (/\s/.test(compact) || compact.startsWith('untrusted comment:')) {
    throw new Error(
      `Invalid Tauri v2 signature format in ${fileName}: expected single-line Base64-encoded Minisign payload (from 'tauri build' / 'tauri signer sign').`,
    );
  }

  if (compact.length % 4 !== 0 || !BASE64_PATTERN.test(compact)) {
    throw new Error(`Invalid Base64 Minisign encoding in ${fileName}`);
  }

  const decodedBuffer = Buffer.from(compact, 'base64');
  if (decodedBuffer.toString('base64') !== compact) {
    throw new Error(`Non-canonical Base64 Minisign payload in ${fileName}`);
  }

  const decoded = decodedBuffer.toString('utf8');
  const lines = decoded.trimEnd().split(/\r?\n/);
  if (lines.length < 4) {
    throw new Error(
      `Incomplete Minisign signature in ${fileName}: expected 4 lines after Base64 decode, got ${lines.length}`,
    );
  }

  const [untrustedComment, sigBody, trustedComment, globalSig] = lines;
  if (!untrustedComment.startsWith('untrusted comment:')) {
    throw new Error(`Invalid decoded Minisign signature header in ${fileName}`);
  }

  if (!sigBody || !sigBody.trim() || !globalSig || !globalSig.trim()) {
    throw new Error(`Missing Ed25519 signature body or global signature in ${fileName}`);
  }

  if (!trustedComment.startsWith('trusted comment:')) {
    throw new Error(
      `Missing 'trusted comment:' line in ${fileName} (required for Tauri v2 Minisign integrity)`,
    );
  }

  if (requireSignedVersion) {
    const cleanVersion = String(expectedVersion ?? '').replace(/^v/i, '').trim();
    if (!cleanVersion) {
      throw new Error(
        `Expected version is required to verify signed version binding in ${fileName}`,
      );
    }
    const verPattern = new RegExp(
      `(?:^|[^0-9A-Za-z.-])v?${escapeRegex(cleanVersion)}(?:$|[^0-9A-Za-z.-])`,
    );
    if (!verPattern.test(trustedComment)) {
      throw new Error(
        `Signed version mismatch in ${fileName}: expected version '${cleanVersion}' inside trusted comment`,
      );
    }
  }

  return {
    base64Signature: compact,
    untrustedComment,
    trustedComment,
  };
}
