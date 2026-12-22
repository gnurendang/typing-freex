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

import fs from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { createEngine, type FinalResult } from '@/core/typing-engine';
import { useTypingStore } from '#lib/modules/modes/classic/stores/typing.store.svelte.js';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
import { buildClassicResultViewModel } from '#lib/modules/result/logic/result-presenter.js';
import {
  computeResultChartModel,
  computeTooltipPlacement,
  findClosestPointIndex,
} from '#lib/modules/result/logic/result-chart-math.js';
import ResultView from '#lib/modules/result/components/ResultView.svelte';
import ResultChart from '#lib/modules/result/components/ResultChart.svelte';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function assertResultAntiSlopSource(source: string, relPath: string) {
  expect(source, `${relPath} must not contain ios-* classes`).not.toMatch(
    /(bg|text|border|fill)-ios-/,
  );
  expect(source, `${relPath} must not use AppBadge`).not.toContain('AppBadge');
  expect(source, `${relPath} must not contain text-3xs`).not.toContain('text-3xs');
  expect(source, `${relPath} must not contain text-2xs`).not.toContain('text-2xs');
  expect(source, `${relPath} must not contain text-[7px]`).not.toContain('text-[7px]');
  expect(source, `${relPath} must not contain text-[10px]`).not.toContain('text-[10px]');
  expect(source, `${relPath} must not contain text-[11px]`).not.toContain('text-[11px]');
  expect(source, `${relPath} must not contain uppercase tracking-wider`).not.toContain(
    'uppercase tracking-wider',
  );
  expect(source, `${relPath} must not contain uppercase tracking-widest`).not.toContain(
    'uppercase tracking-widest',
  );
  expect(source, `${relPath} must not contain transition-all`).not.toContain('transition-all');
  expect(source, `${relPath} must not contain backdrop-blur-`).not.toContain('backdrop-blur-');
  expect(source, `${relPath} must not contain bg-gradient-to-`).not.toContain('bg-gradient-to-');
  expect(source, `${relPath} must not contain focus-visible:outline-2`).not.toContain(
    'focus-visible:outline-2',
  );
  expect(source, `${relPath} must not contain focus-visible:outline-tt-focus-ring`).not.toContain(
    'focus-visible:outline-tt-focus-ring',
  );
  expect(source, `${relPath} must not contain focus-visible:ring-tt-focus-ring`).not.toContain(
    'focus-visible:ring-tt-focus-ring',
  );
  expect(source, `${relPath} must not contain murky translucent pill bg-tt-primary/12`).not.toContain(
    'bg-tt-primary/12',
  );
  expect(source, `${relPath} must not contain murky translucent pill bg-status-red/12`).not.toContain(
    'bg-status-red/12',
  );
  expect(source, `${relPath} must not contain murky border-tt-primary/35`).not.toContain(
    'border-tt-primary/35',
  );
  expect(source, `${relPath} must not contain murky border-status-red/35`).not.toContain(
    'border-status-red/35',
  );
  expect(source, `${relPath} must not contain linearGradient`).not.toContain('<linearGradient');
  expect(source, `${relPath} must not contain opacity-50 on controls`).not.toContain('opacity-50');
  expect(source, `${relPath} must not hardcode stroke="white"`).not.toContain('stroke="white"');
  expect(source, `${relPath} must not hardcode fill="white"`).not.toContain('fill="white"');
  expect(source, `${relPath} must not contain hardcoded hex colors`).not.toMatch(
    /#[0-9a-fA-F]{6}\b/,
  );

  if (relPath.endsWith('.svelte')) {
    expect(source, `${relPath} must not use Math.random()`).not.toContain('Math.random()');
    const templatePart = source.includes('</script>')
      ? source.slice(source.indexOf('</script>'))
      : source;
    expect(templatePart, `${relPath} template must not contain em-dash`).not.toContain('—');
  }
}

