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
 * Classic Mode Adaptive Arena Layout & Typography Budget Engine.
 * Pure headless math module (UNIX Rule of Separation): zero Svelte, DOM, or store dependencies.
 *
 * Computes deterministic, non-overlapping geometry for WordStream, AppCard chrome,
 * Keymap, and HandGuide inside the actual Classic Stage bounds without ever mutating
 * the user's persisted preferences.
 */

import {
  getGeometryInfo,
  type KeymapShowKeys,
  type KeymapStyle,
} from '@/core/keymap';
import {
  CLASSIC_HAND_GUIDE_METRICS,
  type HandGuideHands,
} from '@/core/hand-guide';

export type ArenaFontSizePreset = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ArenaVisualAssist = 'none' | 'keymap' | 'hand_guide';
export type ArenaLayoutDensity = 'spacious' | 'balanced' | 'compact';

export interface ClassicArenaLayoutInput {
  readonly stageWidthPx: number;
  readonly stageHeightPx: number;
  readonly fontSizePreset: ArenaFontSizePreset;
  readonly visibleLines: number;
  readonly tapeEnabled: boolean;
  readonly showLiveStats: boolean;
  readonly isCustomDrawerOpen: boolean;
  readonly arenaCardless?: boolean;
  readonly visualAssist: ArenaVisualAssist;
  readonly keymapSize: number;
  readonly keymapStyle: KeymapStyle;
  readonly keymapShowKeys: KeymapShowKeys;
  readonly handGuideSize: number;
  readonly handGuideHands: HandGuideHands;
}

export interface ClassicArenaLayoutSpec {
  readonly fontSizePx: number;
  readonly lineHeightPx: number;
  readonly rowGapPx: number;
  readonly arenaFontSizeCss: string;
  readonly arenaLineHeightCss: string;
  readonly effectiveVisibleLines: number;
  readonly effectiveKeymapScale: number;
  readonly effectiveHandGuideScale: number;
  readonly assistMarginTopPx: number;
  readonly opticalOffsetPx: number;
  readonly density: ArenaLayoutDensity;
  readonly estimatedTotalHeightPx: number;
  readonly estimatedWordStreamHeightPx: number;
  readonly isAdapted: boolean;
  readonly typographyKey: string;
}

interface PresetProfile {
  readonly nominalFontPx: number;
  readonly lineHeightRatio: number;
  readonly minFontRegularPx: number;
  readonly minFontTinyPx: number;
}

const PRESET_PROFILES: Readonly<Record<ArenaFontSizePreset, PresetProfile>> = {
  xs: { nominalFontPx: 18, lineHeightRatio: 1.60, minFontRegularPx: 13.5, minFontTinyPx: 11.5 },
  sm: { nominalFontPx: 23, lineHeightRatio: 1.56, minFontRegularPx: 15.0, minFontTinyPx: 12.25 },
  md: { nominalFontPx: 28, lineHeightRatio: 1.52, minFontRegularPx: 17.0, minFontTinyPx: 13.0 },
  lg: { nominalFontPx: 34, lineHeightRatio: 1.48, minFontRegularPx: 18.5, minFontTinyPx: 13.75 },
  xl: { nominalFontPx: 40, lineHeightRatio: 1.44, minFontRegularPx: 20.0, minFontTinyPx: 14.5 },
};

const KEYMAP_UNIT_PX = 26;
const KEYMAP_GAP_PX = 3;
/** Matches canonical `TAPE_LINE_PADDING_Y = 7` in `tape-sync.ts`. */
const TAPE_VERTICAL_PADDING_PX = 14;
const VIEWPORT_SAFETY_MARGIN_PX = 8;
const MIN_ASSIST_SCALE = 0.52;
const HAND_GUIDE_BASE_HEIGHT_PX = CLASSIC_HAND_GUIDE_METRICS.baseHeightPx;
const HAND_GUIDE_PAIR_WIDTH_PX = CLASSIC_HAND_GUIDE_METRICS.pairWidthPx;
const HAND_GUIDE_SINGLE_WIDTH_PX = CLASSIC_HAND_GUIDE_METRICS.singleWidthPx;

