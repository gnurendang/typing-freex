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
 * Pure headless Stage Instruction & Pedagogical Display Engine for Learning Mode.
 * Zero Svelte, DOM, or IPC dependencies (UNIX Rule of Separation).
 *
 * Maps each LearningLevelDef + LearningSubLevelDef + active character biomechanics
 * into Typing.com-inspired beginner-friendly instruction states and tile windows.
 */

import { resolveFingerBiomechanics } from './mascot-coach';
import type { LearningLevelDef, LessonArchetype } from './curriculum-schema';
import type { LearningSubLevelDef, SubLevelKind } from './sublevel-blueprint';
import type { EngineState, WordState } from '../typing-engine/types';
import type { FingerId } from '../hand-guide/finger-map';
import {
  buildTileBoxIndex,
  sliceTileBoxWindow,
  type TileBoxIndex,
} from './tile-box-index';

export type ArenaDrillDisplayMode =
  | 'tile_boxes'
  | 'word_strip'
  | 'sentence_stage';

export type FingerReachDirection =
  | 'home_anchor'
  | 'top_reach'
  | 'bottom_curl'
  | 'center_reach'
  | 'number_reach'
  | 'symbol_reach'
  | 'thumb_space';

export interface TileBoxItem {
  readonly index: number;
  readonly wordIndex: number;
  readonly charIndex: number;
  readonly char: string;
  readonly displayLabel: string;
  readonly isSpace: boolean;
  readonly status: 'pending' | 'active' | 'correct' | 'incorrect';
}

export interface TileBoxWindow {
  readonly items: readonly TileBoxItem[];
  readonly activeIndexInWindow: number;
  readonly pageIndex: number;
  readonly totalPages: number;
  readonly totalItems: number;
  readonly completedItems: number;
}

export interface StageInstructionInput {
  readonly level: LearningLevelDef | null;
  readonly subLevel: LearningSubLevelDef | null;
  readonly engineState: EngineState;
  readonly nextExpectedChar: string | null;
  readonly currentWordIndex: number;
  readonly totalWords: number;
  readonly wpm: number;
  readonly accuracy: number;
  readonly targetWpm: number;
  readonly targetAccuracy: number;
}

export interface StageInstructionState {
  readonly displayMode: ArenaDrillDisplayMode;
  readonly showStartTypingCallout: boolean;
  readonly greetingKey: string;
  readonly promptLeadKey: string;
  readonly promptLeadParams: Readonly<Record<string, string | number>>;
  readonly subtextKey: string;
  readonly subtextParams: Readonly<Record<string, string | number>>;
  readonly targetKeyLabel: string;
  readonly isSpaceTarget: boolean;
  readonly isEnterTarget: boolean;
  readonly fingerId: FingerId | null;
  readonly fingerLabelKey: string | null;
  readonly homeAnchorKey: string | null;
  readonly reachDirection: FingerReachDirection;
  readonly requiresShift: boolean;
  readonly shiftLabelKey: string | null;
  readonly archetype: LessonArchetype;
  readonly subKind: SubLevelKind | null;
}

