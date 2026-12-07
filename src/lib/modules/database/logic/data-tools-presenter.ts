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

/**
 * Pure Headless Data Tools Presenter (`data-tools-presenter.ts`).
 * Stage 2 of the Database & Data Tools UNIX pipeline — enforced DOM/Svelte-free by ESLint.
 */

import type {
  BackupExportResult,
  IntegrityCheckReport,
} from '@/core/ipc';
import type {
  DataToolsExportViewModel,
  DataToolsIntegrityCheckKey,
  DataToolsIntegrityViewModel,
} from '../types/data-tools-ui.types.js';

export const INTEGRITY_PASS_CHECK_KEYS: readonly DataToolsIntegrityCheckKey[] = [
  'dataTools.checkBtree',
  'dataTools.checkFk',
  'dataTools.checkWhitelist',
] as const;

/**
 * Maps export controller state & IPC payload into a flat export card view model.
 */
export function buildExportCardViewModel(input: {
  readonly isExporting: boolean;
  readonly exportResult: BackupExportResult | null;
  readonly copiedHash: boolean;
}): DataToolsExportViewModel {
  const result = input.exportResult;
  const buttonLabelKey = input.isExporting ? 'common.loading' : 'dataTools.exportButton';

  if (!result) {
    return {
      state: 'idle',
      isBusy: input.isExporting,
      buttonLabelKey,
      fileName: '',
      locationPath: null,
      sha256Preview: '',
      sha256Full: '',
      copiedHash: false,
    };
  }

  return {
    state: 'saved',
    isBusy: input.isExporting,
    buttonLabelKey,
    fileName: result.file_name,
    locationPath: result.destination_path ?? null,
    sha256Preview: result.sha256_hash.length > 16
      ? `${result.sha256_hash.slice(0, 16)}...`
      : result.sha256_hash,
    sha256Full: result.sha256_hash,
    copiedHash: input.copiedHash,
  };
}

/**
 * Maps integrity report state into a flat integrity audit view model.
 */
export function buildIntegrityCardViewModel(input: {
  readonly isCheckingIntegrity: boolean;
  readonly integrityReport: IntegrityCheckReport | null;
}): DataToolsIntegrityViewModel {
  const report = input.integrityReport;
  const buttonLabelKey = input.isCheckingIntegrity ? 'common.loading' : 'dataTools.runCheck';

  if (!report) {
    return {
      state: 'idle',
      isBusy: input.isCheckingIntegrity,
      buttonLabelKey,
      checkKeys: [],
      errors: [],
    };
  }

  if (report.ok) {
    return {
      state: 'passed',
      isBusy: input.isCheckingIntegrity,
      buttonLabelKey,
      checkKeys: INTEGRITY_PASS_CHECK_KEYS,
      errors: [],
    };
  }

  return {
    state: 'failed',
    isBusy: input.isCheckingIntegrity,
    buttonLabelKey,
    checkKeys: [],
    errors: [...report.errors],
  };
}

/**
 * Resolves the highest-priority active error string across export and integrity workflows.
 */
export function resolveActiveDataToolsError(input: {
  readonly exportError: string | null;
  readonly integrityError: string | null;
}): string | null {
  return input.exportError || input.integrityError || null;
}
