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
  buildActivityTooltipViewModel,
  computeFloatingTooltipPosition,
  formatLevelThresholdTooltip,
  resolveHeatmapLevelClass,
} from './activity-heatmap-presenter';
import type { ActivityCell } from '@/core/analytics/activity-heatmap';

const mockT = (key: string, params?: Record<string, string | number>): string => {
  const dict: Record<string, string> = {
    'analytics.testsOnDateZero': 'No tests on {date}',
    'analytics.testsOnDateOne': '{count} test on {date}',
    'analytics.testsOnDateMany': '{count} tests on {date}',
    'analytics.speed': 'Speed',
    'analytics.heatmapDayBestLabel': 'Day Best',
    'analytics.heatmapDayAvgLabel': 'Day Avg',
    'analytics.acc': 'Acc',
    'analytics.duration': 'Duration',
    'analytics.heatmapWordsLabel': 'Words',
    'analytics.levelRangeZero': '0 tests',
    'analytics.levelRangeSingle': '{count} test',
    'analytics.levelRangeSinglePlural': '{count} tests',
    'analytics.levelRangeBand': '{min}–{max} tests',
    'analytics.levelRangeMinPlus': '{min}+ tests',
    'analytics.levelTooltipWithRange': 'Level {level}: {range}',
  };
  let out = dict[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
};

describe('activity-heatmap-presenter', () => {
  it('distinguishes single-test Speed vs multi-test Day Best & Day Avg and converts WPM to CPM', () => {
    const singleCell: ActivityCell = {
      date: '2026-11-23',
      count: 1,
      level: 1,
      isFuture: false,
      isToday: true,
      timeSpentSeconds: 30,
      wordsTyped: 42,
      bestWpm: 84,
      avgWpm: 84,
      avgAccuracy: 98.2,
    };

    const singleVm = buildActivityTooltipViewModel(singleCell, {
      speedUnit: 'cpm',
      locale: 'en',
      formatSpeed: (w) => String(Math.round(w * 5)),
      formatTime: (s) => `${s}s`,
      t: mockT,
    });

    expect(singleVm?.metrics).toEqual([
      { label: 'Speed', value: '420 CPM' },
      { label: 'Acc', value: '98.2%' },
      { label: 'Duration', value: '30s' },
      { label: 'Words', value: '42' },
    ]);

    const multiCell: ActivityCell = {
      ...singleCell,
      count: 4,
      bestWpm: 90,
      avgWpm: 76,
    };

    const multiVm = buildActivityTooltipViewModel(multiCell, {
      speedUnit: 'cpm',
      locale: 'en',
      formatSpeed: (w) => String(Math.round(w * 5)),
      formatTime: (s) => `${s}s`,
      t: mockT,
    });

    expect(multiVm?.metrics[0]).toEqual({ label: 'Day Best', value: '450 CPM' });
    expect(multiVm?.metrics[1]).toEqual({ label: 'Day Avg', value: '380 CPM' });
  });

  it('formats exact level legend ranges without ambiguity', () => {
    expect(formatLevelThresholdTooltip({ level: 0, minCount: 0, maxCount: 0 }, mockT)).toBe(
      'Level 0: 0 tests',
    );
    expect(formatLevelThresholdTooltip({ level: 1, minCount: 1, maxCount: 1 }, mockT)).toBe(
      'Level 1: 1 test',
    );
    expect(formatLevelThresholdTooltip({ level: 2, minCount: 4, maxCount: 6 }, mockT)).toBe(
      'Level 2: 4–6 tests',
    );
    expect(formatLevelThresholdTooltip({ level: 4, minCount: 4, maxCount: null }, mockT)).toBe(
      'Level 4: 4+ tests',
    );
  });

  it('uses semantic tokens without hardcoded hex values', () => {
    for (const lvl of [0, 1, 2, 3, 4] as const) {
      const cls = resolveHeatmapLevelClass(lvl, false);
      expect(cls).toContain(`bg-tt-heatmap-${lvl}`);
      expect(cls).not.toContain('#');
    }
  });

  it('clamps floating tooltip coordinates inside container edges', () => {
    const posTopLeft = computeFloatingTooltipPosition(
      { left: 2, top: 4, width: 14, height: 14 },
      { width: 800, height: 220 },
      { width: 200, height: 80 },
    );
    expect(posTopLeft.x).toBe(8);
    expect(posTopLeft.y).toBe(26); // flips below anchor since aboveY < padding

    const posBottomRight = computeFloatingTooltipPosition(
      { left: 780, top: 180, width: 14, height: 14 },
      { width: 800, height: 220 },
      { width: 200, height: 80 },
    );
    expect(posBottomRight.x).toBe(592);
    expect(posBottomRight.y).toBe(92); // placed above anchor
  });
});
