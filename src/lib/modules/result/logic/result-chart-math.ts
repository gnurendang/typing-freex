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
 * Pure headless SVG geometry & interpolation math for ResultChart.
 * Zero Svelte, DOM, or reactive store dependencies (UNIX Stage 3).
 */

import type {
  ChartCoordinatePoint,
  ChartTooltipPlacement,
  ChartXAxisTick,
  ChartYAxisTick,
  ResultChartModel,
  ResultTimelinePoint,
} from '../types/result-ui.types.js';
import {
  RESULT_CHART_DEFAULTS,
  resolveTooltipEdgeMode,
} from './result-layout-policy.js';

export interface ChartGeometryOptions {
  readonly viewBoxWidth?: number;
  readonly viewBoxHeight?: number;
  readonly padding?: {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
  };
  readonly showWpm?: boolean;
  readonly showRaw?: boolean;
  readonly showErrors?: boolean;
}

const DEFAULT_PADDING = RESULT_CHART_DEFAULTS.padding;
const PLOT_INSET_X = RESULT_CHART_DEFAULTS.plotInsetX;

export function formatSecondTick(second: number): string {
  return Number.isInteger(second) ? `${second}s` : `${second.toFixed(1)}s`;
}

export function buildSmoothPath(pts: readonly { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0]!.x.toFixed(1)},${pts[0]!.y.toFixed(1)}`;

  let path = `M ${pts[0]!.x.toFixed(1)},${pts[0]!.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? 0 : i - 1]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return path;
}

export function computeResultChartModel(
  data: readonly ResultTimelinePoint[],
  options: ChartGeometryOptions = {},
): ResultChartModel {
  const viewBoxWidth = options.viewBoxWidth ?? RESULT_CHART_DEFAULTS.viewBoxWidth;
  const viewBoxHeight = options.viewBoxHeight ?? RESULT_CHART_DEFAULTS.viewBoxHeight;
  const padding = options.padding ?? DEFAULT_PADDING;
  const showWpm = options.showWpm ?? true;
  const showRaw = options.showRaw ?? true;
  const showErrors = options.showErrors ?? true;

  const plotWidth = Math.max(1, viewBoxWidth - padding.left - padding.right);
  const plotHeight = Math.max(1, viewBoxHeight - padding.top - padding.bottom);
  const innerInsetX = Math.min(PLOT_INSET_X, Math.max(0, plotWidth / 8));
  const innerPlotWidth = Math.max(1, plotWidth - innerInsetX * 2);
  const plotStartX = padding.left + innerInsetX;

  const totalErrors = data.reduce((sum, d) => sum + (d.errors || 0), 0);

  let maxSpeed = 60;
  if (data.length > 0) {
    const maxVal = Math.max(...data.map((d) => Math.max(d.wpm, d.rawWpm)));
    maxSpeed = Math.max(40, Math.ceil((maxVal + 10) / 20) * 20);
  }

  const minSecond = data.length === 0 ? 0 : (data[0]?.second ?? 0);
  const maxSecond = data.length === 0 ? 30 : (data[data.length - 1]?.second ?? 30);
  const spanSec = Math.max(0.1, maxSecond - minSecond);

  const points: ChartCoordinatePoint[] = data.map((d, index) => {
    const xRatio = data.length === 1 ? 0.5 : (d.second - minSecond) / spanSec;
    const x = plotStartX + xRatio * innerPlotWidth;
    const wpmRatio = Math.max(0, Math.min(1, d.wpm / maxSpeed));
    const yWpm = padding.top + plotHeight - wpmRatio * plotHeight;
    const rawRatio = Math.max(0, Math.min(1, d.rawWpm / maxSpeed));
    const yRaw = padding.top + plotHeight - rawRatio * plotHeight;

    return {
      index,
      second: d.second,
      secondLabel: formatSecondTick(d.second),
      wpm: d.wpm,
      rawWpm: d.rawWpm,
      errors: d.errors,
      x,
      yWpm,
      yRaw,
    };
  });

  const yTicks: ChartYAxisTick[] = Array.from({ length: 5 }, (_, i) => {
    const val = Math.round((maxSpeed / 4) * i);
    const y = padding.top + plotHeight - (val / maxSpeed) * plotHeight;
    return { val, y };
  });

  const xTicks: ChartXAxisTick[] = [];
  if (points.length === 1) {
    const pt = points[0]!;
    xTicks.push({ second: pt.second, label: pt.secondLabel, x: pt.x });
  } else if (points.length > 1) {
    let step = 5;
    if (maxSecond <= 5) step = 1;
    else if (maxSecond <= 15) step = 2;
    else if (maxSecond <= 30) step = 5;
    else if (maxSecond <= 60) step = 10;
    else step = 15;

    const startTick = Math.ceil(minSecond);
    for (let s = startTick; s < maxSecond; s += step) {
      const x = plotStartX + ((s - minSecond) / spanSec) * innerPlotWidth;
      xTicks.push({ second: s, label: formatSecondTick(s), x });
    }

    const lastEndX = plotStartX + innerPlotWidth;
    const prevTick = xTicks[xTicks.length - 1];
    if (prevTick && lastEndX - prevTick.x < 34) {
      xTicks.pop();
    }
    xTicks.push({
      second: maxSecond,
      label: formatSecondTick(maxSecond),
      x: lastEndX,
    });
  }

  const wpmPath =
    showWpm && points.length > 0
      ? buildSmoothPath(points.map((p) => ({ x: p.x, y: p.yWpm })))
      : '';
  const rawPath =
    showRaw && points.length > 0
      ? buildSmoothPath(points.map((p) => ({ x: p.x, y: p.yRaw })))
      : '';

  let wpmAreaPath = '';
  if (showWpm && points.length > 1 && wpmPath) {
    const first = points[0]!;
    const last = points[points.length - 1]!;
    const bottom = padding.top + plotHeight;
    wpmAreaPath = `${wpmPath} L ${last.x.toFixed(1)},${bottom} L ${first.x.toFixed(1)},${bottom} Z`;
  }

  const errorPoints = showErrors ? points.filter((p) => p.errors > 0) : [];

  return {
    viewBoxWidth,
    viewBoxHeight,
    padding,
    plotWidth,
    plotHeight,
    maxSpeed,
    totalErrors,
    points,
    errorPoints,
    yTicks,
    xTicks,
    wpmPath,
    rawPath,
    wpmAreaPath,
  };
}

export function findClosestPointIndex(
  points: readonly ChartCoordinatePoint[],
  svgX: number,
): number | null {
  if (points.length === 0) return null;
  let closestIndex = 0;
  let minDiff = Infinity;
  for (let i = 0; i < points.length; i++) {
    const diff = Math.abs(points[i]!.x - svgX);
    if (diff < minDiff) {
      minDiff = diff;
      closestIndex = i;
    }
  }
  return closestIndex;
}

export function computeTooltipPlacement(
  pointX: number,
  viewBoxWidth: number,
): ChartTooltipPlacement {
  const offset = RESULT_CHART_DEFAULTS.tooltipOffsetPx;
  const edge = resolveTooltipEdgeMode(pointX, viewBoxWidth);
  let transform = 'translateX(-50%)';
  if (edge === 'end') {
    transform = `translateX(calc(-100% - ${offset}px))`;
  } else if (edge === 'start') {
    transform = `translateX(${offset}px)`;
  }
  return {
    leftPercent: viewBoxWidth > 0 ? (pointX / viewBoxWidth) * 100 : 50,
    transform,
    edge,
  };
}
