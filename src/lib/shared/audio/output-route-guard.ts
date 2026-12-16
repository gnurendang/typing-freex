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
 * Output Route Guard & Acoustic Keep-Alive (UNIX Pipeline Stage 2).
 *
 * Responsibilities:
 * 1. Sub-audible dither carrier (-88 dBFS / TPDF noise): Prevents Bluetooth A2DP,
 *    USB DACs, and Linux PipeWire/PulseAudio sinks from entering aggressive power-saving suspend,
 *    eliminating dropped first-stroke audio without audible hiss.
 * 2. Single-flight AudioContext resumption: Coalesces concurrent `ctx.resume()` calls into
 *    a single in-flight promise to avoid thread thrashing and infinite statechange loops.
 * 3. Hardware hotplug listener with debouncing (privacy-safe): Responds to OS window
 *    focus/visibility changes while native CPAL supervises backend device swaps,
 *    never touching navigator.mediaDevices so OS camera/microphone popups never trigger.
 *
 * Pure Mechanism Layer — Zero Svelte, UI DOM, or reactive store dependencies.
 */

import { DEFAULT_FALLBACK_SAMPLE_RATE } from './zzfx.js';
import { resolveWebAudioSuspendDelayMs } from '$core/audio/audio-power-policy';

/**
 * Amplitude ~0.000045 (-87 dBFS).
 * In 16-bit audio, 1 LSB is 1/32768 ≈ 0.0000305.
 * Setting dither peak slightly above 1 LSB guarantees the DAC/Bluetooth DSP receives
 * active bits across quantization, preventing audio sink power-collapse while remaining
 * completely inaudible to human ears.
 */
export const SUB_AUDIBLE_DITHER_AMPLITUDE = 0.000045;

/** Duration of the looping dither buffer in seconds */
export const DITHER_BUFFER_DURATION_SEC = 1.0;

let activeResumePromise: Promise<boolean> | null = null;
let lastResumedContext: AudioContext | null = null;

/**
 * Creates a sub-audible dither buffer using Triangular Probability Density Function (TPDF).
 * TPDF is the gold standard in audio engineering for non-periodic, zero-correlation noise.
 */
export function createSubAudibleDitherBuffer(
  ctx: AudioContext,
  durationSec = DITHER_BUFFER_DURATION_SEC,
  amplitude = SUB_AUDIBLE_DITHER_AMPLITUDE
): AudioBuffer {
  const sampleRate = ctx.sampleRate || DEFAULT_FALLBACK_SAMPLE_RATE;
  const numFrames = Math.max(256, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, numFrames, sampleRate);

  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;

  for (let i = 0; i < numFrames; i++) {
    // TPDF noise: sum of two independent uniform random variables (-0.5..0.5)
    const r1 = Math.random() - 0.5;
    const r2 = Math.random() - 0.5;
    const ditherL = (r1 + r2) * amplitude;

    const r3 = Math.random() - 0.5;
    const r4 = Math.random() - 0.5;
    const ditherR = (r3 + r4) * amplitude;

    left[i] = ditherL;
    if (buffer.numberOfChannels > 1) {
      right[i] = ditherR;
    }
  }

  return buffer;
}

export interface KeepAliveCarrierHandle {
  stop(): void;
}

/**
 * Starts an active sub-audible carrier stream connected directly to the AudioDestinationNode.
 * Unlike silence (zeros), this active dither keeps Bluetooth/USB sinks locked in playing state.
 */
