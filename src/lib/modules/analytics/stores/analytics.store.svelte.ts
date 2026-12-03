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

import {
  statsApi,
  type StatsSummary,
  type StatPoint,
  type KeyHeatmapEntry,
  type PersonalBest,
  type DailyActivity,
} from '@/core/ipc';
import { toLocalDateKey } from '@/core/analytics/activity-heatmap';
import {
  attachTauriAnalyticsListener,
  scheduleLocalMidnightRollover,
  subscribeAnalyticsInvalidated,
  type AnalyticsInvalidationReason,
} from '../logic/analytics-events';

type TimeRange = 'all' | 'today' | 'week' | 'month';
type ModeFilter = 'all' | 'time' | 'words' | 'quote' | 'tech';
type Part = 'summary' | 'series' | 'heatmap' | 'bests' | 'activity';

const ALL: readonly Part[] = ['summary', 'series', 'heatmap', 'bests', 'activity'];

class AnalyticsStore {
  // Large payloads are replaced wholesale, never mutated: $state.raw = zero proxy cost.
  summary = $state.raw<StatsSummary | null>(null);
  series = $state.raw<StatPoint[]>([]);
  heatmap = $state.raw<KeyHeatmapEntry[]>([]);
  personalBests = $state.raw<PersonalBest[]>([]);
  dailyActivity = $state.raw<DailyActivity[]>([]);

  timeRange = $state<TimeRange>('all');
  selectedMode = $state<ModeFilter>('all');
  localDayKey = $state<string>(toLocalDateKey(new Date()));
  isLoading = $state(false);
  error = $state<string | null>(null);

  // Per-part request counters: a slow, outdated response can never overwrite a newer one.
  #seq: Record<Part, number> = { summary: 0, series: 0, heatmap: 0, bests: 0, activity: 0 };
  #inflight = 0;

  #apply<T>(part: Part, req: Promise<T>, commit: (v: T) => void) {
    const id = ++this.#seq[part];
    return req.then((v) => {
      if (id === this.#seq[part]) commit(v);
    });
  }

  /** Fetches only the requested parts, in parallel; each one renders as soon as it lands. */
  #load = async (parts: readonly Part[]) => {
    const mode = this.selectedMode === 'all' ? undefined : this.selectedMode;
    const range = this.timeRange === 'all' ? undefined : this.timeRange;

    const jobs: Record<Part, () => Promise<void>> = {
      summary: () => this.#apply('summary', statsApi.summary(range, mode), (v) => (this.summary = v)),
      series: () => this.#apply('series', statsApi.series(100, undefined, mode), (v) => (this.series = v)),
      heatmap: () => this.#apply('heatmap', statsApi.keyHeatmap(), (v) => (this.heatmap = v)),
      bests: () => this.#apply('bests', statsApi.personalBests(mode), (v) => (this.personalBests = v)),
      activity: () => this.#apply('activity', statsApi.dailyActivity(mode), (v) => (this.dailyActivity = v)),
    };

    this.#inflight++;
    this.isLoading = true;
    this.error = null;
    try {
      await Promise.all(parts.map((p) => jobs[p]()));
    } catch (err: unknown) {
      console.error('Failed to load analytics data:', err);
      this.error = err instanceof Error ? err.message : String(err);
    } finally {
      if (--this.#inflight === 0) this.isLoading = false;
    }
  };

  // Actions are arrow fields: safe to destructure or pass as event handlers.
  fetchAll = () => this.#load(ALL);

  // Time range only affects the summary; the other datasets are range-independent.
  setTimeRange = async (range: TimeRange) => {
    if (range === this.timeRange && !this.error) return;
    this.timeRange = range;
    await this.#load(['summary']);
  };

  // The key heatmap is global per-key; summary, series, bests, and daily activity sync with selectedMode.
  setSelectedMode = async (mode: ModeFilter) => {
    if (mode === this.selectedMode && !this.error) return;
    this.selectedMode = mode;
    await this.#load(['summary', 'series', 'bests', 'activity']);
  };

  subscribeRealtime = (): (() => void) => {
    let coalesceTimer: ReturnType<typeof setTimeout> | null = null;

    const triggerRefresh = (_reason: AnalyticsInvalidationReason) => {
      this.localDayKey = toLocalDateKey(new Date());
      if (coalesceTimer !== null) return;
      coalesceTimer = setTimeout(() => {
        coalesceTimer = null;
        void this.fetchAll();
      }, 50);
    };

    const unsubBus = subscribeAnalyticsInvalidated(triggerRefresh);
    const unsubTauri = attachTauriAnalyticsListener(triggerRefresh);
    const unsubMidnight = scheduleLocalMidnightRollover((newDayKey) => {
      this.localDayKey = newDayKey;
      triggerRefresh('day-rollover');
    });

    return () => {
      if (coalesceTimer !== null) {
        clearTimeout(coalesceTimer);
        coalesceTimer = null;
      }
      unsubBus();
      unsubTauri();
      unsubMidnight();
    };
  };

  resetAnalyticsState = () => {
    for (const p of ALL) this.#seq[p]++; // invalidate in-flight requests
    this.#inflight = 0;
    this.summary = null;
    this.series = [];
    this.heatmap = [];
    this.personalBests = [];
    this.dailyActivity = [];
    this.timeRange = 'all';
    this.selectedMode = 'all';
    this.localDayKey = toLocalDateKey(new Date());
    this.isLoading = false;
    this.error = null;
  };
}

export const analyticsStore = new AnalyticsStore();

export const useAnalyticsStore = () => analyticsStore;

export const {
  fetchAll,
  setTimeRange,
  setSelectedMode,
  resetAnalyticsState,
} = analyticsStore;