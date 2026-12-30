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

import { describe, it, expect } from 'vitest';
import { KeystrokeRecorder } from './recorder';

describe('KeystrokeRecorder', () => {
  it('excludes first keystroke and pause deltas (> 2000ms) from per-key latency averages', () => {
    const recorder = new KeystrokeRecorder();

    // First keystroke: lastTimestamp is null -> deltaMs 0, must NOT count as latency sample
    recorder.recordKeystroke('a', 'KeyA', true, 1000, 'a');
    // Normal interval: 120ms
    recorder.recordKeystroke('a', 'KeyA', true, 1120, 'a');
    // Pause interval: 3500ms (> 2000ms) -> must NOT pollute totalLatencyMs or latencySamples
    recorder.recordKeystroke('a', 'KeyA', false, 4620, 'a');
    // Normal interval: 180ms
    recorder.recordKeystroke('a', 'KeyA', true, 4800, 'a');

    const stats = recorder.getKeyStats();
    const statA = stats['a'];
    expect(statA).toBeDefined();
    expect(statA?.total).toBe(4);
    expect(statA?.correct).toBe(3);
    expect(statA?.errors).toBe(1);
    expect(statA?.totalLatencyMs).toBe(300); // 120 + 180 only
    expect(statA?.latencySamples).toBe(2);
  });

  it('caps raw event and timestamp accumulation for unbounded sessions while keeping keyStats', () => {
    const recorder = new KeystrokeRecorder();
    const totalPresses = 10_250;

    for (let i = 0; i < totalPresses; i++) {
      recorder.recordKeystroke('e', 'KeyE', true, 1000 + i * 50, 'e');
    }

    expect(recorder.getRawEvents().length).toBeLessThanOrEqual(10_000);
    expect(recorder.getTimestamps().length).toBeLessThanOrEqual(10_000);
    expect(recorder.getKeyStats()['e']?.total).toBe(totalPresses);
  });

  it('appends errors to the last timeline point and resets cleanly on clear()', () => {
    const recorder = new KeystrokeRecorder();
    expect(recorder.appendErrorsToLastPoint(2)).toBe(false);

    recorder.recordTimelinePoint(1, 60, 65, 1);
    expect(recorder.appendErrorsToLastPoint(2, 58, 66)).toBe(true);
    expect(recorder.getTimeline()).toEqual([{ second: 1, wpm: 58, rawWpm: 66, errors: 3 }]);

    recorder.recordKeystroke('x', 'KeyX', true, 500, 'x');
    recorder.clear();
    expect(recorder.getRawEvents()).toEqual([]);
    expect(recorder.getTimestamps()).toEqual([]);
    expect(recorder.getTimeline()).toEqual([]);
    expect(recorder.getKeyStats()).toEqual({});
  });
});
