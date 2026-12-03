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
 * Pure headless biomechanics & telemetry aggregation engine for TypingMeter.
 * Computes single-pass O(K) per-key metrics, 9-slot finger profiles,
 * 4 keyboard row zones, and Left/Right hand symmetry.
 * Zero Svelte, DOM, or store dependencies.
 */

import type { LearningKeyMasteryDto } from '../../ipc/contracts';
import { hintForChar, type FingerId, type KeyboardLayoutDef } from '../../hand-guide/finger-map';
import { DEFAULT_KEYBOARD_LAYOUT } from '../../keymap/keymap-geometry';
import type { KeyMasteryTier } from '../curriculum-schema';
import { classifyKeyMasteryTier } from '../learning-evaluator';
import {
  FINGER_GROUP_ORDER,
  MAX_EFFECTIVE_WPM,
  MIN_HAND_BALANCE_ATTEMPTS,
  ROW_ZONE_ORDER,
  type FingerGroupId,
  type FingerTelemetryMetric,
  type HandBalanceSummary,
  type HandDominanceKind,
  type HandSide,
  type KeyboardRowZone,
  type KeyTelemetryRecord,
  type RowZoneMetric,
  type TypingMeterSnapshot,
} from './typing-meter-types';

const NUMBER_ROW_CHARS = new Set(
  '`~1!2@3#4$5%6^7&8*9(0)-_=+'.split(''),
);
const TOP_ROW_CHARS = new Set(
  'qwertyuiop[]\\QWERTYUIOP{}|'.split(''),
);
const HOME_ROW_CHARS = new Set(
  "asdfghjkl;'ASDFGHJKL:\"".split(''),
);
const BOTTOM_ROW_CHARS = new Set(
  'zxcvbnm,./ZXCVBNM<>?'.split(''),
);

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function fingerIdToGroup(fingerId: FingerId): FingerGroupId {
  if (fingerId === 'l_thumb' || fingerId === 'r_thumb') {
    return 'thumbs';
  }
  return fingerId;
}

/**
 * Converts per-key average inter-key latency (ms) to canonical WPM
 * using standard 5-character words (`60_000 / (5 * ms) = 12_000 / ms`).
 */
export function computeKeyEffectiveWpm(avgLatencyMs: number): number | null {
  if (!Number.isFinite(avgLatencyMs) || avgLatencyMs <= 0) {
    return null;
  }
  return round1(Math.min(MAX_EFFECTIVE_WPM, 12000 / avgLatencyMs));
}

/**
 * Resolves the 9-slot anatomical finger group responsible for typing `char`.
 */
export function resolveFingerGroupForChar(
  char: string,
  layout: KeyboardLayoutDef = DEFAULT_KEYBOARD_LAYOUT,
): FingerGroupId {
  if (char === ' ') return 'thumbs';
  const hint = hintForChar(layout, char);
  if (!hint) return 'r_pinky';
  return fingerIdToGroup(hint.finger);
}

/**
 * Maps a finger group to its physical hand ('left' | 'right' | 'thumbs').
 */
export function resolveHandForFingerGroup(fingerGroup: FingerGroupId): HandSide {
  if (fingerGroup === 'thumbs') return 'thumbs';
  return fingerGroup.startsWith('l_') ? 'left' : 'right';
}

/**
 * Classifies a character (base or shifted) into its physical keyboard row zone.
 */
export function resolveKeyRowZone(char: string): KeyboardRowZone | 'space' {
  if (char === ' ') return 'space';
  if (HOME_ROW_CHARS.has(char)) return 'home';
  if (TOP_ROW_CHARS.has(char)) return 'top';
  if (BOTTOM_ROW_CHARS.has(char)) return 'bottom';
  if (NUMBER_ROW_CHARS.has(char)) return 'number';
  return 'home';
}

function classifyScoreTier(score: number | null, totalAttempts: number): KeyMasteryTier {
  if (score === null || totalAttempts <= 0) return 'untested';
  if (score >= 82) return 'mastered';
  if (score >= 58) return 'learning';
  return 'weak';
}

