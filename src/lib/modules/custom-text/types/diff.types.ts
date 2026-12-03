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

import type { DiffLineDto } from '@/core/ipc';

export type DiffViewMode = 'unified' | 'split';

/** Satu segmen dalam word-level diff (inline highlight ala git diff --color-words) */
export interface DiffSegment {
  type: 'equal' | 'insert' | 'delete';
  text: string;
}

/** Representasi baris diff untuk rendering UI visual */
export interface DiffDisplayLine {
  tag: 'equal' | 'insert' | 'delete' | 'modified';
  oldLineNum: number | null;
  newLineNum: number | null;
  /** Teks baris mentah untuk equal, insert, atau delete murni */
  text: string | null;
  /** Word-level segments jika baris bertipe 'modified' (pasangan delete + insert) */
  oldSegments: DiffSegment[] | null;
  newSegments: DiffSegment[] | null;
}

/** Sel pada tampilan side-by-side (split diff) */
export interface SplitDiffCell {
  lineNum: number | null;
  kind: 'equal' | 'insert' | 'delete' | 'modified' | 'empty';
  text: string | null;
  segments: DiffSegment[] | null;
}

/** Satu baris berpasangan untuk Split Diff View */
export interface SplitDiffRow {
  id: string;
  left: SplitDiffCell;
  right: SplitDiffCell;
}

/** Context-collapsed group untuk memotong baris unchanged yang terlalu panjang */
export interface DiffHunk {
  id: string;
  type: 'context' | 'change';
  lines: DiffDisplayLine[];
  /** Koordinat Git unified hunk header */
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  headerLabel: string;
  /** Jumlah baris tersembunyi pada hunk context */
  collapsedCount?: number;
  expanded?: boolean;
}

export type { DiffLineDto };

