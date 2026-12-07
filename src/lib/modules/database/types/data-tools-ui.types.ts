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
 * Pure Data Tools UI Types (`data-tools-ui.types.ts`).
 * Stage 1 of the Database & Data Tools UNIX pipeline — zero runtime dependencies.
 */

export type DataToolsExportState = 'idle' | 'saved';

export interface DataToolsExportViewModel {
  readonly state: DataToolsExportState;
  readonly isBusy: boolean;
  readonly buttonLabelKey: 'common.loading' | 'dataTools.exportButton';
  readonly fileName: string;
  readonly locationPath: string | null;
  readonly sha256Preview: string;
  readonly sha256Full: string;
  readonly copiedHash: boolean;
}

export type DataToolsIntegrityState = 'idle' | 'passed' | 'failed';

export type DataToolsIntegrityCheckKey =
  | 'dataTools.checkBtree'
  | 'dataTools.checkFk'
  | 'dataTools.checkWhitelist';

export interface DataToolsIntegrityViewModel {
  readonly state: DataToolsIntegrityState;
  readonly isBusy: boolean;
  readonly buttonLabelKey: 'common.loading' | 'dataTools.runCheck';
  readonly checkKeys: readonly DataToolsIntegrityCheckKey[];
  readonly errors: readonly string[];
}
