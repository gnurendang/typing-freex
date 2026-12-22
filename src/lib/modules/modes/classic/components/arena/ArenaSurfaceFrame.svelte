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
  import type { Snippet } from 'svelte';
  import { ArrowsClockwise } from 'phosphor-svelte';
  import { AppCard } from '#lib/shared/ui/index.js';
  import LiveStats from '#lib/modules/typing-shared/components/LiveStats.svelte';
  import ArenaStatusBar from './ArenaStatusBar.svelte';
  import ArenaCapsLockBanner from './ArenaCapsLockBanner.svelte';
  import ArenaFocusOverlay from './ArenaFocusOverlay.svelte';
  import ArenaCardlessHeader from './ArenaCardlessHeader.svelte';
  import type { ArenaLayoutDensity } from '@/core/classic';
  import type {
    ArenaCardlessHeaderViewModel,
    ArenaSurfaceVariant,
  } from '#lib/modules/modes/classic/types/arena-ui.types.js';

  interface Props {
    variant: ArenaSurfaceVariant;
    density: ArenaLayoutDensity;
    surfaceSlotMinHeightPx?: number;
    mode: string;
    difficulty: string;
    customText: string | null;
    customTextTitle: string | null;
    customTimeLimit: number | null;
    isSelectingCustomText: boolean;
    isRunning: boolean;
    showLiveStats: boolean;
    showFocusOverlay: boolean;
    capsLockVisible: boolean;
    remainingWordsCount: string | null | undefined;
    quoteWordsCount: string | null | undefined;
    zenSpacesCount: number;
    timeRemainingSeconds: number;
    speedDisplay: string;
    accuracyDisplay: string;
    cardlessHeaderVm: ArenaCardlessHeaderViewModel;
    changeTextLabel: string;
    restartLabel: string;
    difficultyLabel: string | null;
    onOpenCustomTextSelector: () => void;
    onRefocus: () => void;
    onRestart: () => void;
    children?: Snippet;
  }

  let {
    variant,
    density,
    surfaceSlotMinHeightPx,
    mode,
    difficulty,
    customText,
    customTextTitle,
    customTimeLimit,
    isSelectingCustomText,
    isRunning,
    showLiveStats,
    showFocusOverlay,
    capsLockVisible,
    remainingWordsCount,
    quoteWordsCount,
    zenSpacesCount,
    timeRemainingSeconds,
    speedDisplay,
    accuracyDisplay,
    cardlessHeaderVm,
    changeTextLabel,
    restartLabel,
    difficultyLabel,
    onOpenCustomTextSelector,
    onRefocus,
    onRestart,
    children,
  }: Props = $props();
</script>

{#if variant === 'card'}
  <AppCard
    class={[
      'w-full relative !m-0 transition-[border-color,box-shadow] duration-150 z-10 bg-tt-surface shadow-sm',
      density === 'compact' ? 'min-h-0' : 'min-h-[140px] sm:min-h-[160px]',
    ].join(' ')}
    padding="p-0 flex flex-col justify-between"
    style="contain: layout style;"
  >
    <ArenaStatusBar
      {mode}
      {difficulty}
      {customText}
      {customTextTitle}
      {customTimeLimit}
      {isSelectingCustomText}
      {isRunning}
      {density}
      {remainingWordsCount}
      {quoteWordsCount}
      {zenSpacesCount}
      {timeRemainingSeconds}
      {onOpenCustomTextSelector}
    />

    <ArenaCapsLockBanner visible={capsLockVisible} />

    {@render children?.()}

    <ArenaFocusOverlay visible={showFocusOverlay} {onRefocus} />

    {#if showLiveStats && (mode !== 'custom' || Boolean(customText)) && !isSelectingCustomText}
      <LiveStats
        speed={speedDisplay}
        accuracy={accuracyDisplay}
        {isRunning}
        compact={density !== 'spacious'}
      />
    {/if}
  </AppCard>
{:else}
  <div
    class={[
      'w-full relative z-10 flex flex-col',
      surfaceSlotMinHeightPx ? 'justify-between' : '',
    ].filter(Boolean).join(' ')}
    data-arena-surface="cardless"
    style="contain: layout style;"
    style:min-height={surfaceSlotMinHeightPx ? `${surfaceSlotMinHeightPx}px` : undefined}
  >
    <ArenaCardlessHeader
      vm={cardlessHeaderVm}
      {density}
      {isRunning}
      {changeTextLabel}
      {restartLabel}
      {difficultyLabel}
      {onOpenCustomTextSelector}
      {onRestart}
    />

    <ArenaCapsLockBanner visible={capsLockVisible} compactTop={true} />

    <div
      class={[
        'relative w-full',
        surfaceSlotMinHeightPx ? 'flex-1 flex flex-col justify-center' : '',
      ].filter(Boolean).join(' ')}
    >
      {@render children?.()}
      <ArenaFocusOverlay visible={showFocusOverlay} {onRefocus} />
    </div>

    {#if cardlessHeaderVm.showRestartButton && cardlessHeaderVm.restartPlacement !== 'header_right'}
      <div
        class={[
          'flex items-center justify-center',
          density === 'compact' ? 'pt-0.5' : 'pt-1.5',
        ].join(' ')}
      >
        <button
          type="button"
          tabindex={-1}
          class={[
            'min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2/45 motion-safe:transition-[color,background-color,opacity] duration-150 cursor-pointer select-none',
            isRunning ? 'opacity-20 hover:opacity-100 focus-visible:opacity-100' : 'opacity-100',
          ].join(' ')}
          title={restartLabel}
          aria-label={restartLabel}
          onclick={(e) => {
            e.stopPropagation();
            onRestart();
          }}
        >
          <ArrowsClockwise class="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    {/if}
  </div>
{/if}
