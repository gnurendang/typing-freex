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
 * Pure headless presenter for the Angry Birds Classic-inspired 3-Star Result Showcase.
 * Zero Svelte, DOM, or IPC dependencies (UNIX Rule of Separation).
 */
import type { LearningProgressDto } from '@/core/ipc/contracts';
import type {
  LearningLevelDef,
  LearningSubLevelDef,
  StarRating,
  SubLevelCriteria,
} from '@/core/learning';

export interface StarSlotViewModel {
  readonly index: 1 | 2 | 3;
  readonly earned: boolean;
  readonly requiredWpm: number;
  readonly requiredAccuracy: number;
  readonly delayMs: number;
  readonly arcOffsetPx: number;
  readonly arcRotateDeg: number;
  readonly isCenterApex: boolean;
}

export interface StarSoundCue {
  readonly starIndex: 1 | 2 | 3;
  readonly sampleId: 'learning-star/1' | 'learning-star/2' | 'learning-star/3';
  readonly delayMs: number;
}

export interface LessonStarShowcaseViewModel {
  readonly stars: StarRating;
  readonly isPerfectStars: boolean;
  readonly isFinalExamStage: boolean;
  readonly slots: readonly [StarSlotViewModel, StarSlotViewModel, StarSlotViewModel];
  readonly soundSchedule: readonly StarSoundCue[];
  readonly levelEarnedStars: number;
  readonly levelMaxStars: number;
  readonly stageOrder: number;
  readonly totalStages: number;
}

const STAR_REVEAL_DELAYS_MS: readonly [number, number, number] = [220, 560, 900];
const STAR_ARC_OFFSETS_PX: readonly [number, number, number] = [8, 0, 8];
const STAR_ARC_ROTATES_DEG: readonly [number, number, number] = [-10, 0, 10];
const STAR_SOUND_IDS: readonly ['learning-star/1', 'learning-star/2', 'learning-star/3'] = [
  'learning-star/1',
  'learning-star/2',
  'learning-star/3',
];

/**
 * Pure UNIX pipeline stage: produces exact 0..3 timed audio cues synchronized
 * with the star pop-in reveal delays (`220ms`, `560ms`, `900ms`).
 */
export function buildStarSoundSchedule(stars: StarRating): readonly StarSoundCue[] {
  const cues: StarSoundCue[] = [];
  for (let i = 0; i < 3; i++) {
    const starIndex = (i + 1) as 1 | 2 | 3;
    if (starIndex <= stars) {
      cues.push(
        Object.freeze({
          starIndex,
          sampleId: STAR_SOUND_IDS[i]!,
          delayMs: STAR_REVEAL_DELAYS_MS[i]!,
        }),
      );
    }
  }
  return Object.freeze(cues);
}

export function buildLessonStarShowcaseViewModel(input: {
  readonly stars: StarRating;
  readonly criteria: SubLevelCriteria | null;
  readonly level: LearningLevelDef | null;
  readonly subLevel: LearningSubLevelDef | null;
  readonly subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
}): LessonStarShowcaseViewModel {
  const { stars, criteria, level, subLevel, subLevelProgressById } = input;
  const safeCriteria: SubLevelCriteria = criteria ?? {
    minAccuracy: 94,
    minWpm: 25,
    starWpm: [25, 40, 55],
    starAccuracy: [94, 97, 99],
    targetWordCount: 24,
  };

  const slots = ([1, 2, 3] as const).map((starNum, idx): StarSlotViewModel => ({
    index: starNum,
    earned: starNum <= stars,
    requiredWpm: safeCriteria.starWpm[idx] ?? safeCriteria.minWpm,
    requiredAccuracy: safeCriteria.starAccuracy[idx] ?? safeCriteria.minAccuracy,
    delayMs: STAR_REVEAL_DELAYS_MS[idx]!,
    arcOffsetPx: STAR_ARC_OFFSETS_PX[idx]!,
    arcRotateDeg: STAR_ARC_ROTATES_DEG[idx]!,
    isCenterApex: starNum === 2,
  })) as unknown as readonly [StarSlotViewModel, StarSlotViewModel, StarSlotViewModel];

  const totalStages = level?.subLevels.length ?? subLevel?.totalSubLevels ?? 1;
  let levelEarnedStars = 0;
  if (level && level.subLevels.length > 0) {
    for (const sub of level.subLevels) {
      const saved = subLevelProgressById[sub.id]?.stars ?? 0;
      if (subLevel && sub.id === subLevel.id) {
        levelEarnedStars += Math.max(saved, stars);
      } else {
        levelEarnedStars += saved;
      }
    }
  } else {
    levelEarnedStars = stars;
  }

  const isFinalExamStage = Boolean(
    subLevel && (subLevel.screenCategory === 'exam' || subLevel.order >= subLevel.totalSubLevels),
  );

  return {
    stars,
    isPerfectStars: stars === 3,
    isFinalExamStage,
    slots,
    soundSchedule: buildStarSoundSchedule(stars),
    levelEarnedStars,
    levelMaxStars: Math.max(1, totalStages) * 3,
    stageOrder: subLevel?.order ?? 1,
    totalStages: Math.max(1, totalStages),
  };
}

