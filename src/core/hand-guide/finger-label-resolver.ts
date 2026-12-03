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
 * Smart & Responsive Finger Label Resolver (Stage 3 of Classic Hand Guide UNIX Pipeline).
 * Pure headless module — zero Svelte, DOM, or store dependencies.
 */

import type { FingerId, KeyboardLayoutDef } from './finger-map';
import type {
  HandGuideLegendStyle,
  HandVisualState,
  VisualFingerState,
} from './hand-state';

export type FingerLabelTone = 'idle' | 'target' | 'shift' | 'pressed' | 'error';

export interface FingerLabelNamesMap {
  readonly full: Readonly<Record<FingerId, string>>;
  readonly compact: Readonly<Record<FingerId, string>>;
}

export interface FingerLabelSpec {
  readonly fingerId: FingerId;
  readonly visible: boolean;
  readonly text: string;
  readonly tone: FingerLabelTone;
  readonly isCompact: boolean;
}

export const COMPACT_LABEL_SCALE_THRESHOLD = 0.78;
export const TRANSITION_LABEL_SCALE_THRESHOLD = 0.9;

const HOME_KEY_CODES: Readonly<Record<FingerId, string>> = {
  l_pinky: 'KeyA',
  l_ring: 'KeyS',
  l_middle: 'KeyD',
  l_index: 'KeyF',
  l_thumb: 'Space',
  r_thumb: 'Space',
  r_index: 'KeyJ',
  r_middle: 'KeyK',
  r_ring: 'KeyL',
  r_pinky: 'Semicolon',
};

const FALLBACK_HOME_KEYS: Readonly<Record<FingerId, string>> = {
  l_pinky: 'A',
  l_ring: 'S',
  l_middle: 'D',
  l_index: 'F',
  l_thumb: '␣',
  r_thumb: '␣',
  r_index: 'J',
  r_middle: 'K',
  r_ring: 'L',
  r_pinky: ';',
};

const DEFAULT_FINGER_NAMES: FingerLabelNamesMap = {
  full: {
    l_pinky: 'PNK',
    l_ring: 'RNG',
    l_middle: 'MID',
    l_index: 'IDX',
    l_thumb: 'THM',
    r_thumb: 'THM',
    r_index: 'IDX',
    r_middle: 'MID',
    r_ring: 'RNG',
    r_pinky: 'PNK',
  },
  compact: {
    l_pinky: 'P',
    l_ring: 'R',
    l_middle: 'M',
    l_index: 'I',
    l_thumb: 'T',
    r_thumb: 'T',
    r_index: 'I',
    r_middle: 'M',
    r_ring: 'R',
    r_pinky: 'P',
  },
};

/**
 * Formats any typing character or KeyboardEvent.key into a clean, compact,
 * unambiguous single-glyph or short keycap token suitable for a finger badge.
 */
export function formatKeyDisplayGlyph(raw: string | null | undefined): string {
  if (!raw) return '';
  if (raw === ' ' || raw === 'Space' || raw === 'Spacebar') return '␣';
  if (raw === '\n' || raw === '\r' || raw === 'Enter') return '↵';
  if (raw === '\t' || raw === 'Tab') return '⇥';
  if (raw === 'Shift' || raw === 'ShiftLeft' || raw === 'ShiftRight') return '⇧';
  if (raw === 'Backspace') return '⌫';
  if (raw === 'CapsLock') return '⇪';
  if (raw === 'Escape') return '⎋';
  if (raw.length === 1) {
    return raw >= 'a' && raw <= 'z' ? raw.toUpperCase() : raw;
  }
  return raw.slice(0, 3).toUpperCase();
}

/**
 * Resolves the home-row anchor label for a finger from a KeyboardLayoutDef,
 * falling back cleanly to canonical QWERTY anchors.
 */
export function resolveHomeKeyLabel(
  fingerId: FingerId,
  layout?: KeyboardLayoutDef,
): string {
  if (fingerId === 'l_thumb' || fingerId === 'r_thumb') return '␣';
  if (layout) {
    const code = HOME_KEY_CODES[fingerId];
    const match = layout.keys.find((k) => k.code === code);
    if (match) {
      return formatKeyDisplayGlyph(match.base);
    }
  }
  return FALLBACK_HOME_KEYS[fingerId];
}

/**
 * Maps a raw keyboard event code/key to a clean display glyph for react/dynamic press tracking.
 */