function makeSampleResult(overrides: Partial<FinalResult> = {}): FinalResult {
  return {
    uuid: 'res-test-1',
    config: {
      mode: 'time',
      timeLimit: 30,
      language: 'indonesian_1k',
      difficulty: 'normal',
      punctuation: false,
      numbers: false,
      ...(overrides.config ?? {}),
    },
    wpm: 55.6,
    rawWpm: 70.4,
    accuracy: 96.0,
    consistency: 94.0,
    durationSeconds: 30.0,
    completedAt: '2026-12-14T10:00:00Z',
    liveMetrics: {
      wpm: 55.6,
      rawWpm: 70.4,
      accuracy: 96.0,
      consistency: 94.0,
      correctChars: 139,
      incorrectChars: 0,
      extraChars: 0,
      missedChars: 0,
      characterProducingKeystrokes: 146,
      totalKeystrokes: 153,
      ...(overrides.liveMetrics ?? {}),
    },
    timeline: [
      { second: 1, wpm: 60, rawWpm: 72, errors: 0 },
      { second: 2, wpm: 58, rawWpm: 70, errors: 2 },
      { second: 3, wpm: 56, rawWpm: 71, errors: 5 },
    ],
    keyStats: {},
    latencyStats: {
      meanMs: 142,
      medianMs: 135,
      p95Ms: 240,
      pausesCount: 1,
      ...(overrides.latencyStats ?? {}),
    },
    rawEvents: [],
    failedByDifficulty: false,
    ...overrides,
  };
}

