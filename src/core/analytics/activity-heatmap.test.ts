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

import { describe, it, expect } from 'vitest';
import {
  buildActivityGridData,
  computeActivityLevelThresholds,
  computeCurrentDayStreak,
  parseLocalDateKey,
  resolveActivityLevel,
  toLocalDateKey,
} from './activity-heatmap';
import type { DailyActivity } from '@/core/ipc/contracts';

describe('activity-heatmap pure core', () => {
  it('computes strictly monotonic, non-overlapping level thresholds across small and large maxDaily', () => {
    for (const maxDaily of [0, 1, 2, 3, 4, 5, 6, 12, 50, 100]) {
      const thresholds = computeActivityLevelThresholds(maxDaily);
      expect(thresholds).toHaveLength(5);
      expect(thresholds[0]).toEqual({ level: 0, minCount: 0, maxCount: 0 });

      for (let i = 1; i < thresholds.length; i++) {
        const prev = thresholds[i - 1]!;
        const curr = thresholds[i]!;
        if (prev.maxCount !== null) {
          expect(curr.minCount).toBe(prev.maxCount + 1);
        }
        if (curr.maxCount !== null) {
          expect(curr.maxCount).toBeGreaterThanOrEqual(curr.minCount);
        }
      }

      expect(resolveActivityLevel(0, thresholds)).toBe(0);
      if (maxDaily > 0) {
        expect(resolveActivityLevel(1, thresholds)).toBe(1);
        if (maxDaily >= 4) {
          expect(resolveActivityLevel(maxDaily, thresholds)).toBe(4);
        }
      }
    }
  });

  it('reconciles totalTests, activeDays, busiestDate, peakWpm, and streaks strictly within the 53-week window', () => {
    // Fixed Wednesday 2026-11-25
    const refDate = new Date(2026, 10, 25);
    const todayKey = toLocalDateKey(refDate);
    const yesterday = new Date(2026, 10, 24);
    const yesterdayKey = toLocalDateKey(yesterday);
    const twoDaysAgo = new Date(2026, 10, 23);
    const twoDaysAgoKey = toLocalDateKey(twoDaysAgo);

    // Date outside the 53-week window (two years earlier) must NEVER inflate totalTests
    const outOfWindowKey = '2024-01-10';

    const activity: DailyActivity[] = [
      {
        date: outOfWindowKey,
        tests_completed: 99,
        time_spent_seconds: 999,
        words_typed: 1000,
        best_wpm: 200,
        avg_wpm: 180,
        avg_accuracy: 99,
      },
      {
        date: twoDaysAgoKey,
        tests_completed: 3,
        time_spent_seconds: 90,
        words_typed: 120,
        best_wpm: 72,
        avg_wpm: 68,
        avg_accuracy: 96,
      },
      {
        date: yesterdayKey,
        tests_completed: 6,
        time_spent_seconds: 180,
        words_typed: 240,
        best_wpm: 94,
        avg_wpm: 84,
        avg_accuracy: 98.5,
      },
      {
        date: todayKey,
        tests_completed: 2,
        time_spent_seconds: 60,
        words_typed: 80,
        best_wpm: 88,
        avg_wpm: 85,
        avg_accuracy: 97,
      },
    ];

    const grid = buildActivityGridData(activity, { referenceDate: refDate });

    expect(grid.columns).toHaveLength(53);
    for (const col of grid.columns) {
      expect(col).toHaveLength(7);
    }
    expect(grid.months.length).toBeLessThanOrEqual(12);

    expect(grid.totalTests).toBe(11);
    expect(grid.maxDaily).toBe(6);
    expect(grid.stats).toEqual({
      totalTests: 11,
      activeDays: 3,
      maxDaily: 6,
      busiestDate: yesterdayKey,
      peakWpm: 94,
      peakWpmDate: yesterdayKey,
      longestStreakDays: 3,
      currentStreakDays: 3,
      totalTimeSeconds: 330,
      totalWords: 440,
    });

    const flat = grid.columns.flat();
    const todayCell = flat.find((c) => c.date === todayKey);
    expect(todayCell?.isToday).toBe(true);
    expect(todayCell?.isFuture).toBe(false);
    expect(todayCell?.avgAccuracy).toBe(97);

    // Future cells after Wednesday (Thu, Fri, Sat in col 52)
    const futureCells = grid.columns[52]!.filter((c) => c.isFuture);
    expect(futureCells).toHaveLength(3);
  });

  it('keeps currentStreak alive if today has 0 tests but yesterday was active, and resets otherwise', () => {
    const refDate = new Date(2026, 10, 25);
    const yesterday = new Date(2026, 10, 24);
    const twoDaysAgo = new Date(2026, 10, 23);

    const alive = computeCurrentDayStreak(
      [
        {
          date: toLocalDateKey(twoDaysAgo),
          tests_completed: 1,
          time_spent_seconds: 15,
          words_typed: 20,
          best_wpm: 60,
          avg_wpm: 60,
        },
        {
          date: toLocalDateKey(yesterday),
          tests_completed: 2,
          time_spent_seconds: 30,
          words_typed: 40,
          best_wpm: 65,
          avg_wpm: 62,
        },
      ],
      refDate,
    );
    expect(alive).toBe(2);

    const broken = computeCurrentDayStreak(
      [
        {
          date: toLocalDateKey(twoDaysAgo),
          tests_completed: 4,
          time_spent_seconds: 60,
          words_typed: 80,
          best_wpm: 70,
          avg_wpm: 68,
        },
      ],
      refDate,
    );
    expect(broken).toBe(0);
  });

  it('validates parseLocalDateKey cleanly', () => {
    expect(parseLocalDateKey('2026-11-23')).toEqual({
      year: 2026,
      monthIndex: 10,
      day: 23,
    });
    expect(parseLocalDateKey('invalid')).toBeNull();
    expect(parseLocalDateKey('2026-13-01')).toBeNull();
  });

  it('places Dec at column 1 without 3-week lag when col 0 starts on Nov 30', () => {
    const grid = buildActivityGridData([], { referenceDate: new Date(2026, 10, 30) });

    expect(grid.months).toHaveLength(12);
    expect(grid.months[0]?.label).toBe('Dec');
    expect(grid.months[0]?.colIndex).toBe(1);
    expect(grid.months[1]?.label).toBe('Jan');
    expect(grid.months[1]?.colIndex).toBe(5);
    for (let i = 1; i < grid.months.length; i++) {
      expect(grid.months[i]!.colIndex - grid.months[i - 1]!.colIndex).toBeGreaterThanOrEqual(4);
    }
  });
});
