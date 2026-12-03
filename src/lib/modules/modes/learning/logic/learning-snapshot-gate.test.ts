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
import {
  accuracyBandToRepresentativeValue,
  resolveAccuracyFeedbackBand,
  shouldApplyEngineSnapshot,
  shouldUpdateWordBuffer,
} from './learning-snapshot-gate.js';

describe('learning-snapshot-gate', () => {
  it('deduplicates unchanged snapshots while allowing revision or state transitions', () => {
    expect(shouldApplyEngineSnapshot(5, 'Running', { revision: 5, state: 'Running' })).toBe(false);
    expect(shouldApplyEngineSnapshot(5, 'Running', { revision: 6, state: 'Running' })).toBe(true);
    expect(shouldApplyEngineSnapshot(5, 'Running', { revision: 5, state: 'Finished' })).toBe(true);
  });

  it('blocks pure timer TICK snapshots from triggering word buffer reactive updates', () => {
    // Pure TICK increments `revision` (10 -> 11) while keeping `bufferRevision` unchanged (4 -> 4)
    expect(shouldUpdateWordBuffer(4, { revision: 11, bufferRevision: 4 })).toBe(false);

    // Real keystroke increments `bufferRevision` (4 -> 5)
    expect(shouldUpdateWordBuffer(4, { revision: 12, bufferRevision: 5 })).toBe(true);

    // Fallback when `bufferRevision` is omitted uses `revision`
    expect(shouldUpdateWordBuffer(10, { revision: 10 })).toBe(false);
    expect(shouldUpdateWordBuffer(10, { revision: 11 })).toBe(true);
  });

  it('quantizes floating-point accuracy into 3 stable feedback bands', () => {
    expect(resolveAccuracyFeedbackBand(91.4, 94)).toBe('recovery');
    expect(resolveAccuracyFeedbackBand(94.8, 94)).toBe('steady');
    expect(resolveAccuracyFeedbackBand(97.0, 94)).toBe('great');
    expect(resolveAccuracyFeedbackBand(99.9, 94)).toBe('great');

    expect(accuracyBandToRepresentativeValue('recovery', 94)).toBeLessThan(92);
    expect(accuracyBandToRepresentativeValue('steady', 94)).toBeGreaterThanOrEqual(94);
    expect(accuracyBandToRepresentativeValue('steady', 94)).toBeLessThan(97);
    expect(accuracyBandToRepresentativeValue('great', 94)).toBeGreaterThanOrEqual(97);
  });
});
