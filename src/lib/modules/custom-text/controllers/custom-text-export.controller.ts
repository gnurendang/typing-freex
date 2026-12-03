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

import { customTextApi } from '@/core/ipc';
import { buildCustomTextExportFilename } from '../logic/custom-text-export.js';

export interface CustomTextExportLabels {
  dialogTitle: string;
  filterTextDoc: string;
  filterAllFiles: string;
}

/**
 * Exports a custom text body via native Tauri save dialog or browser Blob fallback.
 */
export async function exportCustomTextToDisk(
  id: string,
  title: string,
  body: string,
  labels: CustomTextExportLabels,
): Promise<void> {
  const defaultFileName = buildCustomTextExportFilename(title);

  if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      let defaultPath = defaultFileName;

      try {
        const { documentDir, downloadDir, join } = await import('@tauri-apps/api/path');
        const baseDir = (await documentDir()) || (await downloadDir());
        if (baseDir) {
          defaultPath = await join(baseDir, defaultFileName);
        }
      } catch (pathErr) {
        console.warn('Failed to resolve standard directory for file dialog:', pathErr);
      }

      const selected = await save({
        title: labels.dialogTitle,
        defaultPath,
        filters: [
          {
            name: labels.filterTextDoc,
            extensions: ['txt'],
          },
          {
            name: labels.filterAllFiles,
            extensions: ['*'],
          },
        ],
      });

      if (!selected) {
        return;
      }

      await customTextApi.exportToFile(id, selected);
      return;
    } catch (dialogErr) {
      console.warn('Native file save dialog failed, falling back to browser download:', dialogErr);
    }
  }

  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultFileName;
  a.click();
  URL.revokeObjectURL(url);
}
