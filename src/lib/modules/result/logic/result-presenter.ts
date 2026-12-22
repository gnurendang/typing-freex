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
 * Pure headless presenter for the Classic Mode Result screen.
 * Zero Svelte, DOM, or reactive store dependencies (UNIX Stage 3).
 */

import { toUnit, type EngineConfig, type QuoteLengthFilter } from '@/core/typing-engine';
import { getLanguageDisplayName, getQuoteLanguageDisplayName } from '@/core/text-tools';
import type {
  ClassicResultViewModel,
  ResultPresenterInput,
  ResultSaveNoticeViewModel,
  ResultSaveOutcome,
  ResultTimelinePoint,
  ResultTranslator,
} from '../types/result-ui.types.js';

function resolveModeName(mode: EngineConfig['mode'], t: ResultTranslator): string {
  switch (mode) {
    case 'time':
      return t('arena.modeTime');
    case 'words':
      return t('arena.modeWords');
    case 'quote':
      return t('arena.modeQuote');
    case 'tech':
      return t('arena.modeTech');
    case 'zen':
      return t('arena.modeZen');
    case 'custom':
      return t('arena.modeCustom');
    default:
      return mode;
  }
}

function resolveQuoteFilterLabel(
  filter: QuoteLengthFilter | undefined,
  t: ResultTranslator,
): string | null {
  if (!filter || filter === 'all') return null;
  switch (filter) {
    case 'short':
      return t('arena.quoteLenShort');
    case 'medium':
      return t('arena.quoteLenMedium');
    case 'long':
      return t('arena.quoteLenLong');
    case 'thicc':
      return t('arena.quoteLenThicc');
    default:
      return null;
  }
}

function resolveModeLabel(config: EngineConfig, t: ResultTranslator): string {
  const modeName = resolveModeName(config.mode, t);
  if (config.mode === 'time') {
    const secs = config.timeLimit ?? 30;
    return `${modeName} · ${t('modeFormat.secondsSuffix', { seconds: secs })}`;
  }
  if (config.mode === 'words') {
    const count = config.wordLimit ?? 25;
    return `${modeName} · ${count}`;
  }
  if (config.mode === 'custom') {
    if (config.timeLimit && config.timeLimit > 0) {
      return `${modeName} · ${t('modeFormat.secondsSuffix', { seconds: config.timeLimit })}`;
    }
    return `${modeName} · ${t('modeFormat.infinity')}`;
  }
  if (config.mode === 'quote' || config.mode === 'tech') {
    const filterLabel = resolveQuoteFilterLabel(config.quoteLengthFilter, t);
    return filterLabel ? `${modeName} · ${filterLabel}` : modeName;
  }
  return modeName;
}

function resolveLanguageLabel(
  config: EngineConfig,
  fallbackLanguage: string,
  t: ResultTranslator,
): string | null {
  if (config.mode === 'custom' || config.mode === 'zen') {
    return null;
  }
  const rawLang = (config.language ?? fallbackLanguage ?? '').trim();
  if (!rawLang) return null;
  if (rawLang.toLowerCase() === 'random') {
    return t('arena.languageRandom');
  }
  if (config.mode === 'quote' || config.mode === 'tech') {
    return getQuoteLanguageDisplayName(rawLang);
  }
  return getLanguageDisplayName(rawLang);
}

function resolveDifficultyLabel(
  difficulty: EngineConfig['difficulty'],
  t: ResultTranslator,
): string {
  if (difficulty === 'expert') return t('arena.diffExpert');
  if (difficulty === 'master') return t('arena.diffMaster');
  return t('arena.diffNormal');
}

function resolveDifficultyAccent(
  difficulty: EngineConfig['difficulty'],
  t: ResultTranslator,
): string | null {
  if (difficulty === 'expert') return t('arena.diffExpert');
  if (difficulty === 'master') return t('arena.diffMaster');
  return null;
}

function resolveSaveNotice(
  saveStatus: ResultSaveOutcome,
  t: ResultTranslator,
): ResultSaveNoticeViewModel | null {
  switch (saveStatus) {
    case 'filtered':
      return { tone: 'warning', text: t('result.notSavedFiltered') };
    case 'failed':
      return { tone: 'info', text: t('result.notSavedFailed') };
    case 'zen':
      return { tone: 'info', text: t('result.notSavedZen') };
    case 'error':
      return { tone: 'warning', text: t('result.saveErrorNotice') };
    default:
      return null;
  }
}

/**
 * Projects a FinalResult and session context into a clean, unambiguous ViewModel.
 */
