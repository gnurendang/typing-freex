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
 * Pure presentation logic for Custom Text Editor (Stage 1 of Editor Presentation Pipeline).
 * Zero Svelte, DOM, store, or IPC dependencies.
 */

import { formatEstimatedDuration } from './editor-state.logic';

export type EditorTranslator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export interface EditorHeaderMeta {
  readonly titleText: string;
  readonly subtitleText: string;
  readonly revisionStatusText: string;
  readonly isUnsaved: boolean;
}

export type EditorTelemetryRowId =
  | 'words'
  | 'characters'
  | 'lines'
  | 'longestWord'
  | 'duration';

export interface EditorTelemetryRow {
  readonly id: EditorTelemetryRowId;
  readonly label: string;
  readonly value: string;
  readonly tabular: boolean;
  readonly accent?: boolean;
  readonly truncateTitle?: string;
}

export interface EditorQualitySummary {
  readonly isClean: boolean;
  readonly statusLabel: string;
}

/**
 * Resolves the flat masthead title and plain typographic revision/save status line.
 */
export function buildEditorHeaderMeta(
  params: {
    isEditing: boolean;
    baseRevision: number;
    isDirty: boolean;
  },
  t: EditorTranslator,
): EditorHeaderMeta {
  const titleText = params.isEditing ? t('customText.edit') : t('customText.newText');
  const subtitleText = t('customText.editorSubtitle');

  if (!params.isEditing) {
    return {
      titleText,
      subtitleText,
      revisionStatusText: params.isDirty
        ? t('customText.revisionStatusLine', {
            rev: params.baseRevision,
            state: t('customText.unsavedChanges'),
          })
        : t('customText.revisionLabel', { rev: params.baseRevision }),
      isUnsaved: params.isDirty,
    };
  }

  const stateLabel = params.isDirty
    ? t('customText.unsavedChanges')
    : t('customText.savedState');

  return {
    titleText,
    subtitleText,
    revisionStatusText: t('customText.revisionStatusLine', {
      rev: params.baseRevision,
      state: stateLabel,
    }),
    isUnsaved: params.isDirty,
  };
}

/**
 * Builds sentence-case specification rows for editor text telemetry.
 */
export function buildEditorTelemetryRows(
  params: {
    wordCount: number;
    charCount: number;
    lineCount: number;
    estimatedDurationSecs: number;
    longestWord: string | null;
  },
  t: EditorTranslator,
): readonly EditorTelemetryRow[] {
  const rows: EditorTelemetryRow[] = [
    {
      id: 'words',
      label: t('customText.telemetryWords'),
      value: params.wordCount.toLocaleString(),
      tabular: true,
    },
    {
      id: 'characters',
      label: t('customText.telemetryCharacters'),
      value: params.charCount.toLocaleString(),
      tabular: true,
    },
    {
      id: 'lines',
      label: t('customText.telemetryLines'),
      value: params.lineCount.toLocaleString(),
      tabular: true,
    },
  ];

  if (params.longestWord) {
    rows.push({
      id: 'longestWord',
      label: t('customText.longestWord'),
      value: params.longestWord,
      tabular: false,
      truncateTitle: params.longestWord,
    });
  }

  rows.push({
    id: 'duration',
    label: t('customText.telemetryEstDuration'),
    value: formatEstimatedDuration(params.estimatedDurationSecs),
    tabular: true,
    accent: true,
  });

  return rows;
}

/**
 * Resolves a plain typographic quality status label without decorative badges.
 */
export function resolveEditorQualitySummary(
  totalIssuesCount: number,
  t: EditorTranslator,
): EditorQualitySummary {
  const isClean = totalIssuesCount === 0;
  return {
    isClean,
    statusLabel: isClean
      ? t('customText.clean')
      : t('customText.issuesCount', { count: totalIssuesCount }),
  };
}
