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
 * Pure 3-lens 60-column mechanical keyboard matrix builder for TypingMeter.
 * Supports `mastery`, `error_rate`, and `latency` lenses using WCAG 2.2 AA
 * theme tokens (`--tt-meter-*`). Completely isolated from Classic Analytics.
 */

import type { KeyboardLayoutDef } from '../../hand-guide/finger-map';
import { DEFAULT_KEYBOARD_LAYOUT } from '../../keymap/keymap-geometry';
import {
  resolveFingerGroupForChar,
  resolveKeyRowZone,
} from './typing-meter-engine';
import {
  LATENCY_FAST_MS,
  LATENCY_SLOW_MS,
  type KeyboardRowZone,
  type KeyTelemetryRecord,
  type TypingMeterHeatStyle,
  type TypingMeterKeyCell,
  type TypingMeterLens,
  type TypingMeterTone,
} from './typing-meter-types';

interface MatrixKeyDef {
  readonly id: string;
  readonly key: string;
  readonly span: number;
  readonly label?: string;
  readonly sub?: string;
  readonly isModifier?: boolean;
  readonly isDecorative?: boolean;
  readonly rowZone?: KeyboardRowZone | 'space';
}

const MATRIX_ROWS: readonly (readonly MatrixKeyDef[])[] = [
  [
    { id: 'grave', key: '`', span: 4, label: '`', sub: '~', rowZone: 'number' },
    { id: '1', key: '1', span: 4, label: '1', sub: '!', rowZone: 'number' },
    { id: '2', key: '2', span: 4, label: '2', sub: '@', rowZone: 'number' },
    { id: '3', key: '3', span: 4, label: '3', sub: '#', rowZone: 'number' },
    { id: '4', key: '4', span: 4, label: '4', sub: '$', rowZone: 'number' },
    { id: '5', key: '5', span: 4, label: '5', sub: '%', rowZone: 'number' },
    { id: '6', key: '6', span: 4, label: '6', sub: '^', rowZone: 'number' },
    { id: '7', key: '7', span: 4, label: '7', sub: '&', rowZone: 'number' },
    { id: '8', key: '8', span: 4, label: '8', sub: '*', rowZone: 'number' },
    { id: '9', key: '9', span: 4, label: '9', sub: '(', rowZone: 'number' },
    { id: '0', key: '0', span: 4, label: '0', sub: ')', rowZone: 'number' },
    { id: 'minus', key: '-', span: 4, label: '-', sub: '_', rowZone: 'number' },
    { id: 'equal', key: '=', span: 4, label: '=', sub: '+', rowZone: 'number' },
    { id: 'backspace', key: 'backspace', span: 8, label: 'Backspace', isModifier: true, isDecorative: true },
  ],
  [
    { id: 'tab', key: 'tab', span: 6, label: 'Tab', isModifier: true, isDecorative: true },
    { id: 'q', key: 'q', span: 4, label: 'Q', rowZone: 'top' },
    { id: 'w', key: 'w', span: 4, label: 'W', rowZone: 'top' },
    { id: 'e', key: 'e', span: 4, label: 'E', rowZone: 'top' },
    { id: 'r', key: 'r', span: 4, label: 'R', rowZone: 'top' },
    { id: 't', key: 't', span: 4, label: 'T', rowZone: 'top' },
    { id: 'y', key: 'y', span: 4, label: 'Y', rowZone: 'top' },
    { id: 'u', key: 'u', span: 4, label: 'U', rowZone: 'top' },
    { id: 'i', key: 'i', span: 4, label: 'I', rowZone: 'top' },
    { id: 'o', key: 'o', span: 4, label: 'O', rowZone: 'top' },
    { id: 'p', key: 'p', span: 4, label: 'P', rowZone: 'top' },
    { id: 'bracket-l', key: '[', span: 4, label: '[', sub: '{', rowZone: 'top' },
    { id: 'bracket-r', key: ']', span: 4, label: ']', sub: '}', rowZone: 'top' },
    { id: 'backslash', key: '\\', span: 6, label: '\\', sub: '|', rowZone: 'top' },
  ],
  [
    { id: 'caps', key: 'caps', span: 7, label: 'Caps', isModifier: true, isDecorative: true },
    { id: 'a', key: 'a', span: 4, label: 'A', rowZone: 'home' },
    { id: 's', key: 's', span: 4, label: 'S', rowZone: 'home' },
    { id: 'd', key: 'd', span: 4, label: 'D', rowZone: 'home' },
    { id: 'f', key: 'f', span: 4, label: 'F', rowZone: 'home' },
    { id: 'g', key: 'g', span: 4, label: 'G', rowZone: 'home' },
    { id: 'h', key: 'h', span: 4, label: 'H', rowZone: 'home' },
    { id: 'j', key: 'j', span: 4, label: 'J', rowZone: 'home' },
    { id: 'k', key: 'k', span: 4, label: 'K', rowZone: 'home' },
    { id: 'l', key: 'l', span: 4, label: 'L', rowZone: 'home' },
    { id: 'semicolon', key: ';', span: 4, label: ';', sub: ':', rowZone: 'home' },
    { id: 'quote', key: "'", span: 4, label: "'", sub: '"', rowZone: 'home' },
    { id: 'enter', key: 'enter', span: 9, label: 'Enter', isModifier: true, isDecorative: true },
  ],
  [
    { id: 'shift-l', key: 'shift', span: 9, label: 'Shift', isModifier: true },
    { id: 'z', key: 'z', span: 4, label: 'Z', rowZone: 'bottom' },
    { id: 'x', key: 'x', span: 4, label: 'X', rowZone: 'bottom' },
    { id: 'c', key: 'c', span: 4, label: 'C', rowZone: 'bottom' },
    { id: 'v', key: 'v', span: 4, label: 'V', rowZone: 'bottom' },
    { id: 'b', key: 'b', span: 4, label: 'B', rowZone: 'bottom' },
    { id: 'n', key: 'n', span: 4, label: 'N', rowZone: 'bottom' },
    { id: 'm', key: 'm', span: 4, label: 'M', rowZone: 'bottom' },
    { id: 'comma', key: ',', span: 4, label: ',', sub: '<', rowZone: 'bottom' },
    { id: 'dot', key: '.', span: 4, label: '.', sub: '>', rowZone: 'bottom' },
    { id: 'slash', key: '/', span: 4, label: '/', sub: '?', rowZone: 'bottom' },
    { id: 'shift-r', key: 'shift', span: 11, label: 'Shift', isModifier: true },
  ],
  [
    { id: 'ctrl-l', key: 'ctrl', span: 5, label: 'Ctrl', isModifier: true, isDecorative: true },
    { id: 'win', key: 'win', span: 5, label: 'Win', isModifier: true, isDecorative: true },
    { id: 'alt-l', key: 'alt', span: 5, label: 'Alt', isModifier: true, isDecorative: true },
    { id: 'space', key: ' ', span: 25, label: 'Space', isModifier: false, rowZone: 'space' },
    { id: 'alt-r', key: 'alt', span: 5, label: 'Alt', isModifier: true, isDecorative: true },
    { id: 'fn', key: 'fn', span: 5, label: 'Fn', isModifier: true, isDecorative: true },
    { id: 'ctrl-r', key: 'ctrl', span: 5, label: 'Ctrl', isModifier: true, isDecorative: true },
  ],
];

