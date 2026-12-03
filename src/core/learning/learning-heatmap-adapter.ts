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

import type { KeyHeatmapEntry, LearningKeyMasteryDto } from '../ipc/contracts';

export interface LearningHeatStyle {
  readonly bg: string;
  readonly text: string;
  readonly border: string;
  readonly shadow: string;
}

export interface LearningHeatmapKeyDef {
  readonly id: string;
  readonly key: string;
  readonly span: number;
  readonly label?: string;
  readonly sub?: string;
  readonly isModifier?: boolean;
  readonly isDecorative?: boolean;
}

export interface LearningHeatmapKeyCellItem {
  readonly id: string;
  readonly key: string;
  readonly span: number;
  readonly label: string;
  readonly sub?: string;
  readonly isModifier: boolean;
  readonly isDecorative: boolean;
  readonly bg: string;
  readonly text: string;
  readonly border: string;
  readonly shadow: string;
  readonly rate: string;
  readonly totalPresses: number;
}

const KEYBOARD_ROWS: readonly (readonly LearningHeatmapKeyDef[])[] = [
  [
    { id: 'grave', key: '`', span: 4, label: '`', sub: '~' },
    { id: '1', key: '1', span: 4, label: '1', sub: '!' },
    { id: '2', key: '2', span: 4, label: '2', sub: '@' },
    { id: '3', key: '3', span: 4, label: '3', sub: '#' },
    { id: '4', key: '4', span: 4, label: '4', sub: '$' },
    { id: '5', key: '5', span: 4, label: '5', sub: '%' },
    { id: '6', key: '6', span: 4, label: '6', sub: '^' },
    { id: '7', key: '7', span: 4, label: '7', sub: '&' },
    { id: '8', key: '8', span: 4, label: '8', sub: '*' },
    { id: '9', key: '9', span: 4, label: '9', sub: '(' },
    { id: '0', key: '0', span: 4, label: '0', sub: ')' },
    { id: 'minus', key: '-', span: 4, label: '-', sub: '_' },
    { id: 'equal', key: '=', span: 4, label: '=', sub: '+' },
    { id: 'backspace', key: 'backspace', span: 8, label: 'Backspace', isModifier: true, isDecorative: true },
  ],
  [
    { id: 'tab', key: 'tab', span: 6, label: 'Tab', isModifier: true, isDecorative: true },
    { id: 'q', key: 'q', span: 4, label: 'Q' },
    { id: 'w', key: 'w', span: 4, label: 'W' },
    { id: 'e', key: 'e', span: 4, label: 'E' },
    { id: 'r', key: 'r', span: 4, label: 'R' },
    { id: 't', key: 't', span: 4, label: 'T' },
    { id: 'y', key: 'y', span: 4, label: 'Y' },
    { id: 'u', key: 'u', span: 4, label: 'U' },
    { id: 'i', key: 'i', span: 4, label: 'I' },
    { id: 'o', key: 'o', span: 4, label: 'O' },
    { id: 'p', key: 'p', span: 4, label: 'P' },
    { id: 'bracket-l', key: '[', span: 4, label: '[', sub: '{' },
    { id: 'bracket-r', key: ']', span: 4, label: ']', sub: '}' },
    { id: 'backslash', key: '\\', span: 6, label: '\\', sub: '|' },
  ],
  [
    { id: 'caps', key: 'caps', span: 7, label: 'Caps', isModifier: true, isDecorative: true },
    { id: 'a', key: 'a', span: 4, label: 'A' },
    { id: 's', key: 's', span: 4, label: 'S' },
    { id: 'd', key: 'd', span: 4, label: 'D' },
    { id: 'f', key: 'f', span: 4, label: 'F' },
    { id: 'g', key: 'g', span: 4, label: 'G' },
    { id: 'h', key: 'h', span: 4, label: 'H' },
    { id: 'j', key: 'j', span: 4, label: 'J' },
    { id: 'k', key: 'k', span: 4, label: 'K' },
    { id: 'l', key: 'l', span: 4, label: 'L' },
    { id: 'semicolon', key: ';', span: 4, label: ';', sub: ':' },
    { id: 'quote', key: "'", span: 4, label: "'", sub: '"' },
    { id: 'enter', key: 'enter', span: 9, label: 'Enter', isModifier: true, isDecorative: true },
  ],
  [
    { id: 'shift-l', key: 'shift', span: 9, label: 'Shift', isModifier: true },
    { id: 'z', key: 'z', span: 4, label: 'Z' },
    { id: 'x', key: 'x', span: 4, label: 'X' },
    { id: 'c', key: 'c', span: 4, label: 'C' },
    { id: 'v', key: 'v', span: 4, label: 'V' },
    { id: 'b', key: 'b', span: 4, label: 'B' },
    { id: 'n', key: 'n', span: 4, label: 'N' },
    { id: 'm', key: 'm', span: 4, label: 'M' },
    { id: 'comma', key: ',', span: 4, label: ',', sub: '<' },
    { id: 'dot', key: '.', span: 4, label: '.', sub: '>' },
    { id: 'slash', key: '/', span: 4, label: '/', sub: '?' },
    { id: 'shift-r', key: 'shift', span: 11, label: 'Shift', isModifier: true },
  ],
  [
    { id: 'ctrl-l', key: 'ctrl', span: 5, label: 'Ctrl', isModifier: true, isDecorative: true },
    { id: 'win', key: 'win', span: 5, label: 'Win', isModifier: true, isDecorative: true },
    { id: 'alt-l', key: 'alt', span: 5, label: 'Alt', isModifier: true, isDecorative: true },
    { id: 'space', key: ' ', span: 25, label: 'Space', isModifier: false },
    { id: 'alt-r', key: 'alt', span: 5, label: 'Alt', isModifier: true, isDecorative: true },
    { id: 'fn', key: 'fn', span: 5, label: 'Fn', isModifier: true, isDecorative: true },
    { id: 'ctrl-r', key: 'ctrl', span: 5, label: 'Ctrl', isModifier: true, isDecorative: true },
  ],
];

