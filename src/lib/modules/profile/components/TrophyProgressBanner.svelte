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
  /**
   * Shared Trophy Progress Banner (Stage 4 UNIX Pipeline)
   * Flat Layer 2 summary card with solid semantic GPU-only scaleX progress bar,
   * tabular-nums metrics, and zero rainbow gradients or ALL CAPS eyebrow kickers.
   */
  import type { Snippet } from 'svelte';
  import { AppCard } from '#lib/shared/ui/index.js';
  import { Trophy } from 'phosphor-svelte';
  import type { TrophyProgressSummaryViewModel } from '../types/profile-ui.types';

  interface Props {
    heading: string;
    summary: TrophyProgressSummaryViewModel;
    countLabel: string;
    displayMode?: 'percent-first' | 'count-first';
    masteredLabel?: string | null;
    showProgressBar?: boolean;
    actionsSlot?: Snippet;
  }

  let {
    heading,
    summary,
    countLabel,
    displayMode = 'percent-first',
    masteredLabel = null,
    showProgressBar = true,
    actionsSlot,
  }: Props = $props();

  const isComplete = $derived(summary.percent >= 100);
</script>

<AppCard padding="p-5 sm:p-6">
  <div class="flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h2 class="text-[0.8125rem] font-semibold text-tt-text-secondary">
          {heading}
        </h2>

        {#if displayMode === 'percent-first'}
          <div class="flex items-baseline gap-2.5 flex-wrap">
            <span class="text-2xl sm:text-3xl font-bold tabular-nums text-tt-text">
              {summary.percent}%
            </span>
            <span class="text-sm font-medium tabular-nums text-tt-text-secondary">
              {summary.unlockedCount.toLocaleString()} / {summary.totalCount.toLocaleString()} {countLabel}
            </span>
          </div>
        {:else}
          <div class="flex items-baseline gap-2.5 flex-wrap">
            <span class="text-2xl sm:text-3xl font-bold tabular-nums text-tt-text">
              {summary.unlockedCount.toLocaleString()} / {summary.totalCount.toLocaleString()}
            </span>
            <span class="text-sm font-medium text-tt-text-secondary">
              {countLabel}
            </span>
            <span class="text-sm font-semibold tabular-nums text-tt-text-accent">
              ({summary.percent}%)
            </span>
          </div>
        {/if}
      </div>

      {#if actionsSlot}
        <div class="self-start sm:self-center shrink-0">
          {@render actionsSlot()}
        </div>
      {:else if masteredLabel}
        <div
          role="status"
          class="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold tabular-nums text-tt-success"
        >
          <Trophy class="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{masteredLabel}</span>
        </div>
      {/if}
    </div>

    {#if showProgressBar}
      <div
        class="w-full h-2 rounded-full bg-tt-surface-2 overflow-hidden"
        role="progressbar"
        aria-valuenow={summary.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="{heading} {summary.percent}%"
      >
        <div
          class="w-full h-full rounded-full origin-left motion-safe:transition-transform duration-200 {isComplete
            ? 'bg-tt-success'
            : 'bg-tt-primary'}"
          style="transform: scaleX({summary.ratio});"
        ></div>
      </div>
    {/if}
  </div>
</AppCard>
