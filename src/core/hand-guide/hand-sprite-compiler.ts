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
 * Pure Headless ASCII Hand Sprite Compiler (Stage 2 of Classic Hand Guide UNIX Pipeline).
 * Zero DOM/Svelte dependencies. Compiles and mirrors all 3 Classic style packs once at
 * module initialization so runtime typing lookups are O(1) with zero heap allocation.
 */

import type { FingerId } from './finger-map';
import type { HandGuideStyle, VisualFingerState } from './hand-state';
import type { FingerSprite, HandSpritePack } from './sprite';
import robotPackRaw from './sprites/robot-v0.json';
import minimalPackRaw from './sprites/minimal-v0.json';
import cyberPackRaw from './sprites/cyber-v0.json';

export type FingerPoseKey = 'normal' | 'target' | 'pressed';

export const LEFT_HAND_FINGER_ORDER: readonly FingerId[] = [
  'l_pinky',
  'l_ring',
  'l_middle',
  'l_index',
  'l_thumb',
] as const;

export const RIGHT_HAND_FINGER_ORDER: readonly FingerId[] = [
  'r_thumb',
  'r_index',
  'r_middle',
  'r_ring',
  'r_pinky',
] as const;

export interface CompiledFingerSprite {
  readonly normal: string;
  readonly target: string;
  readonly pressed: string;
  /** Negative bottom margin in `em` when the digit anchors into a lower palm cutout. */
  readonly dropEm: string | undefined;
  /** Horizontal character width of this digit column. */
  readonly colWidthCh: number;
  /** Distance from the top of the finger stage down to this digit's resting tip (`em`). */
  readonly restingTipTopEm: number;
  /** Distance from the top of the finger stage down to this digit's extended target tip (`em`). */
  readonly targetTipTopEm: number;
}

export interface CompiledHandSide {
  readonly side: 'left' | 'right';
  readonly order: readonly FingerId[];
  readonly palm: string;
}

export interface CompiledHandPack {
  readonly style: HandGuideStyle;
  readonly fingers: Readonly<Record<FingerId, CompiledFingerSprite>>;
  readonly hands: readonly [CompiledHandSide, CompiledHandSide];
  readonly rowsAboveBaseline: number;
  readonly palmRows: number;
  readonly handCols: number;
  readonly fingerRowHeightEm: string;
}

/**
 * Single Source of Truth for Classic HandGuide canonical dimensions at `size = 1.0`.
 * Consumed by both `HandGuide.svelte` CSS metrics and `arena-layout-budget.ts`.
 *
 * Math at baseFontPx = 6px (`leading-none` = 6px/row, monospace advance ~3.6px/col):
 * - 18 rows above baseline + 10 palm rows = 28 rows * 6px = 168px
 * - Dedicated top label arc headroom = 24px -> 192px exact total base height
 * - Single hand 56 cols * 3.6px = 201.6px + safe padding -> 216px
 * - Pair width = 201.6px * 2 + 28px gap + safe padding -> 460px
 */
export const CLASSIC_HAND_GUIDE_METRICS = {
  baseFontPx: 6,
  labelHeadroomPx: 24,
  baseHeightPx: 192,
  singleWidthPx: 216,
  pairWidthPx: 460,
} as const;

const MIRROR_GLYPH_MAP: Readonly<Record<string, string>> = {
  '/': '\\',
  '\\': '/',
  '[': ']',
  ']': '[',
};

/**
 * Deterministically mirrors one ASCII line horizontally (left hand -> right hand),
 * reversing character order and swapping directional slash/bracket glyphs.
 */
export function mirrorAsciiLine(line: string): string {
  let out = '';
  for (let i = line.length - 1; i >= 0; i--) {
    const ch = line[i] ?? '';
    out += MIRROR_GLYPH_MAP[ch] ?? ch;
  }
  return out;
}

function mirrorAsciiLines(lines?: readonly string[]): readonly string[] | undefined {
  return lines ? lines.map(mirrorAsciiLine) : undefined;
}

function buildRightFingers(pack: HandSpritePack): Record<string, FingerSprite> {
  if (!pack.mirrorRight && pack.rightFingers) {
    return pack.rightFingers;
  }
  const out: Record<string, FingerSprite> = {};
  for (const [id, sprite] of Object.entries(pack.leftFingers)) {
    out[`r_${id.slice(2)}`] = {
      normal: sprite.normal.map(mirrorAsciiLine),
      target: mirrorAsciiLines(sprite.target),
      pressed: mirrorAsciiLines(sprite.pressed),
      offsetY: sprite.offsetY,
    };
  }
  return out;
}