const HOME_ANCHOR_CHARS = new Set(['a', 's', 'd', 'f', 'j', 'k', 'l', ';']);
const CENTER_REACH_CHARS = new Set(['g', 'h', 'G', 'H', 't', 'y', 'b', 'n']);
const TOP_ROW_CHARS = new Set(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\']);
const BOTTOM_ROW_CHARS = new Set(['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/']);
const NUMBER_ROW_CHARS = new Set(['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=']);
const SHIFTED_SYMBOL_CHARS = new Set([
  '~', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '_', '+',
  '{', '}', '|', ':', '"', '<', '>', '?',
]);

export function resolveArenaDisplayMode(
  level: LearningLevelDef | null,
  subLevel: LearningSubLevelDef | null,
): ArenaDrillDisplayMode {
  if (subLevel) {
    switch (subLevel.kind) {
      case 'key_discovery':
      case 'alternation_cadence':
      case 'bigram_trigram':
      case 'clinic_isolation':
        return 'tile_boxes';
      case 'word_foundation':
      case 'word_fluency':
        return 'word_strip';
      case 'phrase_rhythm':
      case 'sentence_precision':
      case 'speed_stamina':
      case 'mastery_check':
        return 'sentence_stage';
    }
  }

  switch (level?.archetype) {
    case 'key_intro':
    case 'weak_spot_clinic':
      return 'tile_boxes';
    case 'word_drill':
      return 'word_strip';
    case 'sentence_flow':
    case 'chapter_exam':
    default:
      return 'sentence_stage';
  }
}

export function resolveFingerReachDirection(char: string | null): FingerReachDirection {
  if (!char) return 'home_anchor';
  if (char === ' ') return 'thumb_space';
  if (char === '\n') return 'center_reach';
  if (SHIFTED_SYMBOL_CHARS.has(char)) return 'symbol_reach';
  if (NUMBER_ROW_CHARS.has(char)) return 'number_reach';
  const lower = char.toLowerCase();
  if (HOME_ANCHOR_CHARS.has(lower)) return 'home_anchor';
  if (lower === 'g' || lower === 'h') return 'center_reach';
  if (TOP_ROW_CHARS.has(lower)) return 'top_reach';
  if (BOTTOM_ROW_CHARS.has(lower)) return 'bottom_curl';
  if (CENTER_REACH_CHARS.has(char)) return 'center_reach';
  return 'home_anchor';
}

export function formatKeycapLabel(char: string | null): string {
  if (!char) return '';
  if (char === ' ') return 'Space';
  if (char === '\n') return 'Enter';
  if (char.length === 1 && char >= 'a' && char <= 'z') {
    return char.toUpperCase();
  }
  return char;
}

function resolveGreetingKey(
  engineState: EngineState,
  currentWordIndex: number,
  accuracy: number,
  targetAccuracy: number,
  subKind: SubLevelKind | null,
): string {
  if (engineState === 'Ready' || (engineState === 'Idle' && currentWordIndex === 0)) {
    if (subKind === 'key_discovery') return 'learning.stageInstruction.greetings.discovery';
    if (subKind === 'mastery_check') return 'learning.stageInstruction.greetings.exam';
    return 'learning.stageInstruction.greetings.ready';
  }
  if (engineState === 'Running' && currentWordIndex >= 2 && accuracy < targetAccuracy - 2) {
    return 'learning.stageInstruction.greetings.recovery';
  }
  if (engineState === 'Running' && accuracy >= 97 && currentWordIndex >= 3) {
    return 'learning.stageInstruction.greetings.great';
  }
  return 'learning.stageInstruction.greetings.active';
}

type StageDomainTone = 'standard' | 'shift' | 'numeric' | 'coding' | 'career' | 'elite';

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

function resolveStageDomainTone(chapterId: string | undefined): StageDomainTone {
  if (!chapterId) return 'standard';
  if (CODING_CHAPTER_IDS.has(chapterId)) return 'coding';
  if (NUMERIC_CHAPTER_IDS.has(chapterId)) return 'numeric';
  if (SHIFT_CHAPTER_IDS.has(chapterId)) return 'shift';
  if (CAREER_CHAPTER_IDS.has(chapterId)) return 'career';
  if (ELITE_CHAPTER_IDS.has(chapterId)) return 'elite';
  return 'standard';
}

function resolveStageSubtext(
  level: LearningLevelDef | null,
  subLevel: LearningSubLevelDef | null,
  focusPreview: string,
  targetWpm: number,
  targetAccuracy: number,
): { key: string; params: Readonly<Record<string, string | number>> } {
  const subKind = subLevel?.kind;
  const archetype = level?.archetype ?? 'key_intro';
  const domain = resolveStageDomainTone(level?.chapterId);

  if (subKind) {
    if (
      domain !== 'standard' &&
      (subKind === 'word_foundation' ||
        subKind === 'word_fluency' ||
        subKind === 'phrase_rhythm' ||
        subKind === 'sentence_precision' ||
        subKind === 'speed_stamina' ||
        subKind === 'mastery_check')
    ) {
      return {
        key: `learning.stageInstruction.subtexts.domains.${domain}.${subKind}`,
        params: {
          keys: focusPreview || 'F J',
          wpm: targetWpm,
          acc: targetAccuracy,
        },
      };
    }

    return {
      key: `learning.stageInstruction.subtexts.kinds.${subKind}`,
      params: {
        keys: focusPreview || 'F J',
        wpm: targetWpm,
        acc: targetAccuracy,
      },
    };
  }

  return {
    key: `learning.stageInstruction.subtexts.archetypes.${archetype}`,
    params: {
      keys: focusPreview || 'F J',
      wpm: targetWpm,
      acc: targetAccuracy,
    },
  };
}

export interface StaticStageInstructionContext {
  readonly displayMode: ArenaDrillDisplayMode;
  readonly subKind: SubLevelKind | null;
  readonly archetype: LessonArchetype;
  readonly focusPreview: string;
  readonly subtextKey: string;
  readonly subtextParams: Readonly<Record<string, string | number>>;
}

/**
 * Precomputes the static per-sub-level metadata once on drill mount so keystrokes
 * only resolve the active character's biomechanics without array/string churn.
 */
export function buildStaticStageContext(input: {
  readonly level: LearningLevelDef | null;
  readonly subLevel: LearningSubLevelDef | null;
  readonly targetWpm: number;
  readonly targetAccuracy: number;
}): StaticStageInstructionContext {
  const {
    level,
    subLevel,
    targetWpm,
    targetAccuracy,
  } = input;

  const displayMode = resolveArenaDisplayMode(level, subLevel);
  const subKind = subLevel?.kind ?? null;
  const archetype: LessonArchetype = level?.archetype ?? 'weak_spot_clinic';
  const focusPreview = (subLevel?.focusKeys ?? level?.focusKeys ?? [])
    .filter((k) => k !== 'ShiftLeft' && k !== 'ShiftRight')
    .slice(0, 5)
    .map((k) => formatKeycapLabel(k))
    .filter(Boolean)
    .join(' ');
  const subtext = resolveStageSubtext(
    level,
    subLevel,
    focusPreview,
    targetWpm,
    targetAccuracy,
  );

  return {
    displayMode,
    subKind,
    archetype,
    focusPreview,
    subtextKey: subtext.key,
    subtextParams: subtext.params,
  };
}

/**
 * Computes beginner-friendly, biomechanics-accurate stage instruction metadata
 * tailored per level archetype, sub-level kind, chapter, and active character.
 */
export function resolveStageInstruction(
  input: StageInstructionInput,
  staticContext?: StaticStageInstructionContext,
): StageInstructionState {
  const {
    level,
    subLevel,
    engineState,
    nextExpectedChar,
    currentWordIndex,
    accuracy,
    targetWpm,
    targetAccuracy,
  } = input;

  const ctx =
    staticContext ??
    buildStaticStageContext({
      level,
      subLevel,
      targetWpm,
      targetAccuracy,
    });

  const biomechanics =
    engineState === 'Finished' ? null : resolveFingerBiomechanics(nextExpectedChar);
  const reachDirection = resolveFingerReachDirection(nextExpectedChar);

  const greetingKey = resolveGreetingKey(
    engineState,
    currentWordIndex,
    accuracy,
    targetAccuracy,
    ctx.subKind,
  );

  const fingerLabelKey = biomechanics
    ? `learning.mascot.fingers.${biomechanics.fingerId}`
    : null;
  const shiftLabelKey =
    biomechanics?.requiresShift && biomechanics.shiftHand
      ? `learning.mascot.shift.${biomechanics.shiftHand}`
      : null;

  let promptLeadKey = 'learning.stageInstruction.leads.default';
  const promptLeadParams: Record<string, string | number> = {
    keys: ctx.focusPreview || 'F J',
    wpm: targetWpm,
    acc: targetAccuracy,
  };

  if (biomechanics && fingerLabelKey) {
    promptLeadKey = `learning.stageInstruction.leads.${reachDirection}`;
    promptLeadParams.anchor = biomechanics.homeAnchorKey;
    promptLeadParams.key = formatKeycapLabel(nextExpectedChar);
  } else if (ctx.subKind) {
    promptLeadKey = `learning.stageInstruction.leads.kind_${ctx.subKind}`;
  }

  return {
    displayMode: ctx.displayMode,
    showStartTypingCallout:
      (engineState === 'Ready' || engineState === 'Idle') && currentWordIndex === 0,
    greetingKey,
    promptLeadKey,
    promptLeadParams,
    subtextKey: ctx.subtextKey,
    subtextParams: ctx.subtextParams,
    targetKeyLabel: formatKeycapLabel(nextExpectedChar),
    isSpaceTarget: nextExpectedChar === ' ',
    isEnterTarget: nextExpectedChar === '\n',
    fingerId: biomechanics?.fingerId ?? null,
    fingerLabelKey,
    homeAnchorKey: biomechanics?.homeAnchorKey ?? null,
    reachDirection,
    requiresShift: Boolean(biomechanics?.requiresShift),
    shiftLabelKey,
    archetype: ctx.archetype,
    subKind: ctx.subKind,
  };
}

/**
 * Slices a stable paginated window (Typing.com 8-box style) around the active character.
 * Uses a precomputed `TileBoxIndex` for O(windowSize) slicing on the hot path, and falls
 * back to building an index on demand when called standalone without a cached index.
 */
export function buildTileBoxWindow(
  words: readonly WordState[],
  currentWordIndex: number,
  currentCharIndex: number,
  windowSize = 8,
  precomputedIndex?: TileBoxIndex,
): TileBoxWindow {
  const index = precomputedIndex ?? buildTileBoxIndex(words);
  return sliceTileBoxWindow(index, words, currentWordIndex, currentCharIndex, windowSize);
}

