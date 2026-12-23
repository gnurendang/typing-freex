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
   * Pure $props() About Dialog Details Specification Sheet.
   * Flat Layer 2 <dl> panel with 1px dividers and >= 0.8125rem typography.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { AboutDetailRow } from '../types/about-ui.types.js';

  interface Props {
    rows: readonly AboutDetailRow[];
  }

  let { rows }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class="w-full min-w-0 max-w-full overflow-hidden rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] px-4 sm:px-5 py-2"
>
  <dl class="divide-y divide-[var(--tt-about-panel-divider)] min-w-0">
    {#each rows as row (row.id)}
      <div class="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4 min-w-0">
        <dt class="text-[0.8125rem] font-medium text-[var(--tt-about-text-muted)] shrink-0">
          {t(row.labelKey)}
        </dt>
        <dd
          class={[
            'min-w-0 text-[0.8125rem] sm:text-sm font-semibold text-tt-text break-words [overflow-wrap:anywhere] sm:text-right',
            row.tabular ? 'tabular-nums' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {#if row.valueKey}
            {t(row.valueKey, row.valueParams)}
          {:else}
            {row.value ?? ''}
          {/if}
        </dd>
      </div>
    {/each}
  </dl>
</div>
