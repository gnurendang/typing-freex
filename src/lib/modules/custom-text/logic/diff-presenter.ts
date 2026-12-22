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

export interface DiffCompareSelectItem {
  readonly value: string;
  readonly label: string;
}

export interface DiffStatsSummary {
  readonly additionsText: string;
  readonly deletionsText: string;
  readonly unchangedText: string;
}

export type DiffTranslator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

/**
 * Maps revision options to clean dropdown entries without duplicate `badgeText` pills.
 */
export function toDiffCompareSelectOptions(
  items: readonly RevisionCompareOption[],
): DiffCompareSelectItem[] {
  return items.map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));
}

/**
 * Formats flat typographic change counters for the diff toolbar summary row.
 */
export function buildDiffStatsSummary(
  diff: { readonly additions: number; readonly deletions: number; readonly equal: number },
  t: DiffTranslator,
): DiffStatsSummary {
  return {
    additionsText: `+${t('customText.diffAdditions', { count: diff.additions })}`,
    deletionsText: `−${t('customText.diffDeletions', { count: diff.deletions })}`,
    unchangedText: t('customText.diffUnchangedCount', { count: diff.equal }),
  };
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

export type DiffLineSemanticKind =
  | 'added'
  | 'removed'
  | 'modified_old'
  | 'modified_new'
  | 'unchanged';

/**
 * Formats a revision number cleanly, showing the localized empty label for #0.
 */
export function formatRevisionToken(
  revision: number,
  initialEmptyLabel: string,
): string {
  return revision === 0 ? initialEmptyLabel : `#${revision}`;
}

/**
 * Returns true when comparing backwards (Base newer than Target).
 */
export function isReversedDiffComparison(
  baseRevision: number,
  targetRevision: number,
): boolean {
  return baseRevision > targetRevision;
}

/**
 * Formats the dialog comparison subtitle cleanly (handles #0 empty baseline).
 */
export function formatComparisonLabel(
  baseRevision: number,
  targetRevision: number,
  initialEmptyLabel: string,
  t: DiffTranslator,
): string {
  const baseToken = formatRevisionToken(baseRevision, initialEmptyLabel);
  const targetToken = formatRevisionToken(targetRevision, initialEmptyLabel);
  return t('customText.diffComparing', {
    target: targetToken,
    base: baseToken,
  });
}

/**
 * Canonical non-color screen-reader prefix for each diff line type (WCAG 1.4.1 / 4.1.2).
 */
export function getDiffLineAriaPrefix(
  kind: DiffLineSemanticKind,
  t: DiffTranslator,
): string {
  switch (kind) {
    case 'added':
      return t('customText.diffLineAddedSr');
    case 'removed':
      return t('customText.diffLineRemovedSr');
    case 'modified_old':
      return t('customText.diffLineModifiedOldSr');
    case 'modified_new':
      return t('customText.diffLineModifiedNewSr');
    case 'unchanged':
    default:
      return t('customText.diffLineUnchangedSr');
  }
}

/**
 * Deterministic WCAG 2.2 AA button styling for toolbar toggle buttons.
 */
export function resolveDiffWrapButtonClass(active: boolean): string {
  return active
    ? 'bg-tt-primary-btn-bg text-tt-primary-btn-fg border-tt-primary-btn-bg'
    : 'bg-tt-surface hover:bg-tt-surface-2 text-tt-text border-tt-separator/70';
}
