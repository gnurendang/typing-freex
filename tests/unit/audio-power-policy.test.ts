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

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  WEBAUDIO_HIDDEN_SUSPEND_MS,
  WEBAUDIO_IDLE_SUSPEND_MS,
  resolveWebAudioSuspendDelayMs,
  shouldAutoUnlockSharedWebAudio,
  shouldPreloadSoundPackOnStartup,
} from '$core/audio/audio-power-policy';
import { shouldWarmClassicAudioOnSync } from '#lib/modules/typing-sound/logic/sound-preload-policy.js';
import { createIdleSuspendController } from '#lib/shared/audio/output-route-guard.js';

const ROOT_DIR = process.cwd();

describe('Audio Power Policy & Demand-Driven Suspend (Pipe 1)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('prevents desktop Tauri builds from eagerly initializing WebAudio without demand', () => {
    expect(
      shouldAutoUnlockSharedWebAudio({ isTauriDesktop: true, hasExistingContext: false }),
    ).toBe(false);
    expect(
      shouldAutoUnlockSharedWebAudio({ isTauriDesktop: true, hasExistingContext: true }),
    ).toBe(true);
    expect(
      shouldAutoUnlockSharedWebAudio({ isTauriDesktop: false, hasExistingContext: false }),
    ).toBe(true);
  });

  it('gates WAV preloading and native buffer warmup behind active sound setting', () => {
    expect(shouldPreloadSoundPackOnStartup({ soundEnabled: false })).toBe(false);
    expect(shouldPreloadSoundPackOnStartup({ soundEnabled: true })).toBe(true);
    expect(shouldWarmClassicAudioOnSync(false)).toBe(false);
    expect(shouldWarmClassicAudioOnSync(true)).toBe(true);
  });

  it('resolves shorter suspend delay when page is hidden vs visible idle', () => {
    expect(resolveWebAudioSuspendDelayMs(false)).toBe(WEBAUDIO_IDLE_SUSPEND_MS);
    expect(resolveWebAudioSuspendDelayMs(true)).toBe(WEBAUDIO_HIDDEN_SUSPEND_MS);
  });

  it('auto-suspends keep-alive after idle timeout and re-arms on touch', () => {
    const onIdleSuspend = vi.fn();
    const ctrl = createIdleSuspendController(onIdleSuspend);

    ctrl.touch();
    vi.advanceTimersByTime(WEBAUDIO_IDLE_SUSPEND_MS - 100);
    expect(onIdleSuspend).not.toHaveBeenCalled();

    // Another interaction extends the idle deadline cleanly
    ctrl.touch();
    vi.advanceTimersByTime(WEBAUDIO_IDLE_SUSPEND_MS - 100);
    expect(onIdleSuspend).not.toHaveBeenCalled();

    vi.advanceTimersByTime(200);
    expect(onIdleSuspend).toHaveBeenCalledTimes(1);

    // Subsequent touch re-arms, and explicit suspendNow collapses immediately
    ctrl.touch();
    ctrl.suspendNow();
    expect(onIdleSuspend).toHaveBeenCalledTimes(2);

    ctrl.dispose();
  });

  it('keeps pure audio-power-policy and sound-preload-policy free of DOM, Svelte, and stores', () => {
    const coreSrc = readFileSync(
      resolve(ROOT_DIR, 'src/core/audio/audio-power-policy.ts'),
      'utf-8',
    );
    const logicSrc = readFileSync(
      resolve(ROOT_DIR, 'src/lib/modules/typing-sound/logic/sound-preload-policy.ts'),
      'utf-8',
    );

    for (const raw of [coreSrc, logicSrc]) {
      const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
      expect(stripped).not.toMatch(/from\s+["']svelte/);
      expect(stripped).not.toMatch(/from\s+["']#lib\/.*stores/);
      expect(stripped).not.toMatch(/\b(window|document|HTMLElement)\b/);
    }
  });
});
