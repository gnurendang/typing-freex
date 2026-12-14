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
 * Result Controller (Svelte 5 Runes — UNIX Stage 4)
 * Connects TypingStore / IPC historical lookup to the pure result presenter
 * and handles Next Test / Repeat Test / History navigation.
 */

import { useTypingStore } from '#lib/modules/modes/classic/stores/typing.store.svelte.js';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
import { formatModeBadge } from '#lib/shared/utils/index.js';
import type { BarDataPoint, DataPoint } from '#lib/shared/ui/index.js';
import { getLanguageDisplayName } from '@/core/text-tools';
import { resultApi, type TestResultDto } from '@/core/ipc';
import { toUnit, type FinalResult, type TypingMode } from '@/core/typing-engine';
import { buildClassicResultViewModel } from '../logic/result-presenter.js';
import type {
  ClassicResultViewModel,
  ResultSaveOutcome,
  ResultTimelinePoint,
} from '../types/result-ui.types.js';

export type { ResultTimelinePoint };

function dtoToFallbackFinalResult(dto: TestResultDto): FinalResult {
  let parsed: Partial<FinalResult> | null = null;
  if (dto.payload_json) {
    try {
      parsed = JSON.parse(dto.payload_json) as Partial<FinalResult>;
    } catch {
      parsed = null;
    }
  }

  const mode = (parsed?.config?.mode ?? dto.mode) as TypingMode;
  return {
    uuid: dto.uuid,
    config: parsed?.config ?? {
      mode,
      language: dto.language,
      timeLimit: mode === 'time' ? Number(dto.mode_variant) || 30 : undefined,
      wordLimit: mode === 'words' ? Number(dto.mode_variant) || 25 : undefined,
    },
    wpm: dto.wpm,
    rawWpm: dto.raw_wpm,
    accuracy: dto.accuracy,
    consistency: dto.consistency ?? null,
    durationSeconds: dto.duration_seconds,
    completedAt: dto.completed_at,
    liveMetrics: parsed?.liveMetrics ?? {
      wpm: dto.wpm,
      rawWpm: dto.raw_wpm,
      accuracy: dto.accuracy,
      consistency: dto.consistency ?? null,
      correctChars: dto.correct_keystrokes,
      incorrectChars: dto.error_keystrokes,
      extraChars: 0,
      missedChars: 0,
      characterProducingKeystrokes: dto.character_count,
      totalKeystrokes: dto.keystroke_count,
    },
    timeline: Array.isArray(parsed?.timeline) ? parsed.timeline : [],
    keyStats: parsed?.keyStats ?? {},
    latencyStats: parsed?.latencyStats ?? {
      meanMs: 0,
      medianMs: 0,
      p95Ms: 0,
      pausesCount: 0,
    },
    rawEvents: Array.isArray(parsed?.rawEvents) ? parsed.rawEvents : [],
    failedByDifficulty: parsed?.failedByDifficulty ?? !dto.is_completed,
  };
}

