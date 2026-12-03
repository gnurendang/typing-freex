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
 * Pure headless 12-month Activity Heatmap engine (Stage 2 UNIX Pipeline).
 * Zero dependencies on Svelte, DOM APIs, or reactive stores.
 */

import type { DailyActivity } from '@/core/ipc/contracts';

export type ActivityIntensityLevel = 0 | 1 | 2 | 3 | 4;

export interface ActivityCell {
  readonly date: string;
  readonly count: number;
  readonly level: ActivityIntensityLevel;
  readonly isFuture: boolean;
  readonly isToday?: boolean;
  readonly timeSpentSeconds: number;
  readonly wordsTyped: number;
  readonly bestWpm: number;
  readonly avgWpm: number;
  readonly avgAccuracy?: number;
}

export interface ActivityMonth {
  readonly label: string;
  readonly colIndex: number;
  readonly monthIndex?: number;
  readonly year?: number;
}

export interface ActivityLevelThreshold {
  readonly level: ActivityIntensityLevel;
  readonly minCount: number;
  readonly maxCount: number | null;
}

export interface ActivityWindowStats {
  readonly totalTests: number;
  readonly activeDays: number;
  readonly maxDaily: number;
  readonly busiestDate: string | null;
  readonly peakWpm: number;
  readonly peakWpmDate: string | null;
  readonly longestStreakDays: number;
  readonly currentStreakDays: number;
  readonly totalTimeSeconds: number;
  readonly totalWords: number;
}

export interface ActivityGridData {
  readonly columns: readonly (readonly ActivityCell[])[];
  readonly months: readonly ActivityMonth[];
  readonly totalTests: number;
  readonly maxDaily: number;
  readonly levelThresholds?: readonly ActivityLevelThreshold[];
  readonly stats?: ActivityWindowStats;
}

export interface BuildActivityGridOptions {
  readonly referenceDate?: Date;
  readonly formatMonthLabel?: (year: number, monthIndex: number) => string;
}

const WEEK_COLUMNS = 53;
const DAYS_PER_WEEK = 7;

const DEFAULT_MONTH_SHORT_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(
  dateKey: string,
): { year: number; monthIndex: number; day: number } | null {
  const match = DATE_KEY_PATTERN.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, monthIndex: month - 1, day };
}

export function computeActivityLevelThresholds(
  maxDaily: number,
): readonly ActivityLevelThreshold[] {
  const normalizedMax = Math.max(0, Math.floor(maxDaily));

  if (normalizedMax <= 4) {
    return [
      { level: 0, minCount: 0, maxCount: 0 },
      { level: 1, minCount: 1, maxCount: 1 },
      { level: 2, minCount: 2, maxCount: 2 },
      { level: 3, minCount: 3, maxCount: 3 },
      { level: 4, minCount: 4, maxCount: null },
    ];
  }

  const t1 = Math.max(1, Math.floor(normalizedMax * 0.25));
  const t2 = Math.max(t1 + 1, Math.floor(normalizedMax * 0.5));
  const t3 = Math.max(t2 + 1, Math.min(normalizedMax - 1, Math.floor(normalizedMax * 0.75)));

  return [
    { level: 0, minCount: 0, maxCount: 0 },
    { level: 1, minCount: 1, maxCount: t1 },
    { level: 2, minCount: t1 + 1, maxCount: t2 },
    { level: 3, minCount: t2 + 1, maxCount: t3 },
    { level: 4, minCount: t3 + 1, maxCount: normalizedMax },
  ];
}

export function resolveActivityLevel(
  count: number,
  thresholds: readonly ActivityLevelThreshold[],
): ActivityIntensityLevel {
  if (count <= 0) return 0;
  for (let i = 1; i < thresholds.length; i++) {
    const band = thresholds[i];
    if (!band) continue;
    if (band.maxCount === null || count <= band.maxCount) {
      return band.level;
    }
  }
  return 4;
}

