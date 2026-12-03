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

import { isNonEmptyString, isPlainObject } from '../text-tools/content-pack-guard';
import {
  buildSubLevelsForLevel,
  type LearningSubLevelDef,
} from './sublevel-blueprint';

export type LessonArchetype =
  | 'key_intro'
  | 'word_drill'
  | 'sentence_flow'
  | 'weak_spot_clinic'
  | 'chapter_exam';

export type StarRating = 0 | 1 | 2 | 3;

export type CertificateTier = 'silver' | 'gold' | 'distinction';

export type KeyMasteryTier = 'mastered' | 'learning' | 'weak' | 'untested';

export interface LevelCriteriaDef {
  readonly minAccuracy: number;
  readonly minWpm: number;
  readonly starWpm: readonly [number, number, number];
  readonly starAccuracy: readonly [number, number, number];
  readonly targetWordCount: number;
}

export interface LevelDrillSpec {
  readonly pattern: string;
  readonly en: readonly string[];
  readonly id: readonly string[];
  readonly [locale: string]: string | readonly string[] | undefined;
}

export interface LearningLevelDef {
  readonly id: string;
  readonly chapterId: string;
  readonly order: number;
  readonly archetype: LessonArchetype;
  readonly supportsLanguage: boolean;
  readonly titleKey: string;
  readonly objectiveKey: string;
  readonly tipKey: string;
  readonly focusKeys: readonly string[];
  readonly unlockedKeys: readonly string[];
  readonly prerequisiteLevelId: string | null;
  readonly criteria: LevelCriteriaDef;
  readonly drills: LevelDrillSpec;
  readonly subLevels: readonly LearningSubLevelDef[];
}

export interface LearningChapterDef {
  readonly id: string;
  readonly order: number;
  readonly titleKey: string;
  readonly descriptionKey: string;
  readonly postureTipKey: string;
  readonly focusKeys: readonly string[];
  readonly prerequisiteChapterId: string | null;
  readonly levels: readonly LearningLevelDef[];
}

export interface ManifestChapterRef {
  readonly id: string;
  readonly order: number;
  readonly file: string;
}

export interface CurriculumManifest {
  readonly schemaVersion: number;
  readonly curriculumId: string;
  readonly titleKey: string;
  readonly subtitleKey: string;
  readonly supportedCuratedLanguages: readonly string[];
  readonly chapters: readonly ManifestChapterRef[];
}

const VALID_ARCHETYPES: ReadonlySet<string> = new Set<LessonArchetype>([
  'key_intro',
  'word_drill',
  'sentence_flow',
  'weak_spot_clinic',
  'chapter_exam',
]);

const NON_LANGUAGE_PATTERNS: ReadonlySet<string> = new Set([
  'anchor_pairs',
  'anchor_return',
  'mirror_symmetry',
  'measurements',
  'alphanumeric_ids',
  'numeric_tabular',
  'symbol_left',
  'symbol_right',
  'brackets_angles',
  'operators',
  'technical_identifiers',
  'code_syntax',
  'code_tokens',
]);

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function toStringArray(raw: unknown): readonly string[] | null {
  if (!Array.isArray(raw)) return null;
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string' || item.length === 0) return null;
    out.push(item);
  }
  return Object.freeze(out);
}

function toNumberTuple3(raw: unknown): readonly [number, number, number] | null {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  const [a, b, c] = raw;
  if (!isFiniteNumber(a) || !isFiniteNumber(b) || !isFiniteNumber(c)) return null;
  return Object.freeze([a, b, c] as const);
}

function parseCriteria(raw: unknown): LevelCriteriaDef | null {
  if (!isPlainObject(raw)) return null;
  const minAccuracy = raw.minAccuracy;
  const minWpm = raw.minWpm;
  const targetWordCount = raw.targetWordCount;
  const starWpm = toNumberTuple3(raw.starWpm);
  const starAccuracy = toNumberTuple3(raw.starAccuracy);

  if (
    !isFiniteNumber(minAccuracy) ||
    !isFiniteNumber(minWpm) ||
    !isFiniteNumber(targetWordCount) ||
    !starWpm ||
    !starAccuracy
  ) {
    return null;
  }

  return Object.freeze({
    minAccuracy,
    minWpm,
    starWpm,
    starAccuracy,
    targetWordCount,
  });
}

function parseDrills(raw: unknown): LevelDrillSpec | null {
  if (!isPlainObject(raw) || !isNonEmptyString(raw.pattern)) return null;
  const en = toStringArray(raw.en);
  const id = toStringArray(raw.id);
  if (!en || en.length === 0 || !id || id.length === 0) return null;

  const extra: Record<string, string | readonly string[] | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k === 'pattern' || k === 'en' || k === 'id') continue;
    const arr = toStringArray(v);
    if (arr && arr.length > 0) {
      extra[k] = arr;
    }
  }

  return Object.freeze({
    ...extra,
    pattern: raw.pattern,
    en,
    id,
  });
}

