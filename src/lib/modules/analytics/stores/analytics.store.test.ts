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

import { describe, it, expect, beforeEach } from 'vitest';
import { useAnalyticsStore } from './analytics.store.svelte';
import { resultApi } from '@/core/ipc';
import { resetMockStore } from '@/core/ipc/client';
import { toLocalDateKey } from '@/core/analytics/activity-heatmap';
import { emitAnalyticsInvalidated } from '../logic/analytics-events';

describe('analytics.store (Svelte 5 Runes)', () => {
  beforeEach(() => {
    resetMockStore();
    const store = useAnalyticsStore();
    store.resetAnalyticsState();
  });

  it('initializes with default empty state', () => {
    const store = useAnalyticsStore();
    expect(store.summary).toBeNull();
    expect(store.series).toEqual([]);
    expect(store.timeRange).toBe('all');
    expect(store.selectedMode).toBe('all');
  });

  it('fetches analytics summary, series, and daily activity', async () => {
    const store = useAnalyticsStore();
    await store.fetchAll();

    expect(store.summary).toBeDefined();
    expect(store.series).toBeDefined();
    expect(store.heatmap).toBeDefined();
    expect(store.personalBests).toBeDefined();
    expect(store.dailyActivity).toBeDefined();
  });

  it('updates timeRange and mode correctly', async () => {
    const store = useAnalyticsStore();
    await store.setTimeRange('week');
    expect(store.timeRange).toBe('week');

    await store.setSelectedMode('words');
    expect(store.selectedMode).toBe('words');
  });

  it('aggregates dailyActivity upon test result save and fetchAll', async () => {
    const store = useAnalyticsStore();
    // Save a mock result first
    await resultApi.save({
      uuid: 'test-act-uuid',
      mode: 'time',
      mode_variant: '15',
      language: 'en',
      wpm: 70,
      raw_wpm: 75,
      accuracy: 98,
      duration_seconds: 15,
      character_count: 80,
      keystroke_count: 85,
      correct_keystrokes: 80,
      error_keystrokes: 2,
      completed_at: new Date().toISOString(),
      is_completed: true,
      payload_json: '{}',
    });

    await store.fetchAll();

    expect(store.dailyActivity.length).toBeGreaterThan(0);
    const todayStr = toLocalDateKey(new Date());
    const todayAct = store.dailyActivity.find((a) => a.date === todayStr);
    expect(todayAct).toBeDefined();
    expect(todayAct?.tests_completed).toBeGreaterThanOrEqual(1);
    expect(todayAct?.avg_accuracy).toBe(98);
  });

  it('filters dailyActivity by selectedMode and refreshes realtime via event bus', async () => {
    const store = useAnalyticsStore();
    const unsubscribe = store.subscribeRealtime();

    try {
      await resultApi.save({
        uuid: 'test-mode-time',
        mode: 'time',
        mode_variant: '15',
        language: 'en',
        wpm: 80,
        raw_wpm: 85,
        accuracy: 99,
        duration_seconds: 15,
        character_count: 100,
        keystroke_count: 100,
        correct_keystrokes: 99,
        error_keystrokes: 1,
        completed_at: new Date().toISOString(),
        is_completed: true,
        payload_json: '{}',
      });

      emitAnalyticsInvalidated('result-saved');
      await new Promise((r) => setTimeout(r, 80));

      expect(store.dailyActivity.length).toBe(1);
      expect(store.dailyActivity[0]?.tests_completed).toBe(1);

      await store.setSelectedMode('words');
      expect(store.dailyActivity).toEqual([]);

      await store.setSelectedMode('time');
      expect(store.dailyActivity[0]?.tests_completed).toBe(1);
    } finally {
      unsubscribe();
    }
  });
});
