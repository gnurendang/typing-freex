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
 * Pure headless Sub-Level Blueprint Generator for Learning Mode (Typing.com-style progression).
 * Zero Svelte, DOM, or IPC dependencies (UNIX Rule of Separation).
 */

import {
  buildSubLevelScreenSpecs,
  type SubLevelScreenCategory,
  type SubLevelScreenSpec,
} from './sublevel-key-sequencer';
import { resolveSubLevelSupportsLanguage } from './language-scope-policy';

export type LessonArchetypeCore =
  | 'key_intro'
  | 'word_drill'
  | 'sentence_flow'
  | 'weak_spot_clinic'
  | 'chapter_exam';

export type SubLevelKind =
  | 'key_discovery'
  | 'alternation_cadence'
  | 'bigram_trigram'
  | 'word_foundation'
  | 'word_fluency'
  | 'phrase_rhythm'
  | 'sentence_precision'
  | 'speed_stamina'
  | 'clinic_isolation'
  | 'mastery_check';

export interface SubLevelCriteria {
  readonly minAccuracy: number;
  readonly minWpm: number;
  readonly starWpm: readonly [number, number, number];
  readonly starAccuracy: readonly [number, number, number];
  readonly targetWordCount: number;
}

export interface LearningSubLevelDef {
  readonly id: string;
  readonly levelId: string;
  readonly chapterId: string;
  readonly order: number;
  readonly totalSubLevels: number;
  readonly kind: SubLevelKind;
  readonly screenCategory: SubLevelScreenCategory;
  readonly introducedKey: string | null;
  readonly requiresSpace: boolean;
  readonly isolateIntroducedKeyOnly: boolean;
  readonly targetCharCountOverride: number | null;
  readonly supportsLanguage: boolean;
  readonly titleKey: string;
  readonly objectiveKey: string;
  readonly focusKeys: readonly string[];
  readonly unlockedKeys: readonly string[];
  readonly prerequisiteSubLevelId: string | null;
  readonly criteria: SubLevelCriteria;
}

export interface SubLevelSourceLevel {
  readonly id: string;
  readonly chapterId: string;
  readonly order: number;
  readonly archetype: LessonArchetypeCore;
  readonly supportsLanguage: boolean;
  readonly focusKeys: readonly string[];
  readonly unlockedKeys: readonly string[];
  readonly criteria: SubLevelCriteria;
}

export interface ParsedSubLevelId {
  readonly levelId: string;
  readonly subOrder: number;
}

const SUB_ID_PATTERN = /^(.+)__sub(\d{2})$/;

export function formatSubLevelId(levelId: string, subOrder: number): string {
  return `${levelId}__sub${String(subOrder).padStart(2, '0')}`;
}

export function parseSubLevelId(id: string): ParsedSubLevelId | null {
  const match = SUB_ID_PATTERN.exec(id);
  if (!match) return null;
  const levelId = match[1];
  const subOrder = Number.parseInt(match[2] ?? '', 10);
  if (!levelId || !Number.isFinite(subOrder) || subOrder < 1) return null;
  return { levelId, subOrder };
}

function scaleCriteriaForStage(
  base: SubLevelCriteria,
  index: number,
  total: number,
  spec: SubLevelScreenSpec,
): SubLevelCriteria {
  // Progressive difficulty ramp: early sub-levels focus on clean muscle memory (lower WPM, shorter stream),
  // peaking at 100% of the level's canonical criteria on the final mastery_check sub-level.
  if (total <= 1 || index === total - 1) {
    return Object.freeze({
      minAccuracy: base.minAccuracy,
      minWpm: base.minWpm,
      starWpm: base.starWpm,
      starAccuracy: base.starAccuracy,
      targetWordCount: base.targetWordCount,
    });
  }

  const ratio = index / (total - 1);
  const wpmFactor = 0.65 + ratio * 0.35;
  const wordFactor =
    spec.kind === 'key_discovery' || spec.kind === 'clinic_isolation'
      ? 0.45
      : 0.52 + ratio * 0.48;

  const minWpm = Math.max(6, Math.round(base.minWpm * wpmFactor));
  const star1Wpm = Math.max(minWpm, Math.round(base.starWpm[0] * wpmFactor));
  const star2Wpm = Math.max(star1Wpm + 2, Math.round(base.starWpm[1] * wpmFactor));
  const star3Wpm = Math.max(star2Wpm + 3, Math.round(base.starWpm[2] * wpmFactor));

  const accOffset = index <= 1 ? -1 : 0;
  const minAccuracy = Math.max(85, Math.min(99, base.minAccuracy + accOffset));
  const targetWordCount =
    spec.targetWordCountOverride !== null
      ? spec.targetWordCountOverride
      : Math.max(8, Math.round(base.targetWordCount * wordFactor));

  return Object.freeze({
    minAccuracy,
    minWpm,
    starWpm: Object.freeze([star1Wpm, star2Wpm, star3Wpm] as const),
    starAccuracy: base.starAccuracy,
    targetWordCount,
  });
}

/**
 * Deterministically expands any curriculum level into 6..13 progressive sub-levels
 * with cumulative key introduction and strictly scoped unlocked keys per screen.
 */
export function buildSubLevelsForLevel(level: SubLevelSourceLevel): readonly LearningSubLevelDef[] {
  const specs = buildSubLevelScreenSpecs(level);
  const total = specs.length;
  const subLevels: LearningSubLevelDef[] = [];

  for (let i = 0; i < total; i++) {
    const order = i + 1;
    const spec = specs[i]!;
    const id = formatSubLevelId(level.id, order);
    const prerequisiteSubLevelId = order > 1 ? formatSubLevelId(level.id, order - 1) : null;
    const criteria = scaleCriteriaForStage(level.criteria, i, total, spec);

    subLevels.push(
      Object.freeze({
        id,
        levelId: level.id,
        chapterId: level.chapterId,
        order,
        totalSubLevels: total,
        kind: spec.kind,
        screenCategory: spec.screenCategory,
        introducedKey: spec.introducedKey,
        requiresSpace: spec.requiresSpace,
        isolateIntroducedKeyOnly: spec.isolateIntroducedKeyOnly,
        targetCharCountOverride: !spec.requiresSpace ? criteria.targetWordCount : null,
        supportsLanguage: resolveSubLevelSupportsLanguage(
          level.supportsLanguage,
          spec.kind,
          spec.requiresSpace,
        ),
        titleKey: `learning.sublevels.kinds.${spec.kind}.title`,
        objectiveKey: `learning.sublevels.kinds.${spec.kind}.objective`,
        focusKeys: spec.focusKeys,
        unlockedKeys: spec.unlockedKeys,
        prerequisiteSubLevelId,
        criteria,
      }),
    );
  }

  return Object.freeze(subLevels);
}

