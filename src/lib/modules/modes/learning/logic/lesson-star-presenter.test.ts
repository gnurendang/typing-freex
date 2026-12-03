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

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LearningProgressDto } from '@/core/ipc/contracts';
import { getLevelById } from '@/core/learning/curriculum-loader';
import type { SoundEngine } from '#lib/shared/audio/sound-engine.js';
import {
  buildLessonStarShowcaseViewModel,
  buildStarSoundSchedule,
} from './lesson-star-presenter.js';
import { synthesizeStarSamplePcm } from './star-sfx-synthesizer.js';
import { scheduleStarShowcaseAudio } from './star-sound-player.js';

function createMockEngine(): SoundEngine & { played: string[] } {
  const played: string[] = [];
  return {
    played,
    getContext: () => null,
    preload: async () => true,
    preloadBatch: async () => {},
    registerBuffer: () => {},
    play: (id: string) => {
      played.push(id);
    },
    playRandom: () => {},
    playSequence: () => {},
    setVolume: () => {},
    getVolume: () => 0.5,
    resume: async () => {},
    has: () => true,
    clear: () => {},
    dispose: () => {},
  };
}

describe('lesson-star-presenter', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('computes arched 3-star slots with sequential Angry Birds reveal delays and synchronized level star rollup', () => {
    const level = getLevelById('ch01_lv01_fj_anchor')!;
    const sub1 = level.subLevels[0]!;
    const sub2 = level.subLevels[1]!;

    const progressMap: Record<string, LearningProgressDto> = {
      [sub1.id]: {
        language: 'universal',
        chapter_id: level.chapterId,
        level_id: sub1.id,
        stars: 3,
        best_wpm: 30,
        best_accuracy: 99,
        best_consistency: 92,
        attempts_count: 1,
        completed_count: 1,
        total_time_seconds: 12,
        first_completed_at: '2026-11-17T00:00:00Z',
        last_played_at: '2026-11-17T00:00:00Z',
      },
    };

    const vm = buildLessonStarShowcaseViewModel({
      stars: 2,
      criteria: sub2.criteria,
      level,
      subLevel: sub2,
      subLevelProgressById: progressMap,
    });

    expect(vm.slots).toHaveLength(3);
    expect(vm.slots.map((s) => s.earned)).toEqual([true, true, false]);
    expect(vm.slots.map((s) => s.delayMs)).toEqual([220, 560, 900]);
    expect(vm.slots[0].arcRotateDeg).toBe(-10);
    expect(vm.slots[1].isCenterApex).toBe(true);
    expect(vm.slots[2].arcRotateDeg).toBe(10);
    expect(vm.levelEarnedStars).toBe(5);
    expect(vm.levelMaxStars).toBe(level.subLevels.length * 3);
    expect(vm.stageOrder).toBe(2);
    expect(vm.totalStages).toBe(level.subLevels.length);
    expect(vm.soundSchedule).toEqual([
      { starIndex: 1, sampleId: 'learning-star/1', delayMs: 220 },
      { starIndex: 2, sampleId: 'learning-star/2', delayMs: 560 },
    ]);
  });

  it('builds exact 0..3 star audio schedules matching earned stars', () => {
    expect(buildStarSoundSchedule(0)).toEqual([]);
    expect(buildStarSoundSchedule(1)).toEqual([
      { starIndex: 1, sampleId: 'learning-star/1', delayMs: 220 },
    ]);
    expect(buildStarSoundSchedule(2)).toEqual([
      { starIndex: 1, sampleId: 'learning-star/1', delayMs: 220 },
      { starIndex: 2, sampleId: 'learning-star/2', delayMs: 560 },
    ]);
    expect(buildStarSoundSchedule(3)).toEqual([
      { starIndex: 1, sampleId: 'learning-star/1', delayMs: 220 },
      { starIndex: 2, sampleId: 'learning-star/2', delayMs: 560 },
      { starIndex: 3, sampleId: 'learning-star/3', delayMs: 900 },
    ]);
  });

  it('synthesizes clean normalized PCM chimes for all 3 star tiers', () => {
    for (const idx of [1, 2, 3] as const) {
      const pcm = synthesizeStarSamplePcm(idx, 44100);
      expect(pcm.length).toBeGreaterThan(8000);
      let maxAbs = 0;
      for (let i = 0; i < pcm.length; i++) {
        const abs = Math.abs(pcm[i]!);
        if (abs > maxAbs) maxAbs = abs;
      }
      expect(maxAbs).toBeCloseTo(0.72, 2);
      expect(Math.abs(pcm[pcm.length - 1]!)).toBeLessThan(0.01);
    }
  });

  it('plays exact number of star sounds sequentially and cancels cleanly on dispose', () => {
    vi.useFakeTimers();

    const engine3 = createMockEngine();
    const cleanup3 = scheduleStarShowcaseAudio({
      schedule: buildStarSoundSchedule(3),
      enabled: true,
      engine: engine3,
    });
    vi.advanceTimersByTime(219);
    expect(engine3.played).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(engine3.played).toEqual(['learning-star/1']);
    vi.advanceTimersByTime(340);
    expect(engine3.played).toEqual(['learning-star/1', 'learning-star/2']);
    vi.advanceTimersByTime(340);
    expect(engine3.played).toEqual(['learning-star/1', 'learning-star/2', 'learning-star/3']);
    cleanup3();

    const engineCancel = createMockEngine();
    const cleanupCancel = scheduleStarShowcaseAudio({
      schedule: buildStarSoundSchedule(3),
      enabled: true,
      engine: engineCancel,
    });
    vi.advanceTimersByTime(230);
    expect(engineCancel.played).toEqual(['learning-star/1']);
    cleanupCancel();
    vi.advanceTimersByTime(1000);
    expect(engineCancel.played).toEqual(['learning-star/1']);

    const engineMuted = createMockEngine();
    scheduleStarShowcaseAudio({
      schedule: buildStarSoundSchedule(3),
      enabled: false,
      engine: engineMuted,
    });
    vi.advanceTimersByTime(1200);
    expect(engineMuted.played).toEqual([]);
  });
});

