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

import { cleanup, fireEvent, render } from '@testing-library/svelte';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RevisionDiffResult, TextRevision } from '@/core/ipc';
import {
  buildDiffStatsSummary,
  buildRevisionCompareOptions,
  toDiffCompareSelectOptions,
} from '#lib/modules/custom-text/logic/diff-presenter.js';
import DiffInspector from '#lib/modules/custom-text/components/DiffInspector.svelte';
import DiffToolbar from '#lib/modules/custom-text/components/diff/DiffToolbar.svelte';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

const SAMPLE_REVISIONS: TextRevision[] = [
  {
    revision_number: 2,
    created_at: '2026-12-05T12:00:00Z',
    word_count: 3,
    preview: 'HALO SEMUANYA BARU',
    additions: 1,
    deletions: 1,
  },
  {
    revision_number: 1,
    created_at: '2026-12-05T11:00:00Z',
    word_count: 2,
    preview: 'HALO SEMUANYA',
    additions: 1,
    deletions: 0,
  },
];

const SAMPLE_DIFF: RevisionDiffResult = {
  base_revision: 0,
  target_revision: 1,
  additions: 1,
  deletions: 0,
  equal: 0,
  lines: [
    {
      tag: 'insert',
      old_line_num: null,
      new_line_num: 1,
      text: 'HALO SEMUANYA',
    },
  ],
  raw_diff: '@@ -0,0 +1,1 @@\n+HALO SEMUANYA',
};

