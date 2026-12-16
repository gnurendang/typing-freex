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
 * Reactive Viewport Focus, Visibility, & Idle-Sleep Observer (Svelte 5 Runes).
 * Uses zero-allocation timestamp checks on hot input events so typing never churns timers,
 * and puts idle compositor animations / background timers to sleep cleanly on blur, hide,
 * or inactivity timeout.
 */

import {
  computeRemainingIdleMs,
  shouldRunIdleVisualEffects,
} from '$core/window/activity-policy';

export interface ViewportActivityOptions {
  /** Inactivity duration (ms) before visual animations sleep. 0 disables timeout sleep. */
  readonly idleSleepMs?: number;
}

export interface ViewportActivityHandle {
  readonly isWindowFocused: boolean;
  readonly isPageVisible: boolean;
  readonly isIdleSleeping: boolean;
  readonly canAnimate: boolean;
  touchActivity: () => void;
}

function getNowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

export function useViewportActivity(
  options: ViewportActivityOptions = {},
): ViewportActivityHandle {
  const idleSleepMs = Math.max(0, options.idleSleepMs ?? 0);

  let isWindowFocused = $state(
    typeof document !== 'undefined' && typeof document.hasFocus === 'function'
      ? document.hasFocus()
      : true,
  );
  let isPageVisible = $state(
    typeof document !== 'undefined' ? !document.hidden : true,
  );
  let isIdleSleeping = $state(false);
  let lastActivityAtMs = getNowMs();
  let idleTimer: ReturnType<typeof setTimeout> | null = null;

  const canAnimate = $derived(
    shouldRunIdleVisualEffects({
      isWindowFocused,
      isPageVisible,
      isIdleSleeping,
    }),
  );

  function clearIdleTimer(): void {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function scheduleIdleCheck(delayMs: number): void {
    if (idleSleepMs <= 0 || typeof window === 'undefined') return;
    if (idleTimer !== null || !isWindowFocused || !isPageVisible || isIdleSleeping) return;

    idleTimer = setTimeout(() => {
      idleTimer = null;
      if (!isWindowFocused || !isPageVisible) return;
      const remaining = computeRemainingIdleMs(lastActivityAtMs, getNowMs(), idleSleepMs);
      if (remaining <= 20) {
        isIdleSleeping = true;
      } else {
        scheduleIdleCheck(remaining);
      }
    }, Math.max(50, delayMs));
  }

  function touchActivity(): void {
    lastActivityAtMs = getNowMs();
    if (isIdleSleeping) {
      isIdleSleeping = false;
    }
    if (idleSleepMs > 0 && isWindowFocused && isPageVisible) {
      scheduleIdleCheck(idleSleepMs);
    }
  }

  $effect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const handleFocus = () => {
      isWindowFocused = true;
      touchActivity();
    };

    const handleBlur = () => {
      isWindowFocused = false;
      clearIdleTimer();
    };

    const handleVisibilityChange = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) {
        touchActivity();
      } else {
        clearIdleTimer();
      }
    };

    if (idleSleepMs > 0 && isWindowFocused && isPageVisible && !isIdleSleeping) {
      scheduleIdleCheck(idleSleepMs);
    }

    const handleUserInput = () => {
      touchActivity();
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (idleSleepMs > 0) {
      window.addEventListener('keydown', handleUserInput, { capture: true, passive: true });
      window.addEventListener('pointerdown', handleUserInput, { capture: true, passive: true });
    }

    return () => {
      clearIdleTimer();
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (idleSleepMs > 0) {
        window.removeEventListener('keydown', handleUserInput, { capture: true });
        window.removeEventListener('pointerdown', handleUserInput, { capture: true });
      }
    };
  });

  return {
    get isWindowFocused() {
      return isWindowFocused;
    },
    get isPageVisible() {
      return isPageVisible;
    },
    get isIdleSleeping() {
      return isIdleSleeping;
    },
    get canAnimate() {
      return canAnimate;
    },
    touchActivity,
  };
}
