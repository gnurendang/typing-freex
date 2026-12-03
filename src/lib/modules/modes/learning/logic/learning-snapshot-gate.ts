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
 * Pure headless Snapshot & Telemetry Gate for Learning Mode Session Controller
 * (UNIX Rule of Separation — zero Svelte, DOM, or store dependencies).
 *
 * Prevents pure timer TICK snapshots from reassigning the reactive `words` array
 * reference and isolates UI stage instruction from floating-point telemetry churn.
 */

import type { EngineSnapshot, EngineState } from '@/core/typing-engine';

export type AccuracyFeedbackBand = 'recovery' | 'steady' | 'great';

/**
 * Returns true when an incoming EngineSnapshot contains a new revision or state change.
 */
export function shouldApplyEngineSnapshot(
  prevRevision: number,
  prevState: EngineState,
  snapshot: Pick<EngineSnapshot, 'revision' | 'state'>,
): boolean {
  return snapshot.revision !== prevRevision || snapshot.state !== prevState;
}

/**
 * Returns true ONLY when the underlying word/character buffer mutated (`bufferRevision`
 * advanced), preventing pure timer TICK snapshots from triggering `words` reactive flushes.
 */
export function shouldUpdateWordBuffer(
  prevBufferRevision: number,
  snapshot: Pick<EngineSnapshot, 'revision' | 'bufferRevision'>,
): boolean {
  const nextBufRev = snapshot.bufferRevision ?? snapshot.revision;
  return nextBufRev !== prevBufferRevision;
}

/**
 * Quantizes raw floating-point accuracy into 3 coarse feedback tiers so `stageInstruction`
 * never recalculates on sub-decimal accuracy jitter during fast typing.
 */
export function resolveAccuracyFeedbackBand(
  accuracy: number,
  targetAccuracy: number,
): AccuracyFeedbackBand {
  if (accuracy < targetAccuracy - 2) return 'recovery';
  if (accuracy >= 97) return 'great';
  return 'steady';
}

/**
 * Maps a coarse `AccuracyFeedbackBand` back to a representative numeric value for
 * `resolveStageInstruction()` without coupling `$derived` to raw float metrics.
 */
export function accuracyBandToRepresentativeValue(
  band: AccuracyFeedbackBand,
  targetAccuracy: number,
): number {
  if (band === 'recovery') return Math.max(0, targetAccuracy - 5);
  if (band === 'great') return 99;
  return Math.min(96, Math.max(targetAccuracy, 94));
}
