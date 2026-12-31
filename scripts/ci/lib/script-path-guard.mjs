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
 * Pure zero-dependency static guard for `path.resolve(__dirname, ...)` and
 * `path.join(__dirname, ...)` string literals in CI/brand `.mjs` scripts.
 * Catches off-by-one `../` traversal bugs (like `../../../src-tauri/tauri.conf.json`)
 * in Stage 1 (`verify-workflows.mjs`) before expensive Stage 2 OS builds run.
 *
 * Shared by `scripts/ci/verify-workflows.mjs` and `tests/unit/ci-script-paths.test.ts`.
 */

import fs from 'node:fs';
import path from 'node:path';

const DIRNAME_PATH_CALL_RE =
  /path\.(?:resolve|join)\(\s*__dirname\s*,\s*((?:['"][^'"\\]+['"]\s*,\s*)*['"][^'"\\]+['"])\s*\)/g;
const QUOTED_SEGMENT_RE = /['"]([^'"\\]+)['"]/g;

function collectMjsFiles(dirPath) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMjsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.mjs')) {
      results.push(full);
    }
  }
  return results.sort();
}

function isCommentLine(line) {
  const trimmed = line.trim();
  return trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*');
}

/**
 * Scans `.mjs` source text for static `path.resolve/join(__dirname, ...)` literals
 * and verifies each resolved path stays inside `rootDir` and exists on disk.
 * @param {{ filePath: string, sourceText: string, rootDir: string }} params
 * @returns {Array<{ filePath: string, line: number, literal: string, resolvedPath: string, code: 'escapes_repo_root' | 'missing_target', message: string }>}
 */
export function findBrokenPathLiteralsInSource({ filePath, sourceText, rootDir }) {
  const violations = [];
  const absRoot = path.resolve(rootDir);
  const absFile = path.resolve(filePath);
  const baseDir = path.dirname(absFile);
  const lines = String(sourceText ?? '').split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (isCommentLine(line)) continue;

    DIRNAME_PATH_CALL_RE.lastIndex = 0;
    let match;
    while ((match = DIRNAME_PATH_CALL_RE.exec(line)) !== null) {
      const rawArgs = match[1];
      const segments = [];
      QUOTED_SEGMENT_RE.lastIndex = 0;
      let segMatch;
      while ((segMatch = QUOTED_SEGMENT_RE.exec(rawArgs)) !== null) {
        segments.push(segMatch[1]);
      }
      if (segments.length === 0) continue;

      const resolvedPath = path.resolve(baseDir, ...segments);
      const relToRoot = path.relative(absRoot, resolvedPath);
      const escapesRoot =
        relToRoot.startsWith('..') || path.isAbsolute(relToRoot);
      const literal = segments.join('/');
      const displayFile = path.relative(absRoot, absFile) || absFile;

      if (escapesRoot) {
        violations.push({
          filePath: displayFile,
          line: i + 1,
          literal,
          resolvedPath,
          code: 'escapes_repo_root',
          message: `${displayFile}:${i + 1} resolves '${literal}' outside repository root -> ${resolvedPath}`,
        });
      } else if (!fs.existsSync(resolvedPath)) {
        violations.push({
          filePath: displayFile,
          line: i + 1,
          literal,
          resolvedPath,
          code: 'missing_target',
          message: `${displayFile}:${i + 1} resolves '${literal}' to missing target -> ${resolvedPath}`,
        });
      }
    }
  }

  return violations;
}

/**
 * Scans one or more directories under `rootDir` for broken static `__dirname` path literals.
 * @param {string} rootDir
 * @param {string[]} [scanDirsRel]
 */
export function findBrokenScriptPathLiterals(
  rootDir,
  scanDirsRel = ['scripts/ci', 'scripts/brand'],
) {
  const absRoot = path.resolve(rootDir);
  const violations = [];

  for (const relDir of scanDirsRel) {
    const absDir = path.join(absRoot, relDir);
    for (const filePath of collectMjsFiles(absDir)) {
      const sourceText = fs.readFileSync(filePath, 'utf8');
      violations.push(
        ...findBrokenPathLiteralsInSource({ filePath, sourceText, rootDir: absRoot }),
      );
    }
  }

  return violations;
}
