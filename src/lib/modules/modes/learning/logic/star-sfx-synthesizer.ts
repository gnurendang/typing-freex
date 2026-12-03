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
 * Pure Acoustic Synthesizer for Learning Mode Sub-Level Star Reveal Chimes (UNIX Stage 1).
 *
 * Synthesizes 3 ascending, warm celestial bell chimes (`learning-star/1..3`) into
 * 44.1 kHz Float32Array PCM buffers and registers them onto the active SoundEngine
 * (Rust CPAL 64-Voice Real-Time Mixer on Tauri v2 desktop, or Web Audio API fallback).
 *
 * Zero Svelte, DOM UI, or reactive store dependencies.
 */

import { getSynthesisContext } from '#lib/shared/audio/audio-context-provider.js';
import { getSoundEngine, type SoundEngine } from '#lib/shared/audio/sound-engine.js';

export type StarSampleIndex = 1 | 2 | 3;

export const STAR_SAMPLE_IDS: Readonly<Record<StarSampleIndex, string>> = {
  1: 'learning-star/1',
  2: 'learning-star/2',
  3: 'learning-star/3',
} as const;

export const DEFAULT_STAR_SAMPLE_RATE = 44100;

interface HarmonicPartial {
  readonly freqHz: number;
  readonly amplitude: number;
  readonly decayRate: number;
  readonly startOffsetSec?: number;
}

interface StarChimeProfile {
  readonly durationSec: number;
  readonly popFreqHz: number;
  readonly popAmplitude: number;
  readonly partials: readonly HarmonicPartial[];
}

/**
 * Ascending C-Major Celestial Bell Triad:
 * - Star 1: C5 + C6 + soft G5 fifth (warm golden sparkle)
 * - Star 2: E5 + E6 + B5 shimmer (bright ascending momentum)
 * - Star 3: G5 + C6 + E6 + G6 apex chord (triumphant 3-star climax)
 */
const STAR_CHIME_PROFILES: Readonly<Record<StarSampleIndex, StarChimeProfile>> = {
  1: {
    durationSec: 0.28,
    popFreqHz: 392.0,
    popAmplitude: 0.14,
    partials: [
      { freqHz: 523.25, amplitude: 0.56, decayRate: 11.5 },
      { freqHz: 1046.5, amplitude: 0.34, decayRate: 14.5 },
      { freqHz: 783.99, amplitude: 0.18, decayRate: 16.0 },
      { freqHz: 1567.98, amplitude: 0.12, decayRate: 22.0 },
    ],
  },
  2: {
    durationSec: 0.31,
    popFreqHz: 493.88,
    popAmplitude: 0.14,
    partials: [
      { freqHz: 659.26, amplitude: 0.54, decayRate: 10.5 },
      { freqHz: 1318.51, amplitude: 0.36, decayRate: 13.5 },
      { freqHz: 987.77, amplitude: 0.2, decayRate: 15.0 },
      { freqHz: 1975.53, amplitude: 0.14, decayRate: 21.0 },
    ],
  },
  3: {
    durationSec: 0.44,
    popFreqHz: 587.33,
    popAmplitude: 0.15,
    partials: [
      { freqHz: 783.99, amplitude: 0.44, decayRate: 8.0 },
      { freqHz: 1046.5, amplitude: 0.42, decayRate: 7.5, startOffsetSec: 0.014 },
      { freqHz: 1318.51, amplitude: 0.34, decayRate: 8.5, startOffsetSec: 0.028 },
      { freqHz: 1567.98, amplitude: 0.24, decayRate: 11.0, startOffsetSec: 0.042 },
      { freqHz: 2093.0, amplitude: 0.14, decayRate: 15.0, startOffsetSec: 0.048 },
    ],
  },
};

/**
 * Pure PCM waveform synthesizer for a single star reveal chime.
 * Generates normalized mono Float32Array samples with zero-click cosine tail.
 */
