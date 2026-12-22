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
  import { ArrowsClockwise, BookOpen, Globe } from 'phosphor-svelte';
  import type { ArenaCardlessHeaderViewModel } from '#lib/modules/modes/classic/types/arena-ui.types.js';
  import type { ArenaLayoutDensity } from '@/core/classic';

  interface Props {
    vm: ArenaCardlessHeaderViewModel;
    density: ArenaLayoutDensity;
    isRunning?: boolean;
    changeTextLabel: string;
    restartLabel?: string;
    difficultyLabel: string | null;
    onOpenCustomTextSelector: () => void;
    onRestart?: () => void;
  }

  let {
    vm,
    density,
    isRunning = false,
    changeTextLabel,
    restartLabel = '',
    difficultyLabel,
    onOpenCustomTextSelector,
    onRestart,
  }: Props = $props();
</script>

<div
  class={[
    'grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:px-6 select-none',
    vm.restartPlacement === 'header_right'
      ? 'min-h-[44px]'
      : density === 'compact'
        ? 'min-h-[32px]'
        : 'min-h-[36px]',
  ].join(' ')}
>
  <!-- Left: Crisp live countdown/progress & optional inline telemetry (zero pill boxes) -->
  <div class="justify-self-start flex items-baseline gap-2.5 min-w-0">
    {#if vm.showPrimaryCounter}
      <span
        class="text-lg sm:text-xl font-mono font-semibold text-tt-primary tabular-nums leading-none"
      >
        {vm.primaryCounterText}
      </span>

      {#if vm.showInlineLiveStats}
        <span
          class="text-[13px] font-mono text-tt-text-secondary tabular-nums whitespace-nowrap"
        >
          {vm.speedText} {vm.speedUnitLabel} · {vm.accuracyText}
        </span>
      {/if}
    {/if}
  </div>

  <!-- Center: Calm language / custom passage indicator (dims cleanly while typing) -->
  <div
    class={[
      'justify-self-center flex items-center gap-2 min-w-0 motion-safe:transition-opacity duration-150',
      vm.showPrimaryCounter
        ? 'opacity-20 hover:opacity-100 focus-within:opacity-100'
        : 'opacity-100',
    ].join(' ')}
  >
    {#if vm.isCustomPassageActionable}
      <button
        type="button"
        tabindex={-1}
        class="min-h-[44px] inline-flex items-center gap-1.5 px-2.5 rounded-lg text-[13px] font-medium text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2/45 motion-safe:transition-[color,background-color] duration-150 cursor-pointer select-none"
        title={changeTextLabel}
        aria-label={changeTextLabel}
        onclick={(e) => {
          e.stopPropagation();
          onOpenCustomTextSelector();
        }}
      >
        <BookOpen class="w-4 h-4 text-tt-primary shrink-0" aria-hidden="true" />
        <span class="max-w-[160px] sm:max-w-[260px] truncate">{vm.contextLabel}</span>
        <ArrowsClockwise class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      </button>
    {:else}
      <div
        class="inline-flex items-center gap-1.5 text-[13px] font-mono text-tt-text-secondary pointer-events-none"
      >
        {#if vm.showGlobeIcon}
          <Globe class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {/if}
        <span>{vm.contextLabel}</span>
      </div>
    {/if}

    {#if vm.difficultyAccent && difficultyLabel}
      <span
        class={[
          'text-[13px] font-mono font-semibold pointer-events-none',
          vm.difficultyAccent === 'master' ? 'text-status-red' : 'text-status-orange',
        ].join(' ')}
      >
        · {difficultyLabel}
      </span>
    {/if}
  </div>

  <!-- Right: Restart button when compact assist parity is active, else symmetry spacer -->
  <div
    class="justify-self-end flex items-center"
    aria-hidden={vm.restartPlacement !== 'header_right' ? 'true' : undefined}
  >
    {#if vm.showRestartButton && vm.restartPlacement === 'header_right' && onRestart}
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
    {/if}
  </div>
</div>
