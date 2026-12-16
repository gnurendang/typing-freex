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
 * Pure Headless Viewport Focus, Visibility, & Idle-Animation Sleep Policy.
 * Prevents continuous 60-144 FPS compositor redraws and background timers when a
 * desktop window is unfocused, hidden, or untouched beyond the idle threshold.
 *
 * Zero Svelte, DOM, window/document, or reactive store dependencies (UNIX Rule of Separation).
 */

export const DEFAULT_CARET_IDLE_SLEEP_MS = 12_000;

export interface ViewportVisualActivityInput {
  readonly isWindowFocused: boolean;
  readonly isPageVisible: boolean;
  readonly isIdleSleeping?: boolean;
}

/**
 * Returns `true` only when the window is visible, focused, and not asleep from idle timeout.
 */
export function shouldRunIdleVisualEffects(
  input: ViewportVisualActivityInput,
): boolean {
  return (
    input.isWindowFocused &&
    input.isPageVisible &&
    !input.isIdleSleeping
  );
}

/**
 * Computes the next 1-shot idle timer delay using a timestamp check so rapid typing
 * never resets timers on every keystroke (0ms hot-path overhead).
 * Returns `0` when the idle threshold has elapsed and animations should enter sleep.
 */
export function computeRemainingIdleMs(
  lastActivityAtMs: number,
  nowMs: number,
  idleTimeoutMs: number,
): number {
  if (!Number.isFinite(idleTimeoutMs) || idleTimeoutMs <= 0) {
    return 0;
  }
  const elapsed = Math.max(0, nowMs - lastActivityAtMs);
  return Math.max(0, Math.ceil(idleTimeoutMs - elapsed));
}
