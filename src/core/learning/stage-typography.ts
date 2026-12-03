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
 * Pure headless Dynamic Stage Typography Engine for Learning Mode.
 * Zero Svelte, DOM, or store dependencies (UNIX Rule of Separation).
 *
 * Eliminates ambiguous manual `font_size` presets by computing WCAG 2.2 AA-compliant,
 * dual-axis viewport-responsive (`rem` + `clamp(..., min(vw, dvh), ...)`) typography
 * profiles calibrated per sub-level kind, domain complexity, drill token density,
 * and visual coach visibility.
 */

import type { LearningLevelDef } from './curriculum-schema';
import type { ArenaDrillDisplayMode } from './stage-instruction';
import type { LearningSubLevelDef, SubLevelKind } from './sublevel-blueprint';
import {
  LEARNING_CARDLESS_WCAG_FLOOR_REM,
  LEARNING_MAX_CEILING_REM,
  LEARNING_WCAG_MIN_FLOOR_REM,
  STAGE_TIER_CURVES,
  type StageContentDomain,
  type StageTierCurve,
  type StageTypographyTier,
} from './stage-typography-curves';

export {
  LEARNING_CARDLESS_WCAG_FLOOR_REM,
  LEARNING_MAX_CEILING_REM,
  LEARNING_WCAG_MIN_FLOOR_REM,
  STAGE_TIER_CURVES,
  type StageContentDomain,
  type StageTierCurve,
  type StageTypographyTier,
};

export interface DrillDensityMetrics {
  readonly wordCount: number;
  readonly totalChars: number;
  readonly avgTokenLength: number;
  readonly maxTokenLength: number;
  readonly hasLongTokens: boolean;
  readonly hasComplexChars: boolean;
}

export interface StageTypographyInput {
  readonly level: LearningLevelDef | null;
  readonly subLevel: LearningSubLevelDef | null;
  readonly displayMode: ArenaDrillDisplayMode;
  readonly density: DrillDensityMetrics;
  readonly hasVisualGuide: boolean;
}

export interface StageTypographySpec {
  readonly tier: StageTypographyTier;
  readonly domain: StageContentDomain;
  readonly minFloorRem: number;
  readonly maxCeilingRem: number;
  readonly wordStripPageSize: 5 | 6;
  readonly introTitleSizeCss: string;
  readonly introKeySizeCss: string;
  readonly introKeyHeightCss: string;
  readonly introLeadSizeCss: string;
  readonly tileSizeCss: string;
  readonly tileFontSizeCss: string;
  readonly tileGapCss: string;
  readonly wordStripFontSizeCss: string;
  readonly wordStripLineHeightCss: string;
  readonly wordStripPadXCss: string;
  readonly wordStripPadYCss: string;
  readonly wordStripSpaceWCss: string;
  readonly wordStripSpaceHCss: string;
  readonly wordStripSpaceFontCss: string;
  readonly arenaFontSizeCss: string;
  readonly arenaLineHeightCss: string;
  readonly cacheKey: string;
}

export const EMPTY_DRILL_DENSITY: DrillDensityMetrics = Object.freeze({
  wordCount: 0,
  totalChars: 0,
  avgTokenLength: 0,
  maxTokenLength: 0,
  hasLongTokens: false,
  hasComplexChars: false,
});

const CODING_CHAPTER_IDS = new Set([
  'ch08_symbols_developer_syntax',
  'ch15_coding_essentials_web_software',
]);
const NUMERIC_CHAPTER_IDS = new Set([
  'ch07_numbers_numeric_reach',
  'ch12_numeric_keypad_data_entry',
]);
const SHIFT_CHAPTER_IDS = new Set(['ch05_capitalization_shift']);
const CAREER_CHAPTER_IDS = new Set([
  'ch13_tech_readiness_digital',
  'ch14_career_prep_executive',
]);
const ELITE_CHAPTER_IDS = new Set([
  'ch09_speed_endurance_rhythm',
  'ch10_grand_mastery_certification',
  'ch16_elite_rhythm_gauntlet',
]);

