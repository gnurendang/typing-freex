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
 * Event-driven realtime synchronization bus for Classic Analytics (Stage 4 UNIX Pipeline).
 * Zero polling: uses in-memory pub/sub, Tauri v2 backend events, visibilitychange,
 * and a single one-shot setTimeout scheduled exactly for local midnight rollover.
 */

import { toLocalDateKey } from '@/core/analytics/activity-heatmap';

export type AnalyticsInvalidationReason =
  | 'result-saved'
  | 'result-deleted'
  | 'profile-switched'
  | 'profile-deleted'
  | 'backup-imported'
  | 'day-rollover';

export const TAURI_ANALYTICS_CHANGED_EVENT = 'typing-freex://analytics-changed';

type InvalidationListener = (reason: AnalyticsInvalidationReason) => void;

const listeners = new Set<InvalidationListener>();

export function emitAnalyticsInvalidated(reason: AnalyticsInvalidationReason): void {
  for (const listener of [...listeners]) {
    try {
      listener(reason);
    } catch (err) {
      console.warn('[AnalyticsEvents] listener error:', err);
    }
  }
}

export function subscribeAnalyticsInvalidated(listener: InvalidationListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function isValidReason(value: unknown): value is AnalyticsInvalidationReason {
  return (
    value === 'result-saved' ||
    value === 'result-deleted' ||
    value === 'profile-switched' ||
    value === 'profile-deleted' ||
    value === 'backup-imported' ||
    value === 'day-rollover'
  );
}

export function attachTauriAnalyticsListener(
  onChanged: (reason: AnalyticsInvalidationReason) => void,
): () => void {
  if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) {
    return () => {};
  }

  let disposed = false;
  let unlisten: (() => void) | null = null;

  void import('@tauri-apps/api/event')
    .then(({ listen }) =>
      listen<string>(TAURI_ANALYTICS_CHANGED_EVENT, (event) => {
        if (disposed) return;
        const reason = isValidReason(event.payload) ? event.payload : 'result-saved';
        onChanged(reason);
      }),
    )
    .then((fn) => {
      if (disposed) {
        fn();
      } else {
        unlisten = fn;
      }
    })
    .catch(() => {
      // Non-fatal in headless or mock contexts
    });

  return () => {
    disposed = true;
    if (unlisten) {
      unlisten();
      unlisten = null;
    }
  };
}

export function msUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    50,
  );
  return Math.max(100, nextMidnight.getTime() - now.getTime());
}

export function scheduleLocalMidnightRollover(
  onRollover: (newDayKey: string) => void,
): () => void {
  let activeDayKey = toLocalDateKey(new Date());
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const checkRollover = () => {
    if (disposed) return;
    const currentKey = toLocalDateKey(new Date());
    if (currentKey !== activeDayKey) {
      activeDayKey = currentKey;
      onRollover(currentKey);
    }
  };

  const armNextTimer = () => {
    if (disposed) return;
    if (timerId !== null) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      timerId = null;
      checkRollover();
      armNextTimer();
    }, msUntilNextLocalMidnight());
  };

  const handleVisibilityOrFocus = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    checkRollover();
  };

  armNextTimer();
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('focus', handleVisibilityOrFocus);
  }

  return () => {
    disposed = true;
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('focus', handleVisibilityOrFocus);
    }
  };
}
