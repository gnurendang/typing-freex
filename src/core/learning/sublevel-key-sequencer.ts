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
 * Pure headless Sub-Level Key & Screen Sequencer (Typing.com Parity).
 * Zero Svelte, DOM, or IPC dependencies (UNIX Rule of Separation).
 *
 * Guarantees strict cumulative key introduction:
 * - Every newly introduced key receives its own sequential `key_discovery` screen
 *   with an isolated single-key warmup before being combined with previously unlocked keys.
 * - No key from a later sub-level ever leaks into an earlier sub-level's `unlockedKeys`.
 * - Level 1 (`F`, `J`) starts with pure single-key drills without Space until `Space`
 *   is explicitly introduced on Screen 5.
 */

import type { LessonArchetypeCore, SubLevelKind } from './sublevel-blueprint';

export type SubLevelScreenCategory = 'intro' | 'standard' | 'exam';

export interface SubLevelSequencerSource {
  readonly id: string;
  readonly chapterId: string;
  readonly order: number;
  readonly archetype: LessonArchetypeCore;
  readonly focusKeys: readonly string[];
  readonly unlockedKeys: readonly string[];
}

export interface SubLevelScreenSpec {
  readonly kind: SubLevelKind;
  readonly screenCategory: SubLevelScreenCategory;
  readonly introducedKey: string | null;
  readonly requiresSpace: boolean;
  readonly isolateIntroducedKeyOnly: boolean;
  readonly focusKeys: readonly string[];
  readonly unlockedKeys: readonly string[];
  readonly targetWordCountOverride: number | null;
}

const MODIFIER_KEYS = new Set(['ShiftLeft', 'ShiftRight']);

