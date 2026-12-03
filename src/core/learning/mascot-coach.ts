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
 * Pure headless Mascot Coach Engine ("Kibo") for Learning Mode.
 * Computes chapter-, level-, sub-level-, and finger-biomechanics-aware guidance
 * with zero DOM/Svelte dependencies and zero per-keystroke state mutations.
 */

import { hintForChar, type FingerId } from '../hand-guide/finger-map';
import { DEFAULT_KEYBOARD_LAYOUT } from '../keymap';
import type { EngineState } from '../typing-engine/types';
import type { LearningLevelDef } from './curriculum-schema';
import type { LearningSubLevelDef } from './sublevel-blueprint';

export type MascotMood =
  | 'briefing'
  | 'focused'
  | 'streak'
  | 'recovery'
  | 'milestone'
  | 'celebrating';

export type MascotHand = 'left' | 'right' | 'thumbs';

export interface MascotFingerBiomechanics {
  readonly targetChar: string;
  readonly displayChar: string;
  readonly fingerId: FingerId;
  readonly hand: MascotHand;
  readonly homeAnchorKey: string;
  readonly requiresShift: boolean;
  readonly shiftHand: 'left' | 'right' | null;
}

export interface MascotCoachInput {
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

export interface MascotCoachState {
  readonly mood: MascotMood;
  readonly headlineKey: string;
  readonly headlineParams: Readonly<Record<string, string | number>>;
  readonly messageKey: string;
  readonly messageParams: Readonly<Record<string, string | number>>;
  readonly chapterToneKey: string;
  readonly biomechanics: MascotFingerBiomechanics | null;
  readonly progressPct: number;
}

const HOME_ANCHOR_BY_FINGER: Readonly<Record<FingerId, string>> = {
  l_pinky: 'A',
  l_ring: 'S',
  l_middle: 'D',
  l_index: 'F',
  l_thumb: 'Space',
  r_thumb: 'Space',
  r_index: 'J',
  r_middle: 'K',
  r_ring: 'L',
  r_pinky: ';',
};

const CHAPTER_SHORT_CODE: Readonly<Record<string, string>> = {
  ch01_home_row: 'ch01',
  ch02_top_row_core: 'ch02',
  ch03_bottom_row_core: 'ch03',
  ch04_full_alpha_fluency: 'ch04',
  ch05_capitalization_shift: 'ch05',
  ch06_punctuation_grammar: 'ch06',
  ch07_numbers_numeric_reach: 'ch07',
  ch08_symbols_developer_syntax: 'ch08',
  ch09_speed_endurance_rhythm: 'ch09',
  ch10_grand_mastery_certification: 'ch10',
  ch11_word_patterns_compounds: 'ch11',
  ch12_numeric_keypad_data_entry: 'ch12',
  ch13_tech_readiness_digital: 'ch13',
  ch14_career_prep_executive: 'ch14',
  ch15_coding_essentials_web_software: 'ch15',
  ch16_elite_rhythm_gauntlet: 'ch16',
};

function resolveHand(finger: FingerId): MascotHand {
  if (finger === 'l_thumb' || finger === 'r_thumb') return 'thumbs';
  return finger.startsWith('l_') ? 'left' : 'right';
}

function formatDisplayChar(ch: string): string {
  if (ch === ' ') return 'Space';
  if (ch === '\n') return 'Enter';
  return ch;
}

export function resolveFingerBiomechanics(
  nextChar: string | null,
): MascotFingerBiomechanics | null {
  if (!nextChar) return null;
  if (nextChar === ' ') {
    return {
      targetChar: ' ',
      displayChar: 'Space',
      fingerId: 'r_thumb',
      hand: 'thumbs',
      homeAnchorKey: 'Space',
      requiresShift: false,
      shiftHand: null,
    };
  }

  const hint = hintForChar(DEFAULT_KEYBOARD_LAYOUT, nextChar);
  if (!hint) return null;

  return {
    targetChar: nextChar,
    displayChar: formatDisplayChar(nextChar),
    fingerId: hint.finger,
    hand: resolveHand(hint.finger),
    homeAnchorKey: HOME_ANCHOR_BY_FINGER[hint.finger],
    requiresShift: Boolean(hint.shiftFinger),
    shiftHand: hint.shiftFinger ? (hint.shiftFinger.startsWith('l_') ? 'left' : 'right') : null,
  };
}

export function evaluateMascotCoachState(input: MascotCoachInput): MascotCoachState {
  const {
    level,
    subLevel,
    engineState,
    nextExpectedChar,
    currentWordIndex,
    totalWords,
    wpm,
    accuracy,
    targetWpm,
    targetAccuracy,
  } = input;

  const progressPct = totalWords > 0
    ? Math.min(100, Math.round((currentWordIndex / totalWords) * 100))
    : 0;
  const biomechanics = engineState === 'Finished' ? null : resolveFingerBiomechanics(nextExpectedChar);
  const focusPreview = (subLevel?.focusKeys ?? level?.focusKeys ?? [])
    .filter((k) => k !== 'ShiftLeft' && k !== 'ShiftRight')
    .slice(0, 5)
    .join(' ')
    .toUpperCase();

  const chCode = level ? (CHAPTER_SHORT_CODE[level.chapterId] ?? 'ch01') : 'ch01';
  const chapterToneKey = `learning.mascot.chapterTone.${chCode}`;

  const subOrder = subLevel?.order ?? 1;
  const totalSubs = subLevel?.totalSubLevels ?? 1;
  const subKind = subLevel?.kind ?? 'word_foundation';

  // Idle / Ready / Suspended: Sub-level specific briefing tailored to Chapter + Level + Sub-level Kind
  if (engineState === 'Idle' || engineState === 'Ready' || engineState === 'Suspended') {
    const isWarmup = subOrder === 1;
    const isFinalSub = subOrder === totalSubs;
    const headlineKey = isFinalSub
      ? 'learning.mascot.stageHeadline.final'
      : isWarmup
        ? 'learning.mascot.stageHeadline.warmup'
        : 'learning.mascot.stageHeadline.step';

    return {
      mood: 'briefing',
      headlineKey,
      headlineParams: {
        step: subOrder,
        total: totalSubs,
        levelOrder: level?.order ?? 1,
      },
      messageKey: `learning.mascot.subLevelBrief.${subKind}`,
      messageParams: {
        keys: focusPreview || 'F J',
        wpm: targetWpm,
        acc: targetAccuracy,
        step: subOrder,
        total: totalSubs,
      },
      chapterToneKey,
      biomechanics,
      progressPct,
    };
  }

  if (engineState === 'Finished') {
    const passed = wpm >= targetWpm && accuracy >= targetAccuracy;
    const mood: MascotMood = passed ? 'celebrating' : 'recovery';
    return {
      mood,
      headlineKey: passed ? 'learning.mascot.moods.celebrating' : 'learning.mascot.moods.recovery',
      headlineParams: { step: subOrder, total: totalSubs },
      messageKey: passed
        ? 'learning.mascot.dynamic.stageCleared'
        : 'learning.mascot.dynamic.stageRetry',
      messageParams: {
        wpm: Math.round(wpm),
        targetWpm,
        acc: Math.round(accuracy),
        targetAcc: targetAccuracy,
        step: subOrder,
        total: totalSubs,
      },
      chapterToneKey,
      biomechanics: null,
      progressPct: 100,
    };
  }

  // Running state — dynamic evaluation without per-keystroke churn
  if (accuracy < targetAccuracy - 2 && currentWordIndex >= 2) {
    return {
      mood: 'recovery',
      headlineKey: 'learning.mascot.moods.recovery',
      headlineParams: { step: subOrder, total: totalSubs },
      messageKey: 'learning.mascot.dynamic.recovery',
      messageParams: {
        keys: focusPreview || 'F J',
        acc: Math.round(accuracy),
        targetAcc: targetAccuracy,
      },
      chapterToneKey,
      biomechanics,
      progressPct,
    };
  }

  if (progressPct >= 75) {
    return {
      mood: 'milestone',
      headlineKey: 'learning.mascot.moods.milestone',
      headlineParams: { step: subOrder, total: totalSubs },
      messageKey: 'learning.mascot.dynamic.finalStretch',
      messageParams: {
        pct: progressPct,
        wpm: Math.round(wpm),
        targetWpm,
      },
      chapterToneKey,
      biomechanics,
      progressPct,
    };
  }

  if (currentWordIndex >= 4 && accuracy >= 97 && wpm >= targetWpm) {
    return {
      mood: 'streak',
      headlineKey: 'learning.mascot.moods.streak',
      headlineParams: { step: subOrder, total: totalSubs },
      messageKey: 'learning.mascot.dynamic.cleanFlow',
      messageParams: {
        wpm: Math.round(wpm),
        acc: Math.round(accuracy),
      },
      chapterToneKey,
      biomechanics,
      progressPct,
    };
  }

  return {
    mood: 'focused',
    headlineKey: 'learning.mascot.moods.focused',
    headlineParams: { step: subOrder, total: totalSubs },
    messageKey: `learning.mascot.subLevelBrief.${subKind}`,
    messageParams: {
      keys: focusPreview || 'F J',
      wpm: targetWpm,
      acc: targetAccuracy,
      step: subOrder,
      total: totalSubs,
    },
    chapterToneKey,
    biomechanics,
    progressPct,
  };
}
