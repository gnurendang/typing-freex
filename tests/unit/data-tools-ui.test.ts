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

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  INTEGRITY_PASS_CHECK_KEYS,
  buildExportCardViewModel,
  buildIntegrityCardViewModel,
  resolveActiveDataToolsError,
} from '../../src/lib/modules/database/logic/data-tools-presenter.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('Data Tools Pure Presenter (Stage 2 UNIX Pipeline)', () => {
  it('maps export idle, busy, saved, and copied states cleanly', () => {
    const idle = buildExportCardViewModel({
      isExporting: false,
      exportResult: null,
      copiedHash: false,
    });
    expect(idle.state).toBe('idle');
    expect(idle.isBusy).toBe(false);
    expect(idle.buttonLabelKey).toBe('dataTools.exportButton');
    expect(idle.fileName).toBe('');

    const busy = buildExportCardViewModel({
      isExporting: true,
      exportResult: null,
      copiedHash: false,
    });
    expect(busy.isBusy).toBe(true);
    expect(busy.buttonLabelKey).toBe('common.loading');

    const fullHash = 'abcdef0123456789abcdef0123456789';
    const saved = buildExportCardViewModel({
      isExporting: false,
      exportResult: {
        file_name: 'typing_freex_backup.db',
        destination_path: '/tmp/typing_freex_backup.db',
        sha256_hash: fullHash,
        exported_at: '2026-12-07T10:00:00Z',
        sidecar_path: '/tmp/typing_freex_backup.db.sha256',
      } as never,
      copiedHash: true,
    });
    expect(saved.state).toBe('saved');
    expect(saved.fileName).toBe('typing_freex_backup.db');
    expect(saved.locationPath).toBe('/tmp/typing_freex_backup.db');
    expect(saved.sha256Preview).toBe('abcdef0123456789...');
    expect(saved.sha256Full).toBe(fullHash);
    expect(saved.copiedHash).toBe(true);
  });

  it('maps integrity idle, busy, passed, and failed states cleanly', () => {
    const idle = buildIntegrityCardViewModel({
      isCheckingIntegrity: false,
      integrityReport: null,
    });
    expect(idle.state).toBe('idle');
    expect(idle.buttonLabelKey).toBe('dataTools.runCheck');
    expect(idle.checkKeys).toEqual([]);

    const passed = buildIntegrityCardViewModel({
      isCheckingIntegrity: false,
      integrityReport: { ok: true, errors: [] },
    });
    expect(passed.state).toBe('passed');
    expect(passed.checkKeys).toEqual(INTEGRITY_PASS_CHECK_KEYS);
    expect(passed.errors).toEqual([]);

    const failed = buildIntegrityCardViewModel({
      isCheckingIntegrity: false,
      integrityReport: { ok: false, errors: ['corrupt btree page 4'] },
    });
    expect(failed.state).toBe('failed');
    expect(failed.checkKeys).toEqual([]);
    expect(failed.errors).toEqual(['corrupt btree page 4']);
  });

  it('resolves unified error state cleanly', () => {
    expect(resolveActiveDataToolsError({ exportError: null, integrityError: null })).toBeNull();
    expect(resolveActiveDataToolsError({ exportError: 'Disk full', integrityError: null })).toBe(
      'Disk full',
    );
    expect(
      resolveActiveDataToolsError({ exportError: null, integrityError: 'Schema mismatch' }),
    ).toBe('Schema mismatch');
  });
});

describe('Data Tools Anti-AI-Slop & Layout Contracts', () => {
  const svelteFiles = [
    'src/lib/modules/database/components/DataToolsView.svelte',
    'src/lib/modules/database/components/DataToolsExportCard.svelte',
    'src/lib/modules/database/components/DataToolsIntegrityCard.svelte',
  ];

  it('enforces flat cards without micro-badges, nested card boxes, synthetic status pills, or sub-13px typography', () => {
    for (const filePath of svelteFiles) {
      const source = readRepoFile(filePath);
      expect(source).not.toContain('AppBadge');
      expect(source).not.toMatch(/\bbadge\b/);
      expect(source).not.toMatch(/\btext-(?:\[10px\]|\[11px\]|xs|2xs|3xs)\b/);
      expect(source).not.toMatch(/\bfont-(?:black|extrabold)\b/);
      expect(source).not.toMatch(/\buppercase\b/);
      expect(source).not.toContain('shadow-glass');
      expect(source).not.toContain('--tt-glass-bg');
      expect(source).not.toMatch(/bg-tt-surface-2\/\d+/);
      expect(source).not.toContain('backdrop-blur');
      expect(source).not.toContain('transition-all');
      expect(source).not.toMatch(/\btruncate\b/);
    }

    const exportSource = readRepoFile(
      'src/lib/modules/database/components/DataToolsExportCard.svelte',
    );
    expect(exportSource).toContain('min-h-[44px]');
    expect(exportSource).toContain('data-datatools-action="export-backup"');

    const integritySource = readRepoFile(
      'src/lib/modules/database/components/DataToolsIntegrityCard.svelte',
    );
    expect(integritySource).toContain('min-h-[44px]');
    expect(integritySource).toContain('data-datatools-action="run-integrity"');
  });

  it('removes legacy decorative micro-badge strings from EN & ID tools-settings locales', () => {
    const enLocale = JSON.parse(readRepoFile('src/locales/en/modules/tools-settings.json')) as {
      dataTools: Record<string, string>;
    };
    const idLocale = JSON.parse(readRepoFile('src/locales/id/modules/tools-settings.json')) as {
      dataTools: Record<string, string>;
    };

    const deprecatedKeys = [
      'engineActive',
      'badgeReady',
      'badgeAtomicVacuum',
      'badgeSidecarHash',
      'statusPassed',
      'statusFailed',
      'auditComplete',
      'badgeBtreeCheck',
      'badgeSchemaWhitelist',
    ];

    for (const key of deprecatedKeys) {
      expect(enLocale.dataTools[key]).toBeUndefined();
      expect(idLocale.dataTools[key]).toBeUndefined();
    }

    expect(enLocale.dataTools.copyChecksumLabel).toBe('Copy SHA-256');
    expect(idLocale.dataTools.copyChecksumLabel).toBe('Salin SHA-256');
  });
});
