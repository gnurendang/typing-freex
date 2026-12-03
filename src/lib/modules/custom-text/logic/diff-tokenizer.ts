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

import type {
  DiffLineDto,
  DiffSegment,
  DiffDisplayLine,
  DiffHunk,
  SplitDiffRow,
} from '../types/diff.types';

const MAX_WORD_DIFF_CELLS = 250_000;

/**
 * Memecah string menjadi token kata, simbol tanda baca, dan whitespace.
 * Contoh: "hello, world!" -> ["hello", ",", " ", "world", "!"]
 */
export function splitIntoTokens(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/(\s+|[^\s\w]+|\w+)/g);
  return matches ?? [text];
}

/**
 * Menghitung LCS (Longest Common Subsequence) pada array token
 * dan menghasilkan segmen diff inline untuk oldText dan newText.
 */
export function tokenizeWordDiff(
  oldText: string,
  newText: string
): { oldSegments: DiffSegment[]; newSegments: DiffSegment[] } {
  const oldTokens = splitIntoTokens(oldText);
  const newTokens = splitIntoTokens(newText);

  const m = oldTokens.length;
  const n = newTokens.length;

  if (m === 0 && n === 0) {
    return { oldSegments: [], newSegments: [] };
  }
  if (m === 0) {
    return {
      oldSegments: [],
      newSegments: [{ type: 'insert', text: newText }],
    };
  }
  if (n === 0) {
    return {
      oldSegments: [{ type: 'delete', text: oldText }],
      newSegments: [],
    };
  }
  if (m * n > MAX_WORD_DIFF_CELLS) {
    return {
      oldSegments: [{ type: 'delete', text: oldText }],
      newSegments: [{ type: 'insert', text: newText }],
    };
  }

  // DP table untuk LCS
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i < m; i++) {
    const oldTok = oldTokens[i];
    const prevRow = dp[i];
    const currRow = dp[i + 1];
    if (!prevRow || !currRow || oldTok === undefined) continue;

    for (let j = 0; j < n; j++) {
      const newTok = newTokens[j];
      if (newTok === undefined) continue;

      if (oldTok === newTok) {
        currRow[j + 1] = (prevRow[j] ?? 0) + 1;
      } else {
        currRow[j + 1] = Math.max(prevRow[j + 1] ?? 0, currRow[j] ?? 0);
      }
    }
  }

  // Backtracking
  const rawOld: DiffSegment[] = [];
  const rawNew: DiffSegment[] = [];

  let i = m;
  let j = n;

  while (i > 0 || j > 0) {
    const prevOld = i > 0 ? oldTokens[i - 1] : undefined;
    const prevNew = j > 0 ? newTokens[j - 1] : undefined;
    const rowI = dp[i];
    const rowPrevI = dp[i - 1];
    const valLeft = (rowI && j > 0 ? rowI[j - 1] : undefined) ?? 0;
    const valUp = (rowPrevI ? rowPrevI[j] : undefined) ?? 0;

    if (i > 0 && j > 0 && prevOld !== undefined && prevNew !== undefined && prevOld === prevNew) {
      rawOld.push({ type: 'equal', text: prevOld });
      rawNew.push({ type: 'equal', text: prevOld });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || valLeft >= valUp)) {
      if (prevNew !== undefined) {
        rawNew.push({ type: 'insert', text: prevNew });
      }
      j--;
    } else if (i > 0 && (j === 0 || valLeft < valUp)) {
      if (prevOld !== undefined) {
        rawOld.push({ type: 'delete', text: prevOld });
      }
      i--;
    } else {
      break;
    }
  }

  rawOld.reverse();
  rawNew.reverse();

  // Penggabungan token berurutan yang bertipe sama agar DOM span lebih sedikit & rapi
  const mergeSegments = (segments: DiffSegment[]): DiffSegment[] => {
    const first = segments[0];
    if (!first) return [];
    const merged: DiffSegment[] = [];
    let current = { ...first };

    for (let idx = 1; idx < segments.length; idx++) {
      const seg = segments[idx];
      if (!seg) continue;
      if (seg.type === current.type) {
        current.text += seg.text;
      } else {
        merged.push(current);
        current = { ...seg };
      }
    }
    merged.push(current);
    return merged;
  };

  return {
    oldSegments: mergeSegments(rawOld),
    newSegments: mergeSegments(rawNew),
  };
}

/**
 * Mengubah baris-baris diff kasar dari backend Rust menjadi baris tampilan yang
 * membedakan modified (inline word highlight), insert, delete, dan equal.
 * Memasangkan blok delete+insert berurutan secara sejajar (1:1 dari atas).
 */