/**
 * Compiles a raw sprite pack JSON into pre-joined immutable pose strings and
 * zero-CLS geometry metrics.
 */
export function compileHandSpritePack(
  style: HandGuideStyle,
  pack: HandSpritePack,
): CompiledHandPack {
  const rightFingers = buildRightFingers(pack);
  const rightPalm =
    !pack.mirrorRight && pack.rightPalm
      ? pack.rightPalm
      : pack.leftPalm.map(mirrorAsciiLine);

  const rawByFinger: Record<string, FingerSprite> = {
    ...pack.leftFingers,
    ...rightFingers,
  };

  let rowsAboveBaseline = 1;
  for (const id of [...LEFT_HAND_FINGER_ORDER, ...RIGHT_HAND_FINGER_ORDER]) {
    const raw = rawByFinger[id];
    if (!raw) continue;
    const offsetY = raw.offsetY ?? 0;
    for (const lines of [raw.normal, raw.target, raw.pressed]) {
      if (lines) {
        rowsAboveBaseline = Math.max(rowsAboveBaseline, lines.length - offsetY);
      }
    }
  }

  const compiledFingers = {} as Record<FingerId, CompiledFingerSprite>;
  for (const id of [...LEFT_HAND_FINGER_ORDER, ...RIGHT_HAND_FINGER_ORDER]) {
    const raw = rawByFinger[id];
    if (!raw) continue;
    const offsetY = raw.offsetY ?? 0;
    const normalJoined = raw.normal.join('\n');
    const targetLines = raw.target ?? raw.normal;
    const pressedLines = raw.pressed ?? raw.normal;
    const normalAbove = raw.normal.length - offsetY;
    const targetAbove = targetLines.length - offsetY;

    compiledFingers[id] = {
      normal: normalJoined,
      target: targetLines.join('\n'),
      pressed: pressedLines.join('\n'),
      dropEm: offsetY > 0 ? `-${offsetY}em` : undefined,
      colWidthCh: raw.normal[0]?.length ?? 0,
      restingTipTopEm: Math.max(0, rowsAboveBaseline - normalAbove),
      targetTipTopEm: Math.max(0, rowsAboveBaseline - targetAbove),
    };
  }

  const hands: readonly [CompiledHandSide, CompiledHandSide] = [
    {
      side: 'left',
      order: LEFT_HAND_FINGER_ORDER,
      palm: pack.leftPalm.join('\n'),
    },
    {
      side: 'right',
      order: RIGHT_HAND_FINGER_ORDER,
      palm: rightPalm.join('\n'),
    },
  ];

  return {
    style,
    fingers: compiledFingers,
    hands,
    rowsAboveBaseline,
    palmRows: pack.leftPalm.length,
    handCols: pack.leftPalm[0]?.length ?? 0,
    fingerRowHeightEm: `${rowsAboveBaseline.toFixed(2)}em`,
  };
}

const COMPILED_PACKS: Readonly<Record<HandGuideStyle, CompiledHandPack>> = {
  robot: compileHandSpritePack('robot', robotPackRaw as unknown as HandSpritePack),
  minimal: compileHandSpritePack('minimal', minimalPackRaw as unknown as HandSpritePack),
  cyber: compileHandSpritePack('cyber', cyberPackRaw as unknown as HandSpritePack),
};

/** O(1) lookup for a pre-compiled Classic ASCII Hand Guide pack by style. */
export function getCompiledHandPack(style: HandGuideStyle): CompiledHandPack {
  return COMPILED_PACKS[style] ?? COMPILED_PACKS.robot;
}

/** Resolves mechanical/anatomical finger pose key from visual state. */
export function resolveFingerPoseKey(state: VisualFingerState): FingerPoseKey {
  if (state === 'pressed' || state === 'pressed_error') return 'pressed';
  if (state === 'target' || state === 'shift_target') return 'target';
  return 'normal';
}

/** O(1) zero-allocation sprite string selector for hot-path rendering. */
export function selectFingerPoseSprite(
  pack: CompiledHandPack,
  finger: FingerId,
  state: VisualFingerState,
): string {
  const entry = pack.fingers[finger];
  return entry ? entry[resolveFingerPoseKey(state)] : '';
}
