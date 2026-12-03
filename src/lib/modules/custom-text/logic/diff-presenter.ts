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

import type { TextRevision } from '@/core/ipc';
import type { DiffHunk } from '../types/diff.types';
import type { RevisionCompareOption } from '../types/editor.types';

/**
 * Resolves the default comparison base revision when opening diff for `targetRevision`.
 * Rev #1 compares against #0 (initial empty baseline) so creation diffs show full additions.
 */
export function resolveDefaultBaseRevision(targetRevision: number): number {
  return targetRevision > 1 ? targetRevision - 1 : 0;
}

/**
 * Builds ordered revision selector options for Base and Target dropdowns.
 */
export function buildRevisionCompareOptions(
  revisions: readonly TextRevision[],
  activeRevision: number | undefined,
  options: {
    includeInitialZero: boolean;
    initialEmptyLabel: string;
    currentTagLabel: string;
  }
): RevisionCompareOption[] {
  const sorted = [...revisions].sort((a, b) => b.revision_number - a.revision_number);
  const result: RevisionCompareOption[] = sorted.map((rev) => {
    const isCurrent = activeRevision !== undefined && rev.revision_number === activeRevision;
    return {
      value: String(rev.revision_number),
      revisionNumber: rev.revision_number,
      label: isCurrent
        ? `#${rev.revision_number} · ${options.currentTagLabel}`
        : `#${rev.revision_number}`,
      isCurrent,
    };
  });

  if (options.includeInitialZero) {
    result.push({
      value: '0',
      revisionNumber: 0,
      label: options.initialEmptyLabel,
      isCurrent: false,
    });
  }

  return result;
}

/**
 * Returns true when a revision can be restored (exists >= 1 and is not already active).
 */
export function canRestoreRevision(
  targetRevision: number | undefined,
  activeRevision: number | undefined
): boolean {
  if (!targetRevision || targetRevision < 1) return false;
  if (activeRevision !== undefined && targetRevision === activeRevision) return false;
  return true;
}

/**
 * Returns true when at least one collapsed context hunk exists in the hunk list.
 */
export function hasCollapsibleContextHunks(hunks: readonly DiffHunk[]): boolean {
  return hunks.some((h) => h.type === 'context');
}

/**
 * Returns true when every context hunk in `hunks` is currently expanded.
 */
export function areAllContextHunksExpanded(
  hunks: readonly DiffHunk[],
  expandedMap: Readonly<Record<string, boolean>>
): boolean {
  const contextHunks = hunks.filter((h) => h.type === 'context');
  if (contextHunks.length === 0) return false;
  return contextHunks.every((h) => Boolean(expandedMap[h.id]));
}
