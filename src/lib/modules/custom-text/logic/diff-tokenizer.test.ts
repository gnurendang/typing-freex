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
import {
  splitIntoTokens,
  tokenizeWordDiff,
  pairModifiedLines,
  groupIntoHunks,
  buildSplitDiffRows,
} from './diff-tokenizer';
import type { DiffLineDto } from '@/core/ipc';

describe('diff-tokenizer (UNIX Pipeline Stage 2)', () => {
  it('splits prose and punctuation cleanly into tokens', () => {
    expect(splitIntoTokens('hello, world!')).toEqual(['hello', ',', ' ', 'world', '!']);
    expect(splitIntoTokens('')).toEqual([]);
  });

  it('computes inline word-level segments for modified lines', () => {
    const { oldSegments, newSegments } = tokenizeWordDiff(
      'The quick brown fox',
      'The fast brown wolf'
    );
    expect(oldSegments.some((s) => s.type === 'delete' && s.text.includes('quick'))).toBe(true);
    expect(newSegments.some((s) => s.type === 'insert' && s.text.includes('fast'))).toBe(true);
    expect(newSegments.some((s) => s.type === 'equal' && s.text.includes('brown'))).toBe(true);
  });

  it('falls back safely when token count exceeds LCS cell cap', () => {
    const bigOld = Array.from({ length: 600 }, (_, i) => `w${i}`).join(' ');
    const bigNew = Array.from({ length: 600 }, (_, i) => `x${i}`).join(' ');
    const { oldSegments, newSegments } = tokenizeWordDiff(bigOld, bigNew);
    expect(oldSegments).toEqual([{ type: 'delete', text: bigOld }]);
    expect(newSegments).toEqual([{ type: 'insert', text: bigNew }]);
  });

  it('pairs consecutive delete+insert runs 1:1 into modified lines', () => {
    const raw: DiffLineDto[] = [
      { tag: 'delete', old_line_num: 1, new_line_num: null, text: 'Alpha one' },
      { tag: 'delete', old_line_num: 2, new_line_num: null, text: 'Beta two' },
      { tag: 'insert', old_line_num: null, new_line_num: 1, text: 'Alpha prime' },
      { tag: 'insert', old_line_num: null, new_line_num: 2, text: 'Beta prime' },
      { tag: 'insert', old_line_num: null, new_line_num: 3, text: 'Gamma three' },
    ];
    const display = pairModifiedLines(raw);
    expect(display).toHaveLength(3);
    expect(display[0]?.tag).toBe('modified');
    expect(display[0]?.oldLineNum).toBe(1);
    expect(display[0]?.newLineNum).toBe(1);
    expect(display[1]?.tag).toBe('modified');
    expect(display[1]?.oldLineNum).toBe(2);
    expect(display[1]?.newLineNum).toBe(2);
    expect(display[2]?.tag).toBe('insert');
    expect(display[2]?.newLineNum).toBe(3);
  });

  it('groups long unchanged regions into collapsible context hunks with Git @@ headers', () => {
    const lines: DiffLineDto[] = Array.from({ length: 15 }, (_, idx) => ({
      tag: idx === 1 ? 'insert' : 'equal',
      old_line_num: idx === 1 ? null : idx + 1,
      new_line_num: idx + 1,
      text: `Line ${idx + 1}`,
    }));
    const display = pairModifiedLines(lines);
    const hunks = groupIntoHunks(display, 3);

    expect(hunks.length).toBe(2);
    expect(hunks[0]?.type).toBe('change');
    expect(hunks[0]?.headerLabel).toMatch(/^@@ -\d+,\d+ \+\d+,\d+ @@$/);
    expect(hunks[1]?.type).toBe('context');
    expect(hunks[1]?.collapsedCount).toBeGreaterThan(0);
  });

  it('builds balanced side-by-side split rows with empty ghost cells', () => {
    const display = pairModifiedLines([
      { tag: 'equal', old_line_num: 1, new_line_num: 1, text: 'Header' },
      { tag: 'delete', old_line_num: 2, new_line_num: null, text: 'Old line' },
      { tag: 'insert', old_line_num: null, new_line_num: 2, text: 'New line' },
      { tag: 'insert', old_line_num: null, new_line_num: 3, text: 'Extra line' },
    ]);
    const rows = buildSplitDiffRows(display);
    expect(rows).toHaveLength(3);
    expect(rows[0]?.left.kind).toBe('equal');
    expect(rows[0]?.right.kind).toBe('equal');
    expect(rows[1]?.left.kind).toBe('modified');
    expect(rows[1]?.right.kind).toBe('modified');
    expect(rows[2]?.left.kind).toBe('empty');
    expect(rows[2]?.right.kind).toBe('insert');
  });
});