export function useResultController() {
  const store = useTypingStore();
  const { t } = useI18n();

  let requestedUuid = $state<string | null>(null);
  let loadedHistoryResult = $state.raw<FinalResult | null>(null);
  let isLoading = $state(false);
  let loadError = $state(false);
  let loadSeq = 0;

  function syncRouteUuid(uuid: string | null | undefined) {
    const targetUuid = uuid?.trim() || null;
    requestedUuid = targetUuid;

    if (!targetUuid || store.lastResult?.uuid === targetUuid) {
      loadedHistoryResult = null;
      isLoading = false;
      loadError = false;
      return;
    }

    const seq = ++loadSeq;
    isLoading = true;
    loadError = false;

    resultApi
      .get(targetUuid)
      .then((dto) => {
        if (seq !== loadSeq) return;
        if (dto) {
          loadedHistoryResult = dtoToFallbackFinalResult(dto);
          loadError = false;
        } else {
          loadedHistoryResult = null;
          loadError = true;
        }
      })
      .catch(() => {
        if (seq !== loadSeq) return;
        loadedHistoryResult = null;
        loadError = true;
      })
      .finally(() => {
        if (seq === loadSeq) {
          isLoading = false;
        }
      });
  }

  const activeResult = $derived<FinalResult | null>(
    requestedUuid && store.lastResult?.uuid !== requestedUuid
      ? loadedHistoryResult
      : store.lastResult,
  );

  const isLiveSessionResult = $derived(
    Boolean(activeResult && store.lastResult && activeResult.uuid === store.lastResult.uuid),
  );

  const speedUnit = $derived(store.speedUnit);

  const netSpeed = $derived.by(() => {
    if (!activeResult) return 0;
    return Math.round(toUnit(activeResult.wpm, speedUnit));
  });

  const rawSpeed = $derived.by(() => {
    if (!activeResult) return 0;
    return Math.round(toUnit(activeResult.rawWpm, speedUnit));
  });

  const accuracy = $derived.by(() => {
    return activeResult ? activeResult.accuracy.toFixed(1) : '100.0';
  });

  const consistency = $derived.by(() => {
    return activeResult?.consistency !== null && activeResult?.consistency !== undefined
      ? `${activeResult.consistency.toFixed(1)}%`
      : '—';
  });

  const duration = $derived.by(() => {
    return activeResult ? `${activeResult.durationSeconds.toFixed(1)}s` : '0s';
  });

  const charBreakdown = $derived.by(() => {
    if (!activeResult) return { correct: 0, incorrect: 0, extra: 0, missed: 0 };
    return {
      correct: activeResult.liveMetrics.correctChars,
      incorrect: activeResult.liveMetrics.incorrectChars,
      extra: activeResult.liveMetrics.extraChars,
      missed: activeResult.liveMetrics.missedChars,
    };
  });

  const wpmSeries = $derived.by<DataPoint[]>(() => {
    if (!activeResult || activeResult.timeline.length === 0) return [];
    return activeResult.timeline.map((pt) => ({
      x: pt.second,
      y: Math.round(toUnit(pt.wpm, speedUnit)),
      label: `${pt.second}s`,
    }));
  });

  const rawWpmSeries = $derived.by<DataPoint[]>(() => {
    if (!activeResult || activeResult.timeline.length === 0) return [];
    return activeResult.timeline.map((pt) => ({
      x: pt.second,
      y: Math.round(toUnit(pt.rawWpm, speedUnit)),
      label: `${pt.second}s`,
    }));
  });

  const errorSeries = $derived.by<BarDataPoint[]>(() => {
    if (!activeResult || activeResult.timeline.length === 0) return [];
    return activeResult.timeline.map((pt) => ({
      label: `${pt.second}s`,
      value: pt.errors,
    }));
  });

  const timelineChartData = $derived.by<ResultTimelinePoint[]>(() => {
    if (!activeResult || activeResult.timeline.length === 0) return [];
    return activeResult.timeline.map((pt) => ({
      second: pt.second,
      wpm: Math.round(toUnit(pt.wpm, speedUnit)),
      rawWpm: Math.round(toUnit(pt.rawWpm, speedUnit)),
      errors: pt.errors,
    }));
  });

  const modeBadge = $derived.by(() => {
    if (!activeResult) return 'Time · 30s';
    const cfg = activeResult.config;
    let variant: string | undefined;
    if (cfg.mode === 'time') {
      variant = cfg.timeLimit ? `${cfg.timeLimit}` : '30';
    } else if (cfg.mode === 'words') {
      variant = cfg.wordLimit ? `${cfg.wordLimit}` : '25';
    } else if (cfg.mode === 'custom') {
      variant = cfg.timeLimit ? `${cfg.timeLimit}` : 'infinity';
    }
    return formatModeBadge(cfg.mode, variant);
  });

  const testMode = $derived(activeResult?.config.mode ?? 'time');
  const testModeDetail = $derived.by(() => {
    if (!activeResult) return '30s';
    const cfg = activeResult.config;
    if (cfg.mode === 'time') return `${cfg.timeLimit ?? 30}s`;
    if (cfg.mode === 'words') return `${cfg.wordLimit ?? 25} words`;
    if (cfg.mode === 'custom') return cfg.timeLimit ? `${cfg.timeLimit}s` : 'Infinity';
    return '';
  });

  const language = $derived.by(() => {
    if (activeResult?.config.mode === 'custom' || activeResult?.config.mode === 'zen') return '';
    const lang =
      activeResult?.config.language ??
      (activeResult?.config.mode === 'tech'
        ? store.techLanguage
        : activeResult?.config.mode === 'quote'
          ? store.quoteLanguage
          : store.targetLanguage);
    return getLanguageDisplayName(lang);
  });

  const hasPunctuation = $derived(Boolean(activeResult?.config.punctuation));
  const hasNumbers = $derived(Boolean(activeResult?.config.numbers));
  const quoteSource = $derived(
    activeResult?.config.mode === 'quote' || activeResult?.config.mode === 'tech'
      ? (isLiveSessionResult && store.lastResultContext
          ? store.lastResultContext.quoteSource
          : store.activeQuoteSource)
      : null,
  );
  const isFailed = $derived(Boolean(activeResult?.failedByDifficulty));
  const difficulty = $derived(activeResult?.config.difficulty ?? 'normal');

  const vm = $derived.by<ClassicResultViewModel | null>(() => {
    if (!activeResult) return null;
    const ctx = isLiveSessionResult ? store.lastResultContext : null;
    const saveStatus: ResultSaveOutcome =
      ctx?.saveStatus ?? (isLiveSessionResult ? 'saved' : 'history');
    const customTextTitle = ctx ? ctx.customTextTitle : store.customTextTitle;

    return buildClassicResultViewModel(
      {
        result: activeResult,
        speedUnit,
        quoteSource,
        customTextTitle,
        saveStatus,
        isPersonalBest: Boolean(ctx?.isPersonalBest),
        fallbackLanguage: store.targetLanguage,
      },
      t,
    );
  });

  async function startNextTest() {
    try {
      const { goto } = await import('$app/navigation');
      await goto('/', { replace: true });
    } catch {
      // Ignored in isolated non-router test environments
    }
  }

  return {
    get result() {
      return activeResult;
    },
    get isLoading() {
      return isLoading;
    },
    get loadError() {
      return loadError;
    },
    get vm() {
      return vm;
    },
    get speedUnit() {
      return speedUnit;
    },
    get netSpeed() {
      return netSpeed;
    },
    get rawSpeed() {
      return rawSpeed;
    },
    get accuracy() {
      return accuracy;
    },
    get consistency() {
      return consistency;
    },
    get duration() {
      return duration;
    },
    get charBreakdown() {
      return charBreakdown;
    },
    get wpmSeries() {
      return wpmSeries;
    },
    get rawWpmSeries() {
      return rawWpmSeries;
    },
    get errorSeries() {
      return errorSeries;
    },
    get timelineChartData() {
      return timelineChartData;
    },
    get modeBadge() {
      return modeBadge;
    },
    get testMode() {
      return testMode;
    },
    get testModeDetail() {
      return testModeDetail;
    },
    get language() {
      return language;
    },
    get hasPunctuation() {
      return hasPunctuation;
    },
    get hasNumbers() {
      return hasNumbers;
    },
    get quoteSource() {
      return quoteSource;
    },
    get isFailed() {
      return isFailed;
    },
    get difficulty() {
      return difficulty;
    },
    syncRouteUuid,
    startNextTest,
  };
}
