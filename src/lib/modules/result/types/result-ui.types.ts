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
 * Pure headless UI contracts for the Classic Mode Result screen.
 * Zero Svelte, DOM, store, or IPC dependencies (UNIX Stage 2).
 */

import type { FinalResult, SpeedUnit } from '@/core/typing-engine';

export type ResultSaveOutcome =
  | 'pending'
  | 'saved'
  | 'filtered'
  | 'zen'
  | 'failed'
  | 'error'
  | 'history';

export interface ResultTimelinePoint {
  readonly second: number;
  readonly wpm: number;
  readonly rawWpm: number;
  readonly errors: number;
}

export interface ResultHeaderViewModel {
  readonly isFailed: boolean;
  readonly titleText: string;
  readonly difficultyAccent: string | null;
  readonly contextItems: readonly string[];
  readonly attributionText: string | null;
  readonly attributionKind: 'quote' | 'custom' | null;
}

export interface ResultHeroViewModel {
  readonly netSpeed: number;
  readonly rawSpeed: number;
  readonly speedUnitLabel: 'WPM' | 'CPM';
  readonly rawSpeedCaption: string;
  readonly accuracyText: string;
  readonly accuracyLabel: string;
  readonly isPersonalBest: boolean;
  readonly personalBestLabel: string;
}

export interface ResultCharBreakdownViewModel {
  readonly correct: number;
  readonly incorrect: number;
  readonly extra: number;
  readonly missed: number;
  readonly keystrokeCorrect: number;
  readonly keystrokeTotal: number;
  readonly keystrokeMistakes: number;
}

export interface ResultTelemetryViewModel {
  readonly testTypePrimary: string;
  readonly testTypeSecondary: string | null;
  readonly rawSpeedValue: number;
  readonly rawSpeedUnitLabel: 'WPM' | 'CPM';
  readonly rawKeystrokeRatioText: string;
  readonly chars: ResultCharBreakdownViewModel;
  readonly charLegendText: string;
  readonly consistencyText: string;
  readonly consistencySubtext: string;
  readonly timeLabel: string;
  readonly durationText: string;
  readonly latencySubtext: string;
}

export interface ResultSaveNoticeViewModel {
  readonly tone: 'info' | 'warning';
  readonly text: string;
}

export interface ResultActionViewModel {
  readonly repeatLabel: string;
  readonly shortcutVerb: string;
}

export interface ClassicResultViewModel {
  readonly announcementText: string;
  readonly header: ResultHeaderViewModel;
  readonly hero: ResultHeroViewModel;
  readonly telemetry: ResultTelemetryViewModel;
  readonly timelineChartData: readonly ResultTimelinePoint[];
  readonly saveNotice: ResultSaveNoticeViewModel | null;
  readonly actions: ResultActionViewModel;
}

export interface ResultPresenterInput {
  readonly result: FinalResult;
  readonly speedUnit: SpeedUnit;
  readonly quoteSource: string | null;
  readonly customTextTitle: string;
  readonly saveStatus: ResultSaveOutcome;
  readonly isPersonalBest: boolean;
  readonly fallbackLanguage: string;
}

export type ResultTranslator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export interface ChartCoordinatePoint {
  readonly index: number;
  readonly second: number;
  readonly secondLabel: string;
  readonly wpm: number;
  readonly rawWpm: number;
  readonly errors: number;
  readonly x: number;
  readonly yWpm: number;
  readonly yRaw: number;
}

export interface ChartYAxisTick {
  readonly val: number;
  readonly y: number;
}

export interface ChartXAxisTick {
  readonly second: number;
  readonly label: string;
  readonly x: number;
}

export interface ChartTooltipPlacement {
  readonly leftPercent: number;
  readonly transform: string;
  readonly edge: 'start' | 'center' | 'end';
}

export interface ResultChartModel {
  readonly viewBoxWidth: number;
  readonly viewBoxHeight: number;
  readonly padding: {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
  };
  readonly plotWidth: number;
  readonly plotHeight: number;
  readonly maxSpeed: number;
  readonly totalErrors: number;
  readonly points: readonly ChartCoordinatePoint[];
  readonly errorPoints: readonly ChartCoordinatePoint[];
  readonly yTicks: readonly ChartYAxisTick[];
  readonly xTicks: readonly ChartXAxisTick[];
  readonly wpmPath: string;
  readonly rawPath: string;
  readonly wpmAreaPath: string;
}
