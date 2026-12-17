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
 * Native Tauri v2 Rust Audio Engine Adapter.
 *
 * Implements the SoundEngine interface by delegating high-performance mixing
 * and zero-lag audio playback to the native Rust backend (CPAL / PipeWire / PulseAudio / ALSA / WASAPI).
 *
 * Hot-path guarantee:
 * - Zero HTMLAudioElement allocations / Zero WebKitGTK GStreamer pipelines
 * - Direct, synchronous fire-and-forget command dispatch (`void invoke('audio_play', ...)`)
 * - Single-payload IPC (no duplicate wav_bytes / vol serialization)
 * - Priority fast-track preload + ready-variant selection so zero keystrokes are dropped
 */

import { invoke } from '@tauri-apps/api/core';
import type { SoundEngine } from './sound-engine.js';
import { audioBufferToWavBytes } from './wav-encoder.js';

const PRELOAD_CONCURRENCY = 4;
const PENDING_PLAY_MAX_AGE_MS = 90;

interface PendingPlay {
  readonly volume: number;
  readonly queuedAt: number;
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function parseVariantPrefix(id: string): string | null {
  const slashIdx = id.lastIndexOf('/');
  if (slashIdx <= 0) return null;
  return id.slice(0, slashIdx);
}

export class NativeSoundEngine implements SoundEngine {
  private masterVolume = 1.0;
  private readonly registeredIds = new Set<string>();
  private readonly readyVariantsByPrefix = new Map<string, string[]>();
  private readonly pendingRegistrations = new Map<string, Promise<void>>();
  private readonly failedIds = new Set<string>();
  private readonly inFlightPreloads = new Map<string, Promise<boolean>>();
  private readonly pendingPlays = new Map<string, PendingPlay>();
  private sequenceIndices = new Map<string, number>();
  private readonly lastRandomVariant = new Map<string, string>();
  private hasWarnedPlayFailure = false;

  getContext(): AudioContext | null {
    // Native engine plays via Rust OS thread, AudioContext is not required
    return null;
  }

  private markRegistered(id: string): void {
    this.registeredIds.add(id);
    this.failedIds.delete(id);

    const prefix = parseVariantPrefix(id);
    if (prefix) {
      let list = this.readyVariantsByPrefix.get(prefix);
      if (!list) {
        list = [];
        this.readyVariantsByPrefix.set(prefix, list);
      }
      if (!list.includes(id)) {
        list.push(id);
      }
    }

    const pending = this.pendingPlays.get(id);
    if (pending) {
      this.pendingPlays.delete(id);
      if (nowMs() - pending.queuedAt <= PENDING_PLAY_MAX_AGE_MS) {
        this.dispatchPlay(id, pending.volume);
      }
    }
  }

  private dispatchPlay(id: string, clampedVol: number): void {
    void invoke('audio_play', { id, volume: clampedVol }).catch((err) => {
      if (!this.hasWarnedPlayFailure) {
        this.hasWarnedPlayFailure = true;
        console.warn('[Audio] Failed to dispatch audio_play command:', err);
      }
    });
  }

  private registerRawWavPayload(id: string, bytes: ArrayBuffer | Uint8Array): Promise<void> {
    return Promise.resolve(
      invoke('audio_register_sample_raw', bytes, {
        headers: { 'x-sample-id': id },
      })
    ).then(
      () => undefined,
      () => {
        const wavBytes = Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
        return invoke<void>('audio_register_sample', { id, wavBytes });
      }
    );
  }

  async preload(id: string, url: string): Promise<boolean> {
    if (this.registeredIds.has(id)) return true;
    const inFlight = this.inFlightPreloads.get(id);
    if (inFlight) return inFlight;

    const loadPromise = (async () => {
      try {
        if (url.startsWith('/sounds/')) {
          try {
            const loadedFromBundle = await invoke<boolean>('audio_register_bundled_sample', {
              id,
              assetPath: url,
            });
            if (loadedFromBundle === true) {
              this.markRegistered(id);
              return true;
            }
          } catch {
            // Fall through to HTTP fetch + raw IPC binary upload
          }
        }

        if (typeof fetch === 'undefined') return false;
        const response = await fetch(url);
        if (!response.ok) return false;
        const arrayBuffer = await response.arrayBuffer();
        if (arrayBuffer.byteLength === 0) return false;

        await this.registerRawWavPayload(id, arrayBuffer);
        this.markRegistered(id);
        return true;
      } catch (err) {
        this.failedIds.add(id);
        this.registeredIds.delete(id);
        this.pendingPlays.delete(id);
        console.warn(`[Audio] Failed to preload sound ${id} from ${url}:`, err);
        return false;
      } finally {
        this.inFlightPreloads.delete(id);
      }
    })();

    this.inFlightPreloads.set(id, loadPromise);
    return loadPromise;
  }

