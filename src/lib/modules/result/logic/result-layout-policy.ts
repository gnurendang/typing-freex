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
 * Pure headless layout & geometry policy for the Classic Mode Result screen.
 * Single source of truth for spacing, grids, attribution wrapping, and chart
 * edge clearance. Zero Svelte, DOM, or reactive store dependencies.
 */

export const RESULT_PAGE_MAX_WIDTH = 'max-w-6xl';
export const RESULT_ATTRIBUTION_MAX_WIDTH = 'max-w-3xl';

export const RESULT_STAGE_BASE_CLASSES =
  'rounded-2xl bg-tt-surface border border-tt-separator/45 p-5 sm:p-6 grid gap-5 md:gap-6 items-center';
export const RESULT_STAGE_GRID_WITH_CHART =
  'grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[224px_minmax(0,1fr)]';
export const RESULT_STAGE_GRID_NO_CHART = 'grid-cols-1 justify-items-center';

export const RESULT_TELEMETRY_GRID =
  'grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.05fr_0.95fr_1.7fr_0.9fr_0.95fr]';

export const RESULT_CHART_DEFAULTS = {
  viewBoxWidth: 720,
  viewBoxHeight: 204,
  padding: {
    top: 24,
    right: 24,
    bottom: 32,
    left: 54,
  },
  plotInsetX: 12,
  tooltipOffsetPx: 12,
  tooltipEdgeStartRatio: 0.25,
  tooltipEdgeEndRatio: 0.75,
  tickFontSize: 13,
} as const;

export type ChartTooltipEdge = 'start' | 'center' | 'end';

export function resolveResultStageClasses(hasChart: boolean): string {
  return [
    RESULT_STAGE_BASE_CLASSES,
    hasChart ? RESULT_STAGE_GRID_WITH_CHART : RESULT_STAGE_GRID_NO_CHART,
  ].join(' ');
}

export function resolveTooltipEdgeMode(
  pointX: number,
  viewBoxWidth: number,
): ChartTooltipEdge {
  if (viewBoxWidth <= 0) return 'center';
  if (pointX > viewBoxWidth * RESULT_CHART_DEFAULTS.tooltipEdgeEndRatio) {
    return 'end';
  }
  if (pointX < viewBoxWidth * RESULT_CHART_DEFAULTS.tooltipEdgeStartRatio) {
    return 'start';
  }
  return 'center';
}
