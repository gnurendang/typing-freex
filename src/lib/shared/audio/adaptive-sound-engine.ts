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
 * Adaptive Sound Engine (UNIX Pipeline Stage 4a).
 *
 * Facade implementing SoundEngine. Dynamically probes the Tauri Rust CPAL
 * audio subsystem. If native CPAL is operational (healthy), delegates to
 * NativeSoundEngine for zero-lag native host mixing.
 * If native CPAL is unavailable (e.g. headless container, missing host audio device,
 * or non-Tauri browser), seamlessly falls back to HybridSoundEngine (Web Audio API).
 *
 * Hot-path guarantee:
 * - Zero await in play / playRandom / playSequence
 * - Single probe on startup (<0.5ms), non-blocking
 */

import { invoke } from '@tauri-apps/api/core';
import type { SoundEngine } from './sound-engine.js';
import { NativeSoundEngine } from './native-sound-engine.js';
import { HybridSoundEngine } from './sound-engine.js';
import { probeNativeAudio } from './audio-backend-probe.js';
import { setupDeviceChangeWatcher } from './output-route-guard.js';

const STARTUP_PLAY_MAX_AGE_MS = 100;

type PendingStartupAction =
  | { kind: 'play'; id: string; volumeOverride?: number; playbackRate: number; queuedAt: number }
  | { kind: 'random'; poolPrefix: string; count: number; volumeOverride?: number; queuedAt: number }
  | { kind: 'sequence'; poolPrefix: string; count: number; volumeOverride?: number; queuedAt: number };

export class AdaptiveSoundEngine implements SoundEngine {
  private activeEngine: SoundEngine | null = null;
  private nativeEngine: SoundEngine | null = null;
  private hybridEngine: SoundEngine | null = null;
  private readonly probePromise: Promise<boolean>;
  private readonly pendingBuffers = new Map<string, AudioBuffer>();
  private readonly cachedBuffers = new Map<string, AudioBuffer>();
  private readonly cachedUrls = new Map<string, string>();
  private pendingStartupPlay: PendingStartupAction | null = null;
  private masterVolume = 1.0;
  private unlistenDeviceChange: (() => void) | null = null;
  private hasAudioDemand = false;
  private isDisposed = false;

  constructor(
    probeFn: () => Promise<boolean> = probeNativeAudio,
    private readonly nativeFactory: () => SoundEngine = () => new NativeSoundEngine(),
    private readonly hybridFactory: () => SoundEngine = () => new HybridSoundEngine(true)
  ) {
    this.probePromise = probeFn()
      .then((healthy) => {
        if (healthy) {
          this.nativeEngine = this.nativeFactory();
          this.activeEngine = this.nativeEngine;
        } else {
          this.hybridEngine = this.hybridFactory();
          this.activeEngine = this.hybridEngine;
        }
        this.activeEngine.setVolume(this.masterVolume);
        this.flushPendingBuffers();
        this.flushPendingStartupPlay();
        return healthy;
      })
      .catch(() => {
        this.hybridEngine = this.hybridFactory();
        this.activeEngine = this.hybridEngine;
        this.activeEngine.setVolume(this.masterVolume);
        this.flushPendingBuffers();
        this.flushPendingStartupPlay();
        return false;
      });

    // Set up hotplug listener for OS audio output changes (Bluetooth connect/disconnect, USB DAC)
    this.unlistenDeviceChange = setupDeviceChangeWatcher(() => {
      this.handleDeviceChange(probeFn);
    });
  }

