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

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { sanitizeText } from '../src/core/text-tools/sanitize';

interface ConformanceVector {
  name: string;
  input: string;
  expected_sanitized: string;
  expected_issues: string[];
}

describe('Sanitization Conformance Vectors (Task M4.4.2)', () => {
  const vectorFile = path.resolve(
    __dirname,
    './vectors/text-tools/sanitization.json'
  );
  const vectors = JSON.parse(
    fs.readFileSync(vectorFile, 'utf-8')
  ) as ConformanceVector[];

  it('contains test vectors', () => {
    expect(vectors.length).toBeGreaterThanOrEqual(5);
  });

  vectors.forEach((v) => {
    it(`correctly normalizes vector '${v.name}'`, () => {
      const sanitized = sanitizeText(v.input);
      expect(sanitized).toBe(v.expected_sanitized);
    });
  });
});