interface CardChromeMetrics {
  readonly heightPx: number;
  readonly defaultRowGapPx: number;
  readonly defaultAssistMarginTopPx: number;
}

const CHROME_METRICS: Readonly<Record<ArenaLayoutDensity, { baseNoStats: number; liveStats: number; rowGap: number; assistGapKeymap: number; assistGapHand: number }>> = {
  spacious: { baseNoStats: 74, liveStats: 50, rowGap: 10, assistGapKeymap: 28, assistGapHand: 10 },
  balanced: { baseNoStats: 64, liveStats: 44, rowGap: 8, assistGapKeymap: 16, assistGapHand: 8 },
  compact: { baseNoStats: 54, liveStats: 38, rowGap: 5, assistGapKeymap: 8, assistGapHand: 6 },
};

const CARDLESS_CHROME_METRICS: Readonly<Record<ArenaLayoutDensity, { topHeader: number; restartAction: number; rowGap: number; assistGapKeymap: number; assistGapHand: number }>> = {
  spacious: { topHeader: 40, restartAction: 52, rowGap: 12, assistGapKeymap: 28, assistGapHand: 12 },
  balanced: { topHeader: 36, restartAction: 48, rowGap: 9, assistGapKeymap: 16, assistGapHand: 8 },
  compact: { topHeader: 32, restartAction: 44, rowGap: 5, assistGapKeymap: 8, assistGapHand: 6 },
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function floor2(value: number): number {
  return Math.floor(value * 100) / 100;
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) return min;
  return Math.min(max, Math.max(min, value));
}

function getArenaChromeMetrics(
  density: ArenaLayoutDensity,
  showLiveStats: boolean,
  visualAssist: ArenaVisualAssist,
  arenaCardless: boolean,
): CardChromeMetrics {
  if (arenaCardless) {
    const c = CARDLESS_CHROME_METRICS[density];
    return {
      heightPx: c.topHeader + c.restartAction,
      defaultRowGapPx: c.rowGap,
      defaultAssistMarginTopPx:
        visualAssist === 'keymap' ? c.assistGapKeymap : visualAssist === 'hand_guide' ? c.assistGapHand : 0,
    };
  }
  const m = CHROME_METRICS[density];
  return {
    heightPx: m.baseNoStats + (showLiveStats ? m.liveStats : 0),
    defaultRowGapPx: m.rowGap,
    defaultAssistMarginTopPx:
      visualAssist === 'keymap' ? m.assistGapKeymap : visualAssist === 'hand_guide' ? m.assistGapHand : 0,
  };
}

function getKeymapDimensionsAtUnitScale(
  style: KeymapStyle,
  showKeys: KeymapShowKeys,
): { widthPx: number; heightPx: number } {
  const geom = getGeometryInfo(style);

  if (geom.isSteno) {
    const rows = 3;
    const gapsY = 2;
    const colsU = style === 'steno_matrix' ? 11.8 : 10.0;
    const gapsX = style === 'steno_matrix' ? 8 : 9;
    return {
      widthPx: colsU * KEYMAP_UNIT_PX + gapsX * KEYMAP_GAP_PX,
      heightPx: rows * KEYMAP_UNIT_PX + gapsY * KEYMAP_GAP_PX,
    };
  }

  const rows = showKeys === 'minimal' ? 4 : 5;
  const gapsY = rows - 1;

  if (geom.isAlice) {
    const colsU = showKeys === 'full' ? 17.8 + 1.9 : showKeys === 'minimal_numrow' ? 13.8 + 1.4 : 11.6 + 1.3;
    const gapsX = showKeys === 'full' ? 15 : showKeys === 'minimal_numrow' ? 12 : 9;
    const extraHeightU = showKeys === 'minimal' ? 1.65 : 2.05;
    return {
      widthPx: colsU * KEYMAP_UNIT_PX + gapsX * KEYMAP_GAP_PX,
      heightPx: (rows + extraHeightU) * KEYMAP_UNIT_PX + gapsY * KEYMAP_GAP_PX,
    };
  }

  let colsU: number;
  let gapsX: number;
  if (style === 'matrix') {
    colsU = showKeys === 'full' ? 12.0 : 10.0;
    gapsX = showKeys === 'full' ? 11 : 9;
  } else if (style === 'split') {
    colsU = showKeys === 'full' ? 17.5 : showKeys === 'minimal_numrow' ? 15.5 : 13.25;
    gapsX = showKeys === 'full' ? 12 : showKeys === 'minimal_numrow' ? 11 : 8;
  } else if (style === 'split_matrix') {
    colsU = showKeys === 'full' ? 14.5 : 12.5;
    gapsX = showKeys === 'full' ? 10 : 8;
  } else {
    colsU = showKeys === 'full' ? 15.0 : showKeys === 'minimal_numrow' ? 13.0 : 10.75;
    gapsX = showKeys === 'full' ? 14 : showKeys === 'minimal_numrow' ? 12 : 9;
  }

  return {
    widthPx: colsU * KEYMAP_UNIT_PX + gapsX * KEYMAP_GAP_PX,
    heightPx: rows * KEYMAP_UNIT_PX + gapsY * KEYMAP_GAP_PX,
  };
}

