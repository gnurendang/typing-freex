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
 * Stage 2 — Pure Headless 7-Geometry Keycap Coordinate & 10-Finger Pose Solver.
 * Zero DOM, SVG path string, ASCII character, or Svelte dependencies (UNIX Rule of Separation).
 *
 * Computes exact keycap center coordinates in unit measurements (`u`, where 1u = `--km-unit`
 * and `GAP_U = 3/26` matching Keymap.svelte) across all 7 physical keyboard geometries
 * (`staggered`, `alice`, `matrix`, `split`, `split_matrix`, `steno`, `steno_matrix`) and
 * 3 scopes (`full`, `minimal_numrow`, `minimal`), then derives proportional human joint kinematics.
 */

import type { FingerId, KeyboardLayoutDef } from '../../hand-guide/finger-map';
import { hintForChar } from '../../hand-guide/finger-map';
import type { HandVisualState, VisualFingerState } from '../../hand-guide/hand-state';
import {
  DEFAULT_KEYBOARD_LAYOUT,
  STENO_KEYS,
  STENO_MATRIX_LEFT,
  STENO_MATRIX_RIGHT,
  buildKeymapRows,
  getGeometryInfo,
  resolveNextKeyCode,
  type KeymapShowKeys,
  type KeymapStyle,
} from '../../keymap/keymap-geometry';
import {
  CALM_GLIDE_MIN_REACH_U,
  FINGER_WIDTH_U,
  IDLE_TIP_OFFSET_Y_U,
  KEYMAP_GAP_RATIO,
  MCP_ARCH_OFFSET_Y_U,
  PALM_ANATOMY_U,
  PHALANX_RATIOS,
} from './hand-proportions';

export { KEYMAP_GAP_RATIO, PHALANX_RATIOS };

export interface UnitBox {
  readonly cx: number;
  readonly cy: number;
  readonly widthU: number;
  readonly heightU: number;
  readonly half?: 'left' | 'right';
}

export interface KeycapUnitLayoutMap {
  readonly totalWidthU: number;
  readonly totalHeightU: number;
  readonly rowCount: number;
  readonly splitGapU: number;
  readonly leftHalfWidthU: number;
  readonly rightHalfOriginXU: number;
  readonly rightHalfWidthU: number;
  readonly topPaddingU: number;
  readonly bottomPaddingU: number;
  readonly keys: Readonly<Record<string, UnitBox>>;
}

export interface FingerOverlayPose {
  readonly fingerId: FingerId;
  readonly state: VisualFingerState;
  readonly isHighlighted: boolean;
  readonly homeXU: number;
  readonly homeYU: number;
  readonly cmcXU: number;
  readonly cmcYU: number;
  /** Stationary anatomical MCP knuckle anchor (zero-wobble base for palm & finger labels). */
  readonly baseKnuckleXU: number;
  readonly baseKnuckleYU: number;
  readonly knuckleXU: number;
  readonly knuckleYU: number;
  readonly jointXU: number;
  readonly jointYU: number;
  readonly dipXU: number;
  readonly dipYU: number;
  readonly tipXU: number;
  readonly tipYU: number;
  readonly fingerWidthU: number;
  readonly lengthU: number;
  readonly angleDeg: number;
  readonly reachDeltaU: number;
}

export interface HandSideOverlayPose {
  readonly side: 'left' | 'right';
  readonly rotationDeg: number;
  readonly originXU: number;
  readonly originYU: number;
  readonly palmCenterXU: number;
  readonly palmCenterYU: number;
  readonly carpalCenterXU: number;
  readonly carpalCenterYU: number;
  readonly wristLeftXU: number;
  readonly wristRightXU: number;
  readonly wristBottomYU: number;
  readonly ulnarStyloidXU: number;
  readonly ulnarStyloidYU: number;
  readonly radialStyloidXU: number;
  readonly radialStyloidYU: number;
  readonly hypothenarCrestXU: number;
  readonly hypothenarCrestYU: number;
  readonly thenarCrestXU: number;
  readonly thenarCrestYU: number;
  readonly fingers: readonly FingerOverlayPose[];
}

export interface HandOverlayGeometryResult {
  readonly layoutMap: KeycapUnitLayoutMap;
  readonly leftHand: HandSideOverlayPose;
  readonly rightHand: HandSideOverlayPose;
  readonly totalViewHeightU: number;
}

export interface HandOverlayViewBox {
  readonly xU: number;
  readonly yU: number;
  readonly widthU: number;
  readonly heightU: number;
  readonly viewBoxAttr: string;
}

const LEFT_FINGERS: readonly FingerId[] = [
  'l_pinky',
  'l_ring',
  'l_middle',
  'l_index',
  'l_thumb',
] as const;

const RIGHT_FINGERS: readonly FingerId[] = [
  'r_thumb',
  'r_index',
  'r_middle',
  'r_ring',
  'r_pinky',
] as const;