export function synthesizeStarSamplePcm(
  starIndex: StarSampleIndex,
  sampleRate = DEFAULT_STAR_SAMPLE_RATE,
): Float32Array {
  const safeRate = Math.max(16000, Math.min(96000, Math.round(sampleRate)));
  const profile = STAR_CHIME_PROFILES[starIndex];
  const length = Math.max(1, Math.round(profile.durationSec * safeRate));
  const samples = new Float32Array(length);

  const attackSec = 0.0045;
  const tailFadeSamples = Math.min(Math.round(0.018 * safeRate), Math.floor(length / 4));
  const twoPi = Math.PI * 2;
  let peak = 0;

  for (let i = 0; i < length; i++) {
    const t = i / safeRate;
    let sum = 0;

    // Gentle wooden/bubble pop transient on first 18ms so the star feels tactile
    if (t < 0.024) {
      const popEnv = Math.exp(-t * 175) * Math.min(1, t / 0.002);
      const sweepFreq = profile.popFreqHz * (1 + 0.35 * Math.exp(-t * 140));
      sum += Math.sin(twoPi * sweepFreq * t) * profile.popAmplitude * popEnv;
    }

    // Harmonic celestial bell partials
    for (const partial of profile.partials) {
      const offset = partial.startOffsetSec ?? 0;
      if (t < offset) continue;
      const localT = t - offset;
      const env = Math.min(1, localT / attackSec) * Math.exp(-localT * partial.decayRate);
      // Slight warm harmonic body (90% pure sine + 10% second harmonic shimmer)
      const phase = twoPi * partial.freqHz * localT;
      const tone = 0.9 * Math.sin(phase) + 0.1 * Math.sin(phase * 2);
      sum += tone * partial.amplitude * env;
    }

    // Smooth cosine fade-out on the tail to guarantee zero-crossing end
    if (tailFadeSamples > 0 && i >= length - tailFadeSamples) {
      const fadePos = (i - (length - tailFadeSamples)) / tailFadeSamples;
      sum *= 0.5 * (1 + Math.cos(Math.PI * fadePos));
    }

    samples[i] = sum;
    const abs = Math.abs(sum);
    if (abs > peak) peak = abs;
  }

  // Normalize peak cleanly to 0.72 headroom (safe for 0..2.0 mixer range)
  if (peak > 0.0001) {
    const gain = 0.72 / peak;
    for (let i = 0; i < length; i++) {
      samples[i] = samples[i]! * gain;
    }
  }

  return samples;
}

/**
 * Ensures all 3 star chime buffers (`learning-star/1..3`) are registered on the SoundEngine.
 * Idempotent and non-blocking; safe to call repeatedly or in headless tests.
 */
export function ensureStarSoundsRegistered(engine: SoundEngine = getSoundEngine()): boolean {
  const allReady =
    engine.has(STAR_SAMPLE_IDS[1]) &&
    engine.has(STAR_SAMPLE_IDS[2]) &&
    engine.has(STAR_SAMPLE_IDS[3]);
  if (allReady) return true;

  const ctx = engine.getContext() ?? getSynthesisContext();
  if (!ctx || typeof ctx.createBuffer !== 'function') {
    return false;
  }

  const sampleRate = ctx.sampleRate || DEFAULT_STAR_SAMPLE_RATE;

  try {
    for (const starIdx of [1, 2, 3] as const) {
      const id = STAR_SAMPLE_IDS[starIdx];
      if (engine.has(id)) continue;

      const mono = synthesizeStarSamplePcm(starIdx, sampleRate);
      const audioBuffer = ctx.createBuffer(2, mono.length, sampleRate);
      const left = audioBuffer.getChannelData(0);
      const right = audioBuffer.getChannelData(1);

      // Subtle Haas/micro-stereo shimmer (2 samples = ~0.045ms) for airy spatial depth
      left.set(mono);
      if (mono.length > 2) {
        right.set(mono.subarray(0, mono.length - 2), 2);
      } else {
        right.set(mono);
      }

      engine.registerBuffer(id, audioBuffer);
    }
    return true;
  } catch {
    return false;
  }
}

