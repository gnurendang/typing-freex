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

import crypto from 'node:crypto';

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const ED25519_SPKI_DER_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const TRUSTED_COMMENT_PREFIX = 'trusted comment: ';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Parses Tauri v2's double-Base64-wrapped Minisign public key (`plugins.updater.pubkey`).
 * @param {string} pubkeyBase64
 * @returns {{ keyId: Buffer, publicKey: crypto.KeyObject }}
 */
export function parseTauriMinisignPubkey(pubkeyBase64) {
  const outer = String(pubkeyBase64 ?? '').trim();
  if (!outer) {
    throw new Error('Empty Tauri updater public key');
  }
  const outerDecoded = Buffer.from(outer, 'base64').toString('utf8');
  const lines = outerDecoded.trim().split(/\r?\n/);
  if (lines.length < 2 || !lines[0].startsWith('untrusted comment:')) {
    throw new Error('Invalid Tauri Minisign public key envelope');
  }
  const keyBytes = Buffer.from(lines[1].trim(), 'base64');
  if (keyBytes.length !== 42) {
    throw new Error(`Invalid Minisign public key length: expected 42 bytes, got ${keyBytes.length}`);
  }
  const algoTag = keyBytes.subarray(0, 2).toString('ascii');
  if (algoTag !== 'Ed') {
    throw new Error(`Unsupported Minisign public key algorithm tag: ${algoTag}`);
  }
  const keyId = keyBytes.subarray(2, 10);
  const rawEd25519Pub = keyBytes.subarray(10, 42);
  const spkiDer = Buffer.concat([ED25519_SPKI_DER_PREFIX, rawEd25519Pub]);
  const publicKey = crypto.createPublicKey({ key: spkiDer, format: 'der', type: 'spki' });
  return { keyId, publicKey };
}

/**
 * @param {{ sigText: string, fileName: string, expectedVersion?: string, requireSignedVersion?: boolean }} params
 * @returns {{ base64Signature: string, untrustedComment: string, trustedComment: string, sigBody: string, globalSig: string }}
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
    sigBody: sigBody.trim(),
    globalSig: globalSig.trim(),
  };
}

/**
 * Cryptographically verifies a Tauri v2 Base64 Minisign signature against exact artifact bytes
 * and Tauri's `plugins.updater.pubkey` per the `jedisct1/minisign` specification:
 *  - Key ID match (`sigBlock[2..10] === pubkey[2..10]`)
 *  - Primary Ed25519 signature (`"ED"` = BLAKE2b-512 prehash, `"Ed"` = raw bytes)
 *  - Global Ed25519 signature over `sig(64) || trustedCommentBody` (without prefix or newline)
 *
 * @param {{ sigText: string, fileName: string, artifactBytes: Buffer, publicKeyBase64: string, expectedVersion?: string, requireSignedVersion?: boolean }} params
 */
export function verifyTauriArtifactSignature({
  sigText,
  fileName,
  artifactBytes,
  publicKeyBase64,
  expectedVersion,
  requireSignedVersion = true,
}) {
  const parsed = parseAndValidateTauriSignature({
    sigText,
    fileName,
    expectedVersion,
    requireSignedVersion,
  });
  const { keyId: pubKeyId, publicKey } = parseTauriMinisignPubkey(publicKeyBase64);

  const sigBlock = Buffer.from(parsed.sigBody, 'base64');
  if (sigBlock.length !== 74) {
    throw new Error(`Invalid Minisign signature block length in ${fileName}: expected 74 bytes, got ${sigBlock.length}`);
  }
  const algoTag = sigBlock.subarray(0, 2).toString('ascii');
  const sigKeyId = sigBlock.subarray(2, 10);
  const rawSig = sigBlock.subarray(10, 74);

  if (!sigKeyId.equals(pubKeyId)) {
    throw new Error(`Minisign key ID mismatch in ${fileName}`);
  }

  let messageToVerify;
  if (algoTag === 'ED') {
    if (!crypto.getHashes().includes('blake2b512')) {
      throw new Error('Node.js OpenSSL build lacks blake2b512 required for Minisign ED verification');
    }
    messageToVerify = crypto.createHash('blake2b512').update(artifactBytes).digest();
  } else if (algoTag === 'Ed') {
    messageToVerify = artifactBytes;
  } else {
    throw new Error(`Unsupported Minisign signature algorithm tag '${algoTag}' in ${fileName}`);
  }

  if (!crypto.verify(null, messageToVerify, publicKey, rawSig)) {
    throw new Error(`Ed25519 artifact signature verification failed for ${fileName}`);
  }

  const globalSigBytes = Buffer.from(parsed.globalSig, 'base64');
  if (globalSigBytes.length !== 64) {
    throw new Error(`Invalid Minisign global signature length in ${fileName}: expected 64 bytes, got ${globalSigBytes.length}`);
  }

  const trustedBody = parsed.trustedComment.startsWith(TRUSTED_COMMENT_PREFIX)
    ? parsed.trustedComment.slice(TRUSTED_COMMENT_PREFIX.length)
    : parsed.trustedComment;
  const globalMessage = Buffer.concat([rawSig, Buffer.from(trustedBody, 'utf8')]);
  if (!crypto.verify(null, globalMessage, publicKey, globalSigBytes)) {
    throw new Error(`Ed25519 trusted-comment global signature verification failed for ${fileName}`);
  }

  return parsed;
}
