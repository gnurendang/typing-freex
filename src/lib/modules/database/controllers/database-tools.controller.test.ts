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
import { useDatabaseToolsController } from './database-tools.controller.svelte';
import { resetMockStore } from '@/core/ipc/client';

describe('useDatabaseToolsController (Svelte 5 Runes)', () => {
  beforeEach(() => {
    resetMockStore();
  });

  it('runs backup export successfully', async () => {
    const ctrl = useDatabaseToolsController();
    await ctrl.handleExport();

    expect(ctrl.exportResult).toBeDefined();
    expect(ctrl.exportResult?.success).toBe(true);
    expect(ctrl.exportResult?.sidecar_created).toBe(true);
  });

  it('stages import file and commits successfully', async () => {
    const ctrl = useDatabaseToolsController();
    await ctrl.handleFileSelected('test_backup.db');

    expect(ctrl.stagedSummary).toBeDefined();
    expect(ctrl.stagedSummary?.staging_token).toBeDefined();
    expect(ctrl.importDisplayName).toBe('Imported User');

    await ctrl.commitImport();
    expect(ctrl.importSuccess).toContain('successfully imported');
    expect(ctrl.stagedSummary).toBeNull();
  });

  it('executes database integrity check', async () => {
    const ctrl = useDatabaseToolsController();
    await ctrl.runIntegrityCheck();

    expect(ctrl.integrityReport).toBeDefined();
    expect(ctrl.integrityReport?.ok).toBe(true);
  });
});
