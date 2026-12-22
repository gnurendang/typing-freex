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
  import type {
    FingerGroupId,
    FingerTelemetryMetric,
    HandBalanceSummary,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppCard } from '#lib/shared/ui/index.js';
  import { buildFingerChartViewModels } from '../../logic/typing-meter-presenter.js';
  import { resolveBarColorClass } from './typing-meter-ui-utils.js';

  interface Props {
    fingers: readonly FingerTelemetryMetric[];
    handBalance: HandBalanceSummary;
    selectedFingerGroup: FingerGroupId | null;
    onselectfinger: (fingerGroup: FingerGroupId) => void;
  }

  let {
    fingers,
    handBalance,
    selectedFingerGroup,
    onselectfinger,
  }: Props = $props();

  const { t } = useI18n();

  const vm = $derived(buildFingerChartViewModels(fingers, handBalance));
</script>

<AppCard padding="p-4 sm:p-5" class="h-full [contain:layout_style]">
  <div class="flex flex-col h-full justify-between gap-4">
    <div class="flex flex-wrap items-baseline justify-between gap-2.5 pb-3 border-b border-tt-separator/35">
      <div class="min-w-0 flex-1">
        <h2 class="text-base font-bold text-tt-text">
          {t('learning.typingMeter.fingersTitle')}
        </h2>
        <p class="text-[0.8125rem] text-tt-text-secondary mt-0.5 leading-snug">
          {t('learning.typingMeter.fingersSubtitle')}
        </p>
      </div>
      <p class="text-[0.8125rem] text-tt-text-secondary shrink-0">
        {t('learning.typingMeter.clickToFilterHint')}
      </p>
    </div>

    <p class="md:hidden text-[0.8125rem] text-tt-text-secondary">
      {t('learning.typingMeter.mobileScrollHint')}
    </p>

    <div class="overflow-x-auto py-1">
      <div class="min-w-[540px] grid grid-cols-9 gap-1.5 sm:gap-2">
        {#each vm.columns as col (col.fingerGroup)}
          {@const isSelected = selectedFingerGroup === col.fingerGroup}
          <button
            type="button"
            aria-pressed={isSelected}
            aria-label={t('learning.typingMeter.fingerColumnAria', {
              finger: t(`learning.typingMeter.fingerFull.${col.fingerGroup}`),
              score: col.ariaScore,
            })}
            class={[
              'min-h-[44px] rounded-xl px-1 py-2.5 flex flex-col items-center gap-1.5 cursor-pointer select-none border motion-safe:transition-[background-color,border-color] duration-150',
              isSelected
                ? 'bg-tt-surface-elevated border-tt-primary'
                : 'bg-tt-surface-2 border-transparent hover:bg-tt-surface-3/70',
            ].join(' ')}
            onclick={() => onselectfinger(col.fingerGroup)}
          >
            <span class="text-[0.8125rem] font-mono font-bold tabular-nums text-tt-text leading-none">
              {col.scoreText}
            </span>

            <!-- Vertical GPU scaleY bar -->
            <div class="h-24 w-full max-w-[30px] rounded-lg bg-tt-surface overflow-hidden flex items-end border border-tt-separator/30">
              {#if col.scaleRatio > 0}
                <div
                  class={['w-full h-full origin-bottom motion-safe:transition-transform duration-200', resolveBarColorClass(col.tier)].join(' ')}
                  style="transform: scaleY({col.scaleRatio});"
                ></div>
              {:else}
                <div class="w-full h-[2px] bg-tt-separator/70" aria-hidden="true"></div>
              {/if}
            </div>

            <span class="text-[0.8125rem] font-semibold text-tt-text leading-tight text-center">
              {t(`learning.typingMeter.fingerShort.${col.fingerGroup}`)}
            </span>
            <span class="text-[0.8125rem] font-mono tabular-nums text-tt-text-secondary leading-none">
              {col.latencyText}
            </span>
            <span class="text-[0.8125rem] font-mono tabular-nums text-tt-text-secondary leading-none">
              {col.accuracyText}
            </span>
          </button>
        {/each}
      </div>
    </div>

    <!-- Flat 1px-Divided Left vs Right Hand Biomechanical Symmetry Strip -->
    <div class="pt-3 border-t border-tt-separator/35 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-tt-separator/35">
      {#each vm.hands as hand (hand.side)}
        <div class="py-2 sm:py-0 sm:px-3.5 first:pt-0 sm:first:pl-0 last:pb-0 sm:last:pr-0 flex items-center justify-between gap-2 text-[0.8125rem]">
          <span class="font-semibold text-tt-text">
            {t(hand.labelKey)}
          </span>
          <span class="font-mono tabular-nums text-tt-text-secondary">
            {hand.metricText}
          </span>
        </div>
      {/each}
    </div>
  </div>
</AppCard>