function getAssistMetrics(
  input: ClassicArenaLayoutInput,
  safeStageWidth: number,
): {
  active: boolean;
  nominalScale: number;
  minScale: number;
  baseWidthPx: number;
  baseHeightPx: number;
} {
  if (input.visualAssist === 'none') {
    return { active: false, nominalScale: 1, minScale: 1, baseWidthPx: 0, baseHeightPx: 0 };
  }

  const maxHorizontalAllowance = Math.max(180, safeStageWidth - 16);

  if (input.visualAssist === 'keymap') {
    const dims = getKeymapDimensionsAtUnitScale(input.keymapStyle, input.keymapShowKeys);
    const requested = clamp(input.keymapSize, 0.5, 2.0);
    const maxScaleByWidth = dims.widthPx > 0 ? maxHorizontalAllowance / dims.widthPx : 2.0;
    const nominalScale = round2(Math.min(requested, Math.max(0.38, maxScaleByWidth)));
    const minScale = round2(Math.min(nominalScale, Math.max(0.38, Math.min(MIN_ASSIST_SCALE, maxScaleByWidth))));
    return {
      active: true,
      nominalScale,
      minScale,
      baseWidthPx: dims.widthPx,
      baseHeightPx: dims.heightPx,
    };
  }

  const baseWidthPx =
    input.handGuideHands === 'both' ? HAND_GUIDE_PAIR_WIDTH_PX : HAND_GUIDE_SINGLE_WIDTH_PX;
  const requested = clamp(input.handGuideSize, 0.5, 2.0);
  const maxScaleByWidth = maxHorizontalAllowance / baseWidthPx;
  const nominalScale = round2(Math.min(requested, Math.max(0.38, maxScaleByWidth)));
  const minScale = round2(Math.min(nominalScale, Math.max(0.38, Math.min(MIN_ASSIST_SCALE, maxScaleByWidth))));
  return {
    active: true,
    nominalScale,
    minScale,
    baseWidthPx,
    baseHeightPx: HAND_GUIDE_BASE_HEIGHT_PX,
  };
}

function estimateWordStreamHeight(
  lineHeightPx: number,
  lines: number,
  rowGapPx: number,
  tapeEnabled: boolean,
): number {
  if (tapeEnabled || lines <= 1) {
    return lineHeightPx + TAPE_VERTICAL_PADDING_PX;
  }
  return Math.round(lines * lineHeightPx + (lines - 1) * rowGapPx + TAPE_VERTICAL_PADDING_PX);
}

function estimateTotalHeight(
  chromeHeightPx: number,
  lineHeightPx: number,
  lines: number,
  rowGapPx: number,
  tapeEnabled: boolean,
  assistMarginTopPx: number,
  assistHeightPx: number,
): number {
  const streamHeight = estimateWordStreamHeight(lineHeightPx, lines, rowGapPx, tapeEnabled);
  return chromeHeightPx + streamHeight + assistMarginTopPx + assistHeightPx;
}

