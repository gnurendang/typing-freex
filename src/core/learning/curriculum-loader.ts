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

import { parseContentPackJson } from '../text-tools/content-pack-guard';
import {
  validateChapterPack,
  validateCurriculumManifest,
  type CurriculumManifest,
  type LearningChapterDef,
  type LearningLevelDef,
} from './curriculum-schema';
import type { LearningSubLevelDef } from './sublevel-blueprint';
import manifestRaw from '../../../content-packs/learning/_manifest.json?raw';

const chapterGlobs: Record<string, string> = import.meta.glob<string>(
  '../../../content-packs/learning/chapters/*.json',
  { query: '?raw', eager: true, import: 'default' },
);

const parsedManifest: CurriculumManifest | null = validateCurriculumManifest(
  parseContentPackJson(manifestRaw),
);

const chapterByFileSuffix = new Map<string, LearningChapterDef>();
for (const [fullPath, rawJson] of Object.entries(chapterGlobs)) {
  const parsed = validateChapterPack(parseContentPackJson(rawJson));
  if (!parsed) continue;
  const normalizedPath = fullPath.replace(/\\/g, '/');
  const marker = '/content-packs/learning/';
  const idx = normalizedPath.indexOf(marker);
  const rel = idx >= 0 ? normalizedPath.slice(idx + marker.length) : normalizedPath;
  chapterByFileSuffix.set(rel, parsed);
}

function buildOrderedChapters(): readonly LearningChapterDef[] {
  if (!parsedManifest) {
    return Object.freeze(
      Array.from(chapterByFileSuffix.values()).sort((a, b) => a.order - b.order),
    );
  }

  const ordered: LearningChapterDef[] = [];
  for (const ref of parsedManifest.chapters) {
    const ch = chapterByFileSuffix.get(ref.file);
    if (ch && ch.id === ref.id) {
      ordered.push(ch);
    }
  }
  return Object.freeze(ordered);
}

const ORDERED_CHAPTERS: readonly LearningChapterDef[] = buildOrderedChapters();
const CHAPTER_BY_ID = new Map<string, LearningChapterDef>();
const LEVEL_BY_ID = new Map<string, LearningLevelDef>();
const SUBLEVEL_BY_ID = new Map<string, LearningSubLevelDef>();
const ORDERED_LEVELS: LearningLevelDef[] = [];
const ORDERED_SUBLEVELS: LearningSubLevelDef[] = [];

for (const ch of ORDERED_CHAPTERS) {
  CHAPTER_BY_ID.set(ch.id, ch);
  for (const lv of ch.levels) {
    LEVEL_BY_ID.set(lv.id, lv);
    ORDERED_LEVELS.push(lv);
    for (const sub of lv.subLevels) {
      SUBLEVEL_BY_ID.set(sub.id, sub);
      ORDERED_SUBLEVELS.push(sub);
    }
  }
}

const FROZEN_ORDERED_LEVELS: readonly LearningLevelDef[] = Object.freeze(ORDERED_LEVELS);
const FROZEN_ORDERED_SUBLEVELS: readonly LearningSubLevelDef[] = Object.freeze(ORDERED_SUBLEVELS);

export function getCurriculumManifest(): CurriculumManifest | null {
  return parsedManifest;
}

export function getCurriculumChapters(): readonly LearningChapterDef[] {
  return ORDERED_CHAPTERS;
}

export function getAllCurriculumLevels(): readonly LearningLevelDef[] {
  return FROZEN_ORDERED_LEVELS;
}

export function getChapterById(chapterId: string): LearningChapterDef | undefined {
  return CHAPTER_BY_ID.get(chapterId);
}

export function getLevelById(levelId: string): LearningLevelDef | undefined {
  return LEVEL_BY_ID.get(levelId);
}

export function getNextLevel(currentLevelId: string): LearningLevelDef | null {
  const idx = FROZEN_ORDERED_LEVELS.findIndex((lv) => lv.id === currentLevelId);
  if (idx < 0 || idx + 1 >= FROZEN_ORDERED_LEVELS.length) {
    return null;
  }
  return FROZEN_ORDERED_LEVELS[idx + 1] ?? null;
}

export function getAllCurriculumSubLevels(): readonly LearningSubLevelDef[] {
  return FROZEN_ORDERED_SUBLEVELS;
}

export function getSubLevelById(subLevelId: string): LearningSubLevelDef | undefined {
  return SUBLEVEL_BY_ID.get(subLevelId);
}

export function getNextSubLevel(currentSubLevelId: string): LearningSubLevelDef | null {
  const idx = FROZEN_ORDERED_SUBLEVELS.findIndex((sub) => sub.id === currentSubLevelId);
  if (idx < 0 || idx + 1 >= FROZEN_ORDERED_SUBLEVELS.length) {
    return null;
  }
  return FROZEN_ORDERED_SUBLEVELS[idx + 1] ?? null;
}

export function getCumulativeUnlockedKeys(levelId: string): readonly string[] {
  const level = LEVEL_BY_ID.get(levelId);
  if (!level) return Object.freeze([]);
  return level.unlockedKeys;
}

