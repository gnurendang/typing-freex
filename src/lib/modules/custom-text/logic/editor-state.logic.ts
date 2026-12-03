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

import type { GroupedIssueSummary } from '@/core/text-tools';
import type { CursorPosition, RevisionAgeSpec } from '../types/editor.types';

/**
 * Computes whether current draft differs from the last saved/loaded snapshot.
 */
export function computeEditorDirtyState(
  draftTitle: string,
  draftBody: string,
  savedTitle: string,
  savedBody: string
): boolean {
  return draftTitle.trim() !== savedTitle.trim() || draftBody !== savedBody;
}

/**
 * Determines whether the document satisfies validation & change constraints for saving.
 */
export function canSaveDocument(params: {
  title: string;
  body: string;
  isDirty: boolean;
  isEditing: boolean;
  isSaving: boolean;
}): boolean {
  if (params.isSaving) return false;
  if (params.title.trim().length === 0 || params.body.trim().length === 0) return false;
  return !params.isEditing || params.isDirty;
}

/**
 * Computes 1-based cursor line and column in a single O(selectionStart) pass without slice allocations.
 */
export function computeCursorPosition(body: string, selectionStart: number): CursorPosition {
  const limit = Math.max(0, Math.min(selectionStart, body.length));
  let line = 1;
  let lastNewlineIdx = -1;

  for (let i = 0; i < limit; i++) {
    if (body.charCodeAt(i) === 10) {
      line++;
      lastNewlineIdx = i;
    }
  }

  return {
    line,
    column: limit - lastNewlineIdx,
  };
}

/**
 * Returns true if at least one grouped issue supports safe automatic normalization.
 */
export function hasAutoFixableIssues(groupedIssues: readonly GroupedIssueSummary[]): boolean {
  return groupedIssues.some((issue) => issue.canAutoFix);
}

/**
 * Formats estimated typing duration cleanly (~45s or ~2m 15s).
 */
export function formatEstimatedDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `~${safe}s`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `~${mins}m` : `~${mins}m ${rem}s`;
}

/**
 * Classifies an ISO timestamp into a structured relative age descriptor for pure localization.
 */
export function resolveRevisionAgeSpec(isoString: string, nowMs: number = Date.now()): RevisionAgeSpec {
  const time = new Date(isoString).getTime();
  if (Number.isNaN(time)) {
    return { kind: 'date', isoString };
  }

  const diffSec = Math.max(0, Math.floor((nowMs - time) / 1000));
  if (diffSec < 60) return { kind: 'justNow' };

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return { kind: 'minutes', count: diffMin };

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return { kind: 'hours', count: diffHours };

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return { kind: 'yesterday' };
  if (diffDays < 30) return { kind: 'days', count: diffDays };

  return { kind: 'date', isoString };
}
