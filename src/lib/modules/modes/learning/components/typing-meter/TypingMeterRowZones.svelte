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
  import type { KeyboardRowZone, RowZoneMetric } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBadge, AppCard } from '#lib/shared/ui/index.js';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../../logic/learning-speed-format.js';
  import { resolveBarColorClass, resolveTierBadgeVariant } from './typing-meter-ui-utils.js';

  interface Props {
    rowZones: readonly RowZoneMetric[];
    selectedRowZone: KeyboardRowZone | null;
    speedUnit: SpeedUnit;
    onselectrow: (zone: KeyboardRowZone) => void;
  }

  let {
    rowZones,
    selectedRowZone,
    speedUnit,
    onselectrow,
  }: Props = $props();

  const { t } = useI18n();

  const unitLabel = $derived(t(resolveSpeedUnitLabelKey(speedUnit)));
</script>

<AppCard padding="p-4 sm:p-5" class="h-full [contain:layout_style]">
  <div class="flex flex-col h-full gap-4">
    <div class="pb-3 border-b border-tt-separator/30">
      <h2 class="text-base font-bold text-tt-text">
        {t('learning.typingMeter.rowZonesTitle')}
      </h2>
      <p class="text-xs text-tt-text-secondary mt-0.5">
        {t('learning.typingMeter.rowZonesSubtitle')}
      </p>
    </div>

    <div class="flex flex-col gap-2.5 flex-1 justify-between">
      {#each rowZones as row (row.zone)}
      {@const isSelected = selectedRowZone === row.zone}
      {@const scoreRatio = row.avgMasteryScore !== null ? Math.max(0.04, Math.min(1, row.avgMasteryScore / 100)) : 0}
      <button
        type="button"
        aria-pressed={isSelected}
        class={[
          'w-full min-h-[44px] rounded-xl p-3 text-left flex flex-col gap-2 cursor-pointer select-none motion-safe:transition-[background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tt-primary',
          isSelected
            ? 'bg-tt-primary/12 ring-2 ring-tt-primary'
            : 'bg-tt-surface-2 hover:bg-tt-surface-3/70',
        ].join(' ')}
        onclick={() => onselectrow(row.zone)}
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs sm:text-sm font-bold text-tt-text">
            {t(`learning.typingMeter.rowZones.${row.zone}`)}
          </span>
          <div class="flex items-center gap-2 shrink-0">
            <span class="text-2xs font-mono tabular-nums text-tt-text-secondary">
              {t('learning.typingMeter.rowCoverage', {
                mastered: row.masteredKeyCount,
                total: row.totalKeyCount,
              })}
            </span>
            <AppBadge variant={resolveTierBadgeVariant(row.tier)} size="sm">
              {row.avgMasteryScore !== null ? `${Math.round(row.avgMasteryScore)}` : '—'}
            </AppBadge>
          </div>
        </div>

        <div class="h-1.5 w-full rounded-full bg-tt-surface overflow-hidden">
          <div
            class={['h-full w-full origin-left motion-safe:transition-transform duration-200', resolveBarColorClass(row.tier)].join(' ')}
            style="transform: scaleX({scoreRatio});"
          ></div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 text-2xs font-mono tabular-nums text-tt-text-secondary">
          <span>
            {t('learning.typingMeter.rowAccuracyLabel')}:
            <strong class="text-tt-text">
              {row.accuracyPct !== null ? `${row.accuracyPct}%` : '—'}
            </strong>
          </span>
          <span>
            {row.avgLatencyMs !== null ? `${row.avgLatencyMs}ms` : '—'}
            {#if row.effectiveWpm !== null}
              · {convertLearningSpeed(row.effectiveWpm, speedUnit)} {unitLabel}
            {/if}
          </span>
        </div>
      </button>
      {/each}
    </div>
  </div>
</AppCard>