export function computeCurrentDayStreak(
  dailyActivity: readonly DailyActivity[],
  referenceDate: Date = new Date(),
): number {
  const activeDates = new Set<string>();
  for (const item of dailyActivity) {
    if (item.tests_completed > 0 && item.date) {
      activeDates.add(item.date);
    }
  }
  if (activeDates.size === 0) return 0;

  const cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  if (!activeDates.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDates.has(toLocalDateKey(cursor))) return 0;
  }

  let streak = 0;
  while (activeDates.has(toLocalDateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

interface MergedDayEntry {
  tests: number;
  time: number;
  words: number;
  bestWpm: number;
  weightedWpmSum: number;
  weightedAccuracySum: number;
  accuracyTestsCount: number;
}

export function buildActivityGridData(
  dailyActivity: readonly DailyActivity[],
  options: BuildActivityGridOptions = {},
): ActivityGridData {
  const ref = options.referenceDate ?? new Date();
  const today = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const todayKey = toLocalDateKey(today);
  const todayDayOfWeek = today.getDay(); // 0 = Sun .. 6 = Sat
  const startDaysOffset = (WEEK_COLUMNS - 1) * DAYS_PER_WEEK + todayDayOfWeek;
  const startDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - startDaysOffset,
  );

  const mergedByDate = new Map<string, MergedDayEntry>();
  for (const item of dailyActivity) {
    if (!item.date) continue;
    const prev = mergedByDate.get(item.date);
    const count = Math.max(0, item.tests_completed);
    const acc = typeof item.avg_accuracy === 'number' && Number.isFinite(item.avg_accuracy)
      ? item.avg_accuracy
      : undefined;

    if (!prev) {
      mergedByDate.set(item.date, {
        tests: count,
        time: Math.max(0, item.time_spent_seconds),
        words: Math.max(0, item.words_typed),
        bestWpm: Math.max(0, item.best_wpm),
        weightedWpmSum: Math.max(0, item.avg_wpm) * count,
        weightedAccuracySum: acc !== undefined ? acc * count : 0,
        accuracyTestsCount: acc !== undefined ? count : 0,
      });
    } else {
      prev.tests += count;
      prev.time += Math.max(0, item.time_spent_seconds);
      prev.words += Math.max(0, item.words_typed);
      if (item.best_wpm > prev.bestWpm) prev.bestWpm = item.best_wpm;
      prev.weightedWpmSum += Math.max(0, item.avg_wpm) * count;
      if (acc !== undefined) {
        prev.weightedAccuracySum += acc * count;
        prev.accuracyTestsCount += count;
      }
    }
  }

  // Pass 1: discover window maxDaily strictly within the 53-week visible calendar window
  let maxDaily = 0;
  for (let dayOffset = 0; dayOffset <= startDaysOffset; dayOffset++) {
    const d = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + dayOffset,
    );
    const entry = mergedByDate.get(toLocalDateKey(d));
    if (entry && entry.tests > maxDaily) {
      maxDaily = entry.tests;
    }
  }

  const levelThresholds = computeActivityLevelThresholds(maxDaily);
  const formatMonth =
    options.formatMonthLabel ??
    ((_year: number, monthIndex: number) => DEFAULT_MONTH_SHORT_LABELS[monthIndex] ?? '');

  // Pass 2: build 53 columns × 7 rows + exact reconciled window statistics
  const columns: ActivityCell[][] = [];
  const rawMonths: ActivityMonth[] = [];
  let lastMonth = -1;
  let lastMonthCol = -3;

  let totalTests = 0;
  let activeDays = 0;
  let busiestDate: string | null = null;
  let busiestCount = 0;
  let peakWpm = 0;
  let peakWpmDate: string | null = null;
  let totalTimeSeconds = 0;
  let totalWords = 0;
  let longestStreakDays = 0;
  let runningStreak = 0;

  for (let c = 0; c < WEEK_COLUMNS; c++) {
    const colCells: ActivityCell[] = [];
    for (let r = 0; r < DAYS_PER_WEEK; r++) {
      const dayOffset = c * DAYS_PER_WEEK + r;
      const cellDate = new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate() + dayOffset,
      );
      const dateStr = toLocalDateKey(cellDate);
      const isFuture = dayOffset > startDaysOffset;

      if (isFuture) {
        colCells.push({
          date: dateStr,
          count: 0,
          level: 0,
          isFuture: true,
          isToday: false,
          timeSpentSeconds: 0,
          wordsTyped: 0,
          bestWpm: 0,
          avgWpm: 0,
          avgAccuracy: 0,
        });
        continue;
      }

      const entry = mergedByDate.get(dateStr);
      const count = entry?.tests ?? 0;
      const timeSpentSeconds = entry ? Math.round(entry.time * 10) / 10 : 0;
      const wordsTyped = entry?.words ?? 0;
      const bestWpm = entry ? Math.round(entry.bestWpm * 10) / 10 : 0;
      const avgWpm =
        entry && count > 0 ? Math.round((entry.weightedWpmSum / count) * 10) / 10 : 0;
      const avgAccuracy =
        entry && entry.accuracyTestsCount > 0
          ? Math.round((entry.weightedAccuracySum / entry.accuracyTestsCount) * 10) / 10
          : 0;

      colCells.push({
        date: dateStr,
        count,
        level: resolveActivityLevel(count, levelThresholds),
        isFuture: false,
        isToday: dateStr === todayKey,
        timeSpentSeconds,
        wordsTyped,
        bestWpm,
        avgWpm,
        avgAccuracy,
      });

      totalTests += count;
      totalTimeSeconds += timeSpentSeconds;
      totalWords += wordsTyped;

      if (count > 0) {
        activeDays++;
        runningStreak++;
        if (runningStreak > longestStreakDays) {
          longestStreakDays = runningStreak;
        }
        // >= prefers the most recent busiest date on ties
        if (count >= busiestCount) {
          busiestCount = count;
          busiestDate = dateStr;
        }
        // >= prefers the most recent peak date on ties
        if (bestWpm > 0 && bestWpm >= peakWpm) {
          peakWpm = bestWpm;
          peakWpmDate = dateStr;
        }
      } else {
        runningStreak = 0;
      }

      if (r === 0) {
        const m = cellDate.getMonth();
        const isFirstFullMonthAfterPartialLead = rawMonths.length === 1;
        if (m !== lastMonth && (lastMonth === -1 || isFirstFullMonthAfterPartialLead || c - lastMonthCol >= 3)) {
          rawMonths.push({
            monthIndex: m,
            year: cellDate.getFullYear(),
            label: formatMonth(cellDate.getFullYear(), m),
            colIndex: c,
          });
          lastMonth = m;
          lastMonthCol = c;
        }
      }
    }
    columns.push(colCells);
  }

  const months = rawMonths.length > 12 ? rawMonths.slice(1) : rawMonths;
  const currentStreakDays = computeCurrentDayStreak(dailyActivity, today);

  const stats: ActivityWindowStats = {
    totalTests,
    activeDays,
    maxDaily,
    busiestDate,
    peakWpm,
    peakWpmDate,
    longestStreakDays,
    currentStreakDays,
    totalTimeSeconds: Math.round(totalTimeSeconds * 10) / 10,
    totalWords,
  };

  return {
    columns,
    months,
    levelThresholds,
    stats,
    totalTests,
    maxDaily,
  };
}
