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

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  DEFAULT_CARET_IDLE_SLEEP_MS,
  computeRemainingIdleMs,
  shouldRunIdleVisualEffects,
} from '$core/window/activity-policy';

const ROOT_DIR = process.cwd();

describe('Zero-Idle Compositor & Observer Hygienes (Pipes 2 & 3)', () => {
  it('enforces window focus, page visibility, and idle-sleep gates purely', () => {
    expect(
      shouldRunIdleVisualEffects({
        isWindowFocused: true,
        isPageVisible: true,
        isIdleSleeping: false,
      }),
    ).toBe(true);

    expect(
      shouldRunIdleVisualEffects({
        isWindowFocused: false,
        isPageVisible: true,
        isIdleSleeping: false,
      }),
    ).toBe(false);

    expect(
      shouldRunIdleVisualEffects({
        isWindowFocused: true,
        isPageVisible: false,
        isIdleSleeping: false,
      }),
    ).toBe(false);

    expect(
      shouldRunIdleVisualEffects({
        isWindowFocused: true,
        isPageVisible: true,
        isIdleSleeping: true,
      }),
    ).toBe(false);
  });

  it('computes exact remaining idle duration from monotonic timestamps without timer churn', () => {
    expect(computeRemainingIdleMs(1000, 4000, DEFAULT_CARET_IDLE_SLEEP_MS)).toBe(
      DEFAULT_CARET_IDLE_SLEEP_MS - 3000,
    );
    expect(computeRemainingIdleMs(1000, 15000, DEFAULT_CARET_IDLE_SLEEP_MS)).toBe(0);
    expect(computeRemainingIdleMs(1000, 15000, 0)).toBe(0);
  });

  it('keeps pure activity-policy free of DOM, Svelte, and stores', () => {
    const src = readFileSync(
      resolve(ROOT_DIR, 'src/core/window/activity-policy.ts'),
      'utf-8',
    );
    const stripped = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
    expect(stripped).not.toMatch(/from\s+["']svelte/);
    expect(stripped).not.toMatch(/from\s+["']#lib\/.*stores/);
    expect(stripped).not.toMatch(/\b(window|document|HTMLElement)\b/);
  });

  it('coalesces ResizeObserver callbacks with rAF in ThemeFab and WordStream and pauses MainMenu loops on blur', () => {
    const themeFabSrc = readFileSync(
      resolve(ROOT_DIR, 'src/lib/shared/ui/ThemeFab.svelte'),
      'utf-8',
    );
    const wordStreamSrc = readFileSync(
      resolve(ROOT_DIR, 'src/lib/modules/typing-shared/components/WordStream.svelte'),
      'utf-8',
    );
    const graffitiSrc = readFileSync(
      resolve(ROOT_DIR, 'src/lib/shared/ui/GraffitiTitle.svelte'),
      'utf-8',
    );
    const heroSrc = readFileSync(
      resolve(ROOT_DIR, 'src/lib/modules/main-menu/components/KeyboardHero.svelte'),
      'utf-8',
    );

    expect(themeFabSrc).toContain('schedulePositionSync');
    expect(themeFabSrc).toContain('cancelAnimationFrame');

    expect(wordStreamSrc).toContain('scheduleRelayout');
    expect(wordStreamSrc).toContain('cancelAnimationFrame');

    expect(graffitiSrc).toContain('graffiti-chromatic-paused');
    expect(graffitiSrc).toContain('useViewportActivity');

    expect(heroSrc).toContain('shouldRunIdleVisualEffects');
    expect(heroSrc).toContain("window.addEventListener('blur'");
  });
});
