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
 * Reactive Typing Sound Policy Controller (Svelte 5 Runes).
 * Bridges TypingArena events, ModeBar quick toggle, Learning Arena, and Settings previews
 * to the AdaptiveSoundEngine (Native Rust CPAL + Web Audio Fallback).
 *
 * Isolation guarantee:
 * - Engine master gain stays at unity (1.0) so Classic Mode and Learning Mode pass their
 *   own isolated volume and pack selections via `SoundPlaybackScope` without cross-mode interference.
 */

import { getSoundEngine } from '#lib/shared/audio/sound-engine.js';
import { resolveKeyNoteVariant } from '#lib/shared/audio/sound-synthesizer.js';
import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
import {
  getClickPackById,
  getErrorPackById,
} from '../logic/sound-pack-registry.js';
import {
  ensureSynthesizedPackReady,
  preloadPack,
  preloadWarningSound,
} from '../logic/sound-preloader.js';
import { shouldWarmClassicAudioOnSync } from '../logic/sound-preload-policy.js';

const COLD_WARMUP_PLAY_WINDOW_MS = 90;

export interface SoundPlaybackScope {
  readonly forcePlay?: boolean;
  readonly clickPackId?: string;
  readonly errorPackId?: string;
  readonly volume?: number;
}

export interface TypingSoundController {
  /** Reactive state: whether typing sound is enabled on the Classic typing bar */
  readonly isEnabled: boolean;

  /** Ensure a click or error pack is preloaded into engine memory */
  ensurePackReady(packId: string, isError?: boolean): void;

  /** Fire click sound on valid keypress (synchronous, zero-latency) */
  playClick(keyCode?: string, scopeOrForce?: boolean | SoundPlaybackScope): void;

  /** Fire error sound on incorrect keypress (synchronous, zero-latency) */
  playError(scopeOrForce?: boolean | SoundPlaybackScope): void;

  /** Fire time warning sound when countdown reaches threshold */
  playWarning(): void;

  /** Preview a click pack immediately (used in Classic & Learning sound settings) */
  previewClickPack(packId: string, volumeOverride?: number): void;

  /** Preview an error pack immediately (used in Classic & Learning sound settings) */
  previewErrorPack(packId: string, volumeOverride?: number): void;

  /** Preview time warning sound immediately (used in Classic SoundSettingsSection) */
  previewWarning(): void;

  /** Toggle sound on/off from the typing page ModeBar Row 2 */
  toggleSound(): void;

  /** Dispose resources */
  dispose(): void;
}

let singletonController: TypingSoundController | null = null;

function resolvePlaybackScope(
  scopeOrForce?: boolean | SoundPlaybackScope
): SoundPlaybackScope {
  if (typeof scopeOrForce === 'boolean') {
    return { forcePlay: scopeOrForce };
  }
  return scopeOrForce ?? {};
}