export function buildClassicResultViewModel(
  input: ResultPresenterInput,
  t: ResultTranslator,
): ClassicResultViewModel {
  const {
    result,
    speedUnit,
    quoteSource,
    customTextTitle,
    saveStatus,
    isPersonalBest,
    fallbackLanguage,
  } = input;

  const isFailed = Boolean(result.failedByDifficulty);
  const unitLabel: 'WPM' | 'CPM' = speedUnit === 'cpm' ? 'CPM' : 'WPM';

  const netSpeed = Math.round(toUnit(result.wpm, speedUnit));
  const rawSpeed = Math.round(toUnit(result.rawWpm, speedUnit));
  const accuracyText = `${result.accuracy.toFixed(1)}%`;

  const hasConsistency =
    result.consistency !== null &&
    result.consistency !== undefined &&
    Number.isFinite(result.consistency);
  const consistencyText = hasConsistency ? `${result.consistency!.toFixed(1)}%` : '—';
  const consistencySubtext = hasConsistency
    ? t('result.subtextVariance')
    : t('result.insufficientDuration');

  const durationText = `${result.durationSeconds.toFixed(1)}s`;
  const meanLatency = Math.round(result.latencyStats?.meanMs ?? 0);
  const pausesCount = result.latencyStats?.pausesCount ?? 0;
  const latencySubtext =
    meanLatency > 0
      ? pausesCount > 0
        ? t('result.avgLatencyWithPauses', { ms: meanLatency, pauses: pausesCount })
        : t('result.avgLatency', { ms: meanLatency })
      : t('result.subtextActiveTime');

  const modeLabel = resolveModeLabel(result.config, t);
  const languageLabel = resolveLanguageLabel(result.config, fallbackLanguage, t);

  const contextItems: string[] = [modeLabel];
  if (languageLabel) {
    contextItems.push(languageLabel);
  }
  if (result.config.punctuation) {
    contextItems.push(t('arena.punctuation'));
  }
  if (result.config.numbers) {
    contextItems.push(t('arena.numbers'));
  }

  let attributionText: string | null = null;
  let attributionKind: 'quote' | 'custom' | null = null;
  if (result.config.mode === 'quote' || result.config.mode === 'tech') {
    const trimmed = quoteSource?.trim() ?? '';
    if (trimmed) {
      attributionText = trimmed;
      attributionKind = 'quote';
    }
  } else if (result.config.mode === 'custom') {
    const trimmed = customTextTitle.trim();
    if (trimmed) {
      attributionText = trimmed;
      attributionKind = 'custom';
    }
  }

  const keystrokeTotal = result.liveMetrics.characterProducingKeystrokes;
  const keystrokeMistakes = Math.max(
    0,
    result.timeline.reduce((sum, pt) => sum + (pt.errors || 0), 0),
  );
  const keystrokeCorrect = Math.max(0, keystrokeTotal - keystrokeMistakes);

  const timelineChartData: ResultTimelinePoint[] = result.timeline.map((pt) => ({
    second: pt.second,
    wpm: Math.round(toUnit(pt.wpm, speedUnit)),
    rawWpm: Math.round(toUnit(pt.rawWpm, speedUnit)),
    errors: pt.errors,
  }));

  const titleText = isFailed ? t('result.testFailed') : t('result.title');
  const difficultyAccent = resolveDifficultyAccent(result.config.difficulty, t);

  const rawSpeedCaption =
    speedUnit === 'cpm'
      ? t('result.rawCpm', { raw: rawSpeed })
      : t('result.rawWpm', { raw: rawSpeed });

  const pbVisible = !isFailed && isPersonalBest;

  const testTypeSecondaryParts: string[] = [
    resolveDifficultyLabel(result.config.difficulty, t),
  ];
  if (result.config.punctuation) {
    testTypeSecondaryParts.push(t('arena.punctuation'));
  }
  if (result.config.numbers) {
    testTypeSecondaryParts.push(t('arena.numbers'));
  }
  const testTypeSecondary = testTypeSecondaryParts.join(' · ');

  return {
    announcementText: `${titleText}: ${netSpeed} ${unitLabel}, ${accuracyText} ${t('result.accuracy')}`,
    header: {
      isFailed,
      titleText,
      difficultyAccent,
      contextItems,
      attributionText,
      attributionKind,
    },
    hero: {
      netSpeed,
      rawSpeed,
      speedUnitLabel: unitLabel,
      rawSpeedCaption,
      accuracyText,
      accuracyLabel: t('result.accuracy'),
      isPersonalBest: pbVisible,
      personalBestLabel: t('result.personalBest'),
    },
    telemetry: {
      testTypePrimary: modeLabel,
      testTypeSecondary,
      rawSpeedValue: rawSpeed,
      rawSpeedUnitLabel: unitLabel,
      rawKeystrokeRatioText: t('result.keystrokeRatio', {
        correct: keystrokeCorrect,
        total: keystrokeTotal,
      }),
      chars: {
        correct: result.liveMetrics.correctChars,
        incorrect: result.liveMetrics.incorrectChars,
        extra: result.liveMetrics.extraChars,
        missed: result.liveMetrics.missedChars,
        keystrokeCorrect,
        keystrokeTotal,
        keystrokeMistakes,
      },
      charLegendText: t('result.charLegend'),
      consistencyText,
      consistencySubtext,
      timeLabel: t('result.timeLabel'),
      durationText,
      latencySubtext,
    },
    timelineChartData,
    saveNotice: resolveSaveNotice(saveStatus, t),
    actions: {
      repeatLabel: t('result.repeat'),
      shortcutVerb: t('result.shortcutToRepeat'),
    },
  };
}
