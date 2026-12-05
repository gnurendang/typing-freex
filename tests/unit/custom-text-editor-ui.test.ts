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
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildEditorHeaderMeta,
  buildEditorTelemetryRows,
  resolveEditorQualitySummary,
} from '#lib/modules/custom-text/logic/editor-presenter.js';
import EditorSidebar from '#lib/modules/custom-text/components/EditorSidebar.svelte';
import EditorTextarea from '#lib/modules/custom-text/components/EditorTextarea.svelte';
import EditorToolbar from '#lib/modules/custom-text/components/EditorToolbar.svelte';
import RevisionTimeline from '#lib/modules/custom-text/components/RevisionTimeline.svelte';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

describe('Custom Text Editor UNIX Pipeline & Anti-Slop Contract', () => {
  const i18n = useI18n();

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
  });

  it('builds pure header meta, telemetry rows, and quality summary in EN and ID', () => {
    i18n.setLocale('en');
    const newMeta = buildEditorHeaderMeta({ isEditing: false, baseRevision: 1, isDirty: false }, i18n.t);
    expect(newMeta.titleText).toBe('New Text');
    expect(newMeta.revisionStatusText).toBe('Revision #1');
    expect(newMeta.isUnsaved).toBe(false);

    const editDirtyMeta = buildEditorHeaderMeta({ isEditing: true, baseRevision: 3, isDirty: true }, i18n.t);
    expect(editDirtyMeta.titleText).toBe('Edit');
    expect(editDirtyMeta.revisionStatusText).toBe('Revision #3 · Unsaved');
    expect(editDirtyMeta.isUnsaved).toBe(true);

    const rows = buildEditorTelemetryRows(
      { wordCount: 42, charCount: 256, lineCount: 4, estimatedDurationSecs: 50, longestWord: 'architecture' },
      i18n.t,
    );
    expect(rows.map((r) => r.label)).toEqual([
      'Words',
      'Characters',
      'Lines',
      'Longest word',
      'Estimated time',
    ]);
    expect(rows.find((r) => r.id === 'duration')?.value).toBe('~50s');

    const clean = resolveEditorQualitySummary(0, i18n.t);
    expect(clean).toEqual({ isClean: true, statusLabel: 'Clean' });

    i18n.setLocale('id');
    const idClean = resolveEditorQualitySummary(2, i18n.t);
    expect(idClean).toEqual({ isClean: false, statusLabel: '2 masalah ditemukan' });
  });

  it('renders EditorToolbar without badges, floating card cage, or micro buttons', () => {
    i18n.setLocale('en');
    const { container, getByRole, getByText } = render(EditorToolbar, {
      isEditing: true,
      baseRevision: 2,
      isDirty: false,
      isSaving: false,
      canSave: false,
      canPractice: true,
      showRevisions: false,
      revisionCount: 2,
      saveError: null,
      saveSuccessNotice: null,
      onsave: vi.fn(),
      onsaveAndPractice: vi.fn(),
      ontoggleRevisions: vi.fn(),
      onback: vi.fn(),
      ondismissError: vi.fn(),
    });

    expect(getByText('Edit')).toBeTruthy();
    expect(getByText('Revision #2 · Saved')).toBeTruthy();
    expect(container.querySelectorAll('.badge')).toHaveLength(0);

    const header = container.querySelector('header');
    expect(header).toBeTruthy();
    expect(header?.className).not.toContain('rounded-2xl');
    expect(getByRole('button', { name: 'Save (Ctrl+S)' }).className).toContain('min-h-[44px]');
    expect(getByRole('button', { name: 'Save & Practice (Ctrl+Enter)' }).className).toContain('min-h-[44px]');
    expect(getByRole('button', { name: 'Revisions (2)' }).className).toContain('lg:hidden');
  });

  it('renders EditorTextarea with sentence-case label, untyped placeholder token, and no char-limit pill', () => {
    i18n.setLocale('en');
    const { container, getByText } = render(EditorTextarea, {
      body: 'hello world',
      lineCount: 1,
      charCount: 11,
      maxChars: 50000,
    });

    expect(getByText('Body content')).toBeTruthy();
    expect(getByText('11 / 50,000 chars')).toBeTruthy();

    const html = container.innerHTML;
    expect(html).not.toContain('uppercase tracking-wider');
    expect(html).not.toContain('px-2.5 py-0.5 rounded-md border');
    expect(html).toContain('placeholder:text-tt-untyped');
  });

  it('renders unified EditorSidebar without Sparkle icon, badges, ALL-CAPS headers, or nested issue cards', () => {
    i18n.setLocale('en');
    const onfixIssues = vi.fn();

    const { container, getByRole, getByText } = render(EditorSidebar, {
      isEditing: true,
      sidebarTab: 'overview',
      wordCount: 2,
      charCount: 13,
      lineCount: 1,
      estimatedDuration: 3,
      longestWord: 'SEMUANYA',
      groupedIssues: [
        {
          code: 'MultipleSpaces',
          titleKey: 'customText.issueTitleMultipleSpaces',
          severity: 'Warning',
          count: 2,
          canAutoFix: true,
          samples: ['a  b'],
        },
      ],
      totalIssuesCount: 2,
      hasAutoFixable: true,
      canUndoFix: false,
      revisions: [],
      activeRevision: 1,
      onselectTab: vi.fn(),
      onfixIssues,
      onundoFix: vi.fn(),
      onopenDiff: vi.fn(),
      onrestore: vi.fn(),
    });

    // Consolidated into 1 card instead of 2 stacked cards
    expect(container.querySelectorAll('.card')).toHaveLength(1);
    expect(container.querySelectorAll('.badge')).toHaveLength(0);
    expect(container.querySelector('dl')).toBeTruthy();

    expect(getByText('Text telemetry')).toBeTruthy();
    expect(getByText('Typing quality')).toBeTruthy();
    expect(getByText('2 issues found')).toBeTruthy();
    expect(getByText('Words')).toBeTruthy();
    expect(getByText('Longest word')).toBeTruthy();
    expect(getByText('Estimated time')).toBeTruthy();

    const html = container.innerHTML;
    expect(html).not.toContain('uppercase tracking-wider');
    expect(html).not.toContain('bg-tt-surface-2 border border-tt-separator/60');
    expect(html).not.toContain('transition-all');

    const fixBtn = getByRole('button', { name: 'Fix All Safe Issues' });
    expect(fixBtn.className).toContain('min-h-[44px]');
    fireEvent.click(fixBtn);
    expect(onfixIssues).toHaveBeenCalledTimes(1);
  });

  it('renders RevisionTimeline without badges or glowing dots and hides Restore on active revision', () => {
    i18n.setLocale('en');
    const { container, getAllByRole, getByText } = render(RevisionTimeline, {
      revisions: [
        {
          id: 'r2',
          custom_text_id: 'doc-1',
          revision_number: 2,
          created_at: new Date().toISOString(),
          word_count: 10,
          preview: 'Second revision text',
          additions: 2,
          deletions: 1,
        },
        {
          id: 'r1',
          custom_text_id: 'doc-1',
          revision_number: 1,
          created_at: new Date().toISOString(),
          word_count: 8,
          preview: 'First revision text',
          additions: 8,
          deletions: 0,
        },
      ],
      activeRevision: 2,
      onopenDiff: vi.fn(),
      onrestore: vi.fn(),
    });

    expect(getByText('Revision history')).toBeTruthy();
    expect(getByText('Current')).toBeTruthy();
    expect(container.querySelectorAll('.badge')).toHaveLength(0);
    expect(container.innerHTML).not.toContain('ring-2 ring-tt-primary/25');
    expect(container.innerHTML).not.toContain('uppercase tracking-wider');

    // Only 1 Restore button (for #1, hidden on active #2)
    expect(getAllByRole('button', { name: 'Restore' })).toHaveLength(1);
  });
});