const TONE_STYLES: Readonly<Record<TypingMeterTone, TypingMeterHeatStyle>> = Object.freeze({
  idle: {
    tone: 'idle',
    bg: 'bg-tt-surface dark:bg-tt-surface-3',
    text: 'text-tt-text',
    shadow: 'shadow-[0_2.5px_0_0_var(--tt-meter-idle-shadow)]',
  },
  good: {
    tone: 'good',
    bg: 'bg-tt-meter-good-bg',
    text: 'text-tt-meter-good-fg',
    shadow: 'shadow-[0_2.5px_0_0_var(--tt-meter-good-shadow)]',
  },
  warn: {
    tone: 'warn',
    bg: 'bg-tt-meter-warn-bg',
    text: 'text-tt-meter-warn-fg font-semibold',
    shadow: 'shadow-[0_2.5px_0_0_var(--tt-meter-warn-shadow)]',
  },
  bad: {
    tone: 'bad',
    bg: 'bg-tt-meter-bad-bg',
    text: 'text-tt-meter-bad-fg font-bold',
    shadow: 'shadow-[0_2.5px_0_0_var(--tt-meter-bad-shadow)]',
  },
});

function resolveCellActiveChar(def: MatrixKeyDef, shiftActive: boolean): string {
  if (def.isDecorative || def.isModifier) return def.key;
  if (def.key === ' ') return ' ';
  if (shiftActive) {
    if (def.sub) return def.sub;
    return def.label ?? def.key.toUpperCase();
  }
  return def.key;
}

