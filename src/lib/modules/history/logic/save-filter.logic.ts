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
 * Pure History Save Filter logic & view-model builder (Stage 1 of History Save Filter UNIX Pipeline).
 * Zero Svelte, DOM, store, or IPC dependencies.
 */

import type { SpeedUnit } from '$core/typing-engine';

export type SaveFilterTranslator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export interface SaveFilterPreset {
  readonly value: number;
  readonly label: string;
}

export interface SaveFilterConfigSnapshot {
  readonly enabled: boolean;
  readonly minSpeedWpm: number;
  readonly minAccuracy: number;
  readonly speedUnit: SpeedUnit;
}

export interface SaveFilterViewModel {
  readonly speedUnitLabel: 'WPM' | 'CPM';
  readonly maxSpeedSlider: 300 | 1500;
  readonly speedStep: 1 | 5;
  readonly displaySpeed: number;
  readonly roundedAccuracy: number;
  readonly speedPresets: readonly SaveFilterPreset[];
  readonly accuracyPresets: readonly SaveFilterPreset[];
  readonly triggerLabel: string;
  readonly activeSummaryText: string;
}

const SPEED_PRESET_WPM_VALUES = [30, 50, 70, 100] as const;
const ACCURACY_PRESET_VALUES = [75, 85, 90, 95] as const;

/**
 * Converts a stored WPM threshold to the active display speed unit.
 */
export function wpmToDisplaySpeed(wpm: number, unit: SpeedUnit): number {
  return unit === 'cpm' ? Math.round(wpm * 5) : Math.round(wpm);
}

/**
 * Converts a display speed threshold back into canonical stored WPM.
 */
export function displaySpeedToWpm(displaySpeed: number, unit: SpeedUnit): number {
  return unit === 'cpm' ? Math.round(displaySpeed / 5) : Math.round(displaySpeed);
}

/**
 * Builds deterministic speed presets in the active speed unit while keeping stored WPM values.
 */
export function buildSaveFilterSpeedPresets(
  unit: SpeedUnit,
  offLabel: string,
): readonly SaveFilterPreset[] {
  const unitSuffix = unit === 'cpm' ? 'CPM' : 'WPM';
  return [
    { label: offLabel, value: 0 },
    ...SPEED_PRESET_WPM_VALUES.map((wpm) => ({
      label: `${wpmToDisplaySpeed(wpm, unit)} ${unitSuffix}`,
      value: wpm,
    })),
  ];
}

/**
 * Builds deterministic accuracy threshold presets.
 */
export function buildSaveFilterAccuracyPresets(
  offLabel: string,
): readonly SaveFilterPreset[] {
  return [
    { label: offLabel, value: 0 },
    ...ACCURACY_PRESET_VALUES.map((acc) => ({
      label: `${acc}%`,
      value: acc,
    })),
  ];
}

/**
 * Projects current save-filter store state into a presentation-ready view model.
 */
export function buildSaveFilterViewModel(
  snapshot: SaveFilterConfigSnapshot,
  t: SaveFilterTranslator,
): SaveFilterViewModel {
  const speedUnitLabel = snapshot.speedUnit === 'cpm' ? 'CPM' : 'WPM';
  const displaySpeed = wpmToDisplaySpeed(snapshot.minSpeedWpm, snapshot.speedUnit);
  const roundedAccuracy = Math.round(snapshot.minAccuracy);
  const offLabel = t('history.presetOff');

  return {
    speedUnitLabel,
    maxSpeedSlider: snapshot.speedUnit === 'cpm' ? 1500 : 300,
    speedStep: snapshot.speedUnit === 'cpm' ? 5 : 1,
    displaySpeed,
    roundedAccuracy,
    speedPresets: buildSaveFilterSpeedPresets(snapshot.speedUnit, offLabel),
    accuracyPresets: buildSaveFilterAccuracyPresets(offLabel),
    triggerLabel: snapshot.enabled
      ? t('history.filterButtonActive')
      : t('history.filterButton'),
    activeSummaryText: t('history.activeFilterNotice', {
      speed: `${displaySpeed} ${speedUnitLabel}`,
      acc: `${roundedAccuracy}%`,
    }),
  };
}