const HOME_KEY_BY_FINGER: Readonly<Record<FingerId, string>> = {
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

const STEP = 1 + KEYMAP_GAP_RATIO;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function spanWidthU(units: number): number {
  return units * STEP - KEYMAP_GAP_RATIO;
}

function advanceX(startU: number, widthU: number): number {
  return startU + widthU * STEP;
}

function centerOf(
  xStartU: number,
  widthU: number,
  rowVisualIdx: number,
  rowSpan = 1,
  topPadU = 0,
): Omit<UnitBox, 'half'> {
  const w = spanWidthU(widthU);
  const h = spanWidthU(rowSpan);
  return {
    cx: xStartU + w / 2,
    cy: topPadU + rowVisualIdx * STEP + h / 2,
    widthU,
    heightU: rowSpan,
  };
}

function buildStaggeredMap(
  layout: KeyboardLayoutDef,
  showKeys: KeymapShowKeys,
): KeycapUnitLayoutMap {
  const rows = buildKeymapRows(layout, 'staggered', showKeys);
  const keys: Record<string, UnitBox> = {};
  const isFull = showKeys === 'full';
  let maxRight = 0;

  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const row = rows[rIdx]!;
    let x = row.offsetU * STEP;

    if (isFull) {
      if (row.rowIndex === 1) {
        keys['Tab'] = centerOf(x, 1.5, rIdx);
        x = advanceX(x, 1.5);
      } else if (row.rowIndex === 2) {
        keys['CapsLock'] = centerOf(x, 1.75, rIdx);
        x = advanceX(x, 1.75);
      } else if (row.rowIndex === 3) {
        keys['ShiftLeft'] = centerOf(x, 2.25, rIdx);
        x = advanceX(x, 2.25);
      }
    }

    for (const k of row.keys) {
      const w = k.code === 'Backslash' && isFull ? 1.5 : 1;
      keys[k.code] = centerOf(x, w, rIdx);
      x = advanceX(x, w);
    }

    if (isFull) {
      if (row.rowIndex === 0) {
        keys['Backspace'] = centerOf(x, 2.0, rIdx);
        x = advanceX(x, 2.0);
      } else if (row.rowIndex === 2) {
        keys['Enter'] = centerOf(x, 2.25, rIdx);
        x = advanceX(x, 2.25);
      } else if (row.rowIndex === 3) {
        keys['ShiftRight'] = centerOf(x, 2.75, rIdx);
        x = advanceX(x, 2.75);
      }
    }

    maxRight = Math.max(maxRight, x - KEYMAP_GAP_RATIO);
  }

  const spaceRowIdx = rows.length;
  if (isFull) {
    let x = 0;
    const mods = [
      ['ControlLeft', 1.25],
      ['MetaLeft', 1.25],
      ['AltLeft', 1.25],
      ['Space', 6.25],
      ['AltRight', 1.25],
      ['MetaRight', 1.25],
      ['ContextMenu', 1.25],
      ['ControlRight', 1.25],
    ] as const;
    for (const [code, w] of mods) {
      keys[code] = centerOf(x, w, spaceRowIdx);
      x = advanceX(x, w);
    }
    maxRight = Math.max(maxRight, x - KEYMAP_GAP_RATIO);
  } else {
    const spaceOffset = showKeys === 'minimal_numrow' ? 2.75 : 2.25;
    const x = spaceOffset * STEP;
    keys['Space'] = centerOf(x, 6.25, spaceRowIdx);
    maxRight = Math.max(maxRight, x + spanWidthU(6.25));
  }

  const rowCount = rows.length + 1;
  return {
    totalWidthU: maxRight,
    totalHeightU: spanWidthU(rowCount),
    rowCount,
    splitGapU: 0,
    leftHalfWidthU: maxRight,
    rightHalfOriginXU: 0,
    rightHalfWidthU: maxRight,
    topPaddingU: 0,
    bottomPaddingU: 0,
    keys,
  };
}

function buildMatrixMap(
  layout: KeyboardLayoutDef,
  showKeys: KeymapShowKeys,
): KeycapUnitLayoutMap {
  const rows = buildKeymapRows(layout, 'matrix', showKeys);
  const keys: Record<string, UnitBox> = {};
  const isFull = showKeys === 'full';
  const cols = isFull ? 12 : 10;
  const totalWidthU = spanWidthU(cols);

  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const row = rows[rIdx]!;
    let x = 0;

    if (isFull) {
      const leftOuter =
        row.rowIndex === 0
          ? 'Backquote'
          : row.rowIndex === 1
            ? 'Tab'
            : row.rowIndex === 2
              ? 'Escape'
              : 'ShiftLeft';
      keys[leftOuter] = centerOf(x, 1, rIdx);
      x = advanceX(x, 1);
    }

    for (const k of row.keys) {
      keys[k.code] = centerOf(x, 1, rIdx);
      x = advanceX(x, 1);
    }

    if (isFull) {
      const rightOuter =
        row.rowIndex === 0
          ? 'Backspace'
          : row.rowIndex === 1
            ? 'BracketLeft'
            : row.rowIndex === 2
              ? 'Quote'
              : 'Enter';
      keys[rightOuter] = centerOf(x, 1, rIdx);
    }
  }

  const spaceRowIdx = rows.length;
  if (isFull) {
    let x = 0;
    const bottomMods = [
      ['ControlLeft', 1],
      ['MetaLeft', 1],
      ['AltLeft', 1],
      ['Space', 6],
      ['AltRight', 1],
      ['_blank', 1],
      ['ControlRight', 1],
    ] as const;
    for (const [code, w] of bottomMods) {
      if (code !== '_blank') {
        keys[code] = centerOf(x, w, spaceRowIdx);
      }
      x = advanceX(x, w);
    }
  } else {
    const x = 3 * STEP;
    keys['Space'] = centerOf(x, 4, spaceRowIdx);
  }

  const rowCount = rows.length + 1;
  return {
    totalWidthU,
    totalHeightU: spanWidthU(rowCount),
    rowCount,
    splitGapU: 0,
    leftHalfWidthU: totalWidthU,
    rightHalfOriginXU: 0,
    rightHalfWidthU: totalWidthU,
    topPaddingU: 0,
    bottomPaddingU: 0,
    keys,
  };
}