function buildKeyRecord(
  dto: LearningKeyMasteryDto,
  layout: KeyboardLayoutDef,
): KeyTelemetryRecord | null {
  if (!dto.key_char || dto.total_attempts <= 0) return null;
  const totalAttempts = Math.max(0, Math.round(dto.total_attempts));
  if (totalAttempts <= 0) return null;

  const correctAttempts = clamp(Math.round(dto.correct_attempts), 0, totalAttempts);
  const errors = totalAttempts - correctAttempts;
  const accuracyPct = round1((correctAttempts / totalAttempts) * 100);
  const errorRatePct = round1((errors / totalAttempts) * 100);
  const totalLatency = Math.max(0, dto.total_latency_ms);
  const avgLatencyMs = Math.round(totalLatency / totalAttempts);
  const effectiveWpm = computeKeyEffectiveWpm(avgLatencyMs);
  const masteryScore = round1(clamp(dto.mastery_score, 0, 100));
  const fingerGroup = resolveFingerGroupForChar(dto.key_char, layout);

  return {
    keyChar: dto.key_char,
    totalAttempts,
    correctAttempts,
    errors,
    accuracyPct,
    errorRatePct,
    avgLatencyMs,
    effectiveWpm,
    masteryScore,
    tier: classifyKeyMasteryTier(dto),
    fingerGroup,
    hand: resolveHandForFingerGroup(fingerGroup),
    rowZone: resolveKeyRowZone(dto.key_char),
  };
}

interface MutableBucket {
  attempts: number;
  correct: number;
  latencyTotalMs: number;
  masteryWeightedSum: number;
}

function createEmptyBucket(): MutableBucket {
  return { attempts: 0, correct: 0, latencyTotalMs: 0, masteryWeightedSum: 0 };
}

function addRecordToBucket(
  bucket: MutableBucket,
  rec: KeyTelemetryRecord,
  rawLatencyTotalMs: number,
): void {
  bucket.attempts += rec.totalAttempts;
  bucket.correct += rec.correctAttempts;
  bucket.latencyTotalMs += Math.max(0, rawLatencyTotalMs);
  bucket.masteryWeightedSum += rec.masteryScore * rec.totalAttempts;
}

function computeHandBalance(
  left: MutableBucket,
  right: MutableBucket,
): HandBalanceSummary {
  const leftAccuracyPct =
    left.attempts > 0 ? round1((left.correct / left.attempts) * 100) : null;
  const rightAccuracyPct =
    right.attempts > 0 ? round1((right.correct / right.attempts) * 100) : null;
  const leftAvgLatencyMs =
    left.attempts > 0 ? Math.round(left.latencyTotalMs / left.attempts) : null;
  const rightAvgLatencyMs =
    right.attempts > 0 ? Math.round(right.latencyTotalMs / right.attempts) : null;
  const leftMasteryAvg =
    left.attempts > 0 ? round1(left.masteryWeightedSum / left.attempts) : null;
  const rightMasteryAvg =
    right.attempts > 0 ? round1(right.masteryWeightedSum / right.attempts) : null;

  if (
    left.attempts < MIN_HAND_BALANCE_ATTEMPTS ||
    right.attempts < MIN_HAND_BALANCE_ATTEMPTS ||
    leftAvgLatencyMs === null ||
    rightAvgLatencyMs === null ||
    leftAccuracyPct === null ||
    rightAccuracyPct === null
  ) {
    return {
      leftAttempts: left.attempts,
      rightAttempts: right.attempts,
      leftAccuracyPct,
      rightAccuracyPct,
      leftAvgLatencyMs,
      rightAvgLatencyMs,
      leftMasteryAvg,
      rightMasteryAvg,
      balanceScorePct: null,
      dominantSide: 'insufficient_data',
    };
  }

  const maxLat = Math.max(1, leftAvgLatencyMs, rightAvgLatencyMs);
  const minLat = Math.min(leftAvgLatencyMs, rightAvgLatencyMs);
  const latencySymmetry = minLat / maxLat;
  const accDelta = Math.abs(leftAccuracyPct - rightAccuracyPct) / 100;
  const accuracySymmetry = clamp(1 - accDelta * 2.5, 0, 1);
  const balanceScorePct = Math.round(
    clamp(0.6 * latencySymmetry + 0.4 * accuracySymmetry, 0, 1) * 100,
  );

  const latencyDiff = rightAvgLatencyMs - leftAvgLatencyMs;
  let dominantSide: HandDominanceKind = 'balanced';
  if (Math.abs(latencyDiff) >= 12) {
    dominantSide = latencyDiff > 0 ? 'left_faster' : 'right_faster';
  }

  return {
    leftAttempts: left.attempts,
    rightAttempts: right.attempts,
    leftAccuracyPct,
    rightAccuracyPct,
    leftAvgLatencyMs,
    rightAvgLatencyMs,
    leftMasteryAvg,
    rightMasteryAvg,
    balanceScorePct,
    dominantSide,
  };
}