  private handleDeviceChange(probeFn: () => Promise<boolean>): void {
    if (this.isDisposed || !this.hasAudioDemand) {
      return;
    }
    if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
      void invoke<{ healthy?: boolean }>('audio_rebuild_stream')
        .then(async (status) => {
          if (status && status.healthy === true) return true;
          const firstTry = await probeFn();
          if (firstTry) return true;
          // Allow supervisor thread to finish rebuilding stream before deciding to downgrade
          await new Promise((r) => setTimeout(r, 150));
          return probeFn();
        })
        .then((healthy) => {
          if (healthy) {
            if (!this.nativeEngine) {
              this.nativeEngine = this.nativeFactory();
            }
            if (this.activeEngine !== this.nativeEngine) {
              this.activeEngine = this.nativeEngine;
              this.activeEngine.setVolume(this.masterVolume);
              this.flushPendingBuffers();
            }
          } else if (!this.nativeEngine) {
            if (!this.hybridEngine) {
              this.hybridEngine = this.hybridFactory();
            }
            this.activeEngine = this.hybridEngine;
            this.syncCacheToFallback(this.hybridEngine);
            this.activeEngine.setVolume(this.masterVolume);
            this.flushPendingBuffers();
          }
        })
        .catch(() => {});
    }
  }

  private syncCacheToFallback(engine: SoundEngine): void {
    for (const [id, buffer] of this.cachedBuffers.entries()) {
      if (!engine.has(id)) {
        engine.registerBuffer(id, buffer);
      }
    }
    if (this.cachedUrls.size > 0) {
      const missingEntries: Array<{ id: string; url: string }> = [];
      for (const [id, url] of this.cachedUrls.entries()) {
        if (!engine.has(id)) {
          missingEntries.push({ id, url });
        }
      }
      if (missingEntries.length > 0) {
        void engine.preloadBatch(missingEntries);
      }
    }
  }

  private flushPendingBuffers(): void {
    if (!this.activeEngine || this.pendingBuffers.size === 0) return;
    for (const [id, buffer] of this.pendingBuffers.entries()) {
      this.activeEngine.registerBuffer(id, buffer);
    }
    this.pendingBuffers.clear();
  }

  private flushPendingStartupPlay(): void {
    const action = this.pendingStartupPlay;
    this.pendingStartupPlay = null;
    if (!action || !this.activeEngine) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - action.queuedAt > STARTUP_PLAY_MAX_AGE_MS) return;

    if (action.kind === 'play') {
      this.activeEngine.play(action.id, action.volumeOverride, action.playbackRate);
    } else if (action.kind === 'random') {
      this.activeEngine.playRandom(action.poolPrefix, action.count, action.volumeOverride);
    } else {
      this.activeEngine.playSequence(action.poolPrefix, action.count, action.volumeOverride);
    }
  }

  private async ensureResolved(): Promise<SoundEngine> {
    if (this.activeEngine) return this.activeEngine;
    await this.probePromise;
    return this.activeEngine!;
  }

  getContext(): AudioContext | null {
    if (this.activeEngine) {
      return this.activeEngine.getContext();
    }
    return null;
  }

  async preload(id: string, url: string): Promise<boolean> {
    this.hasAudioDemand = true;
    this.cachedUrls.set(id, url);
    const engine = await this.ensureResolved();
    return engine.preload(id, url);
  }

  async preloadBatch(
    entries: ReadonlyArray<{ readonly id: string; readonly url: string }>
  ): Promise<void> {
    if (entries.length > 0) {
      this.hasAudioDemand = true;
    }
    for (const entry of entries) {
      this.cachedUrls.set(entry.id, entry.url);
    }
    const engine = await this.ensureResolved();
    return engine.preloadBatch(entries);
  }

  registerBuffer(id: string, buffer: AudioBuffer): void {
    this.hasAudioDemand = true;
    this.cachedBuffers.set(id, buffer);
    if (this.activeEngine) {
      this.activeEngine.registerBuffer(id, buffer);
    } else {
      this.pendingBuffers.set(id, buffer);
    }
  }

  play(id: string, volumeOverride?: number, playbackRate = 1.0): void {
    this.hasAudioDemand = true;
    if (this.activeEngine) {
      this.activeEngine.play(id, volumeOverride, playbackRate);
      return;
    }
    const queuedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.pendingStartupPlay = { kind: 'play', id, volumeOverride, playbackRate, queuedAt };
  }

  playRandom(poolPrefix: string, count: number, volumeOverride?: number): void {
    this.hasAudioDemand = true;
    if (this.activeEngine) {
      this.activeEngine.playRandom(poolPrefix, count, volumeOverride);
      return;
    }
    const queuedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.pendingStartupPlay = { kind: 'random', poolPrefix, count, volumeOverride, queuedAt };
  }

  playSequence(poolPrefix: string, count: number, volumeOverride?: number): void {
    this.hasAudioDemand = true;
    if (this.activeEngine) {
      this.activeEngine.playSequence(poolPrefix, count, volumeOverride);
      return;
    }
    const queuedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.pendingStartupPlay = { kind: 'sequence', poolPrefix, count, volumeOverride, queuedAt };
  }

  setVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(2.0, Number.isFinite(volume) ? volume : 0.5));
    if (this.activeEngine) {
      this.activeEngine.setVolume(this.masterVolume);
    }
  }

  getVolume(): number {
    return this.activeEngine ? this.activeEngine.getVolume() : this.masterVolume;
  }

  async resume(): Promise<void> {
    const engine = await this.ensureResolved();
    return engine.resume();
  }

  has(id: string): boolean {
    if (this.activeEngine) {
      return this.activeEngine.has(id);
    }
    return this.pendingBuffers.has(id);
  }

  clear(prefix?: string): void {
    if (prefix) {
      const matchPrefix = (k: string) => k === prefix || k.startsWith(`${prefix}/`) || k.startsWith(prefix);
      for (const k of Array.from(this.pendingBuffers.keys())) {
        if (matchPrefix(k)) this.pendingBuffers.delete(k);
      }
      for (const k of Array.from(this.cachedBuffers.keys())) {
        if (matchPrefix(k)) this.cachedBuffers.delete(k);
      }
      for (const k of Array.from(this.cachedUrls.keys())) {
        if (matchPrefix(k)) this.cachedUrls.delete(k);
      }
    } else {
      this.pendingBuffers.clear();
      this.cachedBuffers.clear();
      this.cachedUrls.clear();
    }
    if (this.activeEngine) {
      this.activeEngine.clear(prefix);
    }
  }

  dispose(): void {
    this.isDisposed = true;
    if (this.unlistenDeviceChange) {
      this.unlistenDeviceChange();
      this.unlistenDeviceChange = null;
    }
    this.pendingBuffers.clear();
    this.cachedBuffers.clear();
    this.cachedUrls.clear();
    if (this.nativeEngine) this.nativeEngine.dispose();
    if (this.hybridEngine) this.hybridEngine.dispose();
    this.activeEngine = null;
  }
}

