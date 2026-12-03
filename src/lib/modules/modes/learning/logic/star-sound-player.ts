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
 * Timed Policy Player for Learning Mode Sub-Level Star Reveal Audio (UNIX Stage 3).
 *
 * Schedules 1..3 star chimes synchronized with CSS pop-in animation delays
 * and guarantees deterministic timer cleanup when navigating away early.
 */

import { getSoundEngine, type SoundEngine } from '#lib/shared/audio/sound-engine.js';
import type { StarSoundCue } from './lesson-star-presenter.js';
import { ensureStarSoundsRegistered } from './star-sfx-synthesizer.js';

export interface ScheduleStarAudioOptions {
  readonly schedule: readonly StarSoundCue[];
  readonly enabled: boolean;
  readonly volume?: number;
  readonly engine?: SoundEngine;
}

/**
 * Schedules synchronized star chime playback for `schedule` (0..3 cues).
 * Returns a cleanup callback that cancels all pending timers immediately.
 */
export function scheduleStarShowcaseAudio(options: ScheduleStarAudioOptions): () => void {
  const { schedule, enabled, volume, engine = getSoundEngine() } = options;

  if (!enabled || schedule.length === 0) {
    return () => {};
  }

  ensureStarSoundsRegistered(engine);

  const ctx = engine.getContext();
  if (ctx && ctx.state === 'suspended') {
    void engine.resume();
  }

  const timers: Array<ReturnType<typeof setTimeout>> = [];
  let disposed = false;

  for (const cue of schedule) {
    const timer = setTimeout(() => {
      if (disposed) return;
      ensureStarSoundsRegistered(engine);
      engine.play(cue.sampleId, volume);
    }, cue.delayMs);
    timers.push(timer);
  }

  return () => {
    disposed = true;
    for (const timer of timers) {
      clearTimeout(timer);
    }
  };
}

