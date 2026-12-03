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
 * Normal-Mode Visual Line Grouping & Layout Calculation Module.
 * Pure headless math module (UNIX Rule of Separation): zero Svelte, DOM, or store dependencies.
 * Complements `tape-sync.ts` so `WordStream.svelte` keeps both rendering modes strictly isolated.
 */

export interface WordBoxMetric {
  readonly offsetTop: number;
  readonly offsetHeight: number;
}

export interface VisualLine {
  top: number;
  bottom: number;
}

export interface NormalCharMeasurement {
  readonly charLeft: number;
  readonly charTop: number;
  readonly charWidth: number;
  readonly charHeight: number;
  readonly isOverflow: boolean;
}

export interface NormalLayoutInput {
  readonly lines: readonly VisualLine[];
  readonly measuredTop: number;
  readonly measuredStep: number;
  readonly streamLineHeight: number;
  readonly firstWordHeight: number;
  readonly visibleLines: number;
  readonly hasActiveWord: boolean;
  readonly activeChar: NormalCharMeasurement | null;
}

export interface NormalLayoutResult {
  readonly activeLine: number;
  readonly scrollY: number;
  readonly viewportHeight: number;
  readonly caretX: number;
  readonly caretY: number;
  readonly caretW: number;
  readonly caretH: number;
  readonly lineTop: number;
  readonly lineStep: number;
}

/**
 * Groups measured word DOM rectangles into visual lines based on their vertical `offsetTop`.
 * Uses a proportional line tolerance so neither `xs` lines merge nor `xl` lines fragment.
 */
export function groupBoxesIntoVisualLines(
  boxes: readonly WordBoxMetric[],
  tolerancePx: number = 14,
): VisualLine[] {
  const safeTolerance = Math.max(6, Math.min(18, tolerancePx));
  const lines: VisualLine[] = [];

  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i]!;
    if (box.offsetHeight <= 0) continue;

    const elTop = box.offsetTop;
    const elBottom = elTop + box.offsetHeight;

    if (lines.length === 0) {
      lines.push({ top: elTop, bottom: elBottom });
    } else {
      const currentLine = lines[lines.length - 1]!;
      if (Math.abs(elTop - currentLine.top) <= safeTolerance) {
        currentLine.top = Math.min(currentLine.top, elTop);
        currentLine.bottom = Math.max(currentLine.bottom, elBottom);
      } else if (elTop > currentLine.top + safeTolerance) {
        lines.push({ top: elTop, bottom: elBottom });
      }
    }
  }

  return lines;
}

/**
 * Computes exact viewport clipping height, vertical track scroll, and caret coordinates
 * for Classic/Learning normal wrapped WordStream mode.
 */
export function computeNormalLayout(input: NormalLayoutInput): NormalLayoutResult {
  const lines = input.lines;
  const l0 = lines[0];
  const l1 = lines[1];

  const lineTop = l0 ? l0.top : input.measuredTop;
  const lineStep =
    l0 && l1 && l1.top - l0.top >= 20 ? l1.top - l0.top : input.measuredStep;

  let caretX = 0;
  let charY = 4;
  let caretW = 14;
  let caretH = 28;
  let activeLine = 0;

  if (input.hasActiveWord && input.activeChar) {
    const c = input.activeChar;
    caretX = c.charLeft + (c.isOverflow ? c.charWidth : 0);
    caretH = Math.max(18, Math.round(c.charHeight * 0.85));
    charY = c.charTop + (c.charHeight - caretH) / 2;
    caretW = c.charWidth;

    if (lines.length > 0) {
      let lineIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i]!;
        if (c.charTop >= l.top - 6 && c.charTop <= l.bottom + 6) {
          lineIdx = i;
          break;
        }
      }
      activeLine =
        lineIdx >= 0
          ? lineIdx
          : Math.max(0, Math.round((c.charTop - lineTop) / Math.max(1, lineStep)));
    } else {
      activeLine = Math.max(
        0,
        Math.round((c.charTop - lineTop) / Math.max(1, lineStep)),
      );
    }
  }

  const safeVisibleLines = Math.min(5, Math.max(1, Math.round(input.visibleLines)));
  const activeRowTarget =
    safeVisibleLines <= 2 ? 0 : Math.floor((safeVisibleLines - 1) / 2);
  const startLineIdx = Math.max(0, activeLine - activeRowTarget);
  const startLine = lines[startLineIdx];
  const firstLine = lines[0];

  const scrollY =
    startLine && firstLine
      ? startLine.top - firstLine.top
      : startLineIdx * lineStep;

  let viewportHeight: number;
  const endLineIdx = Math.min(lines.length - 1, startLineIdx + safeVisibleLines - 1);
  const targetLine = lines[endLineIdx];

  if (startLine && targetLine) {
    const currentStartTop = startLine.top;
    const nextLine = lines[endLineIdx + 1];
    if (nextLine) {
      const nextLineTop = nextLine.top - currentStartTop;
      viewportHeight = Math.round(nextLineTop - 2);
    } else {
      const missingLines = Math.max(0, startLineIdx + safeVisibleLines - lines.length);
      const targetLineHeight = Math.max(lineStep, targetLine.bottom - targetLine.top + 14);
      viewportHeight = Math.round(
        targetLine.top - currentStartTop + targetLineHeight + missingLines * lineStep - 2,
      );
    }
  } else {
    const lineHeight =
      input.streamLineHeight > 0
        ? input.streamLineHeight
        : Math.max(input.firstWordHeight, Math.round(lineStep * 0.82));
    viewportHeight = Math.max(
      Math.round(lineHeight + 14),
      Math.round(lineStep * (safeVisibleLines - 1) + lineHeight + 14),
    );
  }

  return {
    activeLine,
    scrollY,
    viewportHeight,
    caretX,
    caretY: charY - scrollY,
    caretW,
    caretH,
    lineTop,
    lineStep,
  };
}