/**
 * Pure single-pass O(K) builder computing the complete TypingMeter Biomechanics
 * & Diagnostics snapshot from persisted SQLite `learning_key_mastery` records.
 */
export function buildTypingMeterSnapshot(
  keyMasteryByChar: Readonly<Record<string, LearningKeyMasteryDto>>,
  layout: KeyboardLayoutDef = DEFAULT_KEYBOARD_LAYOUT,
): TypingMeterSnapshot {
  const recordsByChar: Record<string, KeyTelemetryRecord> = {};
  const globalBucket = createEmptyBucket();
  const leftBucket = createEmptyBucket();
  const rightBucket = createEmptyBucket();

  const fingerBuckets = new Map<FingerGroupId, MutableBucket>();
  for (const fg of FINGER_GROUP_ORDER) {
    fingerBuckets.set(fg, createEmptyBucket());
  }

  const rowBuckets = new Map<KeyboardRowZone, MutableBucket>();
  for (const zone of ROW_ZONE_ORDER) {
    rowBuckets.set(zone, createEmptyBucket());
  }

  for (const dto of Object.values(keyMasteryByChar)) {
    const rec = buildKeyRecord(dto, layout);
    if (!rec) continue;
    recordsByChar[rec.keyChar] = rec;

    const rawLatency = Math.max(0, dto.total_latency_ms);
    addRecordToBucket(globalBucket, rec, rawLatency);

    if (rec.hand === 'left') {
      addRecordToBucket(leftBucket, rec, rawLatency);
    } else if (rec.hand === 'right') {
      addRecordToBucket(rightBucket, rec, rawLatency);
    }

    const fBucket = fingerBuckets.get(rec.fingerGroup);
    if (fBucket) {
      addRecordToBucket(fBucket, rec, rawLatency);
    }

    if (rec.rowZone !== 'space') {
      const rBucket = rowBuckets.get(rec.rowZone);
      if (rBucket) {
        addRecordToBucket(rBucket, rec, rawLatency);
      }
    }
  }

  // Canonical 48 physical printable keys + Space
  const assignedByFinger = new Map<FingerGroupId, string[]>();
  for (const fg of FINGER_GROUP_ORDER) {
    assignedByFinger.set(fg, []);
  }
  const assignedByRow = new Map<KeyboardRowZone, string[]>();
  for (const zone of ROW_ZONE_ORDER) {
    assignedByRow.set(zone, []);
  }

  const fingerTestedCount = new Map<FingerGroupId, number>();
  const fingerMasteredCount = new Map<FingerGroupId, number>();
  const rowTestedCount = new Map<KeyboardRowZone, number>();
  const rowMasteredCount = new Map<KeyboardRowZone, number>();

  let testedCount = 0;
  let masteredCount = 0;
  let learningCount = 0;
  let weakCount = 0;
  let untestedCount = 0;

  for (const keyDef of layout.keys) {
    const fg = keyDef.base === ' ' ? 'thumbs' : fingerIdToGroup(keyDef.finger);
    assignedByFinger.get(fg)?.push(keyDef.base);

    const rowZone = resolveKeyRowZone(keyDef.base);
    if (rowZone !== 'space') {
      assignedByRow.get(rowZone)?.push(keyDef.base);
    }

    const baseRec =
      recordsByChar[keyDef.base] ??
      (keyDef.shift ? recordsByChar[keyDef.shift] : undefined);

    if (!baseRec) {
      untestedCount++;
      continue;
    }

    testedCount++;
    fingerTestedCount.set(fg, (fingerTestedCount.get(fg) ?? 0) + 1);
    if (rowZone !== 'space') {
      rowTestedCount.set(rowZone, (rowTestedCount.get(rowZone) ?? 0) + 1);
    }

    if (baseRec.tier === 'mastered') {
      masteredCount++;
      fingerMasteredCount.set(fg, (fingerMasteredCount.get(fg) ?? 0) + 1);
      if (rowZone !== 'space') {
        rowMasteredCount.set(rowZone, (rowMasteredCount.get(rowZone) ?? 0) + 1);
      }
    } else if (baseRec.tier === 'learning') {
      learningCount++;
    } else if (baseRec.tier === 'weak') {
      weakCount++;
    } else {
      untestedCount++;
    }
  }

  const totalTrackedKeys = layout.keys.length;
  const masteryCoveragePct =
    totalTrackedKeys > 0 ? Math.round((masteredCount / totalTrackedKeys) * 100) : 0;

  const hasData = globalBucket.attempts > 0;
  const overallAccuracyPct = hasData
    ? round1((globalBucket.correct / globalBucket.attempts) * 100)
    : null;
  const avgLatencyMs = hasData
    ? Math.round(globalBucket.latencyTotalMs / globalBucket.attempts)
    : null;
  const avgMasteryScore = hasData
    ? round1(globalBucket.masteryWeightedSum / globalBucket.attempts)
    : null;
  const effectiveWpm = avgLatencyMs !== null ? computeKeyEffectiveWpm(avgLatencyMs) : null;

  const fingers: FingerTelemetryMetric[] = FINGER_GROUP_ORDER.map((fg) => {
    const bucket = fingerBuckets.get(fg)!;
    const assignedKeys = assignedByFinger.get(fg) ?? [];
    const fgAvgLatency =
      bucket.attempts > 0 ? Math.round(bucket.latencyTotalMs / bucket.attempts) : null;
    const fgAcc =
      bucket.attempts > 0 ? round1((bucket.correct / bucket.attempts) * 100) : null;
    const fgErr =
      bucket.attempts > 0
        ? round1(((bucket.attempts - bucket.correct) / bucket.attempts) * 100)
        : null;
    const fgMastery =
      bucket.attempts > 0 ? round1(bucket.masteryWeightedSum / bucket.attempts) : null;

    return {
      fingerGroup: fg,
      hand: resolveHandForFingerGroup(fg),
      assignedKeys,
      totalKeyCount: assignedKeys.length,
      testedKeyCount: fingerTestedCount.get(fg) ?? 0,
      masteredKeyCount: fingerMasteredCount.get(fg) ?? 0,
      totalAttempts: bucket.attempts,
      accuracyPct: fgAcc,
      errorRatePct: fgErr,
      avgLatencyMs: fgAvgLatency,
      effectiveWpm: fgAvgLatency !== null ? computeKeyEffectiveWpm(fgAvgLatency) : null,
      avgMasteryScore: fgMastery,
      tier: classifyScoreTier(fgMastery, bucket.attempts),
    };
  });

  const rowZones: RowZoneMetric[] = ROW_ZONE_ORDER.map((zone) => {
    const bucket = rowBuckets.get(zone)!;
    const assignedKeys = assignedByRow.get(zone) ?? [];
    const totalKeyCount = assignedKeys.length;
    const testedKeyCount = rowTestedCount.get(zone) ?? 0;
    const masteredKeyCount = rowMasteredCount.get(zone) ?? 0;
    const rowAvgLatency =
      bucket.attempts > 0 ? Math.round(bucket.latencyTotalMs / bucket.attempts) : null;
    const rowAcc =
      bucket.attempts > 0 ? round1((bucket.correct / bucket.attempts) * 100) : null;
    const rowMastery =
      bucket.attempts > 0 ? round1(bucket.masteryWeightedSum / bucket.attempts) : null;

    return {
      zone,
      assignedKeys,
      totalKeyCount,
      testedKeyCount,
      masteredKeyCount,
      coveragePct: totalKeyCount > 0 ? Math.round((testedKeyCount / totalKeyCount) * 100) : 0,
      totalAttempts: bucket.attempts,
      accuracyPct: rowAcc,
      avgLatencyMs: rowAvgLatency,
      effectiveWpm: rowAvgLatency !== null ? computeKeyEffectiveWpm(rowAvgLatency) : null,
      avgMasteryScore: rowMastery,
      tier: classifyScoreTier(rowMastery, bucket.attempts),
    };
  });

  return {
    hasData,
    overview: {
      totalTrackedKeys,
      testedCount,
      masteredCount,
      learningCount,
      weakCount,
      untestedCount,
      masteryCoveragePct,
      avgMasteryScore,
      totalAttempts: globalBucket.attempts,
      overallAccuracyPct,
      avgLatencyMs,
      effectiveWpm,
      handBalance: computeHandBalance(leftBucket, rightBucket),
    },
    recordsByChar,
    fingers,
    rowZones,
  };
}
