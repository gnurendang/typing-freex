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
 * Pure headless UI presenter for Learning Mode TypingMeter (UNIX Stage 2).
 * Zero Svelte, DOM, or reactive store dependencies.
 */

import type { SpeedUnit } from '@/core/typing-engine';
import type {
  CurriculumKeyBridge,
  FingerGroupId,
  FingerTelemetryMetric,
  HandBalanceSummary,
  KeyboardRowZone,
  KeyTelemetryRecord,
  RowZoneMetric,
  TypingMeterKeyCell,
  TypingMeterLens,
  TypingMeterOverview,
} from '@/core/learning';
import {
  convertLearningSpeed,
  resolveSpeedUnitLabelKey,
} from './learning-speed-format.js';
import type {
  TypingMeterFingerChartViewModel,
  TypingMeterKeyInspectorViewModel,
  TypingMeterLegendItemViewModel,
  TypingMeterOverviewViewModel,
  TypingMeterRowZoneViewModel,
} from '../types/learning-ui.types.js';

function clampRatio(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Projects TypingMeter overview telemetry into KPI tiles and 4-tier distribution bars.
 */
export function buildTypingMeterOverviewViewModel(
  overview: TypingMeterOverview,
  speedUnit: SpeedUnit,
): TypingMeterOverviewViewModel {
  const denom = Math.max(1, overview.totalTrackedKeys);
  const unitSuffix = speedUnit === 'cpm' ? 'CPM' : 'WPM';
  const speedValue =
    overview.effectiveWpm !== null
      ? `${convertLearningSpeed(overview.effectiveWpm, speedUnit)}`
      : null;

  return {
    kpis: [
      {
        id: 'mastered',
        labelKey: 'learning.typingMeter.kpi.masteredKeys',
        valueText: `${overview.masteredCount}/${overview.totalTrackedKeys}`,
        subtextKind: 'tested',
        subtextKey: 'learning.typingMeter.kpi.testedSubtext',
        subtextParams: {
          tested: overview.testedCount,
          total: overview.totalTrackedKeys,
        },
        highlight: overview.masteredCount > 0,
      },
      {
        id: 'latency',
        labelKey: 'learning.typingMeter.kpi.avgReaction',
        valueText: overview.avgLatencyMs !== null ? `${overview.avgLatencyMs}ms` : '—',
        subtextKind: speedValue !== null ? 'speed' : 'no_data',
        subtextValue: speedValue ?? undefined,
        subtextKey: speedValue !== null ? resolveSpeedUnitLabelKey(speedUnit) : 'learning.typingMeter.noDataHint',
        highlight: false,
      },
      {
        id: 'accuracy',
        labelKey: 'learning.typingMeter.kpi.weightedAccuracy',
        valueText: overview.overallAccuracyPct !== null ? `${overview.overallAccuracyPct}%` : '—',
        subtextKind: 'attempts',
        subtextKey: 'learning.typingMeter.kpi.attemptsSubtext',
        subtextParams: { count: overview.totalAttempts },
        highlight: false,
      },
      {
        id: 'balance',
        labelKey: 'learning.typingMeter.kpi.handBalance',
        valueText:
          overview.handBalance.balanceScorePct !== null
            ? `${overview.handBalance.balanceScorePct}%`
            : '—',
        subtextKind: 'balance',
        subtextKey: `learning.typingMeter.handDominance.${overview.handBalance.dominantSide}`,
        subtextValue: unitSuffix,
        highlight: overview.handBalance.dominantSide === 'balanced',
      },
    ],
    totalTrackedKeys: overview.totalTrackedKeys,
    masteryCoveragePct: overview.masteryCoveragePct,
    tiers: [
      {
        id: 'mastered',
        labelKey: 'learning.mastery.tiers.mastered',
        count: overview.masteredCount,
        scaleRatio: clampRatio(overview.masteredCount / denom),
      },
      {
        id: 'learning',
        labelKey: 'learning.mastery.tiers.learning',
        count: overview.learningCount,
        scaleRatio: clampRatio(overview.learningCount / denom),
      },
      {
        id: 'weak',
        labelKey: 'learning.mastery.tiers.weak',
        count: overview.weakCount,
        scaleRatio: clampRatio(overview.weakCount / denom),
      },
      {
        id: 'untested',
        labelKey: 'learning.mastery.tiers.untested',
        count: overview.untestedCount,
        scaleRatio: clampRatio(overview.untestedCount / denom),
      },
    ],
  };
}

/**
 * Projects 9-slot anatomical finger telemetry + Left/Right hand symmetry summaries.
 */
export function buildFingerChartViewModels(
  fingers: readonly FingerTelemetryMetric[],
  handBalance: HandBalanceSummary,
): TypingMeterFingerChartViewModel {
  const columns = fingers.map((finger) => {
    const score = finger.avgMasteryScore;
    const scaleRatio =
      score !== null ? Math.max(0.06, clampRatio(score / 100)) : 0;
    return {
      fingerGroup: finger.fingerGroup,
      scoreText: score !== null ? String(Math.round(score)) : '—',
      ariaScore: score !== null ? Math.round(score) : 0,
      latencyText: finger.avgLatencyMs !== null ? `${finger.avgLatencyMs}ms` : '—',
      accuracyText: finger.accuracyPct !== null ? `${finger.accuracyPct}%` : '—',
      attemptsCount: finger.totalAttempts,
      scaleRatio,
      tier: finger.tier,
    };
  });

  const leftMetric =
    handBalance.leftAvgLatencyMs !== null && handBalance.leftAccuracyPct !== null
      ? `${handBalance.leftAvgLatencyMs}ms · ${handBalance.leftAccuracyPct}%`
      : '—';
  const rightMetric =
    handBalance.rightAvgLatencyMs !== null && handBalance.rightAccuracyPct !== null
      ? `${handBalance.rightAvgLatencyMs}ms · ${handBalance.rightAccuracyPct}%`
      : '—';

  return {
    columns,
    hands: [
      {
        side: 'left',
        labelKey: 'learning.typingMeter.leftHandSummary',
        metricText: leftMetric,
        dominantSide: handBalance.dominantSide,
      },
      {
        side: 'right',
        labelKey: 'learning.typingMeter.rightHandSummary',
        metricText: rightMetric,
        dominantSide: handBalance.dominantSide,
      },
    ],
  };
}

/**
 * Projects keyboard row-zone telemetry into deterministic GPU scale bars and formatted readouts.
 */
export function buildRowZoneViewModels(
  rowZones: readonly RowZoneMetric[],
  speedUnit: SpeedUnit,
  unitLabel: string,
): readonly TypingMeterRowZoneViewModel[] {
  return rowZones.map((row) => {
    const scaleRatio =
      row.avgMasteryScore !== null
        ? Math.max(0.04, clampRatio(row.avgMasteryScore / 100))
        : 0;
    const speedText =
      row.effectiveWpm !== null
        ? `${convertLearningSpeed(row.effectiveWpm, speedUnit)} ${unitLabel}`
        : null;

    return {
      zone: row.zone,
      masteredKeyCount: row.masteredKeyCount,
      totalKeyCount: row.totalKeyCount,
      scoreText: row.avgMasteryScore !== null ? String(Math.round(row.avgMasteryScore)) : '—',
      scaleRatio,
      tier: row.tier,
      accuracyText: row.accuracyPct !== null ? `${row.accuracyPct}%` : '—',
      latencyText: row.avgLatencyMs !== null ? `${row.avgLatencyMs}ms` : '—',
      speedText,
    };
  });
}

/**
 * Resolves the 3-tier color legend items for the active diagnostic lens.
 */
export function buildTypingMeterLegendItems(
  activeLens: TypingMeterLens,
): readonly TypingMeterLegendItemViewModel[] {
  switch (activeLens) {
    case 'mastery':
      return [
        {
          id: 'good',
          dotClass: 'bg-status-green',
          chipClass: 'bg-tt-meter-good-bg text-tt-meter-good-fg',
          markerKind: 'check',
          labelKey: 'learning.typingMeter.legends.masteryGood',
        },
        {
          id: 'warn',
          dotClass: 'bg-status-orange',
          chipClass: 'bg-tt-meter-warn-bg text-tt-meter-warn-fg',
          markerKind: 'warning',
          labelKey: 'learning.typingMeter.legends.masteryWarn',
        },
        {
          id: 'bad',
          dotClass: 'bg-status-red',
          chipClass: 'bg-tt-meter-bad-bg text-tt-meter-bad-fg',
          markerKind: 'alert',
          labelKey: 'learning.typingMeter.legends.masteryBad',
        },
      ];
    case 'error_rate':
      return [
        {
          id: 'good',
          dotClass: 'bg-status-green',
          chipClass: 'bg-tt-meter-good-bg text-tt-meter-good-fg',
          markerKind: 'check',
          labelKey: 'learning.typingMeter.legends.errorGood',
        },
        {
          id: 'warn',
          dotClass: 'bg-status-orange',
          chipClass: 'bg-tt-meter-warn-bg text-tt-meter-warn-fg',
          markerKind: 'warning',
          labelKey: 'learning.typingMeter.legends.errorWarn',
        },
        {
          id: 'bad',
          dotClass: 'bg-status-red',
          chipClass: 'bg-tt-meter-bad-bg text-tt-meter-bad-fg',
          markerKind: 'alert',
          labelKey: 'learning.typingMeter.legends.errorBad',
        },
      ];
    case 'latency':
      return [
        {
          id: 'good',
          dotClass: 'bg-status-green',
          chipClass: 'bg-tt-meter-good-bg text-tt-meter-good-fg',
          markerKind: 'check',
          labelKey: 'learning.typingMeter.legends.latencyGood',
        },
        {
          id: 'warn',
          dotClass: 'bg-status-orange',
          chipClass: 'bg-tt-meter-warn-bg text-tt-meter-warn-fg',
          markerKind: 'warning',
          labelKey: 'learning.typingMeter.legends.latencyWarn',
        },
        {
          id: 'bad',
          dotClass: 'bg-status-red',
          chipClass: 'bg-tt-meter-bad-bg text-tt-meter-bad-fg',
          markerKind: 'alert',
          labelKey: 'learning.typingMeter.legends.latencyBad',
        },
      ];
  }
}

export type TypingMeterTranslator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

/**
 * Generates descriptive screen-reader labels for every mechanical keycap button.
 */
export function buildTypingMeterKeyAriaLabel(
  cell: TypingMeterKeyCell,
  record: KeyTelemetryRecord | undefined,
  shiftActive: boolean,
  t: TypingMeterTranslator,
): string {
  if (cell.isDecorative) {
    return t('learning.typingMeter.keyAria.decorative', { key: cell.displayLabel });
  }
  if (cell.isShift) {
    return t('learning.typingMeter.keyAria.shiftToggle', {
      state: shiftActive
        ? t('learning.typingMeter.shiftPreviewActive')
        : t('learning.typingMeter.shiftPreviewInactive'),
    });
  }
  const keyName = cell.isSpace ? t('learning.typingMeter.spaceKey') : cell.activeChar;
  const fingerLabel = cell.fingerGroup
    ? t(`learning.typingMeter.fingerFull.${cell.fingerGroup}`)
    : '';

  if (!record || record.totalAttempts <= 0) {
    return t('learning.typingMeter.keyAria.untested', {
      key: keyName,
      finger: fingerLabel,
    });
  }

  return t('learning.typingMeter.keyAria.tested', {
    key: keyName,
    finger: fingerLabel,
    value: cell.badgeText,
    tier: t(`learning.mastery.tiers.${record.tier}`),
  });
}

/**
 * Pure filter predicate determining whether a mechanical keycap matches active finger/row cross-filters.
 */
export function doesCellMatchMeterFilter(
  cell: TypingMeterKeyCell,
  selectedFingerGroup: FingerGroupId | null,
  selectedRowZone: KeyboardRowZone | null,
): boolean {
  if (selectedFingerGroup === null && selectedRowZone === null) return true;
  if (cell.isShift || cell.isModifier || cell.isDecorative) return false;
  if (selectedFingerGroup !== null) {
    return cell.fingerGroup === selectedFingerGroup;
  }
  if (selectedRowZone !== null) {
    return cell.rowZone === selectedRowZone;
  }
  return true;
}

/**
 * Builds the Key Telemetry Inspector view-model for a selected mechanical keycap.
 */
export function buildKeyInspectorViewModel(
  cell: TypingMeterKeyCell,
  record: KeyTelemetryRecord | null,
  bridge: CurriculumKeyBridge | null,
  speedUnit: SpeedUnit,
  unitLabel: string,
): TypingMeterKeyInspectorViewModel {
  const speedText =
    record?.effectiveWpm !== null && record?.effectiveWpm !== undefined
      ? `${convertLearningSpeed(record.effectiveWpm, speedUnit)} ${unitLabel}`
      : null;

  return {
    isSpace: cell.activeChar === ' ',
    activeChar: cell.activeChar,
    fingerGroup: cell.fingerGroup,
    rowZone: cell.rowZone,
    tier: record?.tier ?? 'untested',
    scoreText: record ? String(Math.round(record.masteryScore)) : '—',
    accuracyText: record ? `${record.accuracyPct}%` : '—',
    attemptsText: record ? `(${record.correctAttempts}/${record.totalAttempts})` : null,
    latencyText: record ? `${record.avgLatencyMs}ms` : '—',
    speedText,
    bridge: bridge
      ? {
          isUnlocked: bridge.isUnlocked,
          chapterId: bridge.chapterId,
          chapterOrder: bridge.chapterOrder,
          level: bridge.level,
        }
      : null,
  };
}