/**
 * Evaluates keycap semantic tone & high-contrast token classes for a specific lens.
 */
export function resolveTypingMeterCellStyle(
  record: KeyTelemetryRecord | undefined,
  lens: TypingMeterLens,
): TypingMeterHeatStyle {
  if (!record || record.totalAttempts <= 0) {
    return TONE_STYLES.idle;
  }

  switch (lens) {
    case 'mastery': {
      if (record.masteryScore >= 82) return TONE_STYLES.good;
      if (record.masteryScore >= 58) return TONE_STYLES.warn;
      return TONE_STYLES.bad;
    }
    case 'error_rate': {
      if (record.errorRatePct >= 15) return TONE_STYLES.bad;
      if (record.errorRatePct >= 5) return TONE_STYLES.warn;
      return TONE_STYLES.good;
    }
    case 'latency': {
      if (record.avgLatencyMs <= LATENCY_FAST_MS) return TONE_STYLES.good;
      if (record.avgLatencyMs <= LATENCY_SLOW_MS) return TONE_STYLES.warn;
      return TONE_STYLES.bad;
    }
  }
}

/**
 * Formats the micro telemetry badge shown on the lower face of each mechanical keycap.
 */
export function formatTypingMeterCellBadge(
  record: KeyTelemetryRecord | undefined,
  lens: TypingMeterLens,
): string {
  if (!record || record.totalAttempts <= 0) return '-';
  switch (lens) {
    case 'mastery':
      return `${Math.round(record.masteryScore)}`;
    case 'error_rate':
      return `${record.errorRatePct}%`;
    case 'latency':
      return `${record.avgLatencyMs}ms`;
  }
}

/**
 * Pure builder producing 5 rows (60-col grid) of mechanical keycaps styled
 * according to the active TypingMeter diagnostic lens and Shift state.
 */
export function buildTypingMeterKeyboardRows(
  recordsByChar: Readonly<Record<string, KeyTelemetryRecord>>,
  lens: TypingMeterLens,
  shiftActive: boolean,
  layout: KeyboardLayoutDef = DEFAULT_KEYBOARD_LAYOUT,
): readonly (readonly TypingMeterKeyCell[])[] {
  return MATRIX_ROWS.map((row) =>
    row.map((def) => {
      const isDecorative = def.isDecorative ?? false;
      const isModifier = def.isModifier ?? false;
      const isShift = def.key === 'shift';
      const isSpace = def.key === ' ';
      const activeChar = resolveCellActiveChar(def, shiftActive);
      const isInteractiveChar = !isDecorative && !isModifier;
      const record = isInteractiveChar ? recordsByChar[activeChar] : undefined;

      const displayLabel =
        isModifier || isDecorative
          ? (def.label ?? def.key)
          : isSpace
            ? (def.label ?? 'Space')
            : shiftActive
              ? activeChar
              : (def.label ?? activeChar.toUpperCase());

      return {
        id: def.id,
        key: def.key,
        activeChar,
        displayLabel,
        sub: def.sub,
        span: def.span,
        isModifier,
        isDecorative,
        isShift,
        isSpace,
        fingerGroup: isInteractiveChar
          ? resolveFingerGroupForChar(activeChar, layout)
          : null,
        rowZone: isInteractiveChar
          ? (def.rowZone ?? resolveKeyRowZone(activeChar))
          : null,
        style: isInteractiveChar
          ? resolveTypingMeterCellStyle(record, lens)
          : TONE_STYLES.idle,
        badgeText: isInteractiveChar
          ? formatTypingMeterCellBadge(record, lens)
          : '',
        hasData: Boolean(record && record.totalAttempts > 0),
      };
    }),
  );
}
