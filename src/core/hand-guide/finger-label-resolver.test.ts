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

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { KeyboardLayoutDef } from './finger-map';
import type { HandVisualState } from './hand-state';
import {
  formatKeyDisplayGlyph,
  resolveFingerLabelSpec,
  resolveHomeKeyLabel,
  resolvePressedKeyGlyph,
  type FingerLabelNamesMap,
} from './finger-label-resolver';

const layoutPath = path.resolve(
  __dirname,
  '../../../content-packs/keyboard-layouts/qwerty-us.json',
);
const qwertyLayout = JSON.parse(fs.readFileSync(layoutPath, 'utf-8')) as KeyboardLayoutDef;

const idFingerNames: FingerLabelNamesMap = {
  full: {
    l_pinky: 'KLK',
    l_ring: 'MNS',
    l_middle: 'TGH',
    l_index: 'TLJ',
    l_thumb: 'JMP',
    r_thumb: 'JMP',
    r_index: 'TLJ',
    r_middle: 'TGH',
    r_ring: 'MNS',
    r_pinky: 'KLK',
  },
  compact: {
    l_pinky: 'K',
    l_ring: 'M',
    l_middle: 'T',
    l_index: 'J',
    l_thumb: 'B',
    r_thumb: 'B',
    r_index: 'J',
    r_middle: 'T',
    r_ring: 'M',
    r_pinky: 'K',
  },
};

function makeState(overrides: Partial<HandVisualState> = {}): HandVisualState {
  return {
    fingerStates: {
      l_pinky: 'idle',
      l_ring: 'idle',
      l_middle: 'idle',
      l_index: 'idle',
      l_thumb: 'idle',
      r_thumb: 'idle',
      r_index: 'idle',
      r_middle: 'idle',
      r_ring: 'idle',
      r_pinky: 'idle',
    },
    targetChar: null,
    isSuspended: false,
    ...overrides,
  };
}

describe('Smart Finger Label Resolver (Classic Hand Guide Stage 3)', () => {
  it('formats special typing glyphs cleanly', () => {
    expect(formatKeyDisplayGlyph(' ')).toBe('␣');
    expect(formatKeyDisplayGlyph('\n')).toBe('↵');
    expect(formatKeyDisplayGlyph('\t')).toBe('⇥');
    expect(formatKeyDisplayGlyph('Shift')).toBe('⇧');
    expect(formatKeyDisplayGlyph('Backspace')).toBe('⌫');
    expect(formatKeyDisplayGlyph('q')).toBe('Q');
    expect(formatKeyDisplayGlyph('!')).toBe('!');
  });

  it('derives home-row anchors dynamically from KeyboardLayoutDef', () => {
    expect(resolveHomeKeyLabel('l_pinky', qwertyLayout)).toBe('A');
    expect(resolveHomeKeyLabel('l_index', qwertyLayout)).toBe('F');
    expect(resolveHomeKeyLabel('r_index', qwertyLayout)).toBe('J');
    expect(resolveHomeKeyLabel('r_pinky', qwertyLayout)).toBe(';');
    expect(resolveHomeKeyLabel('r_thumb', qwertyLayout)).toBe('␣');
  });

  it('hides all labels in blank legendStyle', () => {
    const res = resolveFingerLabelSpec({
      fingerId: 'l_index',
      state: 'target',
      legendStyle: 'blank',
      visualState: makeState({ targetChar: 'f' }),
      scale: 1.0,
      layout: qwertyLayout,
    });
    expect(res.visible).toBe(false);
    expect(res.text).toBe('');
  });

  it('distinguishes target vs shift_target in dynamic mode (no duplicate target char)', () => {
    const vs = makeState({
      targetChar: 'Q',
      fingerStates: {
        ...makeState().fingerStates,
        l_pinky: 'target',
        r_pinky: 'shift_target',
      },
    });

    const targetSpec = resolveFingerLabelSpec({
      fingerId: 'l_pinky',
      state: 'target',
      legendStyle: 'dynamic',
      visualState: vs,
      scale: 1.0,
      layout: qwertyLayout,
    });
    expect(targetSpec).toMatchObject({ visible: true, text: 'Q', tone: 'target' });

    const shiftSpec = resolveFingerLabelSpec({
      fingerId: 'r_pinky',
      state: 'shift_target',
      legendStyle: 'dynamic',
      visualState: vs,
      scale: 1.0,
      layout: qwertyLayout,
    });
    expect(shiftSpec).toMatchObject({ visible: true, text: '⇧', tone: 'shift' });
  });

  it('shows pressed key glyph in dynamic + react mode via pressedLabels', () => {
    const vs = makeState({
      targetChar: null,
      pressedLabels: { r_index: 'J', l_middle: 'E' },
    });

    const okSpec = resolveFingerLabelSpec({
      fingerId: 'r_index',
      state: 'pressed',
      legendStyle: 'dynamic',
      visualState: vs,
      scale: 1.0,
      layout: qwertyLayout,
    });
    expect(okSpec).toMatchObject({ visible: true, text: 'J', tone: 'pressed' });

    const errSpec = resolveFingerLabelSpec({
      fingerId: 'l_middle',
      state: 'pressed_error',
      legendStyle: 'dynamic',
      visualState: vs,
      scale: 1.0,
      layout: qwertyLayout,
    });
    expect(errSpec).toMatchObject({ visible: true, text: 'E', tone: 'error' });
  });

  it('shows reach transition in keys mode at standard scale and compacts at tight scale', () => {
    const vs = makeState({ targetChar: 'r' });

    const standard = resolveFingerLabelSpec({
      fingerId: 'l_index',
      state: 'target',
      legendStyle: 'keys',
      visualState: vs,
      scale: 1.0,
      layout: qwertyLayout,
    });
    expect(standard).toMatchObject({ visible: true, text: 'F→R', tone: 'target', isCompact: false });

    const tight = resolveFingerLabelSpec({
      fingerId: 'l_index',
      state: 'target',
      legendStyle: 'keys',
      visualState: vs,
      scale: 0.65,
      layout: qwertyLayout,
    });
    expect(tight).toMatchObject({ visible: true, text: 'R', tone: 'target', isCompact: true });
  });

  it('switches localized finger_name labels to compact tokens below 0.78x', () => {
    const vs = makeState();

    const full = resolveFingerLabelSpec({
      fingerId: 'l_index',
      state: 'idle',
      legendStyle: 'finger_name',
      visualState: vs,
      scale: 1.0,
      fingerNames: idFingerNames,
    });
    expect(full).toMatchObject({ visible: true, text: 'TLJ', isCompact: false });

    const compact = resolveFingerLabelSpec({
      fingerId: 'l_index',
      state: 'idle',
      legendStyle: 'finger_name',
      visualState: vs,
      scale: 0.6,
      fingerNames: idFingerNames,
    });
    expect(compact).toMatchObject({ visible: true, text: 'J', isCompact: true });
  });

  it('resolves physical KeyboardEvent code/key fallback cleanly', () => {
    expect(resolvePressedKeyGlyph('ShiftRight', 'Shift', qwertyLayout)).toBe('⇧');
    expect(resolvePressedKeyGlyph('Enter', 'Enter', qwertyLayout)).toBe('↵');
    expect(resolvePressedKeyGlyph('Space', ' ', qwertyLayout)).toBe('␣');
    expect(resolvePressedKeyGlyph('KeyF', undefined, qwertyLayout)).toBe('F');
  });
});
