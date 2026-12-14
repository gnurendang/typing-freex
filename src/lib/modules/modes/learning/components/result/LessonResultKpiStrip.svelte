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
  import { Check, Minus } from 'phosphor-svelte';
  import type { LessonResultKpiItem } from '../../types/learning-ui.types.js';

  interface Props {
    kpis: readonly LessonResultKpiItem[];
  }

  let { kpis }: Props = $props();

  const { t } = useI18n();
</script>

<div class="grid grid-cols-2 sm:grid-cols-4 gap-y-5 sm:gap-y-0 sm:divide-x sm:divide-tt-separator/35 border-t border-tt-separator/35 pt-5">
  {#each kpis as kpi (kpi.id)}
    <div class="px-1 sm:px-4 sm:first:pl-0 sm:last:pr-0 flex flex-col gap-1 text-left">
      <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
        {t(kpi.labelKey)}
      </span>

      <span
        class={[
          'text-2xl sm:text-3xl font-extrabold tracking-tight font-mono tabular-nums leading-tight',
          kpi.isPrimaryHighlight ? 'text-tt-primary' : 'text-tt-text',
        ].join(' ')}
      >
        {kpi.valueText}
      </span>

      {#if kpi.targetValueText !== null}
        <div
          class={[
            'inline-flex items-center gap-1 text-[0.8125rem] font-mono tabular-nums mt-0.5',
            kpi.targetMet ? 'text-status-green font-medium' : 'text-tt-text-secondary',
          ].join(' ')}
        >
          {#if kpi.targetMet}
            <Check class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
            <span class="sr-only">{t('learning.result.targetMetLabel')}</span>
          {:else}
            <Minus class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
            <span class="sr-only">{t('learning.result.targetMissedLabel')}</span>
          {/if}
          <span>{t('learning.arena.targetShort', { value: kpi.targetValueText })}</span>
        </div>
      {/if}
    </div>
  {/each}
</div>
