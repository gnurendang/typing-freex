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
  import { RESULT_TELEMETRY_GRID } from '../logic/result-layout-policy.js';
  import type { ResultTelemetryViewModel } from '../types/result-ui.types.js';

  interface Props {
    telemetry: ResultTelemetryViewModel;
  }

  let { telemetry }: Props = $props();
  const { t } = useI18n();
</script>

<section
  class={[
    'rounded-2xl bg-tt-surface border border-tt-separator/45 divide-y lg:divide-y-0 lg:divide-x divide-tt-separator/35 grid',
    RESULT_TELEMETRY_GRID,
  ].join(' ')}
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

  <!-- 3. Characters Breakdown (WCAG 1.4.1 Explicit Legend + Single-Line Values) -->
  <div class="px-4 py-3.5 flex flex-col justify-between gap-1 sm:col-span-2 lg:col-span-1">
    <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
      {t('result.characters')}
    </span>
    <div
      role="group"
      class="flex items-center gap-x-2 text-lg font-bold tabular-nums leading-snug whitespace-nowrap"
      data-result-characters-row="true"
      aria-label={`${t('result.correct')} ${telemetry.chars.correct}, ${t('result.incorrect')} ${telemetry.chars.incorrect}, ${t('result.extra')} ${telemetry.chars.extra}, ${t('result.missed')} ${telemetry.chars.missed}`}
    >
      <span class="text-tt-result-correct-fg">{telemetry.chars.correct}</span>
      <span class="text-tt-text-secondary font-normal" aria-hidden="true">/</span>
      <span class={telemetry.chars.incorrect > 0 ? 'text-tt-result-error-fg' : 'text-tt-text-secondary'}>
        {telemetry.chars.incorrect}
      </span>
      <span class="text-tt-text-secondary font-normal" aria-hidden="true">/</span>
      <span class={telemetry.chars.extra > 0 ? 'text-tt-result-extra-fg' : 'text-tt-text-secondary'}>
        {telemetry.chars.extra}
      </span>
      <span class="text-tt-text-secondary font-normal" aria-hidden="true">/</span>
      <span class="text-tt-text-secondary">{telemetry.chars.missed}</span>
    </div>
    <span class="text-[0.8125rem] text-tt-text-secondary tabular-nums">
      {telemetry.charLegendText}
    </span>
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
