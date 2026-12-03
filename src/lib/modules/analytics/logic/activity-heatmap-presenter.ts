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
 * Pure presentation helpers for Activity Heatmap (Stage 3 UNIX Pipeline).
 * Zero dependencies on Svelte, DOM APIs, or reactive stores.
 */

import {
  parseLocalDateKey,
  type ActivityCell,
  type ActivityIntensityLevel,
  type ActivityLevelThreshold,
} from '@/core/analytics/activity-heatmap';
import { formatActivityDate, formatShortActivityDate } from '#lib/shared/utils/date-format.js';

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export interface ActivityTooltipMetricRow {
  readonly label: string;
  readonly value: string;
}

export interface ActivityTooltipViewModel {
  readonly dateKey: string;
  readonly dateLabel: string;
  readonly isToday: boolean;
  readonly headline: string;
  readonly hasActivity: boolean;
  readonly metrics: readonly ActivityTooltipMetricRow[];
}

export interface TooltipBuildOptions {
  readonly speedUnit: string;
  readonly locale?: string;
  readonly formatSpeed: (wpm: number) => string;
  readonly formatTime: (seconds: number) => string;
  readonly t: TranslateFn;
}

export interface RectBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface SizeBox {
  readonly width: number;
  readonly height: number;
}

export interface FloatingTooltipCoords {
  readonly x: number;
  readonly y: number;
}

export function resolveHeatmapLevelClass(
  level: ActivityIntensityLevel,
  isFuture: boolean,
): string {
  if (isFuture) {
    return 'opacity-0 pointer-events-none select-none';
  }
  switch (level) {
    case 0:
      return 'bg-tt-heatmap-0 hover:ring-1 hover:ring-inset hover:ring-tt-text/50';
    case 1:
      return 'bg-tt-heatmap-1 hover:ring-1 hover:ring-inset hover:ring-tt-text/50';
    case 2:
      return 'bg-tt-heatmap-2 hover:ring-1 hover:ring-inset hover:ring-tt-text/50';
    case 3:
      return 'bg-tt-heatmap-3 hover:ring-1 hover:ring-inset hover:ring-tt-text/50';
    case 4:
      return 'bg-tt-heatmap-4 hover:ring-1 hover:ring-inset hover:ring-tt-text/50';
  }
}

export function formatShortDateKey(dateKey: string | null | undefined, locale?: string): string {
  if (!dateKey) return '';
  const parsed = parseLocalDateKey(dateKey);
  if (!parsed) return dateKey;
  return formatShortActivityDate(parsed.year, parsed.monthIndex, parsed.day, locale);
}

export function buildActivityTooltipViewModel(
  cell: ActivityCell,
  options: TooltipBuildOptions,
): ActivityTooltipViewModel | null {
  if (cell.isFuture) return null;

  const parsed = parseLocalDateKey(cell.date);
  const dateLabel = parsed
    ? formatActivityDate(parsed.year, parsed.monthIndex, parsed.day, options.locale)
    : cell.date;

  const { t } = options;

  if (cell.count <= 0) {
    return {
      dateKey: cell.date,
      dateLabel,
      isToday: Boolean(cell.isToday),
      headline: t('analytics.testsOnDateZero', { date: dateLabel }),
      hasActivity: false,
      metrics: [],
    };
  }

  const unitLabel = options.speedUnit.toUpperCase();
  const headline =
    cell.count === 1
      ? t('analytics.testsOnDateOne', { count: cell.count, date: dateLabel })
      : t('analytics.testsOnDateMany', { count: cell.count, date: dateLabel });

  const metrics: ActivityTooltipMetricRow[] = [];

  if (cell.count === 1) {
    if (cell.bestWpm > 0) {
      metrics.push({
        label: t('analytics.speed'),
        value: `${options.formatSpeed(cell.bestWpm)} ${unitLabel}`,
      });
    }
  } else {
    if (cell.bestWpm > 0) {
      metrics.push({
        label: t('analytics.heatmapDayBestLabel'),
        value: `${options.formatSpeed(cell.bestWpm)} ${unitLabel}`,
      });
    }
    if (cell.avgWpm > 0) {
      metrics.push({
        label: t('analytics.heatmapDayAvgLabel'),
        value: `${options.formatSpeed(cell.avgWpm)} ${unitLabel}`,
      });
    }
  }

  if (typeof cell.avgAccuracy === 'number' && cell.avgAccuracy > 0) {
    metrics.push({
      label: t('analytics.acc'),
      value: `${Math.round(cell.avgAccuracy * 10) / 10}%`,
    });
  }

  if (cell.timeSpentSeconds > 0) {
    metrics.push({
      label: t('analytics.duration'),
      value: options.formatTime(cell.timeSpentSeconds),
    });
  }

  if (cell.wordsTyped > 0) {
    metrics.push({
      label: t('analytics.heatmapWordsLabel'),
      value: String(cell.wordsTyped),
    });
  }

  return {
    dateKey: cell.date,
    dateLabel,
    isToday: Boolean(cell.isToday),
    headline,
    hasActivity: true,
    metrics,
  };
}

export function formatLevelThresholdTooltip(
  threshold: ActivityLevelThreshold,
  t: TranslateFn,
): string {
  let rangeText: string;
  if (threshold.minCount === 0 && threshold.maxCount === 0) {
    rangeText = t('analytics.levelRangeZero');
  } else if (threshold.maxCount === null) {
    rangeText = t('analytics.levelRangeMinPlus', { min: threshold.minCount });
  } else if (threshold.minCount === threshold.maxCount) {
    rangeText =
      threshold.minCount === 1
        ? t('analytics.levelRangeSingle', { count: threshold.minCount })
        : t('analytics.levelRangeSinglePlural', { count: threshold.minCount });
  } else {
    rangeText = t('analytics.levelRangeBand', {
      min: threshold.minCount,
      max: threshold.maxCount,
    });
  }

  return t('analytics.levelTooltipWithRange', {
    level: threshold.level,
    range: rangeText,
  });
}

export function computeFloatingTooltipPosition(
  anchor: RectBox,
  container: SizeBox,
  tooltipSize: SizeBox,
  paddingPx = 8,
  gapPx = 8,
): FloatingTooltipCoords {
  const maxX = Math.max(paddingPx, container.width - tooltipSize.width - paddingPx);
  const centeredX = anchor.left + anchor.width / 2 - tooltipSize.width / 2;
  const x = Math.round(Math.min(maxX, Math.max(paddingPx, centeredX)));

  const aboveY = anchor.top - tooltipSize.height - gapPx;
  const belowY = anchor.top + anchor.height + gapPx;
  const maxY = Math.max(paddingPx, container.height - tooltipSize.height - paddingPx);

  let y: number;
  if (aboveY >= paddingPx) {
    y = aboveY;
  } else if (belowY <= maxY) {
    y = belowY;
  } else {
    y = Math.max(paddingPx, maxY);
  }

  return { x, y: Math.round(y) };
}

export function resolveModeScopeLabel(selectedMode: string, t: TranslateFn): string | null {
  switch (selectedMode) {
    case 'time':
      return t('arena.modeTime');
    case 'words':
      return t('arena.modeWords');
    case 'quote':
      return t('arena.modeQuote');
    case 'tech':
      return t('arena.modeTech');
    default:
      return null;
  }
}