function parseLevel(raw: unknown, expectedChapterId: string): LearningLevelDef | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isNonEmptyString(raw.id) ||
    !isFiniteNumber(raw.order) ||
    typeof raw.archetype !== 'string' ||
    !VALID_ARCHETYPES.has(raw.archetype) ||
    !isNonEmptyString(raw.titleKey) ||
    !isNonEmptyString(raw.objectiveKey) ||
    !isNonEmptyString(raw.tipKey)
  ) {
    return null;
  }

  const focusKeys = toStringArray(raw.focusKeys);
  const unlockedKeys = toStringArray(raw.unlockedKeys);
  const criteria = parseCriteria(raw.criteria);
  const drills = parseDrills(raw.drills);

  if (!focusKeys || !unlockedKeys || !criteria || !drills) {
    return null;
  }

  const prerequisiteLevelId =
    raw.prerequisiteLevelId === null || raw.prerequisiteLevelId === undefined
      ? null
      : isNonEmptyString(raw.prerequisiteLevelId)
        ? raw.prerequisiteLevelId
        : null;

  const supportsLanguage =
    typeof raw.supportsLanguage === 'boolean'
      ? raw.supportsLanguage
      : !(drills.en[0] === drills.id[0] || NON_LANGUAGE_PATTERNS.has(drills.pattern));

  const chapterId = isNonEmptyString(raw.chapterId) ? raw.chapterId : expectedChapterId;
  const archetype = raw.archetype as LessonArchetype;

  const subLevels = buildSubLevelsForLevel({
    id: raw.id,
    chapterId,
    order: raw.order,
    archetype,
    supportsLanguage,
    focusKeys,
    unlockedKeys,
    criteria,
  });

  return Object.freeze({
    id: raw.id,
    chapterId,
    order: raw.order,
    archetype,
    supportsLanguage,
    titleKey: raw.titleKey,
    objectiveKey: raw.objectiveKey,
    tipKey: raw.tipKey,
    focusKeys,
    unlockedKeys,
    prerequisiteLevelId,
    criteria,
    drills,
    subLevels,
  });
}

export function chapterSupportsLanguage(chapter: LearningChapterDef): boolean {
  return chapter.levels.some((lv) => lv.supportsLanguage);
}

export function validateChapterPack(raw: unknown): LearningChapterDef | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isNonEmptyString(raw.id) ||
    !isFiniteNumber(raw.order) ||
    !isNonEmptyString(raw.titleKey) ||
    !isNonEmptyString(raw.descriptionKey) ||
    !isNonEmptyString(raw.postureTipKey) ||
    !Array.isArray(raw.levels)
  ) {
    return null;
  }

  const focusKeys = toStringArray(raw.focusKeys);
  if (!focusKeys) return null;

  const levels: LearningLevelDef[] = [];
  for (const rawLv of raw.levels) {
    const parsed = parseLevel(rawLv, raw.id);
    if (!parsed) return null;
    levels.push(parsed);
  }
  if (levels.length === 0) return null;

  levels.sort((a, b) => a.order - b.order);

  const prerequisiteChapterId =
    raw.prerequisiteChapterId === null || raw.prerequisiteChapterId === undefined
      ? null
      : isNonEmptyString(raw.prerequisiteChapterId)
        ? raw.prerequisiteChapterId
        : null;

  return Object.freeze({
    id: raw.id,
    order: raw.order,
    titleKey: raw.titleKey,
    descriptionKey: raw.descriptionKey,
    postureTipKey: raw.postureTipKey,
    focusKeys,
    prerequisiteChapterId,
    levels: Object.freeze(levels),
  });
}

export function validateCurriculumManifest(raw: unknown): CurriculumManifest | null {
  if (!isPlainObject(raw)) return null;
  if (
    !isFiniteNumber(raw.schemaVersion) ||
    !isNonEmptyString(raw.curriculumId) ||
    !isNonEmptyString(raw.titleKey) ||
    !isNonEmptyString(raw.subtitleKey) ||
    !Array.isArray(raw.chapters)
  ) {
    return null;
  }

  const supportedCuratedLanguages = toStringArray(raw.supportedCuratedLanguages);
  if (!supportedCuratedLanguages) return null;

  const chapters: ManifestChapterRef[] = [];
  for (const item of raw.chapters) {
    if (
      !isPlainObject(item) ||
      !isNonEmptyString(item.id) ||
      !isFiniteNumber(item.order) ||
      !isNonEmptyString(item.file)
    ) {
      return null;
    }
    chapters.push(
      Object.freeze({
        id: item.id,
        order: item.order,
        file: item.file,
      }),
    );
  }

  chapters.sort((a, b) => a.order - b.order);

  return Object.freeze({
    schemaVersion: raw.schemaVersion,
    curriculumId: raw.curriculumId,
    titleKey: raw.titleKey,
    subtitleKey: raw.subtitleKey,
    supportedCuratedLanguages,
    chapters: Object.freeze(chapters),
  });
}

