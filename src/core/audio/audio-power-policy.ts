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
 * Pure Headless WebAudio Power & Idle-Suspend Policy.
 * Prevents WebKitGTK GStreamer / Chromium WebAudio pipelines from spinning forever
 * when idle, hidden, muted, or running natively on Tauri CPAL.
 *
 * Zero Svelte, DOM, window/document, or Tauri runtime dependencies (UNIX Rule of Separation).
 */

export const WEBAUDIO_IDLE_SUSPEND_MS = 10_000;
export const WEBAUDIO_HIDDEN_SUSPEND_MS = 1_500;

export interface WebAudioAutoUnlockInput {
  readonly isTauriDesktop: boolean;
  readonly hasExistingContext: boolean;
}

export interface SoundPreloadDemandInput {
  readonly soundEnabled: boolean;
}

/**
 * Determines whether the global first-interaction gesture listener should unlock
 * or allocate the shared WebAudio context.
 *
 * On Tauri desktop, typing audio uses native Rust CPAL rather than WebAudio;
 * allocating a WebAudio context + carrier on first keystroke/click when nothing
 * requested WebAudio leaves an idle GStreamer pipeline active in WebKitGTK.
 */
export function shouldAutoUnlockSharedWebAudio(
  input: WebAudioAutoUnlockInput,
): boolean {
  if (!input.isTauriDesktop) {
    return true;
  }
  return input.hasExistingContext;
}

/**
 * Resolves whether eager sound-pack preloading should run at startup or settings sync.
 * When sound is disabled, skips WAV fetching and JSON IPC marshaling until enabled or previewed.
 */
export function shouldPreloadSoundPackOnStartup(
  input: SoundPreloadDemandInput,
): boolean {
  return Boolean(input.soundEnabled);
}

/**
 * Computes the WebAudio suspend delay (in ms) after sound playback becomes idle.
 */
export function resolveWebAudioSuspendDelayMs(isPageHidden: boolean): number {
  return isPageHidden ? WEBAUDIO_HIDDEN_SUSPEND_MS : WEBAUDIO_IDLE_SUSPEND_MS;
}