const HEAT: Record<'idle' | 'low' | 'mid' | 'high', LearningHeatStyle> = {
  idle: {
    bg: 'bg-tt-surface dark:bg-tt-surface-elevated',
    text: 'text-tt-text',
    border: 'border-transparent',
    shadow: 'shadow-[0_2.5px_0_0_rgba(0,0,0,0.14)] dark:shadow-[0_2.5px_0_0_rgba(0,0,0,0.5)]',
  },
  low: {
    bg: 'bg-ios-green/20 text-ios-green',
    text: 'text-ios-green',
    border: 'border-transparent',
    shadow: 'shadow-[0_2.5px_0_0_rgba(52,199,89,0.35)]',
  },
  mid: {
    bg: 'bg-ios-orange/20 text-ios-orange',
    text: 'text-ios-orange font-semibold',
    border: 'border-transparent',
    shadow: 'shadow-[0_2.5px_0_0_rgba(255,149,0,0.35)]',
  },
  high: {
    bg: 'bg-ios-red/20 text-ios-red',
    text: 'text-ios-red font-bold',
    border: 'border-transparent',
    shadow: 'shadow-[0_2.5px_0_0_rgba(255,59,48,0.35)]',
  },
};

export function resolveLearningKeyHeatStyle(entry?: KeyHeatmapEntry): LearningHeatStyle {
  if (!entry || entry.total_presses === 0) return HEAT.idle;
  if (entry.error_rate >= 15) return HEAT.high;
  if (entry.error_rate >= 5) return HEAT.mid;
  return HEAT.low;
}

/**
 * Pure UNIX adapter converting Learning Mode per-key mastery records into the canonical
 * `KeyHeatmapEntry` map consumed by the shared `AnalyticsHeatmapSection` component.
 */
export function buildLearningHeatmapMap(
  keyMasteryByChar: Readonly<Record<string, LearningKeyMasteryDto>>,
): Map<string, KeyHeatmapEntry> {
  const map = new Map<string, KeyHeatmapEntry>();

  for (const entry of Object.values(keyMasteryByChar)) {
    if (!entry.key_char || entry.total_attempts <= 0) continue;
    const total = Math.max(0, entry.total_attempts);
    const correct = Math.min(total, Math.max(0, entry.correct_attempts));
    const errors = Math.max(0, total - correct);
    const errorRate = total > 0 ? Math.round(((errors / total) * 100) * 10) / 10 : 0;
    const avgLatencyMs =
      total > 0 ? Math.round((entry.total_latency_ms / total) * 10) / 10 : 0;

    map.set(entry.key_char, {
      key: entry.key_char,
      total_presses: total,
      errors,
      error_rate: errorRate,
      avg_latency_ms: avgLatencyMs,
    });
  }

  return map;
}

/**
 * Pure builder producing the 60-column mechanical keyboard layout cells decorated with
 * Learning Mode mastery heatmap statistics.
 */
export function buildLearningHeatmapKeyCells(
  heatmapMap: ReadonlyMap<string, KeyHeatmapEntry>,
): readonly (readonly LearningHeatmapKeyCellItem[])[] {
  return KEYBOARD_ROWS.map((row) =>
    row.map((def) => {
      const isDecorative = def.isDecorative ?? false;
      const isModifier = def.isModifier ?? false;
      const entry = isDecorative || isModifier ? undefined : heatmapMap.get(def.key);
      const style = resolveLearningKeyHeatStyle(entry);

      return {
        id: def.id,
        key: def.key,
        span: def.span,
        label: def.label ?? def.key.toUpperCase(),
        sub: def.sub,
        isModifier,
        isDecorative,
        ...style,
        rate: entry?.total_presses ? `${entry.error_rate}%` : '-',
        totalPresses: entry?.total_presses ?? 0,
      };
    }),
  );
}