describe('Classic Mode Result 6-Stage UNIX Pipeline', () => {
  const typingStore = useTypingStore();
  const i18n = useI18n();

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
    typingStore.resetTypingState();
  });

  it('flushes trailing partial-second speed & errors on Expert and Master failures', () => {
    // Master mode fails at 2.4s on keystroke error
    const masterEngine = createEngine(
      { mode: 'time', timeLimit: 30, difficulty: 'master' },
      'saya makan nasi goreng',
    );
    masterEngine.dispatch({ type: 'CHARACTER_INPUT', char: 's', timestamp: 1000 });
    masterEngine.dispatch({ type: 'TICK', timestamp: 2000 });
    masterEngine.dispatch({ type: 'CHARACTER_INPUT', char: 'a', timestamp: 2400 });
    masterEngine.dispatch({ type: 'TICK', timestamp: 3000 });
    masterEngine.dispatch({ type: 'CHARACTER_INPUT', char: 'x', timestamp: 3400 });

    const masterResult = masterEngine.finalize(3400);
    expect(masterResult.failedByDifficulty).toBe(true);
    expect(masterResult.durationSeconds).toBeCloseTo(2.4, 1);
    const masterErrorsSum = masterResult.timeline.reduce((sum, pt) => sum + pt.errors, 0);
    expect(masterErrorsSum).toBe(1);
    expect(masterResult.timeline[masterResult.timeline.length - 1]?.second).toBe(2.4);
    expect(masterResult.consistency).toBeNull();

    // Expert mode fails at 3.6s after submitting an incorrect word (2 wrong letters + 1 failed space)
    const expertEngine = createEngine(
      { mode: 'time', timeLimit: 30, difficulty: 'expert' },
      'buku baru saya',
    );
    expertEngine.dispatch({ type: 'CHARACTER_INPUT', char: 'b', timestamp: 1000 });
    expertEngine.dispatch({ type: 'TICK', timestamp: 2000 });
    expertEngine.dispatch({ type: 'TICK', timestamp: 3000 });
    expertEngine.dispatch({ type: 'TICK', timestamp: 4000 });
    expertEngine.dispatch({ type: 'CHARACTER_INPUT', char: 'z', timestamp: 4300 });
    expertEngine.dispatch({ type: 'CHARACTER_INPUT', char: 'z', timestamp: 4450 });
    expertEngine.dispatch({ type: 'SPACE', timestamp: 4600 });

    const expertResult = expertEngine.finalize(4600);
    expect(expertResult.failedByDifficulty).toBe(true);
    expect(expertResult.durationSeconds).toBeCloseTo(3.6, 1);
    const expertErrorsSum = expertResult.timeline.reduce((sum, pt) => sum + pt.errors, 0);
    expect(expertErrorsSum).toBe(3);
    expect(expertResult.timeline[expertResult.timeline.length - 1]?.second).toBe(3.6);

    // Sub-1s Master failure still produces 1 timeline point with error count
    const quickMaster = createEngine(
      { mode: 'words', wordLimit: 10, difficulty: 'master' },
      'alpha beta',
    );
    quickMaster.dispatch({ type: 'CHARACTER_INPUT', char: 'a', timestamp: 1000 });
    quickMaster.dispatch({ type: 'CHARACTER_INPUT', char: 'x', timestamp: 1450 });
    const quickRes = quickMaster.finalize(1450);
    expect(quickRes.timeline).toHaveLength(1);
    expect(quickRes.timeline[0]?.errors).toBe(1);
  });

  it('projects unambiguous ViewModels across modes, locales, PB state, and long quote attribution', () => {
    const longQuoteUrl =
      'George Orwell, Nineteen Eighty-Four (1949), Bagian Satu, Bab I - https://orwell.ru/library/novels/1984/english/en_p1c1';

    const quoteVm = buildClassicResultViewModel(
      {
        result: makeSampleResult({
          config: {
            mode: 'quote',
            language: 'random',
            quoteLengthFilter: 'short',
            punctuation: true,
            numbers: false,
            difficulty: 'normal',
          },
        }),
        speedUnit: 'cpm',
        quoteSource: longQuoteUrl,
        customTextTitle: '',
        saveStatus: 'saved',
        isPersonalBest: true,
        fallbackLanguage: 'english_1k',
      },
      i18n.t,
    );

    expect(quoteVm.header.contextItems).toEqual(['Quote · short', 'Random', 'Punctuation']);
    expect(quoteVm.header.attributionText).toBe(longQuoteUrl);
    expect(quoteVm.hero.isPersonalBest).toBe(true);
    expect(quoteVm.hero.speedUnitLabel).toBe('CPM');
    expect(quoteVm.telemetry.timeLabel).toBe('Time');
    expect(quoteVm.telemetry.testTypeSecondary).toBe('Normal · Punctuation');
    expect(quoteVm.telemetry.charLegendText).toBe('Correct / Incorrect / Extra / Missed');
    expect(quoteVm.telemetry.rawKeystrokeRatioText).toBe('139 / 146 keys');
    expect(quoteVm.telemetry.chars.keystrokeMistakes).toBe(7);
    expect(quoteVm.actions.repeatLabel).toBe('Repeat Test');

    // Indonesian localization for Random, Time, keys & saveNotice
    i18n.setLocale('id');
    const failedVm = buildClassicResultViewModel(
      {
        result: makeSampleResult({
          failedByDifficulty: true,
          consistency: null,
          durationSeconds: 2.4,
          config: { mode: 'time', timeLimit: 30, language: 'random', difficulty: 'master' },
        }),
        speedUnit: 'wpm',
        quoteSource: null,
        customTextTitle: '',
        saveStatus: 'failed',
        isPersonalBest: true, // Must never show PB when failed
        fallbackLanguage: 'indonesian_1k',
      },
      i18n.t,
    );

    expect(failedVm.header.isFailed).toBe(true);
    expect(failedVm.header.difficultyAccent).toBe('Master');
    expect(failedVm.header.contextItems).toContain('Acak');
    expect(failedVm.hero.isPersonalBest).toBe(false);
    expect(failedVm.telemetry.timeLabel).toBe('Waktu');
    expect(failedVm.telemetry.rawKeystrokeRatioText).toBe('139 / 146 ketukan');
    expect(failedVm.telemetry.consistencyText).toBe('—');
    expect(failedVm.saveNotice?.text).toBe(
      'Sesi gagal pada mode sulit tidak dicatat ke riwayat.',
    );
  });

  it('computes safe inset SVG chart geometry for fractional and 1-point timelines', () => {
    const emptyModel = computeResultChartModel([]);
    expect(emptyModel.points).toHaveLength(0);
    expect(emptyModel.wpmPath).toBe('');

    const singleModel = computeResultChartModel([
      { second: 0.5, wpm: 45, rawWpm: 60, errors: 1 },
    ]);
    expect(singleModel.points).toHaveLength(1);
    expect(singleModel.errorPoints).toHaveLength(1);
    expect(singleModel.xTicks[0]?.label).toBe('0.5s');
    expect(singleModel.wpmPath).not.toContain('NaN');

    const fractionalModel = computeResultChartModel([
      { second: 1, wpm: 40, rawWpm: 50, errors: 1 },
      { second: 2, wpm: 55, rawWpm: 62, errors: 0 },
      { second: 2.4, wpm: 58, rawWpm: 68, errors: 1 },
    ]);
    expect(fractionalModel.totalErrors).toBe(2);
    expect(fractionalModel.points[0]!.x).toBeGreaterThanOrEqual(fractionalModel.padding.left + 8);
    expect(fractionalModel.points[2]!.x).toBeLessThanOrEqual(
      fractionalModel.padding.left + fractionalModel.plotWidth - 8,
    );
    expect(fractionalModel.xTicks[fractionalModel.xTicks.length - 1]?.label).toBe('2.4s');
    expect(fractionalModel.wpmPath).not.toContain('NaN');
    expect(findClosestPointIndex(fractionalModel.points, 680)).toBe(2);
    expect(computeTooltipPlacement(650, 720)).toEqual({
      leftPercent: (650 / 720) * 100,
      transform: 'translateX(calc(-100% - 12px))',
      edge: 'end',
    });
    expect(computeTooltipPlacement(60, 720)).toEqual({
      leftPercent: (60 / 720) * 100,
      transform: 'translateX(12px)',
      edge: 'start',
    });
  });

  it('renders wider max-w-6xl unified stage, single Repeat Test button, non-wrapping Characters, and consistent Time label', async () => {
    // 1. Empty state when no result exists
    const emptyRender = render(ResultView, { uuid: null });
    expect(emptyRender.container.querySelector('[data-result-empty="true"]')).not.toBeNull();
    expect(emptyRender.getByText('No test result to display')).toBeTruthy();
    cleanup();

    // 2. Full completed quote with long URL + PB + errors
    const longSource =
      'George Orwell, Nineteen Eighty-Four (1949), Bagian Satu, Bab I - https://orwell.ru/library/novels/1984/english/en_p1c1';
    typingStore.setSpeedUnit('cpm');
    typingStore.setLastResult(
      makeSampleResult({
        config: {
          mode: 'quote',
          language: 'indonesian',
          difficulty: 'expert',
        },
      }),
    );
    typingStore.setLastResultContext({
      quoteSource: longSource,
      customTextTitle: '',
      customTimeLimit: null,
      saveStatus: 'saved',
      isPersonalBest: true,
    });

    const rendered = render(ResultView, { uuid: null });
    expect(rendered.container.querySelector('.max-w-6xl')).not.toBeNull();
    expect(rendered.container.querySelector('.my-auto')).not.toBeNull();
    expect(rendered.container.querySelector('[data-result-stage="true"]')).not.toBeNull();
    expect(rendered.container.querySelector('[data-result-pb="true"]')).not.toBeNull();

    const attrEl = rendered.container.querySelector('[data-result-attribution="true"]');
    expect(attrEl?.textContent).toContain(longSource);
    expect(attrEl?.className).not.toContain('truncate');
    expect(attrEl?.className).toContain('break-words');

    // Only single Repeat Test action button (no Next Test or History buttons)
    expect(rendered.getByRole('button', { name: 'Repeat Test' })).toBeTruthy();
    expect(rendered.queryByRole('button', { name: /Next Test/i })).toBeNull();
    expect(rendered.queryByRole('button', { name: /History/i })).toBeNull();

    // Telemetry strip: non-wrapping Characters row, explicit WCAG 1.4.1 legend & consistent Time label
    const charsRow = rendered.container.querySelector('[data-result-characters-row="true"]');
    expect(charsRow?.className).toContain('whitespace-nowrap');
    expect(charsRow?.querySelectorAll('.rounded-full')).toHaveLength(0);
    expect(rendered.getByText('Correct / Incorrect / Extra / Missed')).toBeTruthy();
    expect(rendered.getByText('Time')).toBeTruthy();
    expect(rendered.queryByText('TIME')).toBeNull();
    expect(rendered.getByText('139 / 146 keys')).toBeTruthy();

    // Chart controls use aria-pressed and min-h-[44px]
    const chartButtons = rendered.container.querySelectorAll('[data-result-chart="true"] button');
    expect(chartButtons).toHaveLength(3);
    for (const btn of chartButtons) {
      expect(btn.getAttribute('aria-pressed')).toBe('true');
      expect(btn.className).toContain('min-h-[44px]');
    }

    // Chart uses semantic status-red error markers, never dead ios-red
    const chartMarkers = rendered.container.querySelector('[data-chart-error-markers="true"]');
    expect(chartMarkers?.innerHTML).toContain('fill-status-red');
    expect(chartMarkers?.innerHTML).not.toContain('ios-red');
    cleanup();

    // 3. Chart keyboard scrub works cleanly
    const chartRender = render(ResultChart, {
      data: [
        { second: 1, wpm: 50, rawWpm: 60, errors: 0 },
        { second: 2.4, wpm: 58, rawWpm: 70, errors: 1 },
      ],
      unit: 'WPM',
    });
    const chartRegion = chartRender.getByRole('slider', { name: 'Speed & Accuracy Trajectory' });
    await fireEvent.keyDown(chartRegion, { key: 'ArrowRight' });
    await fireEvent.keyDown(chartRegion, { key: 'ArrowRight' });
    const tooltip = chartRender.container.querySelector('[data-chart-tooltip="true"]');
    expect(tooltip?.textContent).toContain('2.4s');
    expect(tooltip?.textContent).toContain('1 err');
  });

  it('passes strict anti-AI-slop source audit across all result module files', () => {
    const files = [
      'src/lib/modules/result/types/result-ui.types.ts',
      'src/lib/modules/result/logic/result-layout-policy.ts',
      'src/lib/modules/result/logic/result-presenter.ts',
      'src/lib/modules/result/logic/result-chart-math.ts',
      'src/lib/modules/result/controllers/result.controller.svelte.ts',
      'src/lib/modules/result/components/ResultView.svelte',
      'src/lib/modules/result/components/ResultHeader.svelte',
      'src/lib/modules/result/components/ResultHeroSummary.svelte',
      'src/lib/modules/result/components/ResultChart.svelte',
      'src/lib/modules/result/components/ResultChartControls.svelte',
      'src/lib/modules/result/components/ResultTelemetryStrip.svelte',
      'src/lib/modules/result/components/ResultActions.svelte',
      'src/lib/modules/result/components/ResultEmptyState.svelte',
    ];

    for (const relPath of files) {
      assertResultAntiSlopSource(readRepoFile(relPath), relPath);
    }

    const appPageSource = readRepoFile('src/lib/shared/ui/AppPage.svelte');
    expect(appPageSource).toContain("verticalAlign = 'start'");
    expect(appPageSource).toContain("verticalAlign === 'center' ? 'my-auto' : ''");
    expect(appPageSource).toContain('min-h-full');

    const chartSource = readRepoFile('src/lib/modules/result/components/ResultChart.svelte');
    expect(chartSource).not.toMatch(/<text[\s\S]*?text-xs/);
  });
});
