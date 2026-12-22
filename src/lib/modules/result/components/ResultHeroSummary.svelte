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
  import { Crown } from 'phosphor-svelte';
  import type { ResultHeroViewModel } from '../types/result-ui.types.js';

  interface Props {
    hero: ResultHeroViewModel;
    hasChart?: boolean;
  }

  let { hero, hasChart = false }: Props = $props();
</script>

<div
  class={[
    'flex flex-row md:flex-col items-baseline md:items-start justify-between md:justify-center gap-6 md:gap-5',
    hasChart
      ? 'pb-4 border-b md:pb-0 md:border-b-0 md:border-r md:pr-6 border-tt-separator/35'
      : 'text-center md:items-center',
  ].join(' ')}
  data-result-hero="true"
>
  <!-- Primary Speed Metric -->
  <div class="space-y-1">
    <div class="text-sm font-semibold text-tt-text-secondary">
      {hero.speedUnitLabel}
    </div>
    <div
      class="text-5xl sm:text-6xl font-extrabold tracking-tight text-tt-result-speed-fg tabular-nums leading-none"
      data-testid="result-hero-speed"
    >
      {hero.netSpeed}
    </div>
    {#if hero.isPersonalBest}
      <div
        class="inline-flex items-center gap-1.5 pt-1 text-[0.8125rem] font-semibold text-tt-result-speed-fg"
        data-result-pb="true"
        role="status"
      >
        <Crown class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
        <span>{hero.personalBestLabel}</span>
      </div>
    {/if}
  </div>

  <!-- Secondary Hero Metric: Accuracy -->
  <div class={['space-y-1', hasChart ? 'text-right md:text-left' : 'text-center'].join(' ')}>
    <div class="text-sm font-semibold text-tt-text-secondary">
      {hero.accuracyLabel}
    </div>
    <div
      class="text-4xl sm:text-5xl font-bold tracking-tight text-tt-text tabular-nums leading-none"
      data-testid="result-hero-accuracy"
    >
      {hero.accuracyText}
    </div>
  </div>
</div>
