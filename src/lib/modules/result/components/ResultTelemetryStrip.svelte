<!--
  Typing FreeX — Offline Typing Test Engine
  Copyright (C) 2026 Typing FreeX Contributors

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU Affero General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU Affero General Public License for more details.

  You should have received a copy of the GNU Affero General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { ResultTelemetryViewModel } from '../types/result-ui.types.js';

  interface Props {
    telemetry: ResultTelemetryViewModel;
  }

  let { telemetry }: Props = $props();
  const { t } = useI18n();
</script>

<section
  class="rounded-2xl bg-tt-surface border border-tt-separator/45 divide-y lg:divide-y-0 lg:divide-x divide-tt-separator/35 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.15fr_0.95fr_1.5fr_0.9fr_0.95fr]"
  aria-label={t('result.characters')}
  data-result-telemetry="true"
>
  <!-- 1. Test Type -->
  <div class="px-4 py-3.5 flex flex-col justify-between gap-1">
    <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
      {t('result.testType')}
    </span>
    <span class="text-lg font-bold text-tt-text leading-snug">
      {telemetry.testTypePrimary}
    </span>
    {#if telemetry.testTypeSecondary}
      <span class="text-[0.8125rem] text-tt-text-secondary">
        {telemetry.testTypeSecondary}
      </span>
    {/if}
  </div>

  <!-- 2. Raw Speed -->
  <div class="px-4 py-3.5 flex flex-col justify-between gap-1">
    <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
      {t('result.rawSpeedLabel')} ({telemetry.rawSpeedUnitLabel})
    </span>
    <span class="text-xl font-bold text-tt-text tabular-nums leading-snug">
      {telemetry.rawSpeedValue}
    </span>
    <span class="text-[0.8125rem] text-tt-text-secondary tabular-nums">
      {telemetry.rawKeystrokeRatioText}
    </span>
  </div>

  <!-- 3. Characters Breakdown (Single-Line Non-Wrapping + Keystroke Reconciliation) -->
  <div class="px-4 py-3.5 flex flex-col justify-between gap-1 sm:col-span-2 lg:col-span-1">
    <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
      {t('result.characters')}
    </span>
    <div
      class="flex items-center gap-x-2 text-lg font-bold tabular-nums leading-snug whitespace-nowrap"
      data-result-characters-row="true"
      title={`${t('result.correct')} / ${t('result.incorrect')} / ${t('result.extra')} / ${t('result.missed')}`}
    >
      <span class="inline-flex items-center gap-1.5 text-tt-text">
        <span class="w-2 h-2 rounded-full bg-tt-success shrink-0" aria-hidden="true"></span>
        <span>{telemetry.chars.correct}</span>
      </span>
      <span class="text-tt-text-secondary" aria-hidden="true">/</span>
      <span class="inline-flex items-center gap-1.5 text-tt-text">
        <span class="w-2 h-2 rounded-full bg-tt-incorrect shrink-0" aria-hidden="true"></span>
        <span>{telemetry.chars.incorrect}</span>
      </span>
      <span class="text-tt-text-secondary" aria-hidden="true">/</span>
      <span class="inline-flex items-center gap-1.5 text-tt-text">
        <span class="w-2 h-2 rounded-full bg-tt-extra shrink-0" aria-hidden="true"></span>
        <span>{telemetry.chars.extra}</span>
      </span>
      <span class="text-tt-text-secondary" aria-hidden="true">/</span>
      <span class="inline-flex items-center gap-1.5 text-tt-text">
        <span class="w-2 h-2 rounded-full bg-tt-untyped shrink-0" aria-hidden="true"></span>
        <span>{telemetry.chars.missed}</span>
      </span>
    </div>
    <span class="text-[0.8125rem] text-tt-text-secondary tabular-nums">
      {telemetry.chars.keystrokeMistakes > 0
        ? t('result.keystrokeMistakes', { count: telemetry.chars.keystrokeMistakes })
        : t('result.keystrokeClean')}
    </span>
  </div>

  <!-- 4. Consistency -->
  <div class="px-4 py-3.5 flex flex-col justify-between gap-1">
    <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
      {t('result.consistency')}
    </span>
    <span class="text-xl font-bold text-tt-text tabular-nums leading-snug">
      {telemetry.consistencyText}
    </span>
    <span class="text-[0.8125rem] text-tt-text-secondary">
      {telemetry.consistencySubtext}
    </span>
  </div>

  <!-- 5. Time & Latency -->
  <div class="px-4 py-3.5 flex flex-col justify-between gap-1">
    <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
      {telemetry.timeLabel}
    </span>
    <span class="text-xl font-bold text-tt-text tabular-nums leading-snug">
      {telemetry.durationText}
    </span>
    <span class="text-[0.8125rem] text-tt-text-secondary tabular-nums">
      {telemetry.latencySubtext}
    </span>
  </div>
</section>