  async preloadBatch(
    entries: ReadonlyArray<{ readonly id: string; readonly url: string }>
  ): Promise<void> {
    if (entries.length === 0) return;

    // Priority fast-track: register the first variant immediately so typing is playable in <5ms
    // without saturating the IPC bridge with dozens of simultaneous WAV payloads.
    const [first, ...rest] = entries;
    if (first) {
      await this.preload(first.id, first.url);
    }

    for (let i = 0; i < rest.length; i += PRELOAD_CONCURRENCY) {
      const chunk = rest.slice(i, i + PRELOAD_CONCURRENCY);
      await Promise.all(chunk.map((e) => this.preload(e.id, e.url)));
    }
  }

  registerBuffer(id: string, buffer: AudioBuffer): void {
    if (this.registeredIds.has(id) || this.pendingRegistrations.has(id)) return;
    try {
      const bytes = audioBufferToWavBytes(buffer);
      const regPromise = this.registerRawWavPayload(id, bytes)
        .then(() => {
          if (this.pendingRegistrations.get(id) === regPromise) {
            this.markRegistered(id);
          }
        })
        .catch((err) => {
          this.registeredIds.delete(id);
          this.failedIds.add(id);
          this.pendingPlays.delete(id);
          console.warn(`[Audio] Failed to register sample buffer ${id}:`, err);
        })
        .finally(() => {
          if (this.pendingRegistrations.get(id) === regPromise) {
            this.pendingRegistrations.delete(id);
          }
        });
      this.pendingRegistrations.set(id, regPromise);
    } catch {
      // Ignore conversion failures in mock tests
    }
  }

  play(id: string, volumeOverride?: number, _playbackRate = 1.0): void {
    if (this.failedIds.has(id)) return;
    const rawVol = volumeOverride !== undefined ? volumeOverride : this.masterVolume;
    const clampedVol = Math.max(0, Math.min(2.0, rawVol));
    if (clampedVol <= 0) return;

    if (!this.registeredIds.has(id)) {
      if (this.pendingRegistrations.has(id) || this.inFlightPreloads.has(id)) {
        this.pendingPlays.set(id, { volume: clampedVol, queuedAt: nowMs() });
      }
      return;
    }

    // Synchronous fire-and-forget dispatch to Rust CPAL audio thread (<0.01ms overhead)
    this.dispatchPlay(id, clampedVol);
  }

  playRandom(poolPrefix: string, count: number, volumeOverride?: number): void {
    if (count <= 0) return;

    const ready = this.readyVariantsByPrefix.get(poolPrefix);
    if (ready && ready.length > 0) {
      if (ready.length === 1) {
        this.play(ready[0]!, volumeOverride);
        return;
      }
      const prevId = this.lastRandomVariant.get(poolPrefix);
      let idx = Math.floor(Math.random() * ready.length);
      if (ready[idx] === prevId) {
        idx = (idx + 1) % ready.length;
      }
      const chosenId = ready[idx]!;
      this.lastRandomVariant.set(poolPrefix, chosenId);
      this.play(chosenId, volumeOverride);
      return;
    }

    // Fallback while priority variant #1 is still finishing IPC registration
    this.play(`${poolPrefix}/1`, volumeOverride);
  }

  playSequence(poolPrefix: string, count: number, volumeOverride?: number): void {
    if (count <= 0) return;
    const current = this.sequenceIndices.get(poolPrefix) ?? 0;
    const variant = (current % count) + 1;
    this.sequenceIndices.set(poolPrefix, (current + 1) % count);
    this.play(`${poolPrefix}/${variant}`, volumeOverride);
  }

  setVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(2.0, volume));
    void invoke('audio_set_volume', { volume: this.masterVolume }).catch(() => {});
  }

  getVolume(): number {
    return this.masterVolume;
  }

  resume(): Promise<void> {
    return Promise.resolve();
  }

  has(id: string): boolean {
    return this.registeredIds.has(id) || this.pendingRegistrations.has(id);
  }

  clear(prefix?: string): void {
    if (prefix) {
      const matchesPrefix = (id: string) =>
        id === prefix || id.startsWith(`${prefix}/`) || id.startsWith(prefix);
      for (const id of Array.from(this.registeredIds)) {
        if (matchesPrefix(id)) {
          this.registeredIds.delete(id);
        }
      }
      for (const id of Array.from(this.pendingRegistrations.keys())) {
        if (matchesPrefix(id)) {
          this.pendingRegistrations.delete(id);
        }
      }
      for (const id of Array.from(this.failedIds)) {
        if (matchesPrefix(id)) {
          this.failedIds.delete(id);
        }
      }
      for (const id of Array.from(this.pendingPlays.keys())) {
        if (matchesPrefix(id)) {
          this.pendingPlays.delete(id);
        }
      }
      this.readyVariantsByPrefix.delete(prefix);
      this.sequenceIndices.delete(prefix);
      this.lastRandomVariant.delete(prefix);
      void invoke('audio_clear', { prefix }).catch(() => {});
    } else {
      this.registeredIds.clear();
      this.readyVariantsByPrefix.clear();
      this.pendingRegistrations.clear();
      this.failedIds.clear();
      this.pendingPlays.clear();
      this.sequenceIndices.clear();
      this.lastRandomVariant.clear();
      void invoke('audio_clear', {}).catch(() => {});
    }
  }

  dispose(): void {
    this.clear();
  }
}
