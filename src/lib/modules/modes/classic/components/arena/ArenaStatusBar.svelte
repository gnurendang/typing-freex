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
  import { ArrowsClockwise, BookOpen } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    mode: string;
    difficulty: string;
    customText: string | null;
    customTextTitle: string | null;
    customTimeLimit: number | null;
    isSelectingCustomText: boolean;
    isRunning: boolean;
    density: 'compact' | 'balanced' | 'spacious';
    remainingWordsCount: string | null | undefined;
    quoteWordsCount: string | null | undefined;
    zenSpacesCount: number;
    timeRemainingSeconds: number;
    onOpenCustomTextSelector: () => void;
  }

  let {
    mode,
    difficulty,
    customText,
    customTextTitle,
    customTimeLimit,
    isSelectingCustomText,
    isRunning,
    density,
    remainingWordsCount,
    quoteWordsCount,
    zenSpacesCount,
    timeRemainingSeconds,
    onOpenCustomTextSelector,
  }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class={[
    'flex items-center justify-between select-none border-b border-tt-separator/30 font-mono text-xs',
    density === 'compact'
      ? 'px-4 sm:px-6 py-1.5'
      : density === 'balanced'
        ? 'px-4 sm:px-6 py-2'
        : 'px-4 sm:px-6 py-2.5 sm:py-3',
  ].join(' ')}
>
  <div class="flex items-center gap-2 text-tt-text-secondary">
    <span
      class="inline-block w-1.5 h-1.5 rounded-full {isRunning
        ? 'bg-status-green'
        : 'bg-tt-text-secondary/40'}"
    ></span>
    <span class="uppercase tracking-wider font-semibold text-[11px]">{mode}</span>
    {#if mode !== 'zen' && difficulty !== 'normal'}
      <span class="text-tt-separator/80">·</span>
      <span
        class="uppercase tracking-wider font-semibold text-[11px] {difficulty === 'master'
          ? 'text-status-red'
          : 'text-status-orange'}"
      >
        {difficulty}
      </span>
    {/if}

    <!-- Custom Mode Active Passage Interactive Pill (Click to switch passage) -->
    {#if mode === 'custom' && customText && !isSelectingCustomText}
      <span class="text-tt-separator/80">·</span>
      <button
        type="button"
        class="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-tt-surface-2/70 hover:bg-tt-surface-2 border border-tt-separator/40 hover:border-tt-primary/50 text-tt-text transition-[background-color,border-color,color] duration-150 cursor-pointer text-xs font-sans font-medium group select-none"
        title={t('arena.changeText')}
        onclick={(e) => {
          e.stopPropagation();
          onOpenCustomTextSelector();
        }}
      >
        <BookOpen class="w-3.5 h-3.5 text-tt-primary shrink-0" />
        <span class="truncate max-w-[140px] sm:max-w-[220px] font-semibold">
          {customTextTitle}
        </span>
        <ArrowsClockwise
          class="w-3 h-3 text-tt-text-secondary group-hover:text-tt-primary transition-colors shrink-0"
        />
      </button>
    {/if}
  </div>

  <!-- Timer / Words Progress KPI -->
  {#if (mode !== 'custom' || Boolean(customText)) && !isSelectingCustomText}
    <div class="flex items-center gap-2">
      {#if mode === 'words' && remainingWordsCount != null}
        <div class="flex items-center gap-1.5">
          <span class="text-[10px] uppercase font-semibold text-tt-text-secondary tracking-wider">
            {t('arena.kpiWords')}
          </span>
          <span
            class="text-xs font-bold text-tt-text tabular-nums px-2 py-0.5 rounded-md bg-tt-surface-2 border border-tt-separator/40"
          >
            {remainingWordsCount}
          </span>
        </div>
      {/if}

      {#if (mode === 'quote' || mode === 'tech') && quoteWordsCount != null}
        <div class="flex items-center gap-1.5 animate-fade-in">
          <span class="text-[10px] uppercase font-semibold text-tt-text-secondary tracking-wider">
            {t('arena.kpiWords')}
          </span>
          <span
            class="text-xs font-bold text-tt-text tabular-nums px-2 py-0.5 rounded-md bg-tt-surface-2 border border-tt-separator/40"
          >
            {quoteWordsCount}
          </span>
        </div>
      {/if}

      {#if mode === 'zen'}
        <div class="flex items-center gap-1.5 animate-fade-in">
          <span class="text-[10px] uppercase font-semibold text-tt-text-secondary tracking-wider">
            {t('arena.kpiSpaces')}
          </span>
          <span
            class="text-xs font-bold text-tt-text tabular-nums px-2 py-0.5 rounded-md bg-tt-surface-2 border border-tt-separator/40"
          >
            {zenSpacesCount}
          </span>
        </div>
      {/if}

      <div class="flex items-center gap-1.5">
        <span class="text-[10px] uppercase font-semibold text-tt-text-secondary tracking-wider">
          {mode === 'time' || (mode === 'custom' && !!customTimeLimit)
            ? t('arena.kpiRemaining')
            : t('arena.kpiElapsed')}
        </span>
        <span
          class="text-xs font-bold text-tt-text tabular-nums px-2 py-0.5 rounded-md bg-tt-surface-2 border border-tt-separator/40"
        >
          {timeRemainingSeconds}s
        </span>
      </div>
    </div>
  {/if}
</div>
