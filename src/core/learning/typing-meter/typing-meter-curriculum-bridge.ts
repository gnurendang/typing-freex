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
 * Pure UNIX adapter bridging TypingMeter per-key diagnostics directly to the
 * canonical official Curriculum lessons (`key_intro` focus > general focus > unlocked).
 * Zero Svelte, DOM, or store dependencies.
 */

import type { LearningChapterDef, LearningLevelDef } from '../curriculum-schema';
import type { CurriculumKeyBridge } from './typing-meter-types';

function normalizeCurriculumKeyToken(raw: string): string | null {
  if (!raw || raw === 'ShiftLeft' || raw === 'ShiftRight') return null;
  if (raw === 'Space' || raw === 'space') return ' ';
  if (raw.length === 1) return raw;
  return null;
}

interface BridgeCandidate {
  readonly priority: 1 | 2 | 3;
  readonly chapterOrder: number;
  readonly levelOrder: number;
  readonly bridge: CurriculumKeyBridge;
}

function registerCandidate(
  bestByKey: Map<string, BridgeCandidate>,
  rawKey: string,
  priority: 1 | 2 | 3,
  chapter: LearningChapterDef,
  level: LearningLevelDef,
  isUnlocked: boolean,
): void {
  const keyChar = normalizeCurriculumKeyToken(rawKey);
  if (keyChar === null) return;

  const next: BridgeCandidate = {
    priority,
    chapterOrder: chapter.order,
    levelOrder: level.order,
    bridge: {
      keyChar,
      chapterId: chapter.id,
      chapterOrder: chapter.order,
      level,
      isUnlocked,
    },
  };

  const existing = bestByKey.get(keyChar);
  if (!existing) {
    bestByKey.set(keyChar, next);
    return;
  }

  const isHigherPriority =
    next.priority < existing.priority ||
    (next.priority === existing.priority &&
      (next.chapterOrder < existing.chapterOrder ||
        (next.chapterOrder === existing.chapterOrder &&
          next.levelOrder < existing.levelOrder)));

  if (isHigherPriority) {
    bestByKey.set(keyChar, next);
  }
}

/**
 * Indexes every printable curriculum key to its best-matching official lesson.
 */
export function buildCurriculumKeyBridgeMap(
  chapters: readonly LearningChapterDef[],
  levelUnlockMap: Readonly<Record<string, boolean>>,
  freeExploreEnabled: boolean,
): Readonly<Record<string, CurriculumKeyBridge>> {
  const bestByKey = new Map<string, BridgeCandidate>();

  for (const chapter of chapters) {
    for (const level of chapter.levels) {
      const isUnlocked = freeExploreEnabled || Boolean(levelUnlockMap[level.id]);
      const focusPriority: 1 | 2 = level.archetype === 'key_intro' ? 1 : 2;

      for (const rawKey of level.focusKeys) {
        registerCandidate(bestByKey, rawKey, focusPriority, chapter, level, isUnlocked);
      }
      for (const rawKey of level.unlockedKeys) {
        registerCandidate(bestByKey, rawKey, 3, chapter, level, isUnlocked);
      }
    }
  }

  const result: Record<string, CurriculumKeyBridge> = {};
  for (const [keyChar, candidate] of bestByKey.entries()) {
    result[keyChar] = candidate.bridge;
  }
  return result;
}

/**
 * Resolves the best matching official curriculum lesson for `char`, falling back
 * to lowercase letter lessons for shifted capitals when no explicit uppercase drill exists.
 */
export function resolveCurriculumBridgeForChar(
  bridgeMap: Readonly<Record<string, CurriculumKeyBridge>>,
  char: string,
): CurriculumKeyBridge | null {
  if (!char) return null;
  const exact = bridgeMap[char];
  if (exact) return exact;
  if (char.length === 1) {
    const lower = char.toLowerCase();
    if (lower !== char && bridgeMap[lower]) {
      return bridgeMap[lower];
    }
  }
  return null;
}
