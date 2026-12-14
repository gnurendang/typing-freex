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
  import { Check, Warning } from 'phosphor-svelte';
  import type { LessonResultFocusKeyItem } from '../../types/learning-ui.types.js';

  interface Props {
    items: readonly LessonResultFocusKeyItem[];
  }

  let { items }: Props = $props();

  const { t } = useI18n();
</script>

<div class="border-t border-tt-separator/35 pt-5 flex flex-col gap-3">
  <h2 class="text-sm font-semibold text-tt-text">
    {t('learning.result.focusKeysBreakdown')}
  </h2>

  <div class="flex flex-wrap gap-2">
    {#each items as item (item.key)}
      <div
        class="min-h-[38px] px-3 py-1.5 rounded-xl bg-tt-surface-2/80 border border-tt-separator/30 inline-flex items-center gap-2.5 text-[0.8125rem] font-mono tabular-nums"
        aria-label={t(
          item.isPassed
            ? 'learning.result.focusKeyPassAria'
            : 'learning.result.focusKeyNeedsWorkAria',
          { key: item.keyLabel, acc: item.accuracyValue },
        )}
      >
        <span class="font-bold text-sm text-tt-text">{item.keyLabel}</span>
        <span
          class={[
            'inline-flex items-center gap-1 font-semibold',
            item.isPassed ? 'text-status-green' : 'text-status-red',
          ].join(' ')}
        >
          {#if item.isPassed}
            <Check class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
          {:else}
            <Warning class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
          {/if}
          <span>{item.accuracyText}</span>
        </span>
        <span class="text-tt-text-secondary">{item.latencyText}</span>
      </div>
    {/each}
  </div>
</div>