export function resolvePressedKeyGlyph(
  code: string,
  pressedKey?: string,
  layout?: KeyboardLayoutDef,
): string {
  if (pressedKey && pressedKey !== 'Unidentified' && pressedKey !== 'Dead' && pressedKey !== 'Process') {
    const formatted = formatKeyDisplayGlyph(pressedKey);
    if (formatted) return formatted;
  }
  if (code === 'ShiftLeft' || code === 'ShiftRight') return '⇧';
  if (code === 'Enter') return '↵';
  if (code === 'Backspace') return '⌫';
  if (code === 'Tab') return '⇥';
  if (code === 'CapsLock') return '⇪';
  if (code === 'Space') return '␣';
  if (layout) {
    const match = layout.keys.find((k) => k.code === code);
    if (match) return formatKeyDisplayGlyph(match.base);
  }
  return '';
}

export function resolveFingerLabelTone(state: VisualFingerState): FingerLabelTone {
  switch (state) {
    case 'target':
      return 'target';
    case 'shift_target':
      return 'shift';
    case 'pressed':
      return 'pressed';
    case 'pressed_error':
      return 'error';
    case 'idle':
    default:
      return 'idle';
  }
}

export interface ResolveFingerLabelInput {
  readonly fingerId: FingerId;
  readonly state: VisualFingerState;
  readonly legendStyle: HandGuideLegendStyle;
  readonly visualState: HandVisualState;
  readonly scale: number;
  readonly layout?: KeyboardLayoutDef;
  readonly fingerNames?: FingerLabelNamesMap;
}

/**
 * Pure smart resolver for a single finger's badge label, tone, visibility, and compact mode.
 */
export function resolveFingerLabelSpec(input: ResolveFingerLabelInput): FingerLabelSpec {
  const { fingerId, state, legendStyle, visualState, scale, layout } = input;
  const isCompact = scale < COMPACT_LABEL_SCALE_THRESHOLD;
  const tone = resolveFingerLabelTone(state);

  if (legendStyle === 'blank') {
    return { fingerId, visible: false, text: '', tone, isCompact };
  }

  if (legendStyle === 'finger_name') {
    const names = input.fingerNames ?? DEFAULT_FINGER_NAMES;
    const text = isCompact ? names.compact[fingerId] : names.full[fingerId];
    return {
      fingerId,
      visible: text.length > 0,
      text,
      tone,
      isCompact,
    };
  }

  if (legendStyle === 'keys') {
    const home = resolveHomeKeyLabel(fingerId, layout);

    if (state === 'shift_target') {
      return { fingerId, visible: true, text: '⇧', tone, isCompact };
    }

    if (state === 'target') {
      const targetGlyph = formatKeyDisplayGlyph(visualState.targetChar);
      if (targetGlyph && targetGlyph !== home) {
        const text =
          scale >= TRANSITION_LABEL_SCALE_THRESHOLD ? `${home}→${targetGlyph}` : targetGlyph;
        return { fingerId, visible: true, text, tone, isCompact };
      }
    }

    if (state === 'pressed' || state === 'pressed_error') {
      const pressedGlyph = formatKeyDisplayGlyph(visualState.pressedLabels?.[fingerId]);
      if (pressedGlyph && pressedGlyph !== home) {
        const text =
          scale >= TRANSITION_LABEL_SCALE_THRESHOLD ? `${home}·${pressedGlyph}` : pressedGlyph;
        return { fingerId, visible: true, text, tone, isCompact };
      }
    }

    return { fingerId, visible: home.length > 0, text: home, tone, isCompact };
  }

  // legendStyle === 'dynamic'
  if (state === 'shift_target') {
    return { fingerId, visible: true, text: '⇧', tone, isCompact };
  }

  if (state === 'target') {
    const targetGlyph = formatKeyDisplayGlyph(visualState.targetChar);
    return {
      fingerId,
      visible: targetGlyph.length > 0,
      text: targetGlyph,
      tone,
      isCompact,
    };
  }

  if (state === 'pressed' || state === 'pressed_error') {
    const pressedGlyph =
      formatKeyDisplayGlyph(visualState.pressedLabels?.[fingerId]) ||
      formatKeyDisplayGlyph(visualState.targetChar);
    return {
      fingerId,
      visible: pressedGlyph.length > 0,
      text: pressedGlyph,
      tone,
      isCompact,
    };
  }

  return { fingerId, visible: false, text: '', tone: 'idle', isCompact };
}