function computeLineHeightPx(fontSizePx: number, ratio: number): number {
  return Math.max(Math.round(fontSizePx * ratio), Math.ceil(fontSizePx + 6));
}

function maxFontThatFitsStream(
  streamBudgetPx: number,
  lines: number,
  rowGapPx: number,
  tapeEnabled: boolean,
  ratio: number,
): number {
  const rawMaxLineHeight =
    tapeEnabled || lines <= 1
      ? streamBudgetPx - TAPE_VERTICAL_PADDING_PX
      : (streamBudgetPx - TAPE_VERTICAL_PADDING_PX - (lines - 1) * rowGapPx) / lines;

  // Binary search quarter-pixel font steps to match integer lineHeightPx rounding exactly.
  let lo = 8;
  let hi = 48;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const lh = computeLineHeightPx(mid, ratio);
    if (lh <= rawMaxLineHeight) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Math.floor(lo * 4) / 4;
}

/**
 * Resolves exact adaptive typography, visible lines, and assist scales
 * for the Classic Typing Arena stage.
 */
export function resolveClassicArenaLayout(input: ClassicArenaLayoutInput): ClassicArenaLayoutSpec {
  const safeStageWidth = Math.max(280, Math.round(input.stageWidthPx));
  const safeStageHeight = Math.max(200, Math.round(input.stageHeightPx));
  const targetBudgetPx = Math.max(180, safeStageHeight - VIEWPORT_SAFETY_MARGIN_PX);

  const requestedLines = input.tapeEnabled ? 1 : Math.min(5, Math.max(1, Math.round(input.visibleLines)));
  const profile = PRESET_PROFILES[input.fontSizePreset] ?? PRESET_PROFILES.md;
  const minFloorPx = safeStageHeight < 380 ? profile.minFontTinyPx : profile.minFontRegularPx;

  const assist = getAssistMetrics(input, safeStageWidth);
  const nominalFontPx = profile.nominalFontPx;
  const nominalLineHeightPx = computeLineHeightPx(nominalFontPx, profile.lineHeightRatio);

  const isCardless = Boolean(input.arenaCardless);

  // Stage 1: Try spacious / balanced / compact chrome without shrinking text or assist.
  const densityOrder: readonly ArenaLayoutDensity[] = ['spacious', 'balanced', 'compact'];
  for (const density of densityOrder) {
    const chrome = getArenaChromeMetrics(density, input.showLiveStats, input.visualAssist, isCardless);
    const assistHeightPx = assist.active ? Math.round(assist.baseHeightPx * assist.nominalScale) : 0;
    const total = estimateTotalHeight(
      chrome.heightPx,
      nominalLineHeightPx,
      requestedLines,
      chrome.defaultRowGapPx,
      input.tapeEnabled,
      chrome.defaultAssistMarginTopPx,
      assistHeightPx,
    );

    if (total <= targetBudgetPx) {
      const slackPx = targetBudgetPx - total;
      const canApplyOpticalOffset =
        density === 'spacious' &&
        !input.tapeEnabled &&
        !assist.active &&
        !input.isCustomDrawerOpen &&
        requestedLines <= 3 &&
        slackPx >= 64;

      const opticalOffsetPx = canApplyOpticalOffset
        ? requestedLines === 3
          ? -Math.min(12, Math.floor(slackPx * 0.14))
          : -Math.min(20, Math.floor(slackPx * 0.18))
        : 0;

      const effectiveKeymapScale = input.visualAssist === 'keymap' ? assist.nominalScale : input.keymapSize;
      const effectiveHandGuideScale = input.visualAssist === 'hand_guide' ? assist.nominalScale : input.handGuideSize;
      const streamHeight = estimateWordStreamHeight(
        nominalLineHeightPx,
        requestedLines,
        chrome.defaultRowGapPx,
        input.tapeEnabled,
      );

      return {
        fontSizePx: nominalFontPx,
        lineHeightPx: nominalLineHeightPx,
        rowGapPx: chrome.defaultRowGapPx,
        arenaFontSizeCss: `${round2(nominalFontPx / 16)}rem`,
        arenaLineHeightCss: `${round2(nominalLineHeightPx / 16)}rem`,
        effectiveVisibleLines: requestedLines,
        effectiveKeymapScale,
        effectiveHandGuideScale,
        assistMarginTopPx: chrome.defaultAssistMarginTopPx,
        opticalOffsetPx,
        density,
        estimatedTotalHeightPx: total,
        estimatedWordStreamHeightPx: streamHeight,
        isAdapted:
          density !== 'spacious' ||
          (assist.active &&
            assist.nominalScale <
              (input.visualAssist === 'keymap' ? input.keymapSize : input.handGuideSize) - 0.01),
        typographyKey: `${input.fontSizePreset}|${nominalFontPx}|${nominalLineHeightPx}|${chrome.defaultRowGapPx}|l${requestedLines}`,
      };
    }
  }

  // Stage 2: Compact density + priority-weighted co-scaling of assist and font size.
  const compactChrome = getArenaChromeMetrics('compact', input.showLiveStats, input.visualAssist, isCardless);
  let effectiveLines = requestedLines;

  // Reduce assist down to its readability floor before touching text heavily, then share reduction.
  const trySolveForLines = (
    lines: number,
  ): { fontSizePx: number; lineHeightPx: number; rowGapPx: number; assistScale: number } | null => {
    const rowGapPx = lines >= 4 ? 4 : compactChrome.defaultRowGapPx;

    if (!assist.active) {
      const streamBudget = targetBudgetPx - compactChrome.heightPx;
      const maxFont = maxFontThatFitsStream(
        streamBudget,
        lines,
        rowGapPx,
        input.tapeEnabled,
        profile.lineHeightRatio,
      );
      if (maxFont < minFloorPx) return null;
      const fontSizePx = clamp(maxFont, minFloorPx, nominalFontPx);
      return {
        fontSizePx,
        lineHeightPx: computeLineHeightPx(fontSizePx, profile.lineHeightRatio),
        rowGapPx,
        assistScale: 1,
      };
    }

    // Check if shrinking assist alone solves it while keeping font at nominal.
    const nominalStreamH = estimateWordStreamHeight(
      nominalLineHeightPx,
      lines,
      rowGapPx,
      input.tapeEnabled,
    );
    const budgetLeftForAssistNominalFont =
      targetBudgetPx - compactChrome.heightPx - compactChrome.defaultAssistMarginTopPx - nominalStreamH;
    const scaleNeededAtNominalFont =
      assist.baseHeightPx > 0 ? budgetLeftForAssistNominalFont / assist.baseHeightPx : assist.nominalScale;

    if (scaleNeededAtNominalFont >= assist.minScale) {
      const assistScale = round2(clamp(scaleNeededAtNominalFont, assist.minScale, assist.nominalScale));
      return {
        fontSizePx: nominalFontPx,
        lineHeightPx: nominalLineHeightPx,
        rowGapPx,
        assistScale,
      };
    }

    // Share compression smoothly: step assist scale from minScale upward only if font doesn't drop below floor.
    const minAssistHeightPx = Math.round(assist.baseHeightPx * assist.minScale);
    const streamBudgetAtMinAssist =
      targetBudgetPx - compactChrome.heightPx - compactChrome.defaultAssistMarginTopPx - minAssistHeightPx;
    const maxFontAtMinAssist = maxFontThatFitsStream(
      streamBudgetAtMinAssist,
      lines,
      rowGapPx,
      input.tapeEnabled,
      profile.lineHeightRatio,
    );

    if (maxFontAtMinAssist < minFloorPx) {
      return null;
    }

    // Reserve gentle assist recovery only from surplus above minFloorPx so preset monotonicity holds.
    const targetFontAtMinAssist = clamp(maxFontAtMinAssist, minFloorPx, nominalFontPx);
    const minStreamH = estimateWordStreamHeight(
      computeLineHeightPx(targetFontAtMinAssist, profile.lineHeightRatio),
      lines,
      rowGapPx,
      input.tapeEnabled,
    );
    const leftoverPx =
      targetBudgetPx - compactChrome.heightPx - compactChrome.defaultAssistMarginTopPx - minStreamH;
    const recoveredAssistScale =
      assist.baseHeightPx > 0
        ? round2(clamp(leftoverPx / assist.baseHeightPx, assist.minScale, assist.nominalScale))
        : assist.minScale;

    return {
      fontSizePx: targetFontAtMinAssist,
      lineHeightPx: computeLineHeightPx(targetFontAtMinAssist, profile.lineHeightRatio),
      rowGapPx,
      assistScale: recoveredAssistScale,
    };
  };

  let solved = trySolveForLines(effectiveLines);
  while (!solved && effectiveLines > 1) {
    effectiveLines -= 1;
    solved = trySolveForLines(effectiveLines);
  }

  // Ultra-extreme fallback (e.g. tiny 360x320 window with Keymap/HandGuide enabled)
  if (!solved) {
    const rowGapPx = 4;
    const minLineHeight = computeLineHeightPx(minFloorPx, profile.lineHeightRatio);
    const minStreamH = estimateWordStreamHeight(minLineHeight, 1, rowGapPx, true);
    const remainingForAssist =
      targetBudgetPx - compactChrome.heightPx - compactChrome.defaultAssistMarginTopPx - minStreamH;

    let assistScale = 1;
    if (assist.active && assist.baseHeightPx > 0) {
      assistScale = floor2(clamp(remainingForAssist / assist.baseHeightPx, 0.28, assist.minScale));
    }

    const assistHeightPx = assist.active ? Math.round(assist.baseHeightPx * assistScale) : 0;
    const streamBudget = Math.max(
      30,
      targetBudgetPx - compactChrome.heightPx - compactChrome.defaultAssistMarginTopPx - assistHeightPx,
    );
    const fallbackFont = clamp(
      maxFontThatFitsStream(
        streamBudget,
        1,
        rowGapPx,
        true,
        profile.lineHeightRatio,
      ),
      10,
      nominalFontPx,
    );
    solved = {
      fontSizePx: fallbackFont,
      lineHeightPx: computeLineHeightPx(fallbackFont, profile.lineHeightRatio),
      rowGapPx,
      assistScale,
    };
  }

  const finalAssistHeightPx = assist.active ? Math.round(assist.baseHeightPx * solved.assistScale) : 0;
  const streamHeight = estimateWordStreamHeight(
    solved.lineHeightPx,
    effectiveLines,
    solved.rowGapPx,
    input.tapeEnabled,
  );
  const totalHeight =
    compactChrome.heightPx +
    streamHeight +
    compactChrome.defaultAssistMarginTopPx +
    finalAssistHeightPx;

  const effectiveKeymapScale =
    input.visualAssist === 'keymap' ? solved.assistScale : input.keymapSize;
  const effectiveHandGuideScale =
    input.visualAssist === 'hand_guide' ? solved.assistScale : input.handGuideSize;

  return {
    fontSizePx: solved.fontSizePx,
    lineHeightPx: solved.lineHeightPx,
    rowGapPx: solved.rowGapPx,
    arenaFontSizeCss: `${round2(solved.fontSizePx / 16)}rem`,
    arenaLineHeightCss: `${round2(solved.lineHeightPx / 16)}rem`,
    effectiveVisibleLines: effectiveLines,
    effectiveKeymapScale,
    effectiveHandGuideScale,
    assistMarginTopPx: compactChrome.defaultAssistMarginTopPx,
    opticalOffsetPx: 0,
    density: 'compact',
    estimatedTotalHeightPx: totalHeight,
    estimatedWordStreamHeightPx: streamHeight,
    isAdapted: true,
    typographyKey: `${input.fontSizePreset}|${solved.fontSizePx}|${solved.lineHeightPx}|${solved.rowGapPx}|l${effectiveLines}`,
  };
}