const COMPLEX_CHAR_RE = /[0-9~`!@#$%^&*()_+\-=[\]{}|;:'",.<>/?\\]/;

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function formatFluidClamp(
  minRem: number,
  baseRem: number,
  vwCoeff: number,
  dvhCoeff: number,
  maxRem: number,
): string {
  const safeMin = round3(minRem);
  const safeMax = round3(Math.max(safeMin, maxRem));
  const safeBase = round3(baseRem);
  const safeVw = round3(vwCoeff);
  const safeDvh = round3(dvhCoeff);
  return `clamp(${safeMin}rem, min(calc(${safeBase}rem + ${safeVw}vw), calc(${safeBase}rem + ${safeDvh}dvh)), ${safeMax}rem)`;
}

/**
 * Computes token density metrics in a single O(N) pass.
 * Must be invoked strictly once when mounting/restarting a lesson drill, never per keystroke.
 */
export function measureDrillDensity(rawWords: readonly string[]): DrillDensityMetrics {
  const wordCount = rawWords.length;
  if (wordCount === 0) return EMPTY_DRILL_DENSITY;

  let totalChars = 0;
  let maxTokenLength = 0;
  let hasComplexChars = false;

  for (let i = 0; i < wordCount; i++) {
    const token = rawWords[i] ?? '';
    const len = token.length;
    totalChars += len;
    if (len > maxTokenLength) {
      maxTokenLength = len;
    }
    if (!hasComplexChars && COMPLEX_CHAR_RE.test(token)) {
      hasComplexChars = true;
    }
  }

  const avgTokenLength = round3(totalChars / wordCount);
  return Object.freeze({
    wordCount,
    totalChars,
    avgTokenLength,
    maxTokenLength,
    hasLongTokens: maxTokenLength >= 10,
    hasComplexChars,
  });
}

export function resolveStageContentDomain(
  chapterId: string | undefined | null,
): StageContentDomain {
  if (!chapterId) return 'standard';
  if (CODING_CHAPTER_IDS.has(chapterId)) return 'coding';
  if (NUMERIC_CHAPTER_IDS.has(chapterId)) return 'numeric';
  if (SHIFT_CHAPTER_IDS.has(chapterId)) return 'shift';
  if (CAREER_CHAPTER_IDS.has(chapterId)) return 'career';
  if (ELITE_CHAPTER_IDS.has(chapterId)) return 'elite';
  return 'standard';
}

function tierFromSubKind(kind: SubLevelKind): StageTypographyTier {
  switch (kind) {
    case 'key_discovery':
    case 'clinic_isolation':
      return 'tile_isolation';
    case 'alternation_cadence':
    case 'bigram_trigram':
      return 'tile_pattern';
    case 'word_foundation':
      return 'word_foundation';
    case 'word_fluency':
      return 'word_fluency';
    case 'phrase_rhythm':
      return 'phrase_rhythm';
    case 'sentence_precision':
      return 'sentence_precision';
    case 'speed_stamina':
      return 'speed_stamina';
    case 'mastery_check':
      return 'mastery_check';
  }
}

export function resolveStageTypographyTier(
  level: LearningLevelDef | null,
  subLevel: LearningSubLevelDef | null,
  displayMode: ArenaDrillDisplayMode,
): StageTypographyTier {
  if (subLevel) {
    return tierFromSubKind(subLevel.kind);
  }
  if (displayMode === 'tile_boxes') {
    return level?.archetype === 'key_intro' || level?.archetype === 'weak_spot_clinic'
      ? 'tile_isolation'
      : 'tile_pattern';
  }
  if (displayMode === 'word_strip') {
    return level?.archetype === 'word_drill' ? 'word_fluency' : 'word_foundation';
  }
  switch (level?.archetype) {
    case 'chapter_exam':
      return 'mastery_check';
    case 'sentence_flow':
    default:
      return 'sentence_precision';
  }
}

function resolveDensityScale(
  tier: StageTypographyTier,
  domain: StageContentDomain,
  density: DrillDensityMetrics,
): number {
  let factor = 1.0;

  if (domain === 'coding') {
    factor *= 0.94;
  } else if (domain === 'numeric') {
    factor *= 0.96;
  }

  // Tile boxes show 1 char per tile, so long word density doesn't shrink tiles.
  if (tier === 'tile_isolation' || tier === 'tile_pattern') {
    return factor;
  }

  if (density.maxTokenLength >= 12 || density.avgTokenLength >= 8.0) {
    factor *= 0.93;
  } else if (density.hasLongTokens || density.avgTokenLength >= 6.8) {
    factor *= 0.96;
  }

  return Math.max(0.9, Math.min(1.0, round3(factor)));
}

/**
 * Deterministically resolves fluid, WCAG 2.2 AA-compliant typography & geometry tokens
 * for the active Learning Mode sub-level, domain, density, and coach visibility.
 */
export function resolveStageTypography(input: StageTypographyInput): StageTypographySpec {
  const { level, subLevel, displayMode, density, hasVisualGuide } = input;
  const tier = resolveStageTypographyTier(level, subLevel, displayMode);
  const domain = resolveStageContentDomain(level?.chapterId);
  const curve: StageTierCurve = STAGE_TIER_CURVES[tier];

  const densityScale = resolveDensityScale(tier, domain, density);
  const coachBoost = hasVisualGuide ? 1.0 : 1.1;

  const isCardlessStage =
    tier === 'phrase_rhythm' ||
    tier === 'sentence_precision' ||
    tier === 'speed_stamina' ||
    tier === 'mastery_check';

  const minFloorRem = Math.max(
    isCardlessStage ? LEARNING_CARDLESS_WCAG_FLOOR_REM : LEARNING_WCAG_MIN_FLOOR_REM,
    curve.minRem,
  );
  const maxCeilingRem = round3(
    Math.min(
      LEARNING_MAX_CEILING_REM,
      Math.max(minFloorRem + 0.125, curve.maxRem * densityScale * coachBoost),
    ),
  );
  const baseRem = round3(curve.baseRem * densityScale);
  const vwCoeff = round3(curve.vwCoeff * densityScale * coachBoost);
  const dvhCoeff = round3(curve.dvhCoeff * densityScale * (hasVisualGuide ? 1.0 : 1.18));

  const arenaFontSizeCss = formatFluidClamp(
    minFloorRem,
    baseRem,
    vwCoeff,
    dvhCoeff,
    maxCeilingRem,
  );
  const arenaLineHeightCss = formatFluidClamp(
    minFloorRem * curve.lineHeightRatio,
    baseRem * curve.lineHeightRatio,
    vwCoeff * curve.lineHeightRatio,
    dvhCoeff * curve.lineHeightRatio,
    maxCeilingRem * curve.lineHeightRatio,
  );

  // Tile geometry scales harmoniously with tile tier + coach room
  const isIsolatedTile = tier === 'tile_isolation';
  const tileMin = isIsolatedTile ? 3.25 : 3.0;
  const tileMax = (isIsolatedTile ? 5.625 : 5.125) * (hasVisualGuide ? 1.0 : 1.08);
  const tileBase = isIsolatedTile ? 1.55 : 1.45;
  const tileVw = (isIsolatedTile ? 4.7 : 4.3) * (hasVisualGuide ? 1.0 : 1.08);
  const tileDvh = (isIsolatedTile ? 5.7 : 5.2) * (hasVisualGuide ? 1.0 : 1.18);
  const tileSizeCss = formatFluidClamp(tileMin, tileBase, tileVw, tileDvh, tileMax);
  const tileFontSizeCss = formatFluidClamp(
    isIsolatedTile ? 1.75 : 1.625,
    baseRem,
    vwCoeff,
    dvhCoeff,
    maxCeilingRem,
  );
  const tileGapCss = formatFluidClamp(0.42, 0.2, 0.55, 0.55, isIsolatedTile ? 0.8 : 0.72);

  // Word strip tokens (chips + space tiles)
  const wordStripPageSize: 5 | 6 =
    density.avgTokenLength >= 7.5 || density.maxTokenLength >= 11 ? 5 : 6;
  const wordStripPadXCss = formatFluidClamp(0.75, 0.45, 0.65, 0.7, 1.25);
  const wordStripPadYCss = formatFluidClamp(0.4, 0.25, 0.35, 0.4, 0.75);
  const wordStripSpaceWCss = formatFluidClamp(2.125, 1.15, 1.35, 1.45, 2.875);
  const wordStripSpaceHCss = formatFluidClamp(2.5, 1.35, 1.6, 1.75, 3.5);
  const wordStripSpaceFontCss = formatFluidClamp(1.0, 0.65, 0.7, 0.75, 1.375);

  // Intro Gate Card scales consistently without relying on static breakpoints
  const introCurve = STAGE_TIER_CURVES.intro_discovery;
  const introMax = introCurve.maxRem * (hasVisualGuide ? 1.0 : 1.1);
  const introTitleSizeCss = formatFluidClamp(
    introCurve.minRem,
    introCurve.baseRem,
    introCurve.vwCoeff,
    introCurve.dvhCoeff * (hasVisualGuide ? 1.0 : 1.18),
    introMax,
  );
  const introKeySizeCss = formatFluidClamp(
    1.625,
    0.95,
    1.85,
    1.85 * (hasVisualGuide ? 1.0 : 1.18),
    introMax + 0.125,
  );
  const introKeyHeightCss = formatFluidClamp(
    3.125,
    1.75,
    2.5,
    2.75 * (hasVisualGuide ? 1.0 : 1.15),
    4.25,
  );
  const introLeadSizeCss = formatFluidClamp(0.875, 0.68, 0.45, 0.45, 1.0625);

  const cacheKey = `${tier}|${domain}|${densityScale}|${hasVisualGuide ? 'g1' : 'g0'}|p${wordStripPageSize}`;

  return Object.freeze({
    tier,
    domain,
    minFloorRem,
    maxCeilingRem,
    wordStripPageSize,
    introTitleSizeCss,
    introKeySizeCss,
    introKeyHeightCss,
    introLeadSizeCss,
    tileSizeCss,
    tileFontSizeCss,
    tileGapCss,
    wordStripFontSizeCss: arenaFontSizeCss,
    wordStripLineHeightCss: arenaLineHeightCss,
    wordStripPadXCss,
    wordStripPadYCss,
    wordStripSpaceWCss,
    wordStripSpaceHCss,
    wordStripSpaceFontCss,
    arenaFontSizeCss,
    arenaLineHeightCss,
    cacheKey,
  });
}