export function startKeepAliveCarrier(ctx: AudioContext): KeepAliveCarrierHandle {
  if (typeof window === 'undefined') {
    return { stop: () => {} };
  }

  try {
    const ditherBuf = createSubAudibleDitherBuffer(ctx);
    const source = ctx.createBufferSource();
    source.buffer = ditherBuf;
    source.loop = true;

    const carrierGain = ctx.createGain();
    carrierGain.gain.value = 1.0;
    // Explicit stereo routing prevents mono downmixing from canceling anti-phase components
    carrierGain.channelCount = 2;
    carrierGain.channelCountMode = 'max';
    carrierGain.channelInterpretation = 'speakers';

    source.connect(carrierGain);
    carrierGain.connect(ctx.destination);
    source.start(0);

    return {
      stop: () => {
        try {
          source.stop();
          source.disconnect();
          carrierGain.disconnect();
        } catch {
          // Ignore if already stopped or closed
        }
      },
    };
  } catch {
    return { stop: () => {} };
  }
}

/**
 * Single-flight AudioContext resumption.
 * Guarantees that even if 50 keystrokes happen in parallel while suspended,
 * exactly one `ctx.resume()` call is executed.
 */
export function ensureContextRunning(ctx: AudioContext): Promise<boolean> {
  if (ctx.state === 'running') {
    return Promise.resolve(true);
  }

  if (ctx.state === 'closed') {
    return Promise.resolve(false);
  }

  if (activeResumePromise && lastResumedContext === ctx) {
    return activeResumePromise;
  }

  lastResumedContext = ctx;
  activeResumePromise = ctx
    .resume()
    .then(() => ctx.state === 'running')
    .catch(() => false)
    .finally(() => {
      activeResumePromise = null;
      lastResumedContext = null;
    });

  return activeResumePromise;
}

/**
 * Sets up a debounced listener for audio output route re-evaluation via window
 * focus and document visibility changes (never accesses navigator.mediaDevices,
 * preventing WebKitGTK/WKWebView OS camera or microphone permission popups).
 */
export function setupDeviceChangeWatcher(
  onDeviceChange: () => void,
  debounceMs = 250,
  focusCooldownMs = 1500
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let lastFocusNotifyAt = -Infinity;

  const scheduleNotify = (respectCooldown: boolean) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (respectCooldown && now - lastFocusNotifyAt < focusCooldownMs) {
        return;
      }
      lastFocusNotifyAt = now;
      onDeviceChange();
    }, debounceMs);
  };

  const focusHandler = () => {
    scheduleNotify(true);
  };

  const visibilityHandler = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      scheduleNotify(true);
    }
  };

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('focus', focusHandler);
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', visibilityHandler);
  }

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('focus', focusHandler);
    }
    if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
      document.removeEventListener('visibilitychange', visibilityHandler);
    }
  };
}

export interface IdleSuspendControllerHandle {
  touch(): void;
  suspendNow(): void;
  dispose(): void;
}

/**
 * Automatically fires `onIdleSuspend` after playback quiesces so WebAudio
 * carrier sources and GStreamer pipelines do not keep CPU/audio sinks awake while idle.
 */
export function createIdleSuspendController(
  onIdleSuspend: () => void,
): IdleSuspendControllerHandle {
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let isSuspended = false;
  let isDisposed = false;

  const clearTimer = () => {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  const triggerSuspend = () => {
    clearTimer();
    if (isDisposed || isSuspended) return;
    isSuspended = true;
    onIdleSuspend();
  };

  const scheduleIdleTimer = () => {
    clearTimer();
    if (isDisposed || isSuspended) return;
    const isHidden = typeof document !== 'undefined' && Boolean(document.hidden);
    const delayMs = resolveWebAudioSuspendDelayMs(isHidden);
    idleTimer = setTimeout(triggerSuspend, delayMs);
  };

  const onVisibilityChange = () => {
    if (isDisposed || isSuspended) return;
    if (typeof document !== 'undefined' && document.hidden) {
      scheduleIdleTimer();
    }
  };

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  return {
    touch() {
      if (isDisposed) return;
      isSuspended = false;
      scheduleIdleTimer();
    },
    suspendNow() {
      triggerSuspend();
    },
    dispose() {
      isDisposed = true;
      clearTimer();
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    },
  };
}