export function pairModifiedLines(lines: DiffLineDto[]): DiffDisplayLine[] {
  const result: DiffDisplayLine[] = [];
  let idx = 0;

  while (idx < lines.length) {
    const current = lines[idx];
    if (!current) {
      idx++;
      continue;
    }

    if (current.tag === 'equal') {
      result.push({
        tag: 'equal',
        oldLineNum: current.old_line_num,
        newLineNum: current.new_line_num,
        text: current.text,
        oldSegments: null,
        newSegments: null,
      });
      idx++;
      continue;
    }

    if (current.tag === 'delete') {
      const deletes: DiffLineDto[] = [];
      while (idx < lines.length && lines[idx]?.tag === 'delete') {
        deletes.push(lines[idx]!);
        idx++;
      }

      const inserts: DiffLineDto[] = [];
      while (idx < lines.length && lines[idx]?.tag === 'insert') {
        inserts.push(lines[idx]!);
        idx++;
      }

      const pairedCount = Math.min(deletes.length, inserts.length);
      for (let k = 0; k < pairedCount; k++) {
        const delLine = deletes[k]!;
        const insLine = inserts[k]!;
        const { oldSegments, newSegments } = tokenizeWordDiff(delLine.text, insLine.text);
        result.push({
          tag: 'modified',
          oldLineNum: delLine.old_line_num,
          newLineNum: insLine.new_line_num,
          text: null,
          oldSegments,
          newSegments,
        });
      }

      for (let k = pairedCount; k < deletes.length; k++) {
        const delLine = deletes[k]!;
        result.push({
          tag: 'delete',
          oldLineNum: delLine.old_line_num,
          newLineNum: null,
          text: delLine.text,
          oldSegments: null,
          newSegments: null,
        });
      }

      for (let k = pairedCount; k < inserts.length; k++) {
        const insLine = inserts[k]!;
        result.push({
          tag: 'insert',
          oldLineNum: null,
          newLineNum: insLine.new_line_num,
          text: insLine.text,
          oldSegments: null,
          newSegments: null,
        });
      }
      continue;
    }

    result.push({
      tag: 'insert',
      oldLineNum: null,
      newLineNum: current.new_line_num,
      text: current.text,
      oldSegments: null,
      newSegments: null,
    });
    idx++;
  }

  return result;
}

function buildHunkMeta(
  lines: DiffDisplayLine[],
  priorLines: readonly DiffDisplayLine[]
): Pick<DiffHunk, 'oldStart' | 'oldCount' | 'newStart' | 'newCount' | 'headerLabel'> {
  let oldCount = 0;
  let newCount = 0;
  let firstOld: number | null = null;
  let firstNew: number | null = null;

  for (const l of lines) {
    if (l.tag === 'equal' || l.tag === 'modified' || l.tag === 'delete') {
      oldCount++;
      if (firstOld === null && l.oldLineNum !== null) {
        firstOld = l.oldLineNum;
      }
    }
    if (l.tag === 'equal' || l.tag === 'modified' || l.tag === 'insert') {
      newCount++;
      if (firstNew === null && l.newLineNum !== null) {
        firstNew = l.newLineNum;
      }
    }
  }

  let fallbackOld = 0;
  let fallbackNew = 0;
  for (let i = priorLines.length - 1; i >= 0; i--) {
    const p = priorLines[i];
    if (!p) continue;
    if (fallbackOld === 0 && p.oldLineNum !== null) fallbackOld = p.oldLineNum;
    if (fallbackNew === 0 && p.newLineNum !== null) fallbackNew = p.newLineNum;
    if (fallbackOld > 0 && fallbackNew > 0) break;
  }

  const oldStart = oldCount === 0 ? fallbackOld : (firstOld ?? 1);
  const newStart = newCount === 0 ? fallbackNew : (firstNew ?? 1);

  return {
    oldStart,
    oldCount,
    newStart,
    newCount,
    headerLabel: `@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`,
  };
}

/**
 * Mengelompokkan baris ke dalam hunks untuk mendukung context collapse
 * pada baris-baris equal yang panjang (> 2 * contextSize).
 */