export function useTypingSoundController(): TypingSoundController {
  if (singletonController) {
    return singletonController;
  }

  const settings = useSettingsStore();
  const engine = getSoundEngine();
  const pendingWarmupPacks: Record<string, boolean | undefined> = {};
  let stopReactiveSync: (() => void) | null = null;

  // Keep engine master gain at unity (1.0) so per-call volume overrides remain isolated across modes
  engine.setVolume(1.0);

  // Lazy-warm active sound packs only when audio is enabled (zero muted WAV/IPC startup churn)
  if (typeof window !== 'undefined') {
    stopReactiveSync = $effect.root(() => {
      $effect(() => {
        if (!shouldWarmClassicAudioOnSync(settings.soundEnabled)) return;
        void preloadWarningSound(engine);
      });

      $effect(() => {
        if (!shouldWarmClassicAudioOnSync(settings.soundEnabled)) return;
        const clickPack = getClickPackById(settings.soundClickPack);
        if (clickPack) {
          void preloadPack(clickPack, engine);
        }
      });

      $effect(() => {
        if (!shouldWarmClassicAudioOnSync(settings.soundEnabled)) return;
        const errorPack = getErrorPackById(settings.soundErrorPack);
        if (errorPack) {
          void preloadPack(errorPack, engine);
        }
      });
    });
  }

  function ensurePackReady(packId: string, isError = false): void {
    const pack = isError ? getErrorPackById(packId) : getClickPackById(packId);
    if (!pack) return;
    if (pack.sourceType === 'synthesized' || pack.sourceType === 'sequence') {
      ensureSynthesizedPackReady(pack, engine);
      return;
    }
    if (!engine.has(`${pack.id}/1`)) {
      void preloadPack(pack, engine);
    }
  }

  function triggerPackPlayback(
    packId: string,
    isError: boolean,
    forcePlay = false,
    keyCode?: string,
    volumeOverride?: number
  ): void {
    if (!forcePlay && !settings.soundEnabled) return;

    const ctx = engine.getContext();
    if (ctx && ctx.state === 'suspended') {
      void engine.resume();
    }

    const pack = isError ? getErrorPackById(packId) : getClickPackById(packId);
    if (!pack) return;

    const vol = volumeOverride !== undefined ? volumeOverride : settings.soundVolume;

    if (pack.sourceType === 'synthesized') {
      ensureSynthesizedPackReady(pack, engine);
      const variantIdx = resolveKeyNoteVariant(keyCode, pack.variants);
      engine.play(`${pack.id}/${variantIdx}`, vol);
      return;
    }

    if (pack.sourceType === 'sequence') {
      ensureSynthesizedPackReady(pack, engine);
      engine.playSequence(pack.id, pack.variants, vol);
      return;
    }

    // Authentic Monkeytype sample pack (click1..click26, error1..error4)
    if (engine.has(`${pack.id}/1`)) {
      engine.playRandom(pack.id, pack.variants, vol);
      return;
    }

    // Coalesce warmup so fast typing while a pack is still loading never stacks burst callbacks
    if (!pendingWarmupPacks[pack.id]) {
      pendingWarmupPacks[pack.id] = true;
      const triggeredAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      void preloadPack(pack, engine).finally(() => {
        pendingWarmupPacks[pack.id] = false;
        const elapsed =
          (typeof performance !== 'undefined' ? performance.now() : Date.now()) - triggeredAt;
        if (elapsed <= COLD_WARMUP_PLAY_WINDOW_MS && (forcePlay || settings.soundEnabled)) {
          engine.playRandom(pack.id, pack.variants, vol);
        }
      });
    }
  }

  singletonController = {
    get isEnabled(): boolean {
      return settings.soundEnabled;
    },

    ensurePackReady,

    playClick(keyCode?: string, scopeOrForce?: boolean | SoundPlaybackScope): void {
      const scope = resolvePlaybackScope(scopeOrForce);
      triggerPackPlayback(
        scope.clickPackId ?? settings.soundClickPack,
        false,
        Boolean(scope.forcePlay),
        keyCode,
        scope.volume
      );
    },

    playError(scopeOrForce?: boolean | SoundPlaybackScope): void {
      const scope = resolvePlaybackScope(scopeOrForce);
      triggerPackPlayback(
        scope.errorPackId ?? settings.soundErrorPack,
        true,
        Boolean(scope.forcePlay),
        undefined,
        scope.volume
      );
    },

    playWarning(): void {
      if (!settings.soundEnabled) return;
      const vol = settings.soundVolume;
      if (engine.has('time-warning')) {
        engine.play('time-warning', vol);
      } else if (!pendingWarmupPacks['time-warning']) {
        pendingWarmupPacks['time-warning'] = true;
        const triggeredAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
        void preloadWarningSound(engine).finally(() => {
          pendingWarmupPacks['time-warning'] = false;
          const elapsed =
            (typeof performance !== 'undefined' ? performance.now() : Date.now()) - triggeredAt;
          if (elapsed <= COLD_WARMUP_PLAY_WINDOW_MS && settings.soundEnabled) {
            engine.play('time-warning', settings.soundVolume);
          }
        });
      }
    },

    previewClickPack(packId: string, volumeOverride?: number): void {
      triggerPackPlayback(packId, false, true, 'KeyQ', volumeOverride);
    },

    previewErrorPack(packId: string, volumeOverride?: number): void {
      triggerPackPlayback(packId, true, true, undefined, volumeOverride);
    },

    previewWarning(): void {
      const vol = settings.soundVolume;
      if (engine.has('time-warning')) {
        engine.play('time-warning', vol);
      } else {
        void preloadWarningSound(engine).then(() => {
          engine.play('time-warning', vol);
        });
      }
    },

    toggleSound(): void {
      const next = !settings.soundEnabled;
      settings.soundEnabled = next;
      if (next) {
        triggerPackPlayback(settings.soundClickPack, false, true, 'KeyQ');
      }
    },

    dispose(): void {
      if (stopReactiveSync) {
        stopReactiveSync();
        stopReactiveSync = null;
      }
      engine.clear();
      singletonController = null;
    },
  };

  return singletonController;
}
