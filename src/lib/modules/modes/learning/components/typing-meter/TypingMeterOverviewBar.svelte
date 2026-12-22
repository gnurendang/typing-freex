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
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { KeyMasteryTier, TypingMeterOverview } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppCard } from '#lib/shared/ui/index.js';
  import { CheckCircle, CircleDashed, Clock, MinusCircle, Pulse, Target, XCircle } from 'phosphor-svelte';
  import { buildTypingMeterOverviewViewModel } from '../../logic/typing-meter-presenter.js';
  import { resolveBarColorClass } from './typing-meter-ui-utils.js';

  interface Props {
    overview: TypingMeterOverview;
    speedUnit: SpeedUnit;
  }

  let { overview, speedUnit }: Props = $props();

  const { t } = useI18n();

  const vm = $derived(buildTypingMeterOverviewViewModel(overview, speedUnit));

  function resolveTierIconColor(tier: KeyMasteryTier): string {
    if (tier === 'mastered') return 'text-tt-meter-good-fg';
    if (tier === 'learning') return 'text-tt-meter-warn-fg';
    if (tier === 'weak') return 'text-tt-meter-bad-fg';
    return 'text-tt-text-secondary';
  }
</script>

<section
  class="flex flex-col gap-4 [contain:layout_style]"
  aria-label={t('learning.typingMeter.overviewAria')}
>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
    {#each vm.kpis as kpi (kpi.id)}
      <div
        class={[
          'rounded-2xl p-4 sm:p-5 bg-tt-surface flex flex-col justify-between border border-tt-separator/45 [contain:layout_style]',
          kpi.highlight ? 'border-l-[3px] border-l-tt-primary' : '',
        ].filter(Boolean).join(' ')}
      >
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="text-[0.8125rem] font-semibold text-tt-text-secondary">
            {t(kpi.labelKey)}
          </span>
          {#if kpi.id === 'mastered'}
            <CheckCircle
              class={['w-4 h-4 shrink-0', kpi.highlight ? 'text-tt-text-accent' : 'text-tt-text-secondary'].join(' ')}
              aria-hidden="true"
            />
          {:else if kpi.id === 'latency'}
            <Clock class="w-4 h-4 shrink-0 text-tt-text-secondary" aria-hidden="true" />
          {:else if kpi.id === 'accuracy'}
            <Target class="w-4 h-4 shrink-0 text-tt-text-secondary" aria-hidden="true" />
          {:else}
            <Pulse
              class={['w-4 h-4 shrink-0', kpi.highlight ? 'text-tt-text-accent' : 'text-tt-text-secondary'].join(' ')}
              aria-hidden="true"
            />
          {/if}
        </div>

        <div class="my-1">
          <span
            class={[
              'text-2xl sm:text-3xl font-extrabold tracking-tight font-mono tabular-nums',
              kpi.highlight ? 'text-tt-text-accent' : 'text-tt-text',
            ].join(' ')}
          >
            {kpi.valueText}
          </span>
        </div>

        <div class="text-[0.8125rem] text-tt-text-secondary mt-1 tabular-nums">
          {#if kpi.subtextKind === 'speed' && kpi.subtextKey}
            {kpi.subtextValue} {t(kpi.subtextKey)}
          {:else if kpi.subtextKey}
            {t(kpi.subtextKey, kpi.subtextParams)}
          {/if}
        </div>
      </div>
    {/each}
  </div>

  <!-- Flat 1px-Divided 4-Tier Key Distribution Summary (GPU scaleX bars, WCAG 1.4.1 dual color + count) -->
  <AppCard padding="p-4 sm:p-5">
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2.5">
        <div class="min-w-0">
          <h2 class="text-base font-bold text-tt-text">
            {t('learning.typingMeter.distributionTitle')}
          </h2>
          <p class="text-[0.8125rem] text-tt-text-secondary mt-0.5 leading-relaxed">
            {t('learning.typingMeter.distributionSubtitle', { total: vm.totalTrackedKeys })}
          </p>
          <p class="text-[0.8125rem] text-tt-text-secondary mt-1 leading-relaxed max-w-[65ch]">
            {t('learning.typingMeter.formulaHint')}
          </p>
        </div>
        <span class="text-sm font-mono font-bold tabular-nums text-tt-text-accent shrink-0">
          {t('learning.typingMeter.coverageBadge', { pct: vm.masteryCoveragePct })}
        </span>
      </div>

      <div class="border-t border-tt-separator/35 pt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-tt-separator/35">
        {#each vm.tiers as tier (tier.id)}
          <div class="py-2.5 sm:py-1.5 lg:py-0 lg:px-4 first:pt-0 lg:first:pl-0 last:pb-0 lg:last:pr-0 flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2 text-[0.8125rem]">
              <span class="inline-flex items-center gap-2 font-semibold text-tt-text">
                {#if tier.id === 'mastered'}
                  <CheckCircle class={['w-4 h-4 shrink-0', resolveTierIconColor(tier.id)].join(' ')} weight="fill" aria-hidden="true" />
                {:else if tier.id === 'learning'}
                  <MinusCircle class={['w-4 h-4 shrink-0', resolveTierIconColor(tier.id)].join(' ')} weight="fill" aria-hidden="true" />
                {:else if tier.id === 'weak'}
                  <XCircle class={['w-4 h-4 shrink-0', resolveTierIconColor(tier.id)].join(' ')} weight="fill" aria-hidden="true" />
                {:else}
                  <CircleDashed class={['w-4 h-4 shrink-0', resolveTierIconColor(tier.id)].join(' ')} aria-hidden="true" />
                {/if}
                <span>{t(tier.labelKey)}</span>
              </span>
              <span class="font-mono font-bold tabular-nums text-tt-text">
                {tier.count}
              </span>
            </div>
            <div class="h-1.5 w-full rounded-full bg-tt-surface-2 overflow-hidden">
              <div
                class={['h-full w-full origin-left motion-safe:transition-transform duration-200', tier.id === 'untested' ? 'bg-tt-text-secondary' : resolveBarColorClass(tier.id)].join(' ')}
                style="transform: scaleX({tier.scaleRatio});"
              ></div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </AppCard>
</section>