describe('Revision Diff Inspector UNIX Pipeline & Anti-Slop Contract', () => {
  const i18n = useI18n();

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
  });

  it('maps revision select options without duplicate badgeText and formats flat diff stats', () => {
    i18n.setLocale('en');
    const compareOpts = buildRevisionCompareOptions(SAMPLE_REVISIONS, 2, {
      includeInitialZero: true,
      initialEmptyLabel: '#0 (Empty)',
      currentTagLabel: 'Current',
    });

    const selectOpts = toDiffCompareSelectOptions(compareOpts);
    expect(selectOpts).toEqual([
      { value: '2', label: '#2 · Current' },
      { value: '1', label: '#1' },
      { value: '0', label: '#0 (Empty)' },
    ]);
    for (const opt of selectOpts) {
      expect('badgeText' in opt).toBe(false);
    }

    const stats = buildDiffStatsSummary(SAMPLE_DIFF, i18n.t);
    expect(stats).toEqual({
      additionsText: '+1 added',
      deletionsText: '−0 deleted',
      unchangedText: '0 unchanged',
    });
  });

  it('renders DiffToolbar flat without nested card, badges, or < 44px action buttons', () => {
    i18n.setLocale('en');
    const baseOptions = buildRevisionCompareOptions(SAMPLE_REVISIONS, 2, {
      includeInitialZero: true,
      initialEmptyLabel: '#0 (Empty)',
      currentTagLabel: 'Current',
    });
    const targetOptions = buildRevisionCompareOptions(SAMPLE_REVISIONS, 2, {
      includeInitialZero: false,
      initialEmptyLabel: '#0 (Empty)',
      currentTagLabel: 'Current',
    });

    const { container, getByRole, getByText } = render(DiffToolbar, {
      diff: SAMPLE_DIFF,
      baseRevision: 0,
      targetRevision: 1,
      baseOptions,
      targetOptions,
      viewMode: 'unified',
      wrapLines: true,
      hasCollapsibleContext: false,
      allContextExpanded: false,
      copiedPatch: false,
      onselectComparison: vi.fn(),
      onswapRevisions: vi.fn(),
      onviewModeChange: vi.fn(),
      ontoggleWrap: vi.fn(),
      ontoggleExpandAll: vi.fn(),
      oncopyPatch: vi.fn(),
    });

    expect(getByText('+1 added')).toBeTruthy();
    expect(getByText('−0 deleted')).toBeTruthy();
    expect(getByText('0 unchanged')).toBeTruthy();
    expect(getByText('Removed')).toBeTruthy();
    expect(getByText('Added')).toBeTruthy();
    expect(getByText('Removed word')).toBeTruthy();
    expect(getByText('Added word')).toBeTruthy();

    // Anti-slop invariants
    expect(container.querySelectorAll('.badge')).toHaveLength(0);
    const html = container.innerHTML;
    expect(html).not.toContain('p-3.5 rounded-2xl bg-tt-surface-2 border');
    expect(html).not.toContain('transition-all');
    expect(html).not.toContain('min-h-[38px]');
    expect(html).not.toContain('disabled:opacity-40');
    expect(getByRole('button', { name: 'Unified' }).className).toContain('min-h-[44px]');
    expect(getByRole('button', { name: 'Split' }).className).toContain('min-h-[44px]');
    expect(getByRole('button', { name: 'Wrap Lines' }).className).toContain('min-h-[44px]');
    expect(getByRole('button', { name: 'Copy Diff' }).className).toContain('min-h-[44px]');
    expect(getByRole('button', { name: 'Swap base and target revisions' }).className).toContain('min-h-[44px]');
  });

  it('renders DiffInspector dialog flat without title icon box, empty-state card cage, or pill footer buttons', () => {
    i18n.setLocale('en');
    const { getByRole, getByText } = render(DiffInspector, {
      opened: true,
      diff: SAMPLE_DIFF,
      revisions: SAMPLE_REVISIONS,
      activeRevision: 2,
      baseRevision: 0,
      targetRevision: 1,
      isLoading: false,
      onselectComparison: vi.fn(),
      onswapRevisions: vi.fn(),
      onclose: vi.fn(),
      onrestore: vi.fn(),
    });

    const dialog = getByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(dialog.className).toContain('w-[96vw]');
    expect(getByText('Revision Diff Inspector')).toBeTruthy();
    expect(getByText('Comparing #1 with #0 (Empty)')).toBeTruthy();
    expect(getByText('@@ -0,0 +1,1 @@')).toBeTruthy();
    expect(getByText('HALO SEMUANYA')).toBeTruthy();

    const html = dialog.innerHTML;
    expect(dialog.querySelectorAll('.badge')).toHaveLength(0);
    expect(html).not.toContain('w-8 h-8 rounded-lg bg-tt-surface-2 border');
    expect(html).not.toContain('p-3.5 rounded-2xl bg-tt-surface-2 border');
    expect(html).not.toContain('transition-all');

    const closeBtn = getByRole('button', { name: 'Close Diff' });
    expect(closeBtn.className).toContain('min-h-[44px]');
    expect(closeBtn.className).not.toContain('rounded-full');

    // Switch to Split view and verify dual-pane headers render cleanly
    fireEvent.click(getByRole('button', { name: 'Split' }));
    expect(getByText('Before · #0 (Empty)')).toBeTruthy();
    expect(getByText('After · #1')).toBeTruthy();
  });

  it('renders semantic <del>/<ins> inline edits and reversed comparison hint', () => {
    i18n.setLocale('en');
    const modDiff: RevisionDiffResult = {
      base_revision: 2,
      target_revision: 1,
      additions: 1,
      deletions: 1,
      equal: 0,
      lines: [
        { tag: 'delete', old_line_num: 1, new_line_num: null, text: 'hello old world' },
        { tag: 'insert', old_line_num: null, new_line_num: 1, text: 'hello new world' },
      ],
      raw_diff: '@@ -1,1 +1,1 @@\n-hello old world\n+hello new world',
    };

    const { getByRole } = render(DiffInspector, {
      opened: true,
      diff: modDiff,
      revisions: SAMPLE_REVISIONS,
      activeRevision: 2,
      baseRevision: 2,
      targetRevision: 1,
      isLoading: false,
      onselectComparison: vi.fn(),
      onswapRevisions: vi.fn(),
      onclose: vi.fn(),
      onrestore: vi.fn(),
    });

    const dialog = getByRole('dialog');
    const delTexts = Array.from(dialog.querySelectorAll('del')).map((el) => el.textContent);
    const insTexts = Array.from(dialog.querySelectorAll('ins')).map((el) => el.textContent);
    expect(delTexts).toContain('old');
    expect(insTexts).toContain('new');
    expect(dialog.textContent).toContain('Viewing changes backwards');
  });

  it('guards diff source files against text-xs regressions', () => {
    for (const relPath of [
      'src/lib/modules/custom-text/components/DiffInspector.svelte',
      'src/lib/modules/custom-text/components/diff/DiffToolbar.svelte',
      'src/lib/modules/custom-text/components/diff/DiffUnifiedView.svelte',
      'src/lib/modules/custom-text/components/diff/DiffSplitView.svelte',
      'src/lib/modules/custom-text/components/diff/DiffInlineSegments.svelte',
      'src/lib/modules/custom-text/components/diff/DiffHunkToggle.svelte',
    ]) {
      const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      expect(src, `${relPath} must not contain text-xs`).not.toContain('text-xs');
    }
  });
});