export function groupIntoHunks(
  lines: DiffDisplayLine[],
  contextSize = 3
): DiffHunk[] {
  if (lines.length === 0) return [];

  const hunks: DiffHunk[] = [];
  let currentGroup: DiffDisplayLine[] = [];
  let processedLines: DiffDisplayLine[] = [];
  let hunkId = 0;

  const changedIndices = new Set<number>();
  lines.forEach((line, i) => {
    if (line.tag !== 'equal') {
      for (let offset = -contextSize; offset <= contextSize; offset++) {
        const target = i + offset;
        if (target >= 0 && target < lines.length) {
          changedIndices.add(target);
        }
      }
    }
  });

  if (changedIndices.size === 0) {
    const meta = buildHunkMeta(lines, []);
    if (lines.length > contextSize * 2) {
      return [
        {
          id: `hunk-${++hunkId}`,
          type: 'context',
          lines,
          ...meta,
          collapsedCount: lines.length,
          expanded: false,
        },
      ];
    }
    return [
      {
        id: `hunk-${++hunkId}`,
        type: 'change',
        lines,
        ...meta,
      },
    ];
  }

  let inCollapsed = false;
  let collapsedLines: DiffDisplayLine[] = [];

  for (let i = 0; i < lines.length; i++) {
    const isVisibleContext = changedIndices.has(i);
    const line = lines[i];
    if (!line) continue;

    if (isVisibleContext) {
      if (inCollapsed) {
        const meta = buildHunkMeta(collapsedLines, processedLines);
        hunks.push({
          id: `hunk-${++hunkId}`,
          type: 'context',
          lines: collapsedLines,
          ...meta,
          collapsedCount: collapsedLines.length,
          expanded: false,
        });
        processedLines = processedLines.concat(collapsedLines);
        collapsedLines = [];
        inCollapsed = false;
      }
      currentGroup.push(line);
    } else {
      if (!inCollapsed) {
        if (currentGroup.length > 0) {
          const meta = buildHunkMeta(currentGroup, processedLines);
          hunks.push({
            id: `hunk-${++hunkId}`,
            type: 'change',
            lines: currentGroup,
            ...meta,
          });
          processedLines = processedLines.concat(currentGroup);
          currentGroup = [];
        }
        inCollapsed = true;
      }
      collapsedLines.push(line);
    }
  }

  if (inCollapsed && collapsedLines.length > 0) {
    const meta = buildHunkMeta(collapsedLines, processedLines);
    hunks.push({
      id: `hunk-${++hunkId}`,
      type: 'context',
      lines: collapsedLines,
      ...meta,
      collapsedCount: collapsedLines.length,
      expanded: false,
    });
  } else if (currentGroup.length > 0) {
    const meta = buildHunkMeta(currentGroup, processedLines);
    hunks.push({
      id: `hunk-${++hunkId}`,
      type: 'change',
      lines: currentGroup,
      ...meta,
    });
  }

  return hunks;
}

/**
 * Mengonversi daftar DiffDisplayLine menjadi baris berpasangan untuk Split (Side-by-Side) Diff View.
 */
export function buildSplitDiffRows(lines: readonly DiffDisplayLine[]): SplitDiffRow[] {
  const rows: SplitDiffRow[] = [];
  let rowIdx = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line) {
      i++;
      continue;
    }

    if (line.tag === 'equal') {
      rows.push({
        id: `split-${++rowIdx}`,
        left: { lineNum: line.oldLineNum, kind: 'equal', text: line.text, segments: null },
        right: { lineNum: line.newLineNum, kind: 'equal', text: line.text, segments: null },
      });
      i++;
      continue;
    }

    if (line.tag === 'modified') {
      rows.push({
        id: `split-${++rowIdx}`,
        left: { lineNum: line.oldLineNum, kind: 'modified', text: null, segments: line.oldSegments },
        right: { lineNum: line.newLineNum, kind: 'modified', text: null, segments: line.newSegments },
      });
      i++;
      continue;
    }

    if (line.tag === 'delete') {
      const deletes: DiffDisplayLine[] = [];
      while (i < lines.length && lines[i]?.tag === 'delete') {
        deletes.push(lines[i]!);
        i++;
      }
      const inserts: DiffDisplayLine[] = [];
      while (i < lines.length && lines[i]?.tag === 'insert') {
        inserts.push(lines[i]!);
        i++;
      }
      const maxLen = Math.max(deletes.length, inserts.length);
      for (let k = 0; k < maxLen; k++) {
        const d = deletes[k];
        const ins = inserts[k];
        rows.push({
          id: `split-${++rowIdx}`,
          left: d
            ? { lineNum: d.oldLineNum, kind: 'delete', text: d.text, segments: null }
            : { lineNum: null, kind: 'empty', text: null, segments: null },
          right: ins
            ? { lineNum: ins.newLineNum, kind: 'insert', text: ins.text, segments: null }
            : { lineNum: null, kind: 'empty', text: null, segments: null },
        });
      }
      continue;
    }

    rows.push({
      id: `split-${++rowIdx}`,
      left: { lineNum: null, kind: 'empty', text: null, segments: null },
      right: { lineNum: line.newLineNum, kind: 'insert', text: line.text, segments: null },
    });
    i++;
  }

  return rows;
}
