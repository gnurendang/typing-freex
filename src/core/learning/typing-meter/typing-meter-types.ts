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
 * Pure headless type contracts and canonical thresholds for the Learning Mode
 * TypingMeter Biomechanics & Multi-Lens Diagnostics UNIX pipeline.
 * Zero Svelte, DOM, or store dependencies.
 */

import type { KeyMasteryTier, LearningLevelDef } from '../curriculum-schema';

export type FingerGroupId =
  | 'l_pinky'
  | 'l_ring'
  | 'l_middle'
  | 'l_index'
  | 'thumbs'
  | 'r_index'
  | 'r_middle'
  | 'r_ring'
  | 'r_pinky';

export type HandSide = 'left' | 'right' | 'thumbs';

export type KeyboardRowZone = 'home' | 'top' | 'bottom' | 'number';

export type TypingMeterLens = 'mastery' | 'error_rate' | 'latency';

export type TypingMeterTone = 'idle' | 'good' | 'warn' | 'bad';

export type HandDominanceKind =
  | 'balanced'
  | 'left_faster'
  | 'right_faster'
  | 'insufficient_data';

export const FINGER_GROUP_ORDER: readonly FingerGroupId[] = Object.freeze([
  'l_pinky',
  'l_ring',
  'l_middle',
  'l_index',
  'thumbs',
  'r_index',
  'r_middle',
  'r_ring',
  'r_pinky',
]);

export const ROW_ZONE_ORDER: readonly KeyboardRowZone[] = Object.freeze([
  'home',
  'top',
  'bottom',
  'number',
]);

/** Minimum keystrokes per hand before computing Left vs Right balance index. */
export const MIN_HAND_BALANCE_ATTEMPTS = 5;

/** Upper clamp for single-key effective WPM derived from inter-key latency. */
export const MAX_EFFECTIVE_WPM = 300;

/** Latency thresholds (ms) aligned with Rust `compute_mastery_score` speed factor. */
export const LATENCY_FAST_MS = 180;
export const LATENCY_SLOW_MS = 320;

export interface KeyTelemetryRecord {
  readonly keyChar: string;
  readonly totalAttempts: number;
  readonly correctAttempts: number;
  readonly errors: number;
  readonly accuracyPct: number;
  readonly errorRatePct: number;
  readonly avgLatencyMs: number;
  /** Canonical WPM derived from `avgLatencyMs` (`12000 / ms`, clamped <= 300). */
  readonly effectiveWpm: number | null;
  readonly masteryScore: number;
  readonly tier: KeyMasteryTier;
  readonly fingerGroup: FingerGroupId;
  readonly hand: HandSide;
  readonly rowZone: KeyboardRowZone | 'space';
}

export interface FingerTelemetryMetric {
  readonly fingerGroup: FingerGroupId;
  readonly hand: HandSide;
  readonly assignedKeys: readonly string[];
  readonly totalKeyCount: number;
  readonly testedKeyCount: number;
  readonly masteredKeyCount: number;
  readonly totalAttempts: number;
  readonly accuracyPct: number | null;
  readonly errorRatePct: number | null;
  readonly avgLatencyMs: number | null;
  readonly effectiveWpm: number | null;
  readonly avgMasteryScore: number | null;
  readonly tier: KeyMasteryTier;
}

export interface RowZoneMetric {
  readonly zone: KeyboardRowZone;
  readonly assignedKeys: readonly string[];
  readonly totalKeyCount: number;
  readonly testedKeyCount: number;
  readonly masteredKeyCount: number;
  readonly coveragePct: number;
  readonly totalAttempts: number;
  readonly accuracyPct: number | null;
  readonly avgLatencyMs: number | null;
  readonly effectiveWpm: number | null;
  readonly avgMasteryScore: number | null;
  readonly tier: KeyMasteryTier;
}

export interface HandBalanceSummary {
  readonly leftAttempts: number;
  readonly rightAttempts: number;
  readonly leftAccuracyPct: number | null;
  readonly rightAccuracyPct: number | null;
  readonly leftAvgLatencyMs: number | null;
  readonly rightAvgLatencyMs: number | null;
  readonly leftMasteryAvg: number | null;
  readonly rightMasteryAvg: number | null;
  readonly balanceScorePct: number | null;
  readonly dominantSide: HandDominanceKind;
}

export interface TypingMeterOverview {
  readonly totalTrackedKeys: number;
  readonly testedCount: number;
  readonly masteredCount: number;
  readonly learningCount: number;
  readonly weakCount: number;
  readonly untestedCount: number;
  readonly masteryCoveragePct: number;
  readonly avgMasteryScore: number | null;
  readonly totalAttempts: number;
  readonly overallAccuracyPct: number | null;
  readonly avgLatencyMs: number | null;
  readonly effectiveWpm: number | null;
  readonly handBalance: HandBalanceSummary;
}

export interface CurriculumKeyBridge {
  readonly keyChar: string;
  readonly chapterId: string;
  readonly chapterOrder: number;
  readonly level: LearningLevelDef;
  readonly isUnlocked: boolean;
}

export interface TypingMeterSnapshot {
  readonly hasData: boolean;
  readonly overview: TypingMeterOverview;
  readonly recordsByChar: Readonly<Record<string, KeyTelemetryRecord>>;
  readonly fingers: readonly FingerTelemetryMetric[];
  readonly rowZones: readonly RowZoneMetric[];
}

export interface TypingMeterHeatStyle {
  readonly tone: TypingMeterTone;
  readonly bg: string;
  readonly text: string;
  readonly shadow: string;
}

export interface TypingMeterKeyCell {
  readonly id: string;
  readonly key: string;
  readonly activeChar: string;
  readonly displayLabel: string;
  readonly sub?: string;
  readonly span: number;
  readonly isModifier: boolean;
  readonly isDecorative: boolean;
  readonly isShift: boolean;
  readonly isSpace: boolean;
  readonly fingerGroup: FingerGroupId | null;
  readonly rowZone: KeyboardRowZone | 'space' | null;
  readonly style: TypingMeterHeatStyle;
  readonly badgeText: string;
  readonly hasData: boolean;
}
