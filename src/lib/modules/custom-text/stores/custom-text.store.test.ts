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

import { describe, it, expect, beforeEach } from 'vitest';
import { useCustomTextStore } from './custom-text.store.svelte';
import { resetMockStore } from '@/core/ipc/client';

describe('custom-text.store (Svelte 5 Runes)', () => {
  beforeEach(() => {
    resetMockStore();
    const store = useCustomTextStore();
    store.resetCustomTextState();
  });

  it('initializes with default state and fetches texts', async () => {
    const store = useCustomTextStore();
    await store.fetchTexts();
    expect(store.texts.length).toBeGreaterThan(0);
    expect(store.texts[0]?.title).toBe('The Quick Brown Fox');
  });

  it('creates, loads, and updates a custom text', async () => {
    const store = useCustomTextStore();
    const created = await store.createText(
      'Vitest Story',
      'This is a sample story created during vitest testing.'
    );

    expect(created.title).toBe('Vitest Story');
    expect(created.revision).toBe(1);

    const loaded = await store.loadText(created.id);
    expect(loaded).toBeDefined();
    expect(loaded?.title).toBe('Vitest Story');

    const updated = await store.updateText(
      created.id,
      'Vitest Story (Edited)',
      'This is an edited story with more words.',
      created.revision
    );
    expect(updated.title).toBe('Vitest Story (Edited)');
    expect(updated.revision).toBe(2);
  });

  it('duplicates and deletes a custom text', async () => {
    const store = useCustomTextStore();
    const created = await store.createText(
      'To Duplicate',
      'Content to duplicate.'
    );

    await store.duplicateText(created.id);
    expect(store.texts.some((t) => t.title.includes('(copy)'))).toBe(true);

    await store.deleteText(created.id);
    expect(store.texts.some((t) => t.id === created.id)).toBe(false);
  });

  it('loads revisions and revision diff with Git changeset telemetry', async () => {
    const store = useCustomTextStore();
    const created = await store.createText('Revision Test', 'Initial content.');
    const revs = await store.loadRevisions(created.id);
    expect(revs.length).toBe(1);
    expect(revs[0]?.revision_number).toBe(1);

    // Rev #1 compares against #0 (initial empty baseline)
    const initDiff = await store.loadRevisionDiff(created.id, 1);
    expect(initDiff).toBeDefined();
    expect(initDiff?.base_revision).toBe(0);
    expect(initDiff?.additions).toBe(1);
    expect(initDiff?.lines.length).toBeGreaterThan(0);

    // Updating body produces Rev #2 and accurate diff vs Rev #1
    await store.updateText(created.id, 'Revision Test', 'Updated content.', 1);
    const revDiff = await store.loadRevisionDiff(created.id, 2, 1);
    expect(revDiff?.base_revision).toBe(1);
    expect(revDiff?.target_revision).toBe(2);
    expect(revDiff?.additions).toBe(1);
    expect(revDiff?.deletions).toBe(1);
    expect(revDiff?.raw_diff).toContain('@@');

    store.clearEditorContext();
    expect(store.activeText).toBeNull();
    expect(store.revisions).toEqual([]);
  });
});
