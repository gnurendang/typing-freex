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
 * Pure headless Smooth Caret policy, timing constants, blink rules, and geometry math.
 * Matches Monkeytype's latest caret kinematics (`off | slow | medium | fast`, default `medium`,
 * 0/150/100/85ms, `inOut(1.25)` curve) while enforcing GPU-compositor-only transforms.
 *
 * Zero Svelte, DOM, or store dependencies (UNIX Rule of Separation).
 */

export type SmoothCaretSpeed = 'off' | 'slow' | 'medium' | 'fast';
export type CaretVisualStyle = 'line' | 'block' | 'underline' | 'outline';
export type CaretBlinkMode = 'none' | 'caretFlashHard' | 'caretFlashSmooth';

export const VALID_SMOOTH_CARET_SPEEDS: readonly SmoothCaretSpeed[] = [
  'off',
  'slow',
  'medium',
  'fast',
] as const;

export const DEFAULT_CLASSIC_SMOOTH_CARET: SmoothCaretSpeed = 'medium';

/**
 * Exact Monkeytype smooth caret duration mapping (`caret.ts` animatePosition).
 */
export const SMOOTH_CARET_DURATION_MS: Readonly<Record<SmoothCaretSpeed, number>> = {
  off: 0,
  slow: 150,
  medium: 100,
  fast: 85,
} as const;

/**
 * GPU-compositor cubic-bezier approximating Monkeytype's `animejs` `inOut(1.25)` curve
 * (midpoint slope ~1.28 vs 1.25) with zero per-frame JS overhead.
 */
export const SMOOTH_CARET_EASING_CSS = 'cubic-bezier(0.28, 0.08, 0.72, 0.92)';

export const CARET_LINE_WIDTH_PX = 2.5;
export const CARET_FALLBACK_WIDTH_PX = 12;
export const CARET_MIN_HEIGHT_PX = 16;

/**
 * Normalizes modern speed presets and legacy boolean settings (`true` -> `"medium"`, `false` -> `"off"`).
 */
export function normalizeSmoothCaretSpeed(
  raw: unknown,
  fallback: SmoothCaretSpeed = DEFAULT_CLASSIC_SMOOTH_CARET,
): SmoothCaretSpeed {
  if (raw === false) return 'off';
  if (raw === true) return 'medium';

  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'off' || normalized === 'false') return 'off';
    if (normalized === 'medium' || normalized === 'true') return 'medium';
    if (normalized === 'slow' || normalized === 'fast') return normalized;
  }

  return fallback;
}

export function isSmoothCaretEnabled(speed: SmoothCaretSpeed | boolean): boolean {
  return normalizeSmoothCaretSpeed(speed, 'off') !== 'off';
}

export function cycleSmoothCaretSpeed(current: SmoothCaretSpeed | boolean): SmoothCaretSpeed {
  const normalized = normalizeSmoothCaretSpeed(current);
  const idx = VALID_SMOOTH_CARET_SPEEDS.indexOf(normalized);
  return VALID_SMOOTH_CARET_SPEEDS[(idx + 1) % VALID_SMOOTH_CARET_SPEEDS.length] ?? 'medium';
}

export function resolveSmoothCaretDurationMs(
  speed: SmoothCaretSpeed | boolean,
  options?: { immediate?: boolean; reducedMotion?: boolean },
): number {
  if (options?.immediate || options?.reducedMotion) {
    return 0;
  }
  const normalized = normalizeSmoothCaretSpeed(speed, 'off');
  return SMOOTH_CARET_DURATION_MS[normalized];
}

/**
 * Resolves idle blink animation parity with Monkeytype (`Words.tsx` & `caret.scss`):
 * - Solid (`none`) while actively typing, when style is `outline`, under `prefers-reduced-motion`,
 *   or when unfocused / hidden / idle-sleeping (0 FPS GPU compositor rest).
 * - Hard 50/50 blink (`caretFlashHard`) when `smoothCaret === "off"`
 * - Smooth fade blink (`caretFlashSmooth`) when smooth caret is active
 */
export function resolveCaretBlinkMode(params: {
  styleType: CaretVisualStyle;
  isTyping: boolean;
  smoothCaret: SmoothCaretSpeed | boolean;
  reducedMotion?: boolean;
  isWindowFocused?: boolean;
  isPageVisible?: boolean;
  isIdleSleeping?: boolean;
}): CaretBlinkMode {
  if (
    params.isTyping ||
    params.styleType === 'outline' ||
    params.reducedMotion ||
    params.isWindowFocused === false ||
    params.isPageVisible === false ||
    params.isIdleSleeping
  ) {
    return 'none';
  }
  return isSmoothCaretEnabled(params.smoothCaret) ? 'caretFlashSmooth' : 'caretFlashHard';
}

export interface CaretBoxGeometry {
  readonly x: number;
  readonly y: number;
  readonly widthPx: number;
  readonly heightPx: number;
}

/**
 * Resolves exact compositor transform coordinates and box dimensions for all 4 caret styles.
 * Line carets center on the character boundary (`-1.25px`); full-width carets mirror the glyph width.
 */
export function resolveCaretBoxGeometry(params: {
  styleType: CaretVisualStyle;
  x: number;
  y: number;
  width: number;
  height: number;
}): CaretBoxGeometry {
  const safeX = Number.isFinite(params.x) ? params.x : 0;
  const safeY = Number.isFinite(params.y) ? params.y : 0;
  const heightPx = Math.max(
    CARET_MIN_HEIGHT_PX,
    Number.isFinite(params.height) ? params.height : 28,
  );

  if (params.styleType === 'line') {
    return {
      x: safeX - CARET_LINE_WIDTH_PX / 2,
      y: safeY,
      widthPx: CARET_LINE_WIDTH_PX,
      heightPx,
    };
  }

  const widthPx =
    Number.isFinite(params.width) && params.width > 0
      ? params.width
      : CARET_FALLBACK_WIDTH_PX;

  return {
    x: safeX,
    y: safeY,
    widthPx,
    heightPx,
  };
}
