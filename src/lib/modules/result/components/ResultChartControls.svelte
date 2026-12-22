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

  interface Props {
    unit: string;
    totalErrors: number;
    showWpm: boolean;
    showRaw: boolean;
    showErrors: boolean;
    ontogglewpm: () => void;
    ontoggleraw: () => void;
    ontoggleerrors: () => void;
  }

  let {
    unit,
    totalErrors,
    showWpm,
    showRaw,
    showErrors,
    ontogglewpm,
    ontoggleraw,
    ontoggleerrors,
  }: Props = $props();

  const { t } = useI18n();
</script>

<div class="flex flex-wrap items-center justify-between gap-2 mb-3">
  <div class="flex flex-wrap items-center gap-2">
    <!-- Net Speed Toggle -->
    <button
      type="button"
      aria-pressed={showWpm}
      title={t('result.chartToggleNet', {
        action: showWpm ? t('result.chartActionHide') : t('result.chartActionShow'),
      })}
      class={[
        'min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[0.8125rem] motion-safe:transition-[background-color,border-color,color] motion-safe:duration-150 cursor-pointer',
        showWpm
          ? 'bg-tt-surface-2 border-tt-separator/70 text-tt-result-speed-fg font-semibold'
          : 'bg-transparent border-tt-separator/45 text-tt-text-secondary hover:bg-tt-surface-2/60 line-through',
      ].join(' ')}
      onclick={ontogglewpm}
    >
      <span
        class={[
          'w-3.5 h-0.5 rounded-full inline-block shrink-0',
          showWpm ? 'bg-tt-result-speed-stroke' : 'bg-tt-text-secondary',
        ].join(' ')}
        aria-hidden="true"
      ></span>
      <span>{(unit || 'WPM').toLowerCase()}</span>
    </button>

    <!-- Raw Speed Toggle -->
    <button
      type="button"
      aria-pressed={showRaw}
      title={t('result.chartToggleRaw', {
        action: showRaw ? t('result.chartActionHide') : t('result.chartActionShow'),
      })}
      class={[
        'min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[0.8125rem] motion-safe:transition-[background-color,border-color,color] motion-safe:duration-150 cursor-pointer',
        showRaw
          ? 'bg-tt-surface-2 border-tt-separator/70 text-tt-text font-semibold'
          : 'bg-transparent border-tt-separator/45 text-tt-text-secondary hover:bg-tt-surface-2/60 line-through',
      ].join(' ')}
      onclick={ontoggleraw}
    >
      <span
        class={[
          'w-3.5 h-0 border-t-2 border-dashed inline-block shrink-0',
          showRaw ? 'border-tt-result-raw-stroke' : 'border-tt-text-secondary',
        ].join(' ')}
        aria-hidden="true"
      ></span>
      <span>{t('result.chartRawLabel')}</span>
    </button>

    <!-- Errors Toggle -->
    <button
      type="button"
      aria-pressed={showErrors}
      title={t('result.chartToggleErrors', {
        action: showErrors ? t('result.chartActionHide') : t('result.chartActionShow'),
      })}
      class={[
        'min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[0.8125rem] motion-safe:transition-[background-color,border-color,color] motion-safe:duration-150 cursor-pointer',
        showErrors
          ? 'bg-tt-surface-2 border-tt-separator/70 text-tt-result-error-fg font-semibold'
          : 'bg-transparent border-tt-separator/45 text-tt-text-secondary hover:bg-tt-surface-2/60 line-through',
      ].join(' ')}
      onclick={ontoggleerrors}
    >
      <span class="font-bold leading-none" aria-hidden="true">✕</span>
      <span class="tabular-nums">{t('result.chartErrorsLabel', { count: totalErrors })}</span>
    </button>
  </div>

  <span class="text-[0.8125rem] text-tt-text-secondary hidden lg:inline-block">
    {t('result.chartScrubHint')}
  </span>
</div>
