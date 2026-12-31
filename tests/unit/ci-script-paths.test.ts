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

import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findBrokenPathLiteralsInSource,
  findBrokenScriptPathLiterals,
} from '../../scripts/ci/lib/script-path-guard.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');

describe('scripts/ci/lib/script-path-guard.mjs', () => {
  it('detects off-by-one ../ traversal escaping repository root', () => {
    const violations = findBrokenPathLiteralsInSource({
      filePath: path.join(ROOT, 'scripts/ci/verify-updater-sig.mjs'),
      sourceText:
        "const DEFAULT_TAURI_CONF = path.resolve(__dirname, '../../../src-tauri/tauri.conf.json');\n",
      rootDir: ROOT,
    });
    expect(violations).toHaveLength(1);
    expect(violations[0]?.code).toBe('escapes_repo_root');
    expect(violations[0]?.literal).toBe('../../../src-tauri/tauri.conf.json');
  });

  it('detects missing targets inside repo root and ignores comment lines', () => {
    const violations = findBrokenPathLiteralsInSource({
      filePath: path.join(ROOT, 'scripts/ci/sample.mjs'),
      sourceText: [
        "// path.resolve(__dirname, '../../../ignored.json')",
        'const missing = path.join(__dirname, "does-not-exist-anywhere.json");',
        "const valid = path.resolve(__dirname, '../../src-tauri/tauri.conf.json');",
      ].join('\n'),
      rootDir: ROOT,
    });
    expect(violations).toHaveLength(1);
    expect(violations[0]?.code).toBe('missing_target');
    expect(violations[0]?.line).toBe(2);
  });

  it('passes with zero broken __dirname path literals across scripts/ci and scripts/brand', () => {
    expect(findBrokenScriptPathLiterals(ROOT, ['scripts/ci', 'scripts/brand'])).toEqual([]);
  });
});