function sanitizeFocusKeys(focusKeys: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const key of focusKeys) {
    if (!key || MODIFIER_KEYS.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function resolvePriorUnlockedKeys(
  unlockedKeys: readonly string[],
  introKeys: readonly string[],
): string[] {
  const introSet = new Set(introKeys);
  const out: string[] = [];
  for (const key of unlockedKeys) {
    if (!introSet.has(key)) {
      out.push(key);
    }
  }
  return out;
}

function makeScreen(spec: SubLevelScreenSpec): SubLevelScreenSpec {
  return Object.freeze({
    ...spec,
    focusKeys: Object.freeze([...spec.focusKeys]),
    unlockedKeys: Object.freeze([...spec.unlockedKeys]),
  });
}

/**
 * Canonical 11-screen progression for Chapter 1 Level 1 (F, J, and Space),
 * matching Typing.com's "J, F, and Space" 11-screen pedagogy:
 * 1: Intro F (F only, no space)
 * 2: Intro J (J + F, no space)
 * 3: F/J alternation (no space)
 * 4: F/J pair rhythm (no space)
 * 5: Intro Space (short F/J tokens separated by Space)
 * 6..10: Progressive alternation, bigrams, word foundation, phrase rhythm, stamina
 * 11: Mastery Check
 */
function buildBeginnerAnchorSequence(
  focusKeys: readonly string[],
  fullUnlockedKeys: readonly string[],
): readonly SubLevelScreenSpec[] {
  const firstKey = focusKeys[0] ?? 'f';
  const secondKey = focusKeys[1] ?? 'j';
  const pairFocus = [firstKey, secondKey];
  const pairUnlocked = Array.from(new Set([...fullUnlockedKeys, firstKey, secondKey]));

  return [
    makeScreen({
      kind: 'key_discovery',
      screenCategory: 'intro',
      introducedKey: firstKey,
      requiresSpace: false,
      isolateIntroducedKeyOnly: true,
      focusKeys: [firstKey],
      unlockedKeys: [firstKey],
      targetWordCountOverride: 8,
    }),
    makeScreen({
      kind: 'key_discovery',
      screenCategory: 'intro',
      introducedKey: secondKey,
      requiresSpace: false,
      isolateIntroducedKeyOnly: false,
      focusKeys: [secondKey, firstKey],
      unlockedKeys: [firstKey, secondKey],
      targetWordCountOverride: 12,
    }),
    makeScreen({
      kind: 'alternation_cadence',
      screenCategory: 'standard',
      introducedKey: null,
      requiresSpace: false,
      isolateIntroducedKeyOnly: false,
      focusKeys: pairFocus,
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: 16,
    }),
    makeScreen({
      kind: 'bigram_trigram',
      screenCategory: 'standard',
      introducedKey: null,
      requiresSpace: false,
      isolateIntroducedKeyOnly: false,
      focusKeys: pairFocus,
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: 16,
    }),
    makeScreen({
      kind: 'key_discovery',
      screenCategory: 'intro',
      introducedKey: ' ',
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys: [' ', firstKey, secondKey],
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: 8,
    }),
    makeScreen({
      kind: 'alternation_cadence',
      screenCategory: 'standard',
      introducedKey: null,
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys: pairFocus,
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: 10,
    }),
    makeScreen({
      kind: 'bigram_trigram',
      screenCategory: 'standard',
      introducedKey: null,
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys: pairFocus,
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: 12,
    }),
    makeScreen({
      kind: 'word_foundation',
      screenCategory: 'standard',
      introducedKey: null,
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys: pairFocus,
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: 14,
    }),
    makeScreen({
      kind: 'phrase_rhythm',
      screenCategory: 'standard',
      introducedKey: null,
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys: pairFocus,
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: 18,
    }),
    makeScreen({
      kind: 'speed_stamina',
      screenCategory: 'standard',
      introducedKey: null,
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys: pairFocus,
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: 20,
    }),
    makeScreen({
      kind: 'mastery_check',
      screenCategory: 'exam',
      introducedKey: null,
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys: pairFocus,
      unlockedKeys: pairUnlocked,
      targetWordCountOverride: null,
    }),
  ];
}

function buildKeyIntroSequence(level: SubLevelSequencerSource): readonly SubLevelScreenSpec[] {
  const allFocus = sanitizeFocusKeys(level.focusKeys);
  const fullUnlocked = level.unlockedKeys.length > 0 ? [...level.unlockedKeys] : [...allFocus];
  const priorKeys = resolvePriorUnlockedKeys(fullUnlocked, allFocus);

  // Level 1 (F & J, with no prior unlocked keys) uses the dedicated Space-delayed 11-screen flow.
  if (priorKeys.length === 0 && allFocus.length >= 2) {
    return buildBeginnerAnchorSequence(allFocus, fullUnlocked);
  }

  // Cap sequential per-key discovery cards to at most 5 keys (for Shift / multi-symbol levels)
  // while still unlocking remaining level keys for late consolidation screens.
  const introKeys = allFocus.length > 5 ? allFocus.slice(0, 4) : allFocus;
  const screens: SubLevelScreenSpec[] = [];
  const cumulativeKeys = [...priorKeys];

  for (let i = 0; i < introKeys.length; i++) {
    const newKey = introKeys[i]!;
    if (!cumulativeKeys.includes(newKey)) {
      cumulativeKeys.push(newKey);
    }
    const introducedSoFar = introKeys.slice(0, i + 1);

    // Discovery screen: strict single-key isolation (8 chars, no Space yet)
    screens.push(
      makeScreen({
        kind: 'key_discovery',
        screenCategory: 'intro',
        introducedKey: newKey,
        requiresSpace: false,
        isolateIntroducedKeyOnly: true,
        focusKeys: [newKey],
        unlockedKeys: [...cumulativeKeys],
        targetWordCountOverride: 8,
      }),
    );

    // Immediate reinforcement screen pairing the newly introduced key with prior unlocked keys
    if (introKeys.length <= 2) {
      screens.push(
        makeScreen({
          kind: 'alternation_cadence',
          screenCategory: 'standard',
          introducedKey: null,
          requiresSpace: true,
          isolateIntroducedKeyOnly: false,
          focusKeys: [...introducedSoFar],
          unlockedKeys: [...cumulativeKeys],
          targetWordCountOverride: 10 + i * 2,
        }),
      );
      screens.push(
        makeScreen({
          kind: 'bigram_trigram',
          screenCategory: 'standard',
          introducedKey: null,
          requiresSpace: true,
          isolateIntroducedKeyOnly: false,
          focusKeys: [...introducedSoFar],
          unlockedKeys: [...cumulativeKeys],
          targetWordCountOverride: 12 + i * 2,
        }),
      );
    } else if (introKeys.length <= 4) {
      screens.push(
        makeScreen({
          kind: i % 2 === 0 ? 'alternation_cadence' : 'bigram_trigram',
          screenCategory: 'standard',
          introducedKey: null,
          requiresSpace: true,
          isolateIntroducedKeyOnly: false,
          focusKeys: [...introducedSoFar],
          unlockedKeys: [...cumulativeKeys],
          targetWordCountOverride: 10 + i * 2,
        }),
      );
    } else if (i === 0 || i === 2 || i === introKeys.length - 1) {
      screens.push(
        makeScreen({
          kind: i % 2 === 0 ? 'alternation_cadence' : 'bigram_trigram',
          screenCategory: 'standard',
          introducedKey: null,
          requiresSpace: true,
          isolateIntroducedKeyOnly: false,
          focusKeys: [...introducedSoFar],
          unlockedKeys: [...cumulativeKeys],
          targetWordCountOverride: 12 + i * 2,
        }),
      );
    }
  }

  // Consolidation sequence after all level focus keys have been introduced
  const consolidationKinds: readonly SubLevelKind[] =
    introKeys.length <= 2
      ? ['word_foundation', 'word_fluency', 'phrase_rhythm', 'speed_stamina']
      : introKeys.length <= 3
        ? ['word_foundation', 'word_fluency', 'phrase_rhythm', 'speed_stamina']
        : introKeys.length === 4
          ? ['word_foundation', 'word_fluency', 'speed_stamina']
          : ['word_foundation', 'word_fluency', 'phrase_rhythm', 'speed_stamina'];

  for (const kind of consolidationKinds) {
    screens.push(
      makeScreen({
        kind,
        screenCategory: 'standard',
        introducedKey: null,
        requiresSpace: true,
        isolateIntroducedKeyOnly: false,
        focusKeys: allFocus,
        unlockedKeys: fullUnlocked,
        targetWordCountOverride: null,
      }),
    );
  }

  screens.push(
    makeScreen({
      kind: 'mastery_check',
      screenCategory: 'exam',
      introducedKey: null,
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys: allFocus,
      unlockedKeys: fullUnlocked,
      targetWordCountOverride: null,
    }),
  );

  return screens;
}

function buildStandardSequence(
  kinds: readonly SubLevelKind[],
  focusKeys: readonly string[],
  unlockedKeys: readonly string[],
): readonly SubLevelScreenSpec[] {
  return kinds.map((kind, idx) =>
    makeScreen({
      kind,
      screenCategory: idx === kinds.length - 1 ? 'exam' : 'standard',
      introducedKey: null,
      requiresSpace: true,
      isolateIntroducedKeyOnly: false,
      focusKeys,
      unlockedKeys,
      targetWordCountOverride: null,
    }),
  );
}

/**
 * Generates the ordered sequence of sub-level screens (6..13) for any curriculum level.
 */
export function buildSubLevelScreenSpecs(
  level: SubLevelSequencerSource,
): readonly SubLevelScreenSpec[] {
  const focusKeys = sanitizeFocusKeys(level.focusKeys);
  const unlockedKeys = level.unlockedKeys.length > 0 ? level.unlockedKeys : focusKeys;

  switch (level.archetype) {
    case 'key_intro':
      return buildKeyIntroSequence(level);

    case 'word_drill':
      return buildStandardSequence(
        [
          'word_foundation',
          'bigram_trigram',
          'alternation_cadence',
          'word_foundation',
          'word_fluency',
          'phrase_rhythm',
          'sentence_precision',
          'speed_stamina',
          'mastery_check',
        ],
        focusKeys,
        unlockedKeys,
      );

    case 'sentence_flow':
      return buildStandardSequence(
        [
          'word_fluency',
          'phrase_rhythm',
          'sentence_precision',
          'phrase_rhythm',
          'sentence_precision',
          'speed_stamina',
          'speed_stamina',
          'mastery_check',
        ],
        focusKeys,
        unlockedKeys,
      );

    case 'weak_spot_clinic':
      return buildStandardSequence(
        [
          'clinic_isolation',
          'bigram_trigram',
          'alternation_cadence',
          'word_foundation',
          'word_fluency',
          'phrase_rhythm',
          'speed_stamina',
          'mastery_check',
        ],
        focusKeys,
        unlockedKeys,
      );

    case 'chapter_exam':
      return buildStandardSequence(
        [
          'word_fluency',
          'phrase_rhythm',
          'sentence_precision',
          'speed_stamina',
          'speed_stamina',
          'mastery_check',
        ],
        focusKeys,
        unlockedKeys,
      );
  }
}

