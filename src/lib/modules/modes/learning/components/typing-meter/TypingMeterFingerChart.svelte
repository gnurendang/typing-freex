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
</script>

<AppCard padding="p-4 sm:p-5" class="h-full [contain:layout_style]">
  <div class="flex flex-col h-full justify-between gap-4">
    <div class="flex flex-wrap items-start justify-between gap-2.5 pb-3 border-b border-tt-separator/30">
      <div class="min-w-0 flex-1">
        <h2 class="text-base font-bold text-tt-text">
          {t('learning.typingMeter.fingersTitle')}
        </h2>
        <p class="text-xs text-tt-text-secondary mt-0.5">
          {t('learning.typingMeter.fingersSubtitle')}
        </p>
      </div>
      <p class="text-2xs text-tt-text-secondary italic shrink-0">
        {t('learning.typingMeter.clickToFilterHint')}
      </p>
    </div>

    <div class="overflow-x-auto py-1">
      <div class="min-w-[540px] grid grid-cols-9 gap-1.5 sm:gap-2">
        {#each fingers as finger (finger.fingerGroup)}
          {@const isSelected = selectedFingerGroup === finger.fingerGroup}
          {@const score = finger.avgMasteryScore}
          {@const ratio = score !== null ? Math.max(0.06, Math.min(1, score / 100)) : 0.04}
          <button
            type="button"
            aria-pressed={isSelected}
            aria-label={t('learning.typingMeter.fingerColumnAria', {
              finger: t(`learning.typingMeter.fingerFull.${finger.fingerGroup}`),
              score: score !== null ? Math.round(score) : 0,
            })}
            class={[
              'min-h-[44px] rounded-xl px-1.5 py-2.5 flex flex-col items-center gap-1.5 cursor-pointer select-none motion-safe:transition-[background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tt-primary',
              isSelected
                ? 'bg-tt-primary/12 ring-2 ring-tt-primary'
                : 'bg-tt-surface-2 hover:bg-tt-surface-3/70',
            ].join(' ')}
            onclick={() => onselectfinger(finger.fingerGroup)}
          >
            <span class="text-xs font-mono font-bold tabular-nums text-tt-text">
              {score !== null ? Math.round(score) : '—'}
            </span>

            <!-- Vertical GPU scaleY bar -->
            <div class="h-24 w-full max-w-[30px] rounded-lg bg-tt-surface overflow-hidden flex items-end">
              <div
                class={['w-full h-full origin-bottom motion-safe:transition-transform duration-200', resolveBarColorClass(finger.tier)].join(' ')}
                style="transform: scaleY({ratio});"
              ></div>
            </div>

            <span class="text-2xs font-semibold text-tt-text leading-tight text-center">
              {t(`learning.typingMeter.fingerShort.${finger.fingerGroup}`)}
            </span>
            <span class="text-2xs font-mono tabular-nums text-tt-text-secondary leading-none">
              {finger.avgLatencyMs !== null ? `${finger.avgLatencyMs}ms` : '—'}
            </span>
          </button>
        {/each}
      </div>
    </div>

    <!-- Left vs Right Hand Biomechanical Symmetry Strip -->
    <div class="pt-3 border-t border-tt-separator/30 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
      <div class="rounded-xl bg-tt-surface-2 px-3 py-2.5 flex items-center justify-between gap-2">
        <span class="font-semibold text-tt-text">
          {t('learning.typingMeter.leftHandSummary')}
        </span>
        <span class="font-mono tabular-nums text-tt-text-secondary">
          {#if handBalance.leftAvgLatencyMs !== null && handBalance.leftAccuracyPct !== null}
            {handBalance.leftAvgLatencyMs}ms · {handBalance.leftAccuracyPct}%
          {:else}
            —
          {/if}
        </span>
      </div>
      <div class="rounded-xl bg-tt-surface-2 px-3 py-2.5 flex items-center justify-between gap-2">
        <span class="font-semibold text-tt-text">
          {t('learning.typingMeter.rightHandSummary')}
        </span>
        <span class="font-mono tabular-nums text-tt-text-secondary">
          {#if handBalance.rightAvgLatencyMs !== null && handBalance.rightAccuracyPct !== null}
            {handBalance.rightAvgLatencyMs}ms · {handBalance.rightAccuracyPct}%
          {:else}
            —
          {/if}
        </span>
      </div>
    </div>
  </div>
</AppCard>