function buildSplitOrAliceMap(
  layout: KeyboardLayoutDef,
  style: Extract<KeymapStyle, 'split' | 'split_matrix' | 'alice'>,
  showKeys: KeymapShowKeys,
): KeycapUnitLayoutMap {
  const geom = getGeometryInfo(style);
  const rows = buildKeymapRows(layout, style, showKeys);
  const isFull = showKeys === 'full';
  const isNumrow = showKeys === 'minimal_numrow';
  const sidePaddingU = geom.isAlice ? (showKeys === 'minimal' ? 0.65 : 0.95) : 0;
  const topPaddingU = geom.isAlice ? (showKeys === 'minimal' ? 0.12 : 0.18) : 0;
  const bottomPaddingU = geom.isAlice ? (showKeys === 'minimal' ? 1.5 : 1.85) : 0;

  const leftKeys: Record<string, UnitBox> = {};
  const rightRawKeys: Array<{ code: string; localX: number; widthU: number; rowIdx: number }> = [];
  let leftHalfWidthU = 0;
  let rightHalfWidthU = 0;

  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const row = rows[rIdx]!;
    let lx = isFull ? 0 : row.offsetU * STEP;
    if (isFull) {
      if (geom.isAlice) {
        if (row.rowIndex === 0) {
          leftKeys['Escape'] = { ...centerOf(sidePaddingU + lx, 1, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1);
          leftKeys['Backquote'] = { ...centerOf(sidePaddingU + lx, 1, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1);
        } else if (row.rowIndex === 1) {
          leftKeys['PageUp'] = { ...centerOf(sidePaddingU + lx, 1, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1);
          leftKeys['Tab'] = { ...centerOf(sidePaddingU + lx, 1.5, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1.5);
        } else if (row.rowIndex === 2) {
          leftKeys['PageDown'] = { ...centerOf(sidePaddingU + lx, 1, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1);
          leftKeys['CapsLock'] = { ...centerOf(sidePaddingU + lx, 1.75, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1.75);
        } else if (row.rowIndex === 3) {
          lx = advanceX(lx, 1);
          leftKeys['ShiftLeft'] = { ...centerOf(sidePaddingU + lx, 2.25, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 2.25);
        }
      } else if (style === 'split_matrix') {
        const mod =
          row.rowIndex === 0
            ? 'Backquote'
            : row.rowIndex === 1
              ? 'Tab'
              : row.rowIndex === 2
                ? 'Escape'
                : 'ShiftLeft';
        leftKeys[mod] = { ...centerOf(sidePaddingU + lx, 1, rIdx, 1, topPaddingU), half: 'left' };
        lx = advanceX(lx, 1);
      } else {
        if (row.rowIndex === 0) {
          leftKeys['Backquote'] = { ...centerOf(sidePaddingU + lx, 1, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1);
        } else if (row.rowIndex === 1) {
          leftKeys['Tab'] = { ...centerOf(sidePaddingU + lx, 1.5, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1.5);
        } else if (row.rowIndex === 2) {
          leftKeys['CapsLock'] = { ...centerOf(sidePaddingU + lx, 1.75, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 1.75);
        } else if (row.rowIndex === 3) {
          leftKeys['ShiftLeft'] = { ...centerOf(sidePaddingU + lx, 2.25, rIdx, 1, topPaddingU), half: 'left' };
          lx = advanceX(lx, 2.25);
        }
      }
    }

    for (const k of row.leftKeys) {
      leftKeys[k.code] = { ...centerOf(sidePaddingU + lx, 1, rIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1);
    }
    leftHalfWidthU = Math.max(leftHalfWidthU, lx - KEYMAP_GAP_RATIO);

    const rowItems: Array<{ code: string; widthU: number }> = [];
    for (const k of row.rightKeys) {
      rowItems.push({ code: k.code, widthU: 1 });
    }
    if (isFull) {
      if (style === 'split_matrix') {
        const rightMod =
          row.rowIndex === 0
            ? 'Backspace'
            : row.rowIndex === 1
              ? 'BracketLeft'
              : row.rowIndex === 2
                ? 'Quote'
                : 'Enter';
        rowItems.push({ code: rightMod, widthU: 1 });
      } else if (geom.isAlice) {
        if (row.rowIndex === 0) rowItems.push({ code: 'Backspace', widthU: 2.0 });
        else if (row.rowIndex === 1) rowItems.push({ code: 'Backslash', widthU: 1.5 });
        else if (row.rowIndex === 2) rowItems.push({ code: 'Enter', widthU: 2.25 });
        else if (row.rowIndex === 3) {
          rowItems.push({ code: 'ShiftRight', widthU: 1.75 });
          rowItems.push({ code: 'Fn', widthU: 1.0 });
        }
      } else {
        if (row.rowIndex === 0) rowItems.push({ code: 'Backspace', widthU: 2.0 });
        else if (row.rowIndex === 1) rowItems.push({ code: 'Backslash', widthU: 1.5 });
        else if (row.rowIndex === 2) rowItems.push({ code: 'Enter', widthU: 2.25 });
        else if (row.rowIndex === 3) rowItems.push({ code: 'ShiftRight', widthU: 2.75 });
      }
    }

    const rowOffset = isFull ? 0 : (row.rightOffsetU ?? 0) * STEP;
    let rx = rowOffset;
    for (const item of rowItems) {
      rightRawKeys.push({ code: item.code, localX: rx, widthU: item.widthU, rowIdx: rIdx });
      rx = advanceX(rx, item.widthU);
    }
    rightHalfWidthU = Math.max(rightHalfWidthU, rx - KEYMAP_GAP_RATIO);
  }

  const spaceRowIdx = rows.length;
  if (isFull) {
    if (geom.isAlice) {
      let lx = advanceX(0, 1);
      leftKeys['ControlLeft'] = { ...centerOf(sidePaddingU + lx, 1.25, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1.25);
      lx = advanceX(lx, 1.25);
      leftKeys['AltLeft'] = { ...centerOf(sidePaddingU + lx, 1.25, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1.25);
      leftKeys['SpaceLeft'] = { ...centerOf(sidePaddingU + lx, 2.25, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 2.25);
      leftKeys['MetaLeft'] = { ...centerOf(sidePaddingU + lx, 1.25, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1.25);
      leftHalfWidthU = Math.max(leftHalfWidthU, lx - KEYMAP_GAP_RATIO);

      let rx = 0;
      rightRawKeys.push({ code: 'Space', localX: rx, widthU: 2.75, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 2.75);
      rightRawKeys.push({ code: 'AltRight', localX: rx, widthU: 1.25, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 1.25);
      rx = advanceX(rx, 3.5);
      rightRawKeys.push({ code: 'ControlRight', localX: rx, widthU: 1.25, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 1.25);
      rightHalfWidthU = Math.max(rightHalfWidthU, rx - KEYMAP_GAP_RATIO);
    } else if (style === 'split_matrix') {
      let lx = 0;
      leftKeys['ControlLeft'] = { ...centerOf(sidePaddingU + lx, 1, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1);
      leftKeys['MetaLeft'] = { ...centerOf(sidePaddingU + lx, 1, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1);
      leftKeys['AltLeft'] = { ...centerOf(sidePaddingU + lx, 1, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1);
      leftKeys['SpaceLeft'] = { ...centerOf(sidePaddingU + lx, 3, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 3);
      leftHalfWidthU = Math.max(leftHalfWidthU, lx - KEYMAP_GAP_RATIO);

      let rx = 0;
      rightRawKeys.push({ code: 'Space', localX: rx, widthU: 3, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 3);
      rightRawKeys.push({ code: 'AltRight', localX: rx, widthU: 1, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 1);
      rx = advanceX(rx, 1);
      rightRawKeys.push({ code: 'ControlRight', localX: rx, widthU: 1, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 1);
      rightHalfWidthU = Math.max(rightHalfWidthU, rx - KEYMAP_GAP_RATIO);
    } else {
      let lx = 0;
      leftKeys['ControlLeft'] = { ...centerOf(sidePaddingU + lx, 1.25, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1.25);
      leftKeys['MetaLeft'] = { ...centerOf(sidePaddingU + lx, 1.25, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1.25);
      leftKeys['AltLeft'] = { ...centerOf(sidePaddingU + lx, 1.25, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 1.25);
      leftKeys['SpaceLeft'] = { ...centerOf(sidePaddingU + lx, 3.5, spaceRowIdx, 1, topPaddingU), half: 'left' };
      lx = advanceX(lx, 3.5);
      leftHalfWidthU = Math.max(leftHalfWidthU, lx - KEYMAP_GAP_RATIO);

      let rx = 0;
      rightRawKeys.push({ code: 'Space', localX: rx, widthU: 2.75, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 2.75);
      rightRawKeys.push({ code: 'AltRight', localX: rx, widthU: 1.25, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 1.25);
      rightRawKeys.push({ code: 'MetaRight', localX: rx, widthU: 1.25, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 1.25);
      rightRawKeys.push({ code: 'ContextMenu', localX: rx, widthU: 1.25, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 1.25);
      rightRawKeys.push({ code: 'ControlRight', localX: rx, widthU: 1.25, rowIdx: spaceRowIdx });
      rx = advanceX(rx, 1.25);
      rightHalfWidthU = Math.max(rightHalfWidthU, rx - KEYMAP_GAP_RATIO);
    }
  } else {
    const leftSpaceOffset = style === 'split_matrix' ? 2.0 : isNumrow ? 2.75 : 2.25;
    const leftSpaceW = style === 'split_matrix' ? 3.0 : geom.isAlice ? 2.25 : 3.5;
    const lx = leftSpaceOffset * STEP;
    leftKeys['SpaceLeft'] = { ...centerOf(sidePaddingU + lx, leftSpaceW, spaceRowIdx, 1, topPaddingU), half: 'left' };
    leftHalfWidthU = Math.max(leftHalfWidthU, lx + spanWidthU(leftSpaceW));

    const rightSpaceOffset = style === 'split_matrix' || geom.isAlice ? 0 : 0.75;
    const rightSpaceW = style === 'split_matrix' ? 3.0 : 2.75;
    const rx = rightSpaceOffset * STEP;
    rightRawKeys.push({ code: 'Space', localX: rx, widthU: rightSpaceW, rowIdx: spaceRowIdx });
    rightHalfWidthU = Math.max(rightHalfWidthU, rx + spanWidthU(rightSpaceW));
  }

  const rightHalfOriginXU = sidePaddingU + leftHalfWidthU + geom.splitGapU;
  const keys: Record<string, UnitBox> = { ...leftKeys };

  const rightRowWidths = new Map<number, number>();
  if (isFull && style === 'split') {
    for (const item of rightRawKeys) {
      const end = item.localX + spanWidthU(item.widthU);
      const prev = rightRowWidths.get(item.rowIdx) ?? 0;
      if (end > prev) rightRowWidths.set(item.rowIdx, end);
    }
  }

  for (const item of rightRawKeys) {
    const rowWidth = rightRowWidths.get(item.rowIdx);
    const flushShift =
      isFull && style === 'split' && rowWidth !== undefined ? rightHalfWidthU - rowWidth : 0;
    const box = centerOf(rightHalfOriginXU + flushShift + item.localX, item.widthU, item.rowIdx, 1, topPaddingU);
    if (!keys[item.code] || item.code === 'Space') {
      keys[item.code] = { ...box, half: 'right' };
    }
  }

  const rowCount = rows.length + 1;
  const totalWidthU = rightHalfOriginXU + rightHalfWidthU + sidePaddingU;
  const totalHeightU = topPaddingU + spanWidthU(rowCount) + bottomPaddingU;

  return {
    totalWidthU,
    totalHeightU,
    rowCount,
    splitGapU: geom.splitGapU,
    leftHalfWidthU,
    rightHalfOriginXU,
    rightHalfWidthU,
    topPaddingU,
    bottomPaddingU,
    keys,
  };
}

function buildStenoMap(style: Extract<KeymapStyle, 'steno' | 'steno_matrix'>): KeycapUnitLayoutMap {
  const keys: Record<string, UnitBox> = {};

  if (style === 'steno') {
    for (const def of STENO_KEYS) {
      const x = (def.col - 1) * STEP;
      const box = centerOf(x, 1, def.row - 1, def.rowSpan ?? 1);
      for (const c of def.codes) {
        keys[c] = box;
      }
    }
    const totalWidthU = spanWidthU(10);
    return {
      totalWidthU,
      totalHeightU: spanWidthU(3),
      rowCount: 3,
      splitGapU: 0,
      leftHalfWidthU: totalWidthU,
      rightHalfOriginXU: 0,
      rightHalfWidthU: totalWidthU,
      topPaddingU: 0,
      bottomPaddingU: 0,
      keys,
    };
  }

  const geom = getGeometryInfo('steno_matrix');
  const leftHalfWidthU = spanWidthU(5);
  const rightHalfOriginXU = leftHalfWidthU + geom.splitGapU;
  const rightHalfWidthU = spanWidthU(5);

  STENO_MATRIX_LEFT.row1.forEach((k, idx) => {
    keys[k.code] = { ...centerOf(idx * STEP, 1, 0), half: 'left' };
  });
  STENO_MATRIX_LEFT.row2.forEach((k, idx) => {
    keys[k.code] = { ...centerOf(idx * STEP, 1, 1), half: 'left' };
  });
  STENO_MATRIX_LEFT.row3.forEach((k, idx) => {
    keys[k.code] = { ...centerOf((idx + 3) * STEP, 1, 2), half: 'left' };
  });

  STENO_MATRIX_RIGHT.row1.forEach((k, idx) => {
    keys[k.code] = { ...centerOf(rightHalfOriginXU + idx * STEP, 1, 0), half: 'right' };
  });
  STENO_MATRIX_RIGHT.row2.forEach((k, idx) => {
    keys[k.code] = { ...centerOf(rightHalfOriginXU + idx * STEP, 1, 1), half: 'right' };
  });
  STENO_MATRIX_RIGHT.row3.forEach((k, idx) => {
    keys[k.code] = { ...centerOf(rightHalfOriginXU + idx * STEP, 1, 2), half: 'right' };
  });

  return {
    totalWidthU: rightHalfOriginXU + rightHalfWidthU,
    totalHeightU: spanWidthU(3),
    rowCount: 3,
    splitGapU: geom.splitGapU,
    leftHalfWidthU,
    rightHalfOriginXU,
    rightHalfWidthU,
    topPaddingU: 0,
    bottomPaddingU: 0,
    keys,
  };
}

const layoutMapCache = new WeakMap<KeyboardLayoutDef, Map<string, KeycapUnitLayoutMap>>();
const MAX_LAYOUT_MAP_ENTRIES_PER_LAYOUT = 32;

/**
 * Builds an O(1) lookup table of every keycap's unit center `(cx, cy)` matching
 * the exact DOM rendering of Keymap.svelte across all 7 styles and 3 scopes.
 * Memoized per `(layout, style, showKeys)` so keystrokes perform zero layout rebuilds.
 */
export function buildKeycapUnitLayoutMap(
  layout: KeyboardLayoutDef = DEFAULT_KEYBOARD_LAYOUT,
  style: KeymapStyle = 'staggered',
  showKeys: KeymapShowKeys = 'full',
): KeycapUnitLayoutMap {
  let byStyle = layoutMapCache.get(layout);
  const cacheKey = `${style}|${showKeys}`;
  const cached = byStyle?.get(cacheKey);
  if (cached) {
    return cached;
  }

  let computed: KeycapUnitLayoutMap;
  switch (style) {
    case 'matrix':
      computed = buildMatrixMap(layout, showKeys);
      break;
    case 'split':
    case 'split_matrix':
    case 'alice':
      computed = buildSplitOrAliceMap(layout, style, showKeys);
      break;
    case 'steno':
    case 'steno_matrix':
      computed = buildStenoMap(style);
      break;
    case 'staggered':
    default:
      computed = buildStaggeredMap(layout, showKeys);
      break;
  }

  if (!byStyle) {
    byStyle = new Map<string, KeycapUnitLayoutMap>();
    layoutMapCache.set(layout, byStyle);
  }
  if (byStyle.size >= MAX_LAYOUT_MAP_ENTRIES_PER_LAYOUT) {
    const oldest = byStyle.keys().next().value;
    if (oldest !== undefined) {
      byStyle.delete(oldest);
    }
  }
  byStyle.set(cacheKey, computed);
  return computed;
}

export function resolveKeycapUnitPosition(
  layoutMap: KeycapUnitLayoutMap,
  code: string | null,
  preferSide?: 'left' | 'right',
): UnitBox | null {
  if (!code) return null;
  if (code === 'Space' && preferSide === 'left' && layoutMap.keys['SpaceLeft']) {
    return layoutMap.keys['SpaceLeft'];
  }
  return layoutMap.keys[code] ?? null;
}

function fallbackHomeAnchor(
  fingerId: FingerId,
  layoutMap: KeycapUnitLayoutMap,
): { cx: number; cy: number } {
  const isSteno = layoutMap.rowCount === 3;
  const fallbackMap: Record<FingerId, string> = isSteno
    ? {
        l_pinky: 'KeyA',
        l_ring: 'KeyS',
        l_middle: 'KeyD',
        l_index: 'KeyF',
        l_thumb: 'KeyV',
        r_thumb: 'KeyN',
        r_index: 'KeyJ',
        r_middle: 'KeyK',
        r_ring: 'KeyL',
        r_pinky: 'Semicolon',
      }
    : HOME_KEY_BY_FINGER;

  const box = resolveKeycapUnitPosition(
    layoutMap,
    fallbackMap[fingerId],
    fingerId.startsWith('l_') ? 'left' : 'right',
  );
  if (box) {
    if (fingerId === 'l_thumb' && fallbackMap[fingerId] === 'Space') {
      if (layoutMap.keys['SpaceLeft']) {
        return { cx: box.cx + (box.widthU <= 2.5 ? 0.52 : 0.32), cy: box.cy };
      }
      return { cx: box.cx - 1.35, cy: box.cy };
    }
    if (fingerId === 'r_thumb' && fallbackMap[fingerId] === 'Space') {
      if (layoutMap.keys['SpaceLeft']) {
        return { cx: box.cx - (box.widthU <= 3.0 ? 0.35 : 0.25), cy: box.cy };
      }
      return { cx: box.cx + 1.05, cy: box.cy };
    }
    return { cx: box.cx, cy: box.cy };
  }

  return {
    cx: fingerId.startsWith('l_') ? layoutMap.totalWidthU * 0.25 : layoutMap.totalWidthU * 0.75,
    cy: layoutMap.totalHeightU * 0.6,
  };
}

function resolveShiftTargetCode(
  fingerId: FingerId,
  layoutMap: KeycapUnitLayoutMap,
): string | null {
  if (fingerId === 'l_pinky') {
    return layoutMap.keys['ShiftLeft'] ? 'ShiftLeft' : null;
  }
  if (fingerId === 'r_pinky') {
    return layoutMap.keys['ShiftRight'] ? 'ShiftRight' : null;
  }
  return null;
}

function buildHandSidePose(
  side: 'left' | 'right',
  style: KeymapStyle,
  layoutMap: KeycapUnitLayoutMap,
  visualState: HandVisualState,
  layout: KeyboardLayoutDef,
  nextKeyCode: string | null,
): HandSideOverlayPose {
  const geom = getGeometryInfo(style);
  const isSteno = layoutMap.rowCount === 3;
  const stenoYScale = isSteno ? 0.72 : 1.0;
  const fingerOrder = side === 'left' ? LEFT_FINGERS : RIGHT_FINGERS;
  const homes = fingerOrder.map((fid) => ({
    fid,
    home: fallbackHomeAnchor(fid, layoutMap),
  }));

  const outerPinky = side === 'left' ? homes[0]!.home : homes[4]!.home;
  const innerIndex = side === 'left' ? homes[3]!.home : homes[1]!.home;
  const innerMiddle = homes[2]!.home;
  const innerRing = homes[side === 'left' ? 1 : 3]!.home;

  const dir = side === 'left' ? 1 : -1;
  const avgFingerX = (outerPinky.cx + innerIndex.cx + innerMiddle.cx) / 3;
  const resolvedPalmCenterX = avgFingerX + dir * 0.06;
  const homeRowY = (innerIndex.cy + innerMiddle.cy + innerRing.cy) / 3;

  // Anatomical dorsal palm & carpal proportions anchored to the home row
  const resolvedPalmCenterY = homeRowY + PALM_ANATOMY_U.palmCenterOffsetY * stenoYScale;
  const carpalCenterXU = resolvedPalmCenterX - dir * PALM_ANATOMY_U.carpalUlnarShift;
  const carpalCenterYU = homeRowY + PALM_ANATOMY_U.carpalCenterOffsetY * stenoYScale;
  const wristBottomYU = homeRowY + PALM_ANATOMY_U.wristBottomOffsetY * (isSteno ? 0.78 : 1.0);
  const wristHalfSpan = PALM_ANATOMY_U.wristHalfSpan;

  const wristLeftXU = carpalCenterXU - wristHalfSpan;
  const wristRightXU = carpalCenterXU + wristHalfSpan;

  // Styloid wrist landmarks & muscular eminence crests
  const ulnarStyloidXU = side === 'left' ? wristLeftXU : wristRightXU;
  const ulnarStyloidYU = wristBottomYU - PALM_ANATOMY_U.wristRadialTiltY;
  const radialStyloidXU = side === 'left' ? wristRightXU : wristLeftXU;
  const radialStyloidYU = wristBottomYU + PALM_ANATOMY_U.wristRadialTiltY * 0.4;

  const activeTargetFinger: FingerId | null = (() => {
    const targetChar = visualState.targetChar;
    if (targetChar === '\n') {
      return layout.modifiers['Enter'] ?? null;
    }
    if (targetChar) {
      return hintForChar(layout, targetChar)?.finger ?? null;
    }
    if (nextKeyCode === 'Enter') {
      return layout.modifiers['Enter'] ?? null;
    }
    return null;
  })();

  const activeShiftFinger =
    visualState.targetChar && hintForChar(layout, visualState.targetChar)?.shiftFinger
      ? hintForChar(layout, visualState.targetChar)?.shiftFinger ?? null
      : null;

  const indexHome = homes[side === 'left' ? 3 : 1]!.home;
  // 1st MCP of the thumb sits at the radial palm border near the bottom of row 3,
  // abducting medially onto Space without colliding with Meta/Super or crossing index.
  const thumbKnuckleXU =
    side === 'left'
      ? Math.max(resolvedPalmCenterX + 1.02, indexHome.cx + 0.02)
      : Math.min(resolvedPalmCenterX - 1.02, indexHome.cx - 0.02);

  const hypothenarCrestXU = outerPinky.cx + dir * 0.04;
  const hypothenarCrestYU = resolvedPalmCenterY + 0.24 * stenoYScale;
  const thenarCrestXU = thumbKnuckleXU - dir * 0.14;
  const thenarCrestYU = carpalCenterYU - 0.22 * stenoYScale;

  const fingers: FingerOverlayPose[] = homes.map(({ fid, home }) => {
    const state = visualState.fingerStates[fid];
    const isHighlighted =
      state === 'target' ||
      state === 'shift_target' ||
      state === 'pressed' ||
      state === 'pressed_error';

    const isThumb = fid === 'l_thumb' || fid === 'r_thumb';
    const isPinky = fid === 'l_pinky' || fid === 'r_pinky';
    const isRing = fid === 'l_ring' || fid === 'r_ring';
    const isMiddle = fid === 'l_middle' || fid === 'r_middle';

    const idleTipOffsetY = isMiddle
      ? IDLE_TIP_OFFSET_Y_U.middle
      : isRing
        ? IDLE_TIP_OFFSET_Y_U.ring
        : isPinky
          ? IDLE_TIP_OFFSET_Y_U.pinky
          : IDLE_TIP_OFFSET_Y_U.index;

    const restTipXU = isThumb
      ? side === 'left'
        ? Math.max(home.cx, thumbKnuckleXU + 0.72)
        : Math.min(home.cx, thumbKnuckleXU - 0.72)
      : isPinky
        ? home.cx - dir * 0.06
        : home.cx;
    const restTipYU = isThumb
      ? home.cy + IDLE_TIP_OFFSET_Y_U.thumb * stenoYScale
      : home.cy + idleTipOffsetY * stenoYScale;

    let tipXU = restTipXU;
    let tipYU = restTipYU;

    const isTargetFinger =
      activeTargetFinger !== null
        ? fid === activeTargetFinger
        : state === 'target';
    const isShiftFinger =
      activeShiftFinger !== null
        ? fid === activeShiftFinger
        : state === 'shift_target';

    if (
      nextKeyCode &&
      isTargetFinger &&
      (state === 'target' || state === 'pressed' || state === 'pressed_error')
    ) {
      const targetBox = resolveKeycapUnitPosition(layoutMap, nextKeyCode, side);
      if (
        targetBox &&
        (targetBox.half === undefined || targetBox.half === side)
      ) {
        if (nextKeyCode === 'Space' && !layoutMap.keys['SpaceLeft']) {
          tipXU = side === 'left' ? targetBox.cx - 1.25 : targetBox.cx + 0.95;
          tipYU = targetBox.cy;
        } else {
          tipXU = targetBox.cx;
          tipYU = targetBox.cy;
        }
      }
    } else if (
      isShiftFinger &&
      (state === 'shift_target' || state === 'pressed' || state === 'pressed_error')
    ) {
      const shiftCode = resolveShiftTargetCode(fid, layoutMap);
      const shiftBox = resolveKeycapUnitPosition(layoutMap, shiftCode, side);
      if (shiftBox) {
        tipXU = shiftBox.cx;
        tipYU = shiftBox.cy;
      } else {
        tipXU = home.cx - dir * 0.3;
        tipYU = home.cy + 0.85;
      }
    }

    // Transverse MCP arch: middle knuckle sits highest; outer digits drop with ulnar cascade
    const baseKnuckleXU = isThumb
      ? thumbKnuckleXU
      : isPinky
        ? home.cx + dir * 0.14
        : isRing
          ? home.cx + dir * 0.06
          : isMiddle
            ? home.cx
            : home.cx - dir * 0.05;

    const baseKnuckleYU = isThumb
      ? homeRowY + MCP_ARCH_OFFSET_Y_U.thumb * stenoYScale
      : isPinky
        ? homeRowY + MCP_ARCH_OFFSET_Y_U.pinky * stenoYScale
        : isRing
          ? homeRowY + MCP_ARCH_OFFSET_Y_U.ring * stenoYScale
          : isMiddle
            ? homeRowY + MCP_ARCH_OFFSET_Y_U.middle * stenoYScale
            : homeRowY + MCP_ARCH_OFFSET_Y_U.index * stenoYScale;

    // Calm coupled biomechanical MCP glide: 0.000u wobble on home row & short reaches
    const reachDx = tipXU - restTipXU;
    const reachDy = tipYU - restTipYU;
    const reachMag = Math.hypot(reachDx, reachDy);
    const applyGlide = isHighlighted && reachMag > CALM_GLIDE_MIN_REACH_U && !isThumb;
    const knuckleXU = applyGlide
      ? baseKnuckleXU + clamp(reachDx * PALM_ANATOMY_U.coupledKnuckleGlideX, -0.08, 0.08)
      : baseKnuckleXU;
    const knuckleYU = applyGlide
      ? baseKnuckleYU + clamp(reachDy * PALM_ANATOMY_U.coupledKnuckleGlideY, -0.12, 0.08)
      : baseKnuckleYU;

    // Radial CMC roots fanning out from the carpal arch (trapezium/trapezoid/capitate/hamate)
    const cmcXU = isThumb
      ? carpalCenterXU + dir * 0.62
      : carpalCenterXU + (knuckleXU - carpalCenterXU) * 0.42;
    const cmcYU = isThumb
      ? carpalCenterYU - 0.18 * stenoYScale
      : carpalCenterYU - 0.30 * stenoYScale;

    // Instant tactile strike travel on pressed/error (localized to active fingertip only)
    const pressOffsetY = state === 'pressed' || state === 'pressed_error' ? 0.055 : 0;
    const finalTipY = tipYU + pressOffsetY;
    const dx = tipXU - knuckleXU;
    const dy = finalTipY - knuckleYU;

    const { pip: pipRatio, dip: dipRatio } = isThumb
      ? PHALANX_RATIOS.thumb
      : PHALANX_RATIOS.finger;

    // Subtle organic curvature: thumb curves smoothly toward spacebar; pinky/ring follow ulnar bow
    const curveOffset = isThumb
      ? dir * -0.10
      : isPinky
        ? dir * 0.05
        : isRing
          ? dir * 0.02
          : 0;

    // 2.5D dorsal arch foreshortening: slight lateral/vertical bow when flexed
    const flexionBowY = isThumb ? -0.05 : -0.04 * clamp(1 - Math.abs(dy) / 2.4, 0, 1);

    const jointXU = knuckleXU + dx * pipRatio + curveOffset;
    const jointYU = knuckleYU + dy * pipRatio + flexionBowY;
    const dipXU = knuckleXU + dx * dipRatio + curveOffset * 0.45;
    const dipYU = knuckleYU + dy * dipRatio + flexionBowY * 0.5;
    const lengthU = Math.hypot(dx, dy);
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    const reachDeltaU = Math.hypot(tipXU - home.cx, finalTipY - home.cy);

    return {
      fingerId: fid,
      state,
      isHighlighted,
      homeXU: home.cx,
      homeYU: home.cy,
      cmcXU,
      cmcYU,
      baseKnuckleXU,
      baseKnuckleYU,
      knuckleXU,
      knuckleYU,
      jointXU,
      jointYU,
      dipXU,
      dipYU,
      tipXU,
      tipYU: finalTipY,
      fingerWidthU: FINGER_WIDTH_U[fid],
      lengthU,
      angleDeg,
      reachDeltaU,
    };
  });

  const rotationDeg = side === 'left' ? geom.leftRotationDeg : geom.rightRotationDeg;
  const sidePaddingU =
    layoutMap.totalWidthU - (layoutMap.rightHalfOriginXU + layoutMap.rightHalfWidthU);
  const originXU =
    side === 'left'
      ? Math.max(0, sidePaddingU)
      : layoutMap.rightHalfOriginXU + layoutMap.rightHalfWidthU;
  const originYU = layoutMap.topPaddingU;

  return {
    side,
    rotationDeg,
    originXU,
    originYU,
    palmCenterXU: resolvedPalmCenterX,
    palmCenterYU: resolvedPalmCenterY,
    carpalCenterXU,
    carpalCenterYU,
    wristLeftXU,
    wristRightXU,
    wristBottomYU,
    ulnarStyloidXU,
    ulnarStyloidYU,
    radialStyloidXU,
    radialStyloidYU,
    hypothenarCrestXU,
    hypothenarCrestYU,
    thenarCrestXU,
    thenarCrestYU,
    fingers,
  };
}

function rotatePointAroundOrigin(
  xU: number,
  yU: number,
  originXU: number,
  originYU: number,
  rotationDeg: number,
): { readonly xU: number; readonly yU: number } {
  if (rotationDeg === 0) return { xU, yU };
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = xU - originXU;
  const dy = yU - originYU;
  return {
    xU: originXU + dx * cos - dy * sin,
    yU: originYU + dx * sin + dy * cos,
  };
}

interface HandBoundingBoxU {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

function computeHandSideBoundingBoxU(
  hand: HandSideOverlayPose,
  includeCalloutSpace: boolean,
): HandBoundingBoxU {
  const samplePoints: Array<{ readonly x: number; readonly y: number }> = [
    { x: hand.wristLeftXU - 0.15, y: hand.wristBottomYU + 0.04 },
    { x: hand.wristRightXU + 0.15, y: hand.wristBottomYU + 0.04 },
    { x: hand.hypothenarCrestXU - (hand.side === 'left' ? 0.35 : -0.35), y: hand.hypothenarCrestYU },
    { x: hand.thenarCrestXU + (hand.side === 'left' ? 0.35 : -0.35), y: hand.thenarCrestYU },
  ];

  for (const f of hand.fingers) {
    const pad = f.fingerWidthU * 0.55;
    samplePoints.push(
      { x: f.tipXU - pad, y: f.tipYU - pad },
      { x: f.tipXU + pad, y: f.tipYU - pad },
      { x: f.tipXU, y: f.tipYU + pad },
      { x: f.knuckleXU - pad, y: f.knuckleYU },
      { x: f.knuckleXU + pad, y: f.knuckleYU },
    );
  }

  if (includeCalloutSpace && hand.fingers.some((f) => f.isHighlighted)) {
    const isLeft = hand.side === 'left';
    const active = hand.fingers.filter((f) => f.isHighlighted);
    for (let i = 0; i < active.length; i++) {
      const f = active[i]!;
      const endX = isLeft
        ? Math.min(hand.wristLeftXU - 0.15, f.knuckleXU - 0.55) - 2.15
        : Math.max(hand.wristRightXU + 0.15, f.knuckleXU + 0.55) + 2.15;
      const endY = Math.max(f.knuckleYU + 0.28, hand.carpalCenterYU + 0.15 + i * 0.42);
      samplePoints.push({ x: endX, y: endY });
    }
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const pt of samplePoints) {
    const rotated = rotatePointAroundOrigin(pt.x, pt.y, hand.originXU, hand.originYU, hand.rotationDeg);
    if (rotated.xU < minX) minX = rotated.xU;
    if (rotated.yU < minY) minY = rotated.yU;
    if (rotated.xU > maxX) maxX = rotated.xU;
    if (rotated.yU > maxY) maxY = rotated.yU;
  }

  return { minX, minY, maxX, maxY };
}

/**
 * Computes a deterministic, keystroke-invariant overlay envelope height (`u`)
 * purely from the static keyboard geometry (`layoutMap`).
 *
 * Guarantees that `--deck-view-height-u`, `--deck-unit`, `<Keymap>` scale/position,
 * and `<LearningHandOverlay>` SVG `viewBox` height NEVER shift or jitter as fingers
 * reach between top, home, and bottom rows during typing.
 */
export function resolveStaticOverlayEnvelopeHeightU(
  layoutMap: KeycapUnitLayoutMap,
): number {
  const fBox = layoutMap.keys['KeyF'];
  const jBox = layoutMap.keys['KeyJ'];
  const homeRowY =
    fBox && jBox
      ? (fBox.cy + jBox.cy) * 0.5
      : layoutMap.topPaddingU + (layoutMap.rowCount === 3 ? 1.62 : 2.73);
  const isAlice = layoutMap.bottomPaddingU >= 1.0;
  const handBottomClearanceU = isAlice ? 8.25 : 7.15;
  return Math.max(layoutMap.totalHeightU + 0.35, homeRowY + handBottomClearanceU);
}

/**
 * Resolves the SVG viewBox for `LearningHandOverlay.svelte`.
 */
export function resolveHandOverlayViewBox(
  pose: HandOverlayGeometryResult,
  showHands: 'both' | 'left' | 'right',
  standalone: boolean,
  includeCalloutSpace = true,
): HandOverlayViewBox {
  if (!standalone) {
    const widthU = pose.layoutMap.totalWidthU;
    const heightU = pose.totalViewHeightU;
    return {
      xU: 0,
      yU: 0,
      widthU,
      heightU,
      viewBoxAttr: `0 0 ${widthU.toFixed(3)} ${heightU.toFixed(3)}`,
    };
  }

  const boxes: HandBoundingBoxU[] = [];
  if (showHands === 'both' || showHands === 'left') {
    boxes.push(computeHandSideBoundingBoxU(pose.leftHand, includeCalloutSpace));
  }
  if (showHands === 'both' || showHands === 'right') {
    boxes.push(computeHandSideBoundingBoxU(pose.rightHand, includeCalloutSpace));
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const b of boxes) {
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  const padX = 0.4;
  const padTop = 0.42;
  const padBottom = 0.25;
  const xU = minX - padX;
  const yU = minY - padTop;
  const widthU = Math.max(4, maxX - minX + padX * 2);
  const heightU = Math.max(3, maxY - minY + padTop + padBottom);

  return {
    xU,
    yU,
    widthU,
    heightU,
    viewBoxAttr: `${xU.toFixed(3)} ${yU.toFixed(3)} ${widthU.toFixed(3)} ${heightU.toFixed(3)}`,
  };
}

/**
 * Computes complete anatomical overlay geometry for both hands across any of the 7
 * physical keyboard styles without reading the DOM.
 */
export function computeHandOverlayPose(options: {
  readonly layout?: KeyboardLayoutDef;
  readonly style: KeymapStyle;
  readonly showKeys: KeymapShowKeys;
  readonly visualState: HandVisualState;
  readonly nextExpectedChar: string | null;
  readonly precomputedLayoutMap?: KeycapUnitLayoutMap;
}): HandOverlayGeometryResult {
  const layout = options.layout ?? DEFAULT_KEYBOARD_LAYOUT;
  const layoutMap =
    options.precomputedLayoutMap ??
    buildKeycapUnitLayoutMap(layout, options.style, options.showKeys);
  const nextKeyCode = resolveNextKeyCode(options.nextExpectedChar);

  const leftHand = buildHandSidePose(
    'left',
    options.style,
    layoutMap,
    options.visualState,
    layout,
    nextKeyCode,
  );
  const rightHand = buildHandSidePose(
    'right',
    options.style,
    layoutMap,
    options.visualState,
    layout,
    nextKeyCode,
  );

  const leftBounds = computeHandSideBoundingBoxU(leftHand, false);
  const rightBounds = computeHandSideBoundingBoxU(rightHand, false);
  const totalViewHeightU = Math.max(
    layoutMap.totalHeightU + 0.2,
    leftBounds.maxY + 0.25,
    rightBounds.maxY + 0.25,
  );

  return {
    layoutMap,
    leftHand,
    rightHand,
    totalViewHeightU,
  };
}

