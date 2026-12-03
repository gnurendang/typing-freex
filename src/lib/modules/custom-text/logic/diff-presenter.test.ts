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
  resolveDefaultBaseRevision,
  buildRevisionCompareOptions,
  canRestoreRevision,
  hasCollapsibleContextHunks,
  areAllContextHunksExpanded,
} from './diff-presenter';
import type { TextRevision } from '@/core/ipc';
import type { DiffHunk } from '../types/diff.types';

const sampleRevisions: TextRevision[] = [
  {
    revision_number: 1,
    created_at: '2026-01-01T00:00:00Z',
    word_count: 5,
    preview: 'Hello world',
  },
  {
    revision_number: 2,
    created_at: '2026-01-02T00:00:00Z',
    word_count: 7,
    preview: 'Hello brave new world',
  },
];

describe('diff-presenter', () => {
  it('resolves Rev #0 as default base for Rev #1 and target-1 otherwise', () => {
    expect(resolveDefaultBaseRevision(1)).toBe(0);
    expect(resolveDefaultBaseRevision(2)).toBe(1);
    expect(resolveDefaultBaseRevision(5)).toBe(4);
  });

  it('builds descending revision options and marks current revision', () => {
    const opts = buildRevisionCompareOptions(sampleRevisions, 2, {
      includeInitialZero: true,
      initialEmptyLabel: '#0 (Empty)',
      currentTagLabel: 'Current',
    });
    expect(opts.map((o) => o.revisionNumber)).toEqual([2, 1, 0]);
    expect(opts[0]?.isCurrent).toBe(true);
    expect(opts[0]?.label).toContain('Current');
    expect(opts[2]?.label).toBe('#0 (Empty)');
  });

  it('allows restore only for saved revisions >= 1 that are not currently active', () => {
    expect(canRestoreRevision(0, 2)).toBe(false);
    expect(canRestoreRevision(2, 2)).toBe(false);
    expect(canRestoreRevision(1, 2)).toBe(true);
    expect(canRestoreRevision(undefined, 2)).toBe(false);
  });

  it('detects context hunk expand/collapse state accurately', () => {
    const hunks: DiffHunk[] = [
      {
        id: 'hunk-1',
        type: 'change',
        lines: [],
        oldStart: 1,
        oldCount: 1,
        newStart: 1,
        newCount: 1,
        headerLabel: '@@ -1,1 +1,1 @@',
      },
      {
        id: 'hunk-2',
        type: 'context',
        lines: [],
        oldStart: 5,
        oldCount: 5,
        newStart: 5,
        newCount: 5,
        headerLabel: '@@ -5,5 +5,5 @@',
        collapsedCount: 5,
      },
    ];
    expect(hasCollapsibleContextHunks(hunks)).toBe(true);
    expect(areAllContextHunksExpanded(hunks, {})).toBe(false);
    expect(areAllContextHunksExpanded(hunks, { 'hunk-2': true })).toBe(true);
  });
});
